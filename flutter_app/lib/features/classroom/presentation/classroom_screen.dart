import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:webview_flutter/webview_flutter.dart';
import '../../../core/services/classroom_engine.dart';
import '../../../core/services/local_db_service.dart';
import '../../../core/services/voice_service.dart';
import '../../../core/theme/app_theme.dart';
import '../../chat/providers/chat_provider.dart';

class ClassroomScreen extends ConsumerStatefulWidget {
  const ClassroomScreen({super.key});

  @override
  ConsumerState<ClassroomScreen> createState() => _ClassroomScreenState();
}

class _ClassroomScreenState extends ConsumerState<ClassroomScreen> {
  late final WebViewController _webController;
  final VoiceService _voice = VoiceService();
  final TextEditingController _textController = TextEditingController();

  LessonPlan? _lesson;
  int _beatIndex = 0;
  bool _isPlaying = false;
  bool _isLoading = false;
  bool _isListening = false;
  bool _muted = false;
  bool _boardReady = false;
  final List<Map<String, String>> _history = [];

  @override
  void initState() {
    super.initState();
    _webController = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(AppTheme.background)
      ..addJavaScriptChannel(
        'TutorBridge',
        onMessageReceived: (msg) {
          _handleBridgeMessage(msg.message);
        },
      )
      ..setNavigationDelegate(
        NavigationDelegate(
          onPageFinished: (_) {
            if (mounted) setState(() => _boardReady = true);
          },
        ),
      )
      ..loadHtmlString(ClassroomEngine.classroomHtml);
  }

  @override
  void dispose() {
    _voice.stopSpeaking();
    _voice.stopListening();
    _textController.dispose();
    super.dispose();
  }

  void _runJs(String script) {
    if (!_boardReady) return;
    _webController.runJavaScript(script);
  }

  void _handleBridgeMessage(String raw) {
    try {
      final data = jsonDecode(raw) as Map<String, dynamic>;
      final type = data['type']?.toString();
      final payload = data['payload'] as Map<String, dynamic>? ?? {};

      if (type == 'board_tap') {
        final label = payload['label']?.toString() ?? 'this part';
        final content = payload['content']?.toString() ?? '';
        _askTeacher(
          'Explain "$label" on the board in simple terms.',
          mode: 'tap_explain',
          boardContext: content,
        );
      } else if (type == 'quiz_answer') {
        final ok = payload['correct'] == true;
        if (_lesson != null) {
          LocalDbService.recordMasterySignal(
            topic: _lesson!.topic,
            signal: ok ? 'quiz_correct' : 'quiz_incorrect',
          );
        }
      }
    } catch (_) {}
  }

  Future<void> _playCurrentBeat() async {
    if (_lesson == null || _beatIndex >= _lesson!.beats.length) return;
    final beat = _lesson!.beats[_beatIndex];
    final beatJson = jsonEncode(beat.toJson());
    _runJs('window.ClassroomEngine.applyBeat($beatJson);');

    if (!_isPlaying) {
      await _voice.stopSpeaking();
      _runJs('window.ClassroomEngine.setSpeaking(false);');
      return;
    }

    if (_muted || beat.speak.trim().isEmpty) {
      _runJs('window.ClassroomEngine.setSpeaking(true);');
      await Future.delayed(const Duration(milliseconds: 2200));
      if (!mounted || !_isPlaying) return;
      _runJs('window.ClassroomEngine.setSpeaking(false);');
      _advanceBeat();
      return;
    }

    await _voice.speak(
      beat.speak,
      onStart: () {
        if (mounted) _runJs('window.ClassroomEngine.setSpeaking(true);');
      },
      onComplete: () {
        if (!mounted) return;
        _runJs('window.ClassroomEngine.setSpeaking(false);');
        if (_isPlaying) {
          _advanceBeat();
        }
      },
    );
  }

  void _advanceBeat() {
    if (_lesson == null) return;
    if (_beatIndex < _lesson!.beats.length - 1) {
      setState(() => _beatIndex += 1);
      _playCurrentBeat();
    } else {
      setState(() => _isPlaying = false);
      LocalDbService.recordMasterySignal(
        topic: _lesson!.topic,
        signal: 'lesson_completed',
        styleUsed: _lesson!.styleUsed,
      );
    }
  }

  Future<void> _askTeacher(
    String question, {
    String mode = 'teach',
    String? boardContext,
  }) async {
    final trimmed = question.trim();
    if (trimmed.isEmpty || _isLoading) return;

    await _voice.stopSpeaking();
    _runJs('window.ClassroomEngine.setSpeaking(false);');
    _runJs('window.ClassroomEngine.setEmotion("thinking");');

    if (_lesson != null) {
      if (mode == 'simpler') {
        LocalDbService.recordMasterySignal(
            topic: _lesson!.topic, signal: 'simpler_requested');
      } else if (mode == 'example') {
        LocalDbService.recordMasterySignal(
            topic: _lesson!.topic, signal: 'example_requested');
      } else if (mode == 'tap_explain') {
        LocalDbService.recordMasterySignal(
            topic: _lesson!.topic, signal: 'tap_question');
      }
    }

    setState(() {
      _isPlaying = false;
      _isLoading = true;
    });

    try {
      final modelId = ref.read(selectedModelProvider);
      final plan = await ClassroomEngine.generateLessonPlan(
        question: trimmed,
        modelId: modelId,
        mode: mode,
        boardContext: boardContext,
        history: _history.length > 6
            ? _history.sublist(_history.length - 6)
            : _history,
      );

      if (!mounted) return;
      _runJs('window.ClassroomEngine.resetBoard();');
      setState(() {
        _lesson = plan;
        _beatIndex = 0;
        _isPlaying = true;
        _textController.clear();
        _history.add({'role': 'user', 'content': trimmed});
        _history.add({
          'role': 'assistant',
          'content': plan.beats.map((b) => b.speak).join(' '),
        });
      });
      await _playCurrentBeat();
    } catch (e) {
      if (!mounted) return;
      _runJs('window.ClassroomEngine.setEmotion("encouraging");');
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Classroom error: $e')),
      );
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _toggleMic() async {
    if (_isListening) {
      await _voice.stopListening();
      setState(() => _isListening = false);
      _runJs('window.ClassroomEngine.setListening(false);');
      final text = _textController.text.trim();
      if (text.isNotEmpty) {
        _askTeacher(text);
      }
      return;
    }

    // Raise hand: interrupt teacher speech immediately
    await _voice.stopSpeaking();
    setState(() => _isPlaying = false);
    _runJs('window.ClassroomEngine.setSpeaking(false);');

    final started = await _voice.startListening(
      onResult: (words, isFinal) {
        if (!mounted) return;
        setState(() => _textController.text = words);
        if (isFinal && words.trim().isNotEmpty) {
          setState(() => _isListening = false);
          _runJs('window.ClassroomEngine.setListening(false);');
          _askTeacher(words);
        }
      },
      onError: (err) {
        if (!mounted) return;
        setState(() => _isListening = false);
        _runJs('window.ClassroomEngine.setListening(false);');
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(err)),
        );
      },
    );

    if (started && mounted) {
      setState(() => _isListening = true);
      _runJs('window.ClassroomEngine.setListening(true);');
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.background,
      appBar: AppBar(
        backgroundColor: AppTheme.surface,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              _lesson?.topic ?? 'Live 3D Classroom',
              style: const TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w600,
                color: AppTheme.textPrimary,
              ),
              overflow: TextOverflow.ellipsis,
            ),
            if (_lesson != null)
              Text(
                'Step ${_beatIndex + 1} of ${_lesson!.beats.length}',
                style: const TextStyle(fontSize: 11, color: AppTheme.textSecondary),
              ),
          ],
        ),
        actions: [
          if (_lesson != null) ...[
            IconButton(
              icon: const Icon(Icons.skip_previous_rounded),
              onPressed: _beatIndex > 0
                  ? () {
                      _voice.stopSpeaking();
                      setState(() {
                        _beatIndex -= 1;
                        _isPlaying = true;
                      });
                      _playCurrentBeat();
                    }
                  : null,
            ),
            IconButton(
              icon: Icon(_isPlaying ? Icons.pause_rounded : Icons.play_arrow_rounded),
              onPressed: () {
                setState(() => _isPlaying = !_isPlaying);
                _playCurrentBeat();
              },
            ),
            IconButton(
              icon: const Icon(Icons.skip_next_rounded),
              onPressed: _beatIndex < _lesson!.beats.length - 1
                  ? () {
                      _voice.stopSpeaking();
                      setState(() {
                        _beatIndex += 1;
                        _isPlaying = true;
                      });
                      _playCurrentBeat();
                    }
                  : null,
            ),
          ],
          IconButton(
            icon: Icon(
              _muted ? Icons.volume_off_rounded : Icons.volume_up_rounded,
              color: _muted ? AppTheme.textMuted : AppTheme.primary,
            ),
            onPressed: () {
              if (!_muted) _voice.stopSpeaking();
              setState(() => _muted = !_muted);
            },
          ),
        ],
      ),
      body: Column(
        children: [
          Expanded(
            child: WebViewWidget(controller: _webController),
          ),
          Container(
            padding: const EdgeInsets.fromLTRB(10, 8, 10, 12),
            decoration: const BoxDecoration(
              color: AppTheme.surface,
              border: Border(top: BorderSide(color: AppTheme.border)),
            ),
            child: SafeArea(
              top: false,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: [
                        _QuickChip(
                          label: 'Explain Simpler',
                          icon: Icons.auto_awesome_rounded,
                          onTap: _lesson != null && !_isLoading
                              ? () => _askTeacher(
                                    'Explain "${_lesson!.topic}" even simpler with an analogy.',
                                    mode: 'simpler',
                                  )
                              : null,
                        ),
                        _QuickChip(
                          label: 'Give Example',
                          icon: Icons.lightbulb_outline_rounded,
                          onTap: _lesson != null && !_isLoading
                              ? () => _askTeacher(
                                    'Show a concrete example of "${_lesson!.topic}" with real numbers.',
                                    mode: 'example',
                                  )
                              : null,
                        ),
                        _QuickChip(
                          label: 'Quiz Me',
                          icon: Icons.quiz_outlined,
                          onTap: _lesson != null && !_isLoading
                              ? () => _askTeacher(
                                    'Quiz me on "${_lesson!.topic}".',
                                    mode: 'quiz',
                                  )
                              : null,
                        ),
                        if (_lesson == null)
                          _QuickChip(
                            label: 'Try: Binary Search',
                            icon: Icons.play_circle_outline_rounded,
                            onTap: !_isLoading
                                ? () => _askTeacher('How does binary search work?')
                                : null,
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      FilledButton.icon(
                        onPressed: _toggleMic,
                        style: FilledButton.styleFrom(
                          backgroundColor:
                              _isListening ? Colors.redAccent : AppTheme.primary,
                          foregroundColor: const Color(0xFF09090B),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 10,
                          ),
                        ),
                        icon: Icon(
                          _isListening ? Icons.mic_off_rounded : Icons.mic_rounded,
                          size: 18,
                        ),
                        label: Text(
                          _isListening ? 'Listening' : 'Raise Hand',
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: TextField(
                          controller: _textController,
                          enabled: !_isLoading,
                          style: const TextStyle(
                            color: AppTheme.textPrimary,
                            fontSize: 13.5,
                          ),
                          onSubmitted: (val) => _askTeacher(val),
                          decoration: InputDecoration(
                            hintText: _isLoading
                                ? 'Teacher is preparing board...'
                                : 'Ask a question...',
                            hintStyle: const TextStyle(
                              color: AppTheme.textMuted,
                              fontSize: 13,
                            ),
                            isDense: true,
                            contentPadding: const EdgeInsets.symmetric(
                              horizontal: 12,
                              vertical: 10,
                            ),
                            filled: true,
                            fillColor: AppTheme.background,
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(20),
                              borderSide: const BorderSide(color: AppTheme.border),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 6),
                      IconButton.filled(
                        onPressed: _isLoading
                            ? null
                            : () => _askTeacher(_textController.text),
                        style: IconButton.styleFrom(
                          backgroundColor: AppTheme.textPrimary,
                          foregroundColor: AppTheme.background,
                        ),
                        icon: _isLoading
                            ? const SizedBox(
                                width: 16,
                                height: 16,
                                child: CircularProgressIndicator(strokeWidth: 2),
                              )
                            : const Icon(Icons.send_rounded, size: 18),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _QuickChip extends StatelessWidget {
  final String label;
  final IconData icon;
  final VoidCallback? onTap;

  const _QuickChip({
    required this.label,
    required this.icon,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(right: 6),
      child: ActionChip(
        avatar: Icon(icon, size: 14, color: AppTheme.primary),
        label: Text(
          label,
          style: TextStyle(
            fontSize: 11.5,
            color: onTap != null ? AppTheme.textPrimary : AppTheme.textMuted,
          ),
        ),
        backgroundColor: AppTheme.surfaceVariant,
        side: const BorderSide(color: AppTheme.border),
        onPressed: onTap,
      ),
    );
  }
}
