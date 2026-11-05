import 'package:flutter/material.dart';
import '../../../../core/constants/api_constants.dart';
import '../../../../core/services/storage_service.dart';
import '../../../../core/theme/app_theme.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  final _nvidiaKeyController = TextEditingController();
  final _openrouterKeyController = TextEditingController();
  final _urlController = TextEditingController();

  bool _isDirectApi = true;
  bool _saved = false;

  @override
  void initState() {
    super.initState();
    _loadSettings();
  }

  Future<void> _loadSettings() async {
    final nKey = await StorageService.getNvidiaApiKey();
    final oKey = await StorageService.getOpenRouterApiKey();
    final url = await StorageService.getBaseUrl();
    final direct = await StorageService.isDirectApiMode();

    if (mounted) {
      setState(() {
        _nvidiaKeyController.text = nKey;
        _openrouterKeyController.text = oKey;
        _urlController.text = url;
        _isDirectApi = direct;
      });
    }
  }

  Future<void> _saveAll() async {
    await StorageService.setNvidiaApiKey(_nvidiaKeyController.text.trim());
    await StorageService.setOpenRouterApiKey(_openrouterKeyController.text.trim());
    await StorageService.setBaseUrl(_urlController.text.trim());
    await StorageService.setDirectApiMode(_isDirectApi);

    if (mounted) {
      setState(() => _saved = true);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Settings saved successfully!'),
          backgroundColor: AppTheme.accent,
          duration: Duration(seconds: 2),
        ),
      );
      Future.delayed(const Duration(seconds: 2), () {
        if (mounted) setState(() => _saved = false);
      });
    }
  }

  @override
  void dispose() {
    _nvidiaKeyController.dispose();
    _openrouterKeyController.dispose();
    _urlController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.background,
      appBar: AppBar(
        title: const Text('Settings & API Providers'),
        actions: [
          TextButton(
            onPressed: _saveAll,
            child: Text(
              _saved ? 'Saved!' : 'Save',
              style: const TextStyle(fontWeight: FontWeight.bold, color: AppTheme.primary),
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // API Keys Section
          Card(
            color: AppTheme.surface,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(
                    children: [
                      Icon(Icons.vpn_key_rounded, size: 18, color: AppTheme.primary),
                      SizedBox(width: 8),
                      Text(
                        'Cloud Provider API Keys',
                        style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  const Text(
                    'Models are only shown for providers where an API key is provided.',
                    style: TextStyle(fontSize: 12, color: AppTheme.textSecondary),
                  ),
                  const SizedBox(height: 16),

                  // NVIDIA NIM Key
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'NVIDIA NIM API Key',
                        style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppTheme.accent.withOpacity(0.15),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: const Text(
                          '85 Active Models',
                          style: TextStyle(fontSize: 10, color: AppTheme.accent, fontWeight: FontWeight.bold),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  TextField(
                    controller: _nvidiaKeyController,
                    obscureText: true,
                    style: const TextStyle(fontSize: 13, fontFamily: 'monospace'),
                    decoration: const InputDecoration(
                      hintText: 'nvapi-...',
                      prefixIcon: Icon(Icons.bolt_rounded, size: 18, color: AppTheme.primary),
                    ),
                  ),

                  const SizedBox(height: 16),

                  // OpenRouter Key
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'OpenRouter API Key (Optional)',
                        style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppTheme.surfaceVariant,
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Text(
                          _openrouterKeyController.text.isNotEmpty ? 'Active' : 'Optional',
                          style: TextStyle(
                            fontSize: 10,
                            color: _openrouterKeyController.text.isNotEmpty ? AppTheme.primary : AppTheme.textMuted,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  TextField(
                    controller: _openrouterKeyController,
                    obscureText: true,
                    style: const TextStyle(fontSize: 13, fontFamily: 'monospace'),
                    decoration: const InputDecoration(
                      hintText: 'sk-or-v1-...',
                      prefixIcon: Icon(Icons.hub_rounded, size: 18, color: AppTheme.secondary),
                    ),
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 16),

          // Inference Mode Section
          Card(
            color: AppTheme.surface,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(
                    children: [
                      Icon(Icons.cell_tower_rounded, size: 18, color: AppTheme.accent),
                      SizedBox(width: 8),
                      Text(
                        'Connection Mode',
                        style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Direct Mobile Inference (Recommended)', style: TextStyle(fontSize: 14)),
                    subtitle: const Text(
                      'Calls NVIDIA NIM directly from your phone over HTTPS. Works anywhere on mobile data / Wi-Fi with zero setup.',
                      style: TextStyle(fontSize: 12, color: AppTheme.textSecondary),
                    ),
                    value: _isDirectApi,
                    activeColor: AppTheme.primary,
                    onChanged: (val) => setState(() => _isDirectApi = val),
                  ),
                  if (!_isDirectApi) ...[
                    const Divider(height: 24),
                    const Text(
                      'Local PC Backend URL',
                      style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                    ),
                    const SizedBox(height: 4),
                    const Text(
                      'If connecting to your PC over home Wi-Fi, enter your PC local IP (e.g. http://192.168.1.100:3000).',
                      style: TextStyle(fontSize: 11.5, color: AppTheme.textMuted),
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: _urlController,
                      style: const TextStyle(fontSize: 13),
                      decoration: const InputDecoration(
                        hintText: 'http://192.168.1.50:3000',
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),

          const SizedBox(height: 16),

          // Save Button
          ElevatedButton.icon(
            onPressed: _saveAll,
            icon: const Icon(Icons.save_rounded, size: 18),
            label: Text(_saved ? 'Settings Saved!' : 'Save Settings'),
            style: ElevatedButton.styleFrom(
              padding: const EdgeInsets.symmetric(vertical: 14),
            ),
          ),

          const SizedBox(height: 20),

          // About Card
          Card(
            color: AppTheme.surface,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Universal Assistant & Animation Studio',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                  ),
                  const SizedBox(height: 4),
                  const Text(
                    'Theme and design tokens synchronized with localhost:3000 Web UI',
                    style: TextStyle(fontSize: 12, color: AppTheme.textMuted),
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Integrated with NVIDIA NIM Nemotron 3.5 Super VL, DeepSeek V4.1, and 60fps Canvas simulators.',
                    style: TextStyle(fontSize: 12, color: AppTheme.textSecondary),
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
