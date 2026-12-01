import 'package:flutter_tts/flutter_tts.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:speech_to_text/speech_to_text.dart';

class VoiceService {
  final SpeechToText _stt = SpeechToText();
  final FlutterTts _tts = FlutterTts();
  bool _sttInitialized = false;
  bool _ttsInitialized = false;

  Future<bool> ensureMicPermission() async {
    final status = await Permission.microphone.status;
    if (status.isGranted) return true;
    final res = await Permission.microphone.request();
    return res.isGranted;
  }

  Future<bool> startListening({
    required void Function(String text, bool isFinal) onResult,
    void Function(String error)? onError,
  }) async {
    final granted = await ensureMicPermission();
    if (!granted) {
      onError?.call('Microphone permission denied.');
      return false;
    }

    if (!_sttInitialized) {
      _sttInitialized = await _stt.initialize(
        onError: (err) => onError?.call(err.errorMsg),
      );
    }

    if (!_sttInitialized) {
      onError?.call('Speech recognition unavailable on this device.');
      return false;
    }

    await _stt.listen(
      onResult: (res) {
        onResult(res.recognizedWords, res.finalResult);
      },
      listenOptions: SpeechListenOptions(
        partialResults: true,
        cancelOnError: true,
      ),
    );
    return true;
  }

  Future<void> stopListening() async {
    if (_stt.isListening) {
      await _stt.stop();
    }
  }

  Future<void> _initTts() async {
    if (_ttsInitialized) return;
    await _tts.setLanguage('en-US');
    await _tts.setSpeechRate(0.5);
    await _tts.setPitch(1.04);
    await _tts.setVolume(1.0);
    _ttsInitialized = true;
  }

  Future<void> speak(
    String text, {
    void Function()? onStart,
    void Function()? onComplete,
  }) async {
    if (text.trim().isEmpty) {
      onComplete?.call();
      return;
    }
    await _initTts();
    _tts.setStartHandler(() {
      onStart?.call();
    });
    _tts.setCompletionHandler(() {
      onComplete?.call();
    });
    _tts.setCancelHandler(() {
      onComplete?.call();
    });
    _tts.setErrorHandler((_) {
      onComplete?.call();
    });

    await _tts.stop();
    onStart?.call();
    await _tts.speak(text);
  }

  Future<void> stopSpeaking() async {
    await _tts.stop();
  }
}
