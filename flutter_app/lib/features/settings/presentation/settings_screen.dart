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
  final _urlController = TextEditingController();
  bool _saved = false;

  @override
  void initState() {
    super.initState();
    _loadUrl();
  }

  Future<void> _loadUrl() async {
    final url = await StorageService.getBaseUrl();
    setState(() => _urlController.text = url);
  }

  Future<void> _saveUrl() async {
    final clean = _urlController.text.trim();
    if (clean.isNotEmpty) {
      await StorageService.setBaseUrl(clean);
      setState(() => _saved = true);
      Future.delayed(const Duration(seconds: 2), () {
        if (mounted) setState(() => _saved = false);
      });
    }
  }

  @override
  void dispose() {
    _urlController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Settings & Backend')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // Connection Section
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(
                    children: [
                      Icon(Icons.dns_rounded, size: 18, color: AppTheme.primary),
                      SizedBox(width: 8),
                      Text(
                        'Backend Connection',
                        style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Set the address of your Universal Assistant backend server. '
                    'Use 10.0.2.2:3000 on Android Emulator, localhost:3000 on Desktop/iOS, or your deployed Vercel domain.',
                    style: TextStyle(fontSize: 12, color: AppTheme.textSecondary),
                  ),
                  const SizedBox(height: 16),
                  TextField(
                    controller: _urlController,
                    decoration: const InputDecoration(
                      labelText: 'API Base URL',
                      hintText: 'http://localhost:3000',
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      ElevatedButton(
                        onPressed: _saveUrl,
                        child: Text(_saved ? 'Saved!' : 'Save URL'),
                      ),
                      const SizedBox(width: 8),
                      TextButton(
                        onPressed: () {
                          _urlController.text = ApiConstants.defaultBaseUrl;
                          _saveUrl();
                        },
                        child: const Text('Reset to Default'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),

          // Provider Models Info
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(
                    children: [
                      Icon(Icons.hub_rounded, size: 18, color: AppTheme.secondary),
                      SizedBox(width: 8),
                      Text(
                        'Integrated Providers',
                        style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  _providerRow('NVIDIA NIM', 'Nemotron 3.5 Super (Active)', AppTheme.primary),
                  _providerRow('Anthropic', 'Claude 3.7 Sonnet (Thinking)', AppTheme.secondary),
                  _providerRow('Google', 'Gemini 2.5 Flash / Pro', AppTheme.accent),
                  _providerRow('OpenAI', 'GPT-4o / GPT-4.5', Colors.teal),
                  _providerRow('Groq', 'Llama 3.3 70B Ultra-low latency', Colors.amber),
                  _providerRow('Ollama', 'Local Offline Quantized Models', Colors.orange),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),

          // About Card
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('AI Assistant & Animation Studio',
                      style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                  const SizedBox(height: 4),
                  const Text('Flutter 3 Cross-Platform Edition',
                      style: TextStyle(fontSize: 12, color: AppTheme.textMuted)),
                  const SizedBox(height: 8),
                  const Text(
                    'Provides 60fps Canvas simulations, pedagogical explanations, and frontier multi-provider LLM inference.',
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

  Widget _providerRow(String provider, String model, Color color) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(provider, style: const TextStyle(fontSize: 13, color: AppTheme.textPrimary)),
          Row(
            children: [
              Container(
                width: 6,
                height: 6,
                decoration: BoxDecoration(shape: BoxShape.circle, color: color),
              ),
              const SizedBox(width: 6),
              Text(model, style: const TextStyle(fontSize: 12, color: AppTheme.textSecondary)),
            ],
          ),
        ],
      ),
    );
  }
}

