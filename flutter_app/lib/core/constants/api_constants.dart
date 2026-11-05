import 'dart:io';
import 'package:flutter/foundation.dart';

class ApiConstants {
  // Official Cloud Endpoints for direct mobile inference
  static const String nvidiaBaseUrl = 'https://integrate.api.nvidia.com/v1';
  static const String openrouterBaseUrl = 'https://openrouter.ai/api/v1';

  // Default pre-configured API key from project settings
  static const String defaultNvidiaApiKey =
      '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';

  // Default active frontier reasoning model on NVIDIA NIM
  static const String defaultModel = 'nvidia/nemotron-3.5-super-vl-120b-a12b';

  // Default local backend fallback URL
  static String get defaultBaseUrl {
    if (kIsWeb) return 'http://localhost:3000';
    try {
      if (Platform.isAndroid) return 'http://10.0.2.2:3000';
    } catch (_) {}
    return 'http://localhost:3000';
  }

  static const String chatPath = '/api/chat';
  static const String modelsPath = '/api/models';
  static const String animationsPath = '/api/animations';
  static const String generateAnimationPath = '/api/animations/generate';
  static const String settingsPath = '/api/settings';

  static const List<String> quickPromptSuggestions = [
    'How does the internet work?',
    'Create an animation how loop works',
    'How does a database work?',
    'Train moving along tracks',
    'Cartoon cat chasing a red laser',
    'How arrays work in memory',
    'Binary search algorithm visualization',
  ];
}
