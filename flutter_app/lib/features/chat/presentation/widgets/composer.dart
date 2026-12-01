import 'package:flutter/material.dart';
import '../../../../core/constants/api_constants.dart';
import '../../../../core/services/voice_service.dart';
import '../../../../core/theme/app_theme.dart';

class Composer extends StatefulWidget {
  final Function(String) onSend;
  final VoidCallback onOpenStudio;
  final bool isGenerating;

  const Composer({
    super.key,
    required this.onSend,
    required this.onOpenStudio,
    this.isGenerating = false,
  });

  @override
  State<Composer> createState() => _ComposerState();
}

class _ComposerState extends State<Composer> {
  final _controller = TextEditingController();
  final _voice = VoiceService();
  bool _hasText = false;
  bool _isListening = false;

  @override
  void initState() {
    super.initState();
    _controller.addListener(() {
      final has = _controller.text.trim().isNotEmpty;
      if (has != _hasText) setState(() => _hasText = has);
    });
  }

  @override
  void dispose() {
    _voice.stopListening();
    _controller.dispose();
    super.dispose();
  }

  Future<void> _toggleMic() async {
    if (_isListening) {
      await _voice.stopListening();
      if (mounted) setState(() => _isListening = false);
      return;
    }
    final started = await _voice.startListening(
      onResult: (words, isFinal) {
        if (!mounted) return;
        _controller.text = words;
        _controller.selection = TextSelection.collapsed(offset: words.length);
        if (isFinal) {
          setState(() => _isListening = false);
        }
      },
      onError: (_) {
        if (mounted) setState(() => _isListening = false);
      },
    );
    if (started && mounted) {
      setState(() => _isListening = true);
    }
  }

  void _submit() {
    final text = _controller.text.trim();
    if (text.isEmpty || widget.isGenerating) return;
    widget.onSend(text);
    _controller.clear();
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(14, 6, 14, 14),
      decoration: const BoxDecoration(
        color: AppTheme.background,
        border: Border(top: BorderSide(color: AppTheme.border, width: 0.5)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Quick suggestion chips matching web UI
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.only(bottom: 8),
            child: Row(
              children: ApiConstants.quickPromptSuggestions.map((prompt) {
                return Padding(
                  padding: const EdgeInsets.only(right: 6),
                  child: InkWell(
                    onTap: () {
                      _controller.text = prompt;
                      _submit();
                    },
                    borderRadius: BorderRadius.circular(20),
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                      decoration: BoxDecoration(
                        color: AppTheme.surfaceVariant,
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: AppTheme.border, width: 0.8),
                      ),
                      child: Text(
                        prompt,
                        style: const TextStyle(fontSize: 11.5, color: AppTheme.textSecondary),
                      ),
                    ),
                  ),
                );
              }).toList(),
            ),
          ),

          // Composer Input Capsule Bar
          Container(
            decoration: BoxDecoration(
              color: AppTheme.surfaceVariant,
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: AppTheme.border),
            ),
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                IconButton(
                  icon: const Icon(Icons.attach_file_rounded, size: 20, color: AppTheme.textMuted),
                  tooltip: 'Animation Presets',
                  padding: EdgeInsets.zero,
                  constraints: const BoxConstraints(),
                  onPressed: widget.onOpenStudio,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: TextField(
                    controller: _controller,
                    minLines: 1,
                    maxLines: 4,
                    textInputAction: TextInputAction.send,
                    onSubmitted: (_) => _submit(),
                    style: const TextStyle(color: AppTheme.textPrimary, fontSize: 14),
                    decoration: const InputDecoration(
                      hintText: 'Message the assistant...',
                      hintStyle: TextStyle(color: AppTheme.textMuted, fontSize: 13.5),
                      fillColor: Colors.transparent,
                      filled: false,
                      border: InputBorder.none,
                      enabledBorder: InputBorder.none,
                      focusedBorder: InputBorder.none,
                      contentPadding: EdgeInsets.symmetric(vertical: 8),
                    ),
                  ),
                ),
                const SizedBox(width: 6),
                IconButton(
                  icon: Icon(
                    _isListening ? Icons.mic_off_rounded : Icons.mic_rounded,
                    size: 20,
                    color: _isListening ? Colors.redAccent : AppTheme.primary,
                  ),
                  tooltip: _isListening ? 'Stop Mic' : 'Ask by Voice',
                  padding: EdgeInsets.zero,
                  constraints: const BoxConstraints(),
                  onPressed: _toggleMic,
                ),
                const SizedBox(width: 6),
                IconButton.filled(
                  constraints: const BoxConstraints(),
                  style: IconButton.styleFrom(
                    backgroundColor: _hasText && !widget.isGenerating
                        ? AppTheme.primary
                        : AppTheme.border,
                    foregroundColor: const Color(0xFF09090B),
                    padding: const EdgeInsets.all(8),
                  ),
                  icon: widget.isGenerating
                      ? const SizedBox(
                          width: 16,
                          height: 16,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: AppTheme.textSecondary,
                          ),
                        )
                      : const Icon(Icons.arrow_upward_rounded, size: 18),
                  onPressed: _hasText && !widget.isGenerating ? _submit : null,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
