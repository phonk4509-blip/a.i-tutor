import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/theme/app_theme.dart';
import '../../animations/presentation/animations_screen.dart';
import '../../classroom/presentation/classroom_screen.dart';
import '../../sidebar/presentation/app_drawer.dart';
import '../providers/chat_provider.dart';
import 'widgets/composer.dart';
import 'widgets/message_bubble.dart';
import 'widgets/model_picker_sheet.dart';

class ChatScreen extends ConsumerStatefulWidget {
  const ChatScreen({super.key});

  @override
  ConsumerState<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends ConsumerState<ChatScreen> {
  final _scrollController = ScrollController();

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 250),
          curve: Curves.easeOut,
        );
      }
    });
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final chatState = ref.watch(chatProvider);
    final selectedModel = ref.watch(selectedModelProvider);

    ref.listen(chatProvider, (_, __) => _scrollToBottom());

    // Clean model display name (e.g. "nemotron-3.5-super-vl-120b-a12b")
    final displayName = selectedModel.contains('/')
        ? selectedModel.split('/').last
        : (selectedModel.contains(':') ? selectedModel.split(':').last : selectedModel);

    return Scaffold(
      backgroundColor: AppTheme.background,
      drawer: const AppDrawer(),
      appBar: AppBar(
        backgroundColor: AppTheme.surface,
        elevation: 0,
        titleSpacing: 0,
        title: InkWell(
          onTap: () {
            showModalBottomSheet(
              context: context,
              backgroundColor: Colors.transparent,
              isScrollControlled: true,
              builder: (_) => const ModelPickerSheet(),
            );
          },
          borderRadius: BorderRadius.circular(8),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
            decoration: BoxDecoration(
              color: AppTheme.surfaceVariant,
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: AppTheme.border, width: 0.8),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.hub_outlined, size: 14, color: AppTheme.primary),
                const SizedBox(width: 6),
                ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 180),
                  child: Text(
                    displayName,
                    style: const TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w600,
                      color: AppTheme.textPrimary,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                const SizedBox(width: 4),
                const Icon(Icons.keyboard_arrow_down_rounded, size: 16, color: AppTheme.textSecondary),
              ],
            ),
          ),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.school_rounded, size: 21, color: AppTheme.primary),
            tooltip: 'Live 3D Classroom',
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => const ClassroomScreen()),
              );
            },
          ),
          IconButton(
            icon: const Icon(Icons.motion_photos_auto_rounded, size: 20, color: AppTheme.secondary),
            tooltip: 'Animation Studio',
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => const AnimationsScreen()),
              );
            },
          ),
          IconButton(
            icon: const Icon(Icons.edit_note_rounded, size: 22, color: AppTheme.textSecondary),
            tooltip: 'New Chat',
            onPressed: () => ref.read(chatProvider.notifier).clearChat(),
          ),
          const SizedBox(width: 8),
          // "A" Avatar circle matching web top-right profile
          Container(
            width: 28,
            height: 28,
            margin: const EdgeInsets.only(right: 14),
            decoration: BoxDecoration(
              color: AppTheme.surfaceVariant,
              shape: BoxShape.circle,
              border: Border.all(color: AppTheme.border),
            ),
            alignment: Alignment.center,
            child: const Text(
              'A',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.bold,
                color: AppTheme.textPrimary,
              ),
            ),
          ),
        ],
      ),
      body: Column(
        children: [
          Expanded(
            child: chatState.messages.isEmpty
                ? Center(
                    child: Padding(
                      padding: const EdgeInsets.all(28),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Container(
                            width: 54,
                            height: 54,
                            decoration: BoxDecoration(
                              color: AppTheme.surfaceVariant,
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(color: AppTheme.border),
                            ),
                            child: const Icon(
                              Icons.auto_awesome_rounded,
                              size: 26,
                              color: AppTheme.primary,
                            ),
                          ),
                          const SizedBox(height: 16),
                          const Text(
                            'Universal Assistant',
                            style: TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.bold,
                              color: AppTheme.textPrimary,
                            ),
                          ),
                          const SizedBox(height: 6),
                          const Text(
                            'AI & Animation Studio · 60fps Visualizer',
                            style: TextStyle(
                              fontSize: 12.5,
                              color: AppTheme.textSecondary,
                            ),
                          ),
                          const SizedBox(height: 18),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                            decoration: BoxDecoration(
                              color: AppTheme.surfaceVariant.withOpacity(0.5),
                              borderRadius: BorderRadius.circular(20),
                              border: Border.all(color: AppTheme.border),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(Icons.check_circle_rounded, size: 13, color: AppTheme.accent),
                                const SizedBox(width: 6),
                                Text(
                                  'NVIDIA NIM Connected: $displayName',
                                  style: const TextStyle(
                                    fontSize: 11,
                                    color: AppTheme.textSecondary,
                                    fontFamily: 'monospace',
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  )
                : ListView.builder(
                    controller: _scrollController,
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    itemCount: chatState.messages.length,
                    itemBuilder: (context, i) {
                      return MessageBubble(message: chatState.messages[i]);
                    },
                  ),
          ),
          Composer(
            onSend: (text) => ref.read(chatProvider.notifier).sendMessage(text),
            onOpenStudio: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => const AnimationsScreen()),
              );
            },
            isGenerating: chatState.isGenerating,
          ),
        ],
      ),
    );
  }
}
