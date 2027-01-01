// Local dictation only. No audio files and no network speech fallback.
import AVFoundation
import Speech

func emit(_ event: String, _ text: String = "") {
    guard var bytes = try? JSONSerialization.data(withJSONObject: ["type": event, "text": text]) else { return }
    bytes.append(10)
    try? FileHandle.standardOutput.write(contentsOf: bytes)
}

func fail(_ reason: String) -> Never {
    emit("error", reason)
    exit(1)
}

final class Dictation {
    let engine = AVAudioEngine()
    let request = SFSpeechAudioBufferRecognitionRequest()
    let recognizer: SFSpeechRecognizer
    var task: SFSpeechRecognitionTask?
    var text = ""
    var finishing = false

    init() {
        guard let recognizer = SFSpeechRecognizer(locale: Locale(identifier: "zh-CN")),
              recognizer.supportsOnDeviceRecognition else { fail("unsupported") }
        self.recognizer = recognizer
    }

    func start() {
        SFSpeechRecognizer.requestAuthorization { status in
            guard status == .authorized else { fail("speech") }
            AVCaptureDevice.requestAccess(for: .audio) { allowed in
                guard allowed else { fail("microphone") }
                DispatchQueue.main.async { self.listen() }
            }
        }
    }

    func listen() {
        guard recognizer.isAvailable else { fail("unavailable") }
        request.requiresOnDeviceRecognition = true
        request.shouldReportPartialResults = true
        request.taskHint = .dictation
        request.addsPunctuation = true
        let input = engine.inputNode
        let format = input.outputFormat(forBus: 0)
        guard format.sampleRate > 0, format.channelCount > 0 else { fail("input") }
#if compiler(>=6.4)
        if #available(macOS 27, *) {
            do {
                try input.installAudioTap(onBus: 0, bufferSize: 1024, format: format) { [request] buffer, _ in
                    request.append(AVAudioPCMBuffer(copying: buffer))
                }
            } catch { fail("input") }
        } else {
            input.installTap(onBus: 0, bufferSize: 1024, format: format) { [request] buffer, _ in request.append(buffer) }
        }
#else
        input.installTap(onBus: 0, bufferSize: 1024, format: format) { [request] buffer, _ in request.append(buffer) }
#endif
        task = recognizer.recognitionTask(with: request) { result, error in
            DispatchQueue.main.async {
                if let result {
                    self.text = result.bestTranscription.formattedString
                    emit("partial", self.text)
                    if result.isFinal { self.complete() }
                }
                if error != nil {
                    if self.finishing && !self.text.isEmpty { self.complete() }
                    fail(self.text.isEmpty ? "empty" : "unavailable")
                }
            }
        }
        do { try engine.start() } catch { fail("input") }
        emit("listening")
        DispatchQueue.global().async {
            let message = readLine()
            DispatchQueue.main.async {
                guard message == "finish" else { exit(0) }
                self.finish()
            }
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 55) { self.finish() }
    }

    func finish() {
        guard !finishing else { return }
        finishing = true
        engine.stop()
        engine.inputNode.removeTap(onBus: 0)
        request.endAudio()
        emit("finishing")
        DispatchQueue.main.asyncAfter(deadline: .now() + 3) { self.complete() }
    }

    func complete() -> Never {
        guard !text.isEmpty else { fail("empty") }
        emit("done", text)
        exit(0)
    }
}

let session = Dictation()
// A permission-free availability check for package verification.
if CommandLine.arguments.contains("--check") {
    emit("supported")
    exit(0)
}
session.start()
dispatchMain()
