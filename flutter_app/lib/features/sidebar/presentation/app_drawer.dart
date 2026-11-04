import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/theme/app_theme.dart';
import '../../animations/presentation/animations_screen.dart';
import '../../chat/presentation/widgets/model_picker_sheet.dart';
import '../../chat/providers/chat_provider.dart';
import '../../settings/presentation/settings_screen.dart';

class AppDrawer extends ConsumerWidget {
  const AppDrawer({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final currentModel = ref.watch(selectedModelProvider);

    return Drawer(
      backgroundColor: AppTheme.surface,
      child: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Drawer Header
            Padding(
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  Container(
                    width: 36,
                    height: 36,
                    decoration: BoxDecoration(
                      color: AppTheme.textPrimary,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    alignment: Alignment.center,
                    child: const Text(
                      'A',
                      style: TextStyle(
                        color: AppTheme.background,
                        fontWeight: FontWeight.bold,
                        fontSize: 20,
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  const Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Universal Assistant',
                        style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                      ),
                      Text(
                        'AI & Animation Studio',
                        style: TextStyle(fontSize: 11, color: AppTheme.textMuted),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const Divider(color: AppTheme.surfaceVariant, height: 1),

            // New Chat Action
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              child: OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  foregroundColor: AppTheme.textPrimary,
                  side: const BorderSide(color: AppTheme.border),
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
                icon: const Icon(Icons.add_rounded, size: 18),
                label: const Text('New Chat'),
                onPressed: () {
                  ref.read(chatProvider.notifier).clearChat();
                  Navigator.pop(context);
                },
              ),
            ),

            const SizedBox(height: 8),

            // Navigation Items
            ListTile(
              leading: const Icon(Icons.chat_bubble_outline_rounded, color: AppTheme.primary, size: 20),
              title: const Text('Chat', style: TextStyle(fontSize: 14)),
              onTap: () => Navigator.pop(context),
            ),
            ListTile(
              leading: const Icon(Icons.motion_photos_auto_rounded, color: AppTheme.secondary, size: 20),
              title: const Text('Animation Studio', style: TextStyle(fontSize: 14)),
              onTap: () {
                Navigator.pop(context);
                Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => const AnimationsScreen()),
                );
              },
            ),
            ListTile(
              leading: const Icon(Icons.hub_outlined, color: AppTheme.accent, size: 20),
              title: const Text('Select Model', style: TextStyle(fontSize: 14)),
              subtitle: Text(
                currentModel,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 11, color: AppTheme.textMuted),
              ),
              onTap: () {
                Navigator.pop(context);
                showModalBottomSheet(
                  context: context,
                  backgroundColor: Colors.transparent,
                  isScrollControlled: true,
                  builder: (_) => const ModelPickerSheet(),
                );
              },
            ),
            ListTile(
              leading: const Icon(Icons.settings_outlined, color: AppTheme.textSecondary, size: 20),
              title: const Text('Settings & Backend', style: TextStyle(fontSize: 14)),
              onTap: () {
                Navigator.pop(context);
                Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => const SettingsScreen()),
                );
              },
            ),

            const Spacer(),
            const Divider(color: AppTheme.surfaceVariant, height: 1),

            // Clear history footer
            ListTile(
              leading: const Icon(Icons.delete_outline_rounded, color: AppTheme.error, size: 20),
              title: const Text(
                'Clear Conversation',
                style: TextStyle(fontSize: 13, color: AppTheme.error),
              ),
              onTap: () {
                ref.read(chatProvider.notifier).clearChat();
                Navigator.pop(context);
              },
            ),
          ],
        ),
      ),
    );
  }
}

