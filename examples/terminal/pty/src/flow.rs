//! Keep the GUI's process queue short. Only one display frame may be in flight.
//! The control thread never waits for a frame to be painted or written to stdout.
use std::{
    io::{self, BufWriter, Read, Write},
    sync::{Arc, Condvar, Mutex},
    thread,
    time::{Duration, Instant},
};

const FRAME: usize = 32 * 1024;
const TAIL: usize = 2048;
const QUIET: Duration = Duration::from_millis(25);
const MAX_DISCARD: usize = 8 * 1024 * 1024;

struct Drain {
    start: Instant,
    last: Instant,
    discarded: usize,
}

#[derive(Default)]
struct Buffer {
    generation: u64,
    pending: Vec<u8>,
    outstanding: usize,
    draining: Option<Drain>,
    paused: bool,
    last_burst: Option<Instant>,
    eof: bool,
    exiting: bool,
}

#[derive(Default)]
pub struct Window {
    buffer: Mutex<Buffer>,
    changed: Condvar,
}

impl Window {
    pub fn ack(&self, generation: u64) {
        let mut b = self.buffer.lock().unwrap();
        if b.generation == generation {
            b.outstanding = 0;
            b.paused = false;
            self.changed.notify_all();
        }
    }

    pub fn interrupt(&self, generation: u64) {
        let mut b = self.buffer.lock().unwrap();
        // The SSH client may still be delivering data sent before ETX. During
        // a flood, drain it locally so SSH can keep servicing the input side.
        if b.paused
            || b.draining.is_some()
            || b.outstanding + b.pending.len() >= 4096
            || b.last_burst
                .is_some_and(|t| t.elapsed() < Duration::from_millis(100))
        {
            let now = Instant::now();
            b.draining = Some(Drain {
                start: now,
                last: now,
                discarded: 0,
            });
        }
        b.paused = false;
        b.generation = generation;
        b.pending.clear();
        b.outstanding = 0;
        self.changed.notify_all();
    }

    pub fn finish(&self) {
        let mut b = self.buffer.lock().unwrap();
        b.exiting = true;
        b.paused = false;
        self.changed.notify_all();
    }

    fn read(&self, mut reader: impl Read) {
        let mut chunk = [0; 8192];
        while let Ok(n) = reader.read(&mut chunk) {
            if n == 0 {
                break;
            }
            let mut b = self.buffer.lock().unwrap();
            let generation = b.generation;
            while (b.paused || b.pending.len() + n > FRAME) && b.generation == generation {
                b = self.changed.wait(b).unwrap();
            }
            if b.generation != generation {
                continue; // interrupted while waiting for room
            }
            if let Some(drain) = &mut b.draining {
                drain.last = Instant::now();
                drain.discarded += n;
                let keep = b.pending.len().min(TAIL.saturating_sub(n));
                let skip = b.pending.len() - keep;
                b.pending.drain(..skip);
                b.pending
                    .extend_from_slice(&chunk[n.saturating_sub(TAIL)..n]);
            } else {
                b.pending.extend_from_slice(&chunk[..n]);
            }
            self.changed.notify_all();
        }
        self.buffer.lock().unwrap().eof = true;
        self.changed.notify_all();
    }

    fn next(&self) -> Option<(u64, Vec<u8>)> {
        let mut b = self.buffer.lock().unwrap();
        loop {
            if let Some(drain) = &b.draining {
                let remaining = QUIET.saturating_sub(drain.last.elapsed());
                if !b.eof && !remaining.is_zero() {
                    if !b.exiting
                        && (drain.discarded >= MAX_DISCARD
                            || drain.start.elapsed() >= Duration::from_secs(1))
                    {
                        // A signal-ignoring producer must not run an unlimited
                        // discard loop. A null frame waits for explicit resume.
                        b.draining = None;
                        b.pending.clear();
                        b.paused = true;
                        return Some((b.generation, Vec::new()));
                    }
                    b = self.changed.wait_timeout(b, remaining).unwrap().0;
                    continue;
                }
                b.draining = None;
                keep_prompt(&mut b.pending);
            }
            if b.eof && b.pending.is_empty() {
                return None;
            }
            if !b.paused && (b.outstanding == 0 || b.exiting) {
                let n = if b.eof {
                    b.pending.len()
                } else {
                    complete(&b.pending)
                };
                if n > 0 {
                    let bytes = b.pending.drain(..n).collect();
                    b.outstanding = n;
                    if n >= 4096 {
                        b.last_burst = Some(Instant::now());
                    }
                    self.changed.notify_all();
                    return Some((b.generation, bytes));
                }
            }
            b = self.changed.wait(b).unwrap();
        }
    }

    pub fn stream(self: Arc<Self>, reader: impl Read + Send + 'static) -> io::Result<()> {
        let source = self.clone();
        thread::spawn(move || source.read(reader));
        let mut out = BufWriter::new(io::stdout().lock());
        while let Some((generation, bytes)) = self.next() {
            let text = (!bytes.is_empty()).then(|| String::from_utf8_lossy(&bytes));
            serde_json::to_writer(&mut out, &(generation, text))?;
            out.write_all(b"\n")?;
            out.flush()?;
        }
        Ok(())
    }
}

// Keep an incomplete UTF-8 suffix for the next PTY read, even after invalid bytes.
fn complete(bytes: &[u8]) -> usize {
    let start = bytes.len().saturating_sub(3);
    for i in (start..bytes.len()).rev() {
        if bytes[i] & 0xc0 != 0x80 {
            if std::str::from_utf8(&bytes[i..]).is_err_and(|e| e.error_len().is_none()) {
                return i;
            }
            break;
        }
    }
    bytes.len()
}

fn keep_prompt(bytes: &mut Vec<u8>) {
    // Keep the interrupt echo and prompt. With echo disabled keep only the last
    // line. Cancel a partial VT escape and reset attributes without clearing history.
    let from = bytes
        .windows(2)
        .rposition(|p| p == b"^C")
        .unwrap_or_else(|| {
            let end = bytes
                .iter()
                .rposition(|b| !matches!(b, b'\r' | b'\n'))
                .map_or(0, |i| i + 1);
            bytes[..end]
                .iter()
                .rposition(|&b| b == b'\n')
                .map_or(0, |i| i + 1)
        });
    bytes.splice(..from, b"\x18\x1b[0m\r\n".iter().copied());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn frame_boundaries_keep_partial_utf8() {
        for ch in ["é", "汉", "🐱"] {
            let bytes = ch.as_bytes();
            for i in 1..bytes.len() {
                let mut data = vec![0xff, b'a'];
                data.extend_from_slice(&bytes[..i]);
                assert_eq!(complete(&data), 2);
                data.extend_from_slice(&bytes[i..]);
                assert_eq!(complete(&data), data.len());
            }
        }
    }

    #[test]
    fn interrupt_evicts_backlog_and_stale_credits() {
        let w = Window::default();
        {
            let mut b = w.buffer.lock().unwrap();
            b.outstanding = FRAME;
            b.pending = vec![b'x'; FRAME];
        }
        w.interrupt(1);
        w.read(&b"late output\r\n^C\r\nnext> "[..]);
        let (generation, data) = w.next().unwrap();
        assert_eq!(generation, 1);
        assert_eq!(data, b"\x18\x1b[0m\r\n^C\r\nnext> ");
        w.ack(0);
        assert_eq!(w.buffer.lock().unwrap().outstanding, data.len());
        w.ack(1);
        assert!(w.next().is_none());
    }
}
