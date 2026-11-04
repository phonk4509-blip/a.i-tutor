import 'dart:io';
import 'package:flutter/foundation.dart';

class ApiConstants {
  // Default URL: for Android emulator, 10.0.2.2 maps to host PC localhost:3000
  // For iOS simulator, Web, and Desktop, localhost:3000 is directly reachable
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

  static const String defaultModel = 'nvidia/nemotron-3.5-super-vi-120b';

  static const List<String> quickPromptSuggestions = [
    'How does the internet work?',
    'Create an animation of how a loop works',
    'How does a database work?',
    'Explain binary search with code animation',
    'Train moving along tracks',
    'Cartoon cat chasing a red laser',
  ];
}

