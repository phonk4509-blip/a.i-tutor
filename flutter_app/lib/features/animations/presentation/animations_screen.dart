import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/models/chat_message.dart';
import '../../../../core/theme/app_theme.dart';
import '../../chat/providers/chat_provider.dart';
import 'fullscreen_animation_screen.dart';

class AnimationsScreen extends ConsumerStatefulWidget {
  const AnimationsScreen({super.key});

  @override
  ConsumerState<AnimationsScreen> createState() => _AnimationsScreenState();
}

class _AnimationsScreenState extends ConsumerState<AnimationsScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;
  final _codeController = TextEditingController();
  final _titleController = TextEditingController();
  final _promptController = TextEditingController();
  bool _isGenerating = false;

  final List<Map<String, String>> _presets = [
    {
      'title': 'How the Internet Works',
      'desc': 'Client dispatch, DNS lookup, TLS handshake, API server & DB query',
      'idea': 'how does the internet work',
      'icon': '🌐',
    },
    {
      'title': 'How Loops Work in Code',
      'desc': 'Line-by-line execution, register counter, condition evaluation',
      'idea': 'create an animation how loop works',
      'icon': '🔁',
    },
    {
      'title': 'How Databases Work',
      'desc': '4-stage engine: INSERT, SELECT scan, B-tree INDEX, and JOIN',
      'idea': 'how does a database work',
      'icon': '🗄️',
    },
    {
      'title': 'How Arrays Work in Memory',
      'desc': 'RAM contiguous allocation, O(1) pointer arithmetic, insertion shift',
      'idea': 'how arrays work in memory',
      'icon': '🧠',
    },
    {
      'title': 'Train Moving Along Tracks',
      'desc': 'Physical locomotive with rotating wheels, side-rods, and puffing steam',
      'idea': 'Train Moving Along Tracks',
      'icon': '🚂',
    },
    {
      'title': 'Cartoon Cat Chasing Laser',
      'desc': 'Playful ginger cat with stalking gaze, dilated eyes, and paw swipes',
      'idea': 'animate a cartoon cat chasing a red laser',
      'icon': '🐱',
    },
    {
      'title': 'Binary Search Algorithm',
      'desc': 'Step-by-step low/high pointer narrowing with comparison highlight',
      'idea': 'binary search algorithm',
      'icon': '🔍',
    },
    {
      'title': 'Matrix Green Code Rain',
      'desc': 'Classic cyberpunk falling characters with audio drone',
      'idea': 'matrix code rain',
      'icon': '💻',
    },
  ];

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    _codeController.text = '''function binarySearch(arr, target) {
  let low = 0;
  let high = arr.length - 1;
  while (low <= high) {
    let mid = Math.floor((low + high) / 2);
    if (arr[mid] === target) return mid;
    if (arr[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return -1;
}''';
  }

  @override
  void dispose() {
    _tabController.dispose();
    _codeController.dispose();
    _titleController.dispose();
    _promptController.dispose();
    super.dispose();
  }

  Future<void> _generateFromIdea(String idea, String title) async {
    setState(() => _isGenerating = true);
    final api = ref.read(apiServiceProvider);
    final anim = await api.generateAnimation(idea: idea, title: title);
    setState(() => _isGenerating = false);

    if (anim != null && anim.url != null && mounted) {
      Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => FullscreenAnimationScreen(url: anim.url!, title: anim.name),
        ),
      );
    } else if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Failed to generate animation. Please check backend connection.')),
      );
    }
  }

  Future<void> _generateFromCode() async {
    final code = _codeController.text.trim();
    if (code.isEmpty) return;
    setState(() => _isGenerating = true);

    final api = ref.read(apiServiceProvider);
    final title = _titleController.text.trim().isNotEmpty
        ? _titleController.text.trim()
        : 'Code Execution Visualizer';

    final anim = await api.generateAnimation(code: code, title: title);
    setState(() => _isGenerating = false);

    if (anim != null && anim.url != null && mounted) {
      Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => FullscreenAnimationScreen(url: anim.url!, title: anim.name),
        ),
      );
    } else if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Failed to compile code animation.')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Animation Studio'),
        bottom: TabBar(
          controller: _tabController,
          indicatorColor: AppTheme.primary,
          labelColor: AppTheme.primary,
          unselectedLabelColor: AppTheme.textMuted,
          tabs: const [
            Tab(icon: Icon(Icons.auto_stories_rounded, size: 18), text: 'Catalog Presets'),
            Tab(icon: Icon(Icons.code_rounded, size: 18), text: 'Code to Animation'),
          ],
        ),
      ),
      body: _isGenerating
          ? const Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  CircularProgressIndicator(color: AppTheme.primary),
                  SizedBox(height: 16),
                  Text('Composing 60fps Canvas Simulation...',
                      style: TextStyle(color: AppTheme.textSecondary)),
                ],
              ),
            )
          : TabBarView(
              controller: _tabController,
              children: [
                // Tab 1: Catalog Presets
                ListView.builder(
                  padding: const EdgeInsets.all(16),
                  itemCount: _presets.length,
                  itemBuilder: (context, i) {
                    final item = _presets[i];
                    return Card(
                      margin: const EdgeInsets.only(bottom: 12),
                      child: ListTile(
                        leading: Text(item['icon']!, style: const TextStyle(fontSize: 26)),
                        title: Text(
                          item['title']!,
                          style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
                        ),
                        subtitle: Text(
                          item['desc']!,
                          style: const TextStyle(fontSize: 11, color: AppTheme.textMuted),
                        ),
                        trailing: const Icon(Icons.play_circle_fill_rounded,
                            color: AppTheme.primary, size: 28),
                        onTap: () => _generateFromIdea(item['idea']!, item['title']!),
                      ),
                    );
                  },
                ),

                // Tab 2: Code to Animation
                SingleChildScrollView(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Text(
                        'Visual Code Execution Stepper',
                        style: TextStyle(
                            fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.textPrimary),
                      ),
                      const SizedBox(height: 4),
                      const Text(
                        'Paste your algorithm or function to generate an interactive step-by-step canvas execution player.',
                        style: TextStyle(fontSize: 12, color: AppTheme.textSecondary),
                      ),
                      const SizedBox(height: 16),
                      TextField(
                        controller: _titleController,
                        decoration: const InputDecoration(
                          labelText: 'Animation Title (optional)',
                          hintText: 'e.g. Quicksort Partition Step',
                        ),
                      ),
                      const SizedBox(height: 12),
                      TextField(
                        controller: _codeController,
                        maxLines: 12,
                        style: const TextStyle(fontFamily: 'monospace', fontSize: 12.5),
                        decoration: const InputDecoration(
                          labelText: 'Source Code',
                          alignLabelWithHint: true,
                        ),
                      ),
                      const SizedBox(height: 16),
                      ElevatedButton.icon(
                        icon: const Icon(Icons.play_arrow_rounded),
                        label: const Text('Generate Code Animation'),
                        onPressed: _generateFromCode,
                      ),
                    ],
                  ),
                ),
              ],
            ),
    );
  }
}

