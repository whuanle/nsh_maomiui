// Independent, muted AVFoundation measurement of a generated Media Desk render.
// No screen capture, audio device changes, microphone or NSH process attachment.
import AVFoundation
import MediaToolbox
import QuartzCore
import Synchronization

private func fail(_ reason: String) -> Never {
    FileHandle.standardError.write(Data(("FRAME_PROBE failed: " + reason + "\n").utf8))
    exit(1)
}
private func now() -> Double { CACurrentMediaTime() }
private func millis(_ seconds: Double) -> Double { (seconds * 10000).rounded() / 10 }
private func summary(_ values: [Double]) -> [String: Any] {
    let sorted = values.sorted()
    guard !sorted.isEmpty else { return ["n": 0] }
    return ["n": sorted.count, "min": sorted[0], "p50": sorted[(sorted.count - 1) / 2],
        "p95": sorted[Int(ceil(0.95 * Double(sorted.count))) - 1], "max": sorted.last!]
}

// The realtime tap writes mono floating-point PCM from the synthetic clip into
// preallocated space. Publish completed buffers, then do analysis on the main thread.
private final class PCM {
    static let capacity = 48000 * 16
    let ready = Atomic<Int>(0)
    let samples = UnsafeMutablePointer<Float>.allocate(capacity: capacity)
    let times = UnsafeMutablePointer<Double>.allocate(capacity: capacity)
    let arrivals = UnsafeMutablePointer<Double>.allocate(capacity: capacity)
    var rate = 0.0
    deinit {
        samples.deallocate()
        times.deallocate()
        arrivals.deallocate()
    }

    func tap() -> MTAudioProcessingTap {
        // Pre-touch the measurement buffers outside the audio callback.
        samples.initialize(repeating: 0, count: Self.capacity)
        times.initialize(repeating: 0, count: Self.capacity)
        arrivals.initialize(repeating: 0, count: Self.capacity)
        var callbacks = MTAudioProcessingTapCallbacks(
            version: kMTAudioProcessingTapCallbacksVersion_0,
            clientInfo: Unmanaged.passRetained(self).toOpaque(),
            init: { _, info, storage in storage.pointee = info },
            finalize: { tap in
                Unmanaged<PCM>.fromOpaque(MTAudioProcessingTapGetStorage(tap)).release()
            },
            prepare: { tap, _, format in
                let desc = format.pointee
                let pcm = Unmanaged<PCM>.fromOpaque(MTAudioProcessingTapGetStorage(tap)).takeUnretainedValue()
                pcm.rate = desc.mFormatID == kAudioFormatLinearPCM && desc.mBitsPerChannel == 32 &&
                    desc.mFormatFlags & kAudioFormatFlagIsFloat != 0 ? desc.mSampleRate : 0
            }, unprepare: nil,
            process: { tap, requested, _, buffers, written, flags in
                var range = CMTimeRange.invalid
                let status = MTAudioProcessingTapGetSourceAudio(tap, requested, buffers, flags, &range, written)
                guard status == noErr else { written.pointee = 0; return }
                let pcm = Unmanaged<PCM>.fromOpaque(MTAudioProcessingTapGetStorage(tap)).takeUnretainedValue()
                let channels = Int(buffers.pointee.mBuffers.mNumberChannels)
                let base = pcm.ready.load(ordering: .relaxed)
                let n = min(written.pointee, PCM.capacity - base)
                if pcm.rate > 0, channels > 0, n > 0, range.start.isNumeric,
                    let data = buffers.pointee.mBuffers.mData?.assumingMemoryBound(to: Float.self) {
                    let first = range.start.seconds
                    let arrival = now()
                    for i in 0..<n {
                        pcm.samples[base + i] = data[i * channels]
                        pcm.times[base + i] = first + Double(i) / pcm.rate
                        pcm.arrivals[base + i] = arrival
                    }
                    pcm.ready.store(base + n, ordering: .releasing)
                }
                // Keep the measurement inaudible even if the player gain changes.
                for b in UnsafeMutableAudioBufferListPointer(buffers) {
                    if let p = b.mData { memset(p, 0, Int(b.mDataByteSize)) }
                }
            })
        var result: MTAudioProcessingTap?
        guard MTAudioProcessingTapCreate(nil, &callbacks, kMTAudioProcessingTapCreationFlag_PreEffects, &result) == noErr,
            let result else { fail("cannot attach PCM tap") }
        return result
    }

    func analyze(_ flashes: [(time: Double, host: Double)], expected: Int)
        -> (offsets: [Double], callbacks: [Double], rejection: [Double]) {
        let n = ready.load(ordering: .acquiring)
        var offsets: [Double] = [], callbacks: [Double] = [], rejection: [Double] = []
        var last = -1.0
        for i in 0..<n where abs(samples[i]) > 0.025 {
            let t = times[i]
            let gap = t - last
            last = t
            guard gap > 0.25, t > 0.25, i + 4800 < n,
                let flash = flashes.min(by: { abs($0.time - t) < abs($1.time - t) }),
                abs(flash.time - t) < 0.4 else { continue }
            offsets.append(millis(t - flash.time))
            callbacks.append(millis(arrivals[i] - flash.host))
            // 100 ms includes an integer number of periods of both test tones.
            func amplitude(_ hz: Int) -> Double {
                var x = 0.0, y = 0.0
                for k in i..<(i + 4800) {
                    let phase = 2 * Double.pi * Double(hz) * (times[k] - t)
                    x += Double(samples[k]) * cos(phase)
                    y += Double(samples[k]) * sin(phase)
                }
                return hypot(x, y)
            }
            let other = expected == 330 ? 660 : 330
            let ratio = max(1e-9, amplitude(expected)) / max(1e-9, amplitude(other))
            rejection.append((200 * log10(ratio)).rounded() / 10)
        }
        return (offsets, callbacks, rejection)
    }
}

@MainActor private func measure() async {
    let args = CommandLine.arguments
    if args.count == 2, args[1] == "--warm-up" { return }
    guard args.count == 4, let reference = Double(args[3]), let url = URL(string: args[1]), url.host == "127.0.0.1",
        let expected = Int(args[2]), [0, 330, 660].contains(expected) else { fail("expected a local test fixture") }
    let live = expected == 0
    let parts = url.lastPathComponent.split(separator: "-")
    guard parts.count == 3, let created = Double(parts[1]) else { fail("expected generated timestamp") }
    let setupMs = Date().timeIntervalSince1970 * 1000 - created
    let start = now()
    let asset = AVURLAsset(url: url)
    let item = AVPlayerItem(asset: asset)
    let pcm = PCM()
    if !live {
        guard let track = try? await asset.loadTracks(withMediaType: .audio).first else { fail("missing audio") }
        let params = AVMutableAudioMixInputParameters(track: track)
        params.audioTapProcessor = pcm.tap()
        let mix = AVMutableAudioMix()
        mix.inputParameters = [params]
        item.audioMix = mix
    }
    let output = AVPlayerItemVideoOutput(pixelBufferAttributes: [
        kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA
    ])
    item.add(output)
    let player = AVPlayer(playerItem: item)
    // Setting isMuted on a file can replace tap input with zeroes. Use zero
    // player gain plus zeroed tap output. HLS has no tap, so mute it too.
    player.volume = 0
    player.isMuted = live
    let layer = AVPlayerLayer(player: player)
    layer.frame = CGRect(x: 0, y: 0, width: 640, height: 360)
    var first: Double?, layerReady: Double?, loaded: Double?
    var frames = 0
    var gaps: [Double] = [], latency: [Double] = []
    var flashes: [(time: Double, host: Double)] = []
    var bright = false, previous = 0.0
    player.play()
    while now() - start < 20 {
        try? await Task.sleep(for: .milliseconds(4))
        let host = now()
        if item.status == .failed { fail("AVPlayerItem failed") }
        if loaded == nil, item.status == .readyToPlay { loaded = host - start }
        if layerReady == nil, layer.isReadyForDisplay { layerReady = host - start }
        if let first, host - start - first >= 4.5 { break }
        let time = output.itemTime(forHostTime: host)
        var display = CMTime.invalid
        guard output.hasNewPixelBuffer(forItemTime: time),
            let frame = output.copyPixelBuffer(forItemTime: time, itemTimeForDisplay: &display) else { continue }
        let received = now()
        if first == nil { first = received - start }
        if frames > 0 { gaps.append(millis(received - previous)) }
        previous = received; frames += 1
        CVPixelBufferLockBaseAddress(frame, .readOnly)
        defer { CVPixelBufferUnlockBaseAddress(frame, .readOnly) }
        guard let pixels = CVPixelBufferGetBaseAddress(frame)?.assumingMemoryBound(to: UInt8.self),
            CVPixelBufferGetWidth(frame) >= 320, CVPixelBufferGetHeight(frame) >= 90 else { fail("invalid frame") }
        let stride = CVPixelBufferGetBytesPerRow(frame)
        if live {
            // 48 bits with 6 pixels per column. Sample at the centre of each bar.
            var epoch: Int64 = 0
            for bit in 0..<48 where pixels[32 * stride + (6 * bit + 3) * 4] > 128 {
                epoch |= Int64(1) << bit
            }
            let ms = Date().timeIntervalSince1970 * 1000 - Double(epoch)
            if ms >= 0 && ms < 60000 { latency.append((ms * 10).rounded() / 10) }
        } else {
            let white = pixels[32 * stride + 32 * 4] > 180
            if white && !bright && display.isNumeric { flashes.append((display.seconds, received)) }
            bright = white
        }
    }
    player.pause()
    player.replaceCurrentItem(with: nil)
    guard let first, let loaded, frames > 0 else { fail("no decoded frame") }
    var report: [String: Any] = [
        "decodeRequestToPixelMs": millis(setupMs / 1000 + first),
        "expectedHz": expected, "readyMs": millis(loaded), "firstPixelMs": millis(first), "frames": frames,
        "firstToSecondMs": gaps.first ?? 0,
        "steadyGapMs": summary(Array(gaps.dropFirst())),
        "steadyGapsOver100Ms": gaps.dropFirst().filter { $0 > 100 }.count
    ]
    if let layerReady { report["offscreenLayerReadyMs"] = millis(layerReady) }
    var ok = frames >= 72
    if live {
        report["publisherToPixelMs"] = summary(latency)
        ok = ok && latency.count == frames
    } else {
        let result = pcm.analyze(flashes, expected: expected)
        report["pcmSamples"] = pcm.ready.load(ordering: .acquiring)
        report["flashes"] = flashes.count
        report["referenceLagMs"] = reference
        report["audioMinusVideoMs"] = result.offsets
        report["audioBufferArrivalMinusPixelMs"] = result.callbacks
        report["selectedVsOtherDb"] = result.rejection
        ok = ok && result.offsets.count >= 3 && result.offsets.allSatisfy { abs($0 - reference) < 55 } &&
            result.rejection.allSatisfy { $0 >= 30 }
    }
    let json = try! JSONSerialization.data(withJSONObject: report, options: [.sortedKeys])
    print("FRAME_PROBE", String(decoding: json, as: UTF8.self))
    if !ok { fail("decoded signal outside limits") }
}
Task { @MainActor in await measure(); exit(0) }
RunLoop.main.run()
