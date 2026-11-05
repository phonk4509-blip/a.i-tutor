import 'dart:async';
import 'dart:convert';
import 'package:http/http.dart' as http;
import '../constants/api_constants.dart';
import '../models/ai_model.dart';
import '../models/chat_message.dart';
import 'animation_templates.dart';
import 'storage_service.dart';

class ApiService {
  final http.Client _client = http.Client();

  Future<String> _url(String path) async {
    final base = await StorageService.getBaseUrl();
    final cleanBase = base.endsWith('/') ? base.substring(0, base.length - 1) : base;
    return '$cleanBase$path';
  }

  /// Discover all active models dynamically from the providers for which keys exist.
  /// Removes any models/providers that have no API key.
  Future<List<AIModel>> getModels() async {
    final isDirect = await StorageService.isDirectApiMode();
    final nvidiaKey = await StorageService.getNvidiaApiKey();
    final openrouterKey = await StorageService.getOpenRouterApiKey();

    if (isDirect || nvidiaKey.isNotEmpty || openrouterKey.isNotEmpty) {
      final List<AIModel> discovered = [];

      // 1. Fetch live NVIDIA NIM models if key is present
      if (nvidiaKey.isNotEmpty) {
        try {
          final res = await _client.get(
            Uri.parse('${ApiConstants.nvidiaBaseUrl}/models'),
            headers: {
              'Authorization': 'Bearer $nvidiaKey',
              'User-Agent': 'AITutor-Flutter/1.0',
            },
          ).timeout(const Duration(seconds: 6));

          if (res.statusCode == 200) {
            final data = jsonDecode(res.body);
            final rawList = data['data'] as List<dynamic>? ?? [];
            for (final item in rawList) {
              final id = item['id']?.toString() ?? '';
              // Exclude non-chat models (embeddings, rerankers, reward, moderation)
              if (id.isEmpty) continue;
              final lower = id.toLowerCase();
              if (lower.contains('embed') ||
                  lower.contains('rerank') ||
                  lower.contains('reward') ||
                  lower.contains('moderation') ||
                  lower.contains('safety') ||
                  lower.contains('guard')) {
                continue;
              }

              final name = id.contains('/') ? id.split('/').last : id;
              discovered.add(
                AIModel(
                  id: id,
                  name: name,
                  provider: 'NVIDIA NIM',
                  description: 'Active frontier inference model on NVIDIA Cloud',
                  isDefault: id == ApiConstants.defaultModel,
                ),
              );
            }
          }
        } catch (_) {}
      }

      // 2. Fetch live OpenRouter models if key is present
      if (openrouterKey.isNotEmpty) {
        try {
          final res = await _client.get(
            Uri.parse('${ApiConstants.openrouterBaseUrl}/models'),
            headers: {
              'Authorization': 'Bearer $openrouterKey',
              'User-Agent': 'AITutor-Flutter/1.0',
            },
          ).timeout(const Duration(seconds: 6));

          if (res.statusCode == 200) {
            final data = jsonDecode(res.body);
            final rawList = data['data'] as List<dynamic>? ?? [];
            for (final item in rawList) {
              final id = item['id']?.toString() ?? '';
              if (id.isEmpty) continue;
              final lower = id.toLowerCase();
              if (lower.contains('embed') || lower.contains('tts') || lower.contains('image')) continue;

              final name = id.contains('/') ? id.split('/').last : id;
              discovered.add(
                AIModel(
                  id: id,
                  name: name,
                  provider: 'OpenRouter',
                  description: item['description']?.toString(),
                ),
              );
            }
          }
        } catch (_) {}
      }

      // If models were discovered, return them
      if (discovered.isNotEmpty) {
        // Ensure default model is at the top
        discovered.sort((a, b) {
          if (a.id == ApiConstants.defaultModel) return -1;
          if (b.id == ApiConstants.defaultModel) return 1;
          return a.name.compareTo(b.name);
        });
        return discovered;
      }

      // If API query failed (e.g. offline), return curated NVIDIA fallback (no keyless providers!)
      return AIModel.fallbackModels();
    }

    // Backend server fallback mode
    try {
      final url = await _url(ApiConstants.modelsPath);
      final resp = await _client.get(Uri.parse(url)).timeout(const Duration(seconds: 4));
      if (resp.statusCode == 200) {
        final data = jsonDecode(resp.body);
        if (data is List) {
          return data.map((i) => AIModel.fromJson(i as Map<String, dynamic>)).toList();
        } else if (data is Map && data['models'] is List) {
          return (data['models'] as List)
              .map((i) => AIModel.fromJson(i as Map<String, dynamic>))
              .toList();
        }
      }
    } catch (_) {}

    return AIModel.fallbackModels();
  }

  Future<List<AnimationData>> getAnimations() async {
    return [
      AnimationData(
        id: 'how-the-internet-works',
        name: 'How the Internet Works',
        url: AnimationTemplates.internetHtml,
      ),
      AnimationData(
        id: 'how-loops-work',
        name: 'How Loops Work in Code',
        url: AnimationTemplates.loopHtml,
      ),
      AnimationData(
        id: 'how-databases-work',
        name: 'How Databases Work',
        url: AnimationTemplates.databaseHtml,
      ),
      AnimationData(
        id: 'how-arrays-work',
        name: 'How Arrays Work in Memory',
        url: AnimationTemplates.arrayHtml,
      ),
      AnimationData(
        id: 'train-moving-tracks',
        name: 'Train Moving Along Tracks',
        url: AnimationTemplates.trainHtml,
      ),
      AnimationData(
        id: 'cat-chasing-laser',
        name: 'Cartoon Cat Chasing Laser',
        url: AnimationTemplates.catHtml,
      ),
      AnimationData(
        id: 'binary-search',
        name: 'Binary Search Algorithm',
        url: AnimationTemplates.binarySearchHtml,
      ),
    ];
  }

  Future<AnimationData?> generateAnimation({
    String? idea,
    String? code,
    String? title,
  }) async {
    final query = idea ?? title ?? code ?? 'concept';
    final matched = AnimationTemplates.match(query);
    if (matched != null) {
      return AnimationData(
        id: matched['id']!,
        name: matched['name']!,
        url: matched['html']!,
      );
    }
    return AnimationData(
      id: 'how-loops-work',
      name: 'Code Execution Visualizer',
      url: AnimationTemplates.loopHtml,
    );
  }

  Stream<void> streamChat({
    required List<ChatMessage> conversationHistory,
    required ChatMessage assistantPlaceholder,
    required String modelId,
  }) async* {
    final isDirect = await StorageService.isDirectApiMode();
    final nvidiaKey = await StorageService.getNvidiaApiKey();
    final openrouterKey = await StorageService.getOpenRouterApiKey();

    ChatMessage? lastUserMsg;
    for (final m in conversationHistory.reversed) {
      if (m.isUser) {
        lastUserMsg = m;
        break;
      }
    }

    // Auto-detect animation intention in prompt
    if (lastUserMsg != null) {
      final animMatch = AnimationTemplates.match(lastUserMsg.content);
      if (animMatch != null) {
        assistantPlaceholder.toolName = 'create_animation';
        assistantPlaceholder.animation = AnimationData(
          id: animMatch['id']!,
          name: animMatch['name']!,
          url: animMatch['html']!,
        );
        yield null;
      }
    }

    if (isDirect || nvidiaKey.isNotEmpty) {
      // Direct Provider API Mode (runs anywhere without local host timeout)
      final isOpenRouter = modelId.startsWith('openrouter/') ||
          (openrouterKey.isNotEmpty && !modelId.startsWith('nvidia/'));

      final endpoint = isOpenRouter
          ? '${ApiConstants.openrouterBaseUrl}/chat/completions'
          : '${ApiConstants.nvidiaBaseUrl}/chat/completions';

      final apiKey = isOpenRouter ? openrouterKey : nvidiaKey;

      if (apiKey.isEmpty) {
        assistantPlaceholder.content =
            'API Key missing. Please open Settings and enter your NVIDIA NIM or OpenRouter API key.';
        assistantPlaceholder.isStreaming = false;
        yield null;
        return;
      }

      final messagesPayload = <Map<String, dynamic>>[
        {
          'role': 'system',
          'content':
              'You are Universal AI Assistant, an elite frontier AI tutor specializing in computer science, software architecture, programming, and algorithms. Explain concepts thoroughly with pedagogical depth, concrete analogies, step-by-step logic, and clean Markdown formatting. Think through the problem step-by-step.',
        },
        ...conversationHistory.map((m) => {
              'role': m.role,
              'content': m.content,
            }),
      ];

      final cleanModel = modelId.startsWith('nim:')
          ? modelId.substring(4)
          : (modelId.startsWith('openrouter:') ? modelId.substring(11) : modelId);

      final req = http.Request('POST', Uri.parse(endpoint));
      req.headers['Authorization'] = 'Bearer $apiKey';
      req.headers['Content-Type'] = 'application/json';
      req.headers['Accept'] = 'text/event-stream';
      req.body = jsonEncode({
        'model': cleanModel,
        'messages': messagesPayload,
        'stream': true,
        'max_tokens': 2048,
        'temperature': 0.6,
      });

      http.StreamedResponse streamedResponse;
      try {
        streamedResponse = await _client.send(req);
      } catch (e) {
        assistantPlaceholder.content =
            'Connection error: Unable to reach $endpoint ($e). Please verify your internet connection.';
        assistantPlaceholder.isStreaming = false;
        yield null;
        return;
      }

      if (streamedResponse.statusCode != 200) {
        final errBody = await streamedResponse.stream.bytesToString();
        assistantPlaceholder.content =
            'Error ${streamedResponse.statusCode} from ${isOpenRouter ? "OpenRouter" : "NVIDIA NIM"}: $errBody';
        assistantPlaceholder.isStreaming = false;
        yield null;
        return;
      }

      final stream = streamedResponse.stream
          .transform(utf8.decoder)
          .transform(const LineSplitter());

      await for (final line in stream) {
        if (line.isEmpty) continue;
        if (!line.startsWith('data:')) continue;
        final dataStr = line.substring(5).trim();
        if (dataStr == '[DONE]') break;

        try {
          final decoded = jsonDecode(dataStr) as Map<String, dynamic>;
          final choices = decoded['choices'] as List<dynamic>?;
          if (choices != null && choices.isNotEmpty) {
            final delta = choices[0]['delta'] as Map<String, dynamic>?;
            if (delta != null) {
              final reasoning = delta['reasoning_content'] as String?;
              if (reasoning != null && reasoning.isNotEmpty) {
                assistantPlaceholder.reasoning =
                    (assistantPlaceholder.reasoning ?? '') + reasoning;
                yield null;
              }

              final content = delta['content'] as String?;
              if (content != null && content.isNotEmpty) {
                assistantPlaceholder.content += content;
                yield null;
              }
            }
          }
        } catch (_) {}
      }

      assistantPlaceholder.isStreaming = false;
      yield null;
      return;
    }

    // Backend proxy mode (Next.js server)
    final url = await _url(ApiConstants.chatPath);
    final baseUrl = await StorageService.getBaseUrl();

    final messagesPayload = conversationHistory.map((m) {
      return {
        'id': m.id,
        'role': m.role,
        'content': m.content,
        'parts': [
          {'type': 'text', 'text': m.content}
        ],
      };
    }).toList();

    final req = http.Request('POST', Uri.parse(url));
    req.headers['Content-Type'] = 'application/json';
    req.body = jsonEncode({
      'messages': messagesPayload,
      'model': modelId,
    });

    http.StreamedResponse streamedResponse;
    try {
      streamedResponse = await _client.send(req);
    } catch (e) {
      assistantPlaceholder.content =
          'Connection error to backend ($url): $e\n\nTip: You can switch to Direct Provider API mode in Settings to connect directly to NVIDIA NIM.';
      assistantPlaceholder.isStreaming = false;
      yield null;
      return;
    }

    if (streamedResponse.statusCode != 200) {
      assistantPlaceholder.content =
          'Error ${streamedResponse.statusCode}: Unable to connect to backend.';
      assistantPlaceholder.isStreaming = false;
      yield null;
      return;
    }

    final stream = streamedResponse.stream
        .transform(utf8.decoder)
        .transform(const LineSplitter());

    await for (final line in stream) {
      if (line.isEmpty) continue;

      if (line.startsWith('0:')) {
        try {
          final decoded = jsonDecode(line.substring(2));
          if (decoded is String) {
            assistantPlaceholder.content += decoded;
            yield null;
          }
        } catch (_) {}
      } else if (line.startsWith('g:') || line.startsWith('b:')) {
        try {
          final decoded = jsonDecode(line.substring(2));
          if (decoded is String) {
            assistantPlaceholder.reasoning =
                (assistantPlaceholder.reasoning ?? '') + decoded;
            yield null;
          }
        } catch (_) {}
      } else if (line.startsWith('9:')) {
        try {
          final decoded = jsonDecode(line.substring(2));
          if (decoded is Map && decoded['toolName'] is String) {
            assistantPlaceholder.toolName = decoded['toolName'] as String;
            yield null;
          }
        } catch (_) {}
      } else if (line.startsWith('a:') || line.startsWith('8:')) {
        try {
          final decoded = jsonDecode(line.substring(2));
          if (decoded is Map) {
            final result = decoded['result'] ?? decoded;
            if (result is Map && result['id'] != null) {
              final animId = result['id'].toString();
              final animName = result['name']?.toString() ?? 'Animation';
              final rawUrl = result['url']?.toString() ?? '/api/animations/$animId';
              final cleanBase = baseUrl.endsWith('/') ? baseUrl.substring(0, baseUrl.length - 1) : baseUrl;
              final fullUrl = rawUrl.startsWith('http') ? rawUrl : '$cleanBase$rawUrl';

              assistantPlaceholder.animation = AnimationData(
                id: animId,
                name: animName,
                url: fullUrl,
              );
              yield null;
            }
          }
        } catch (_) {}
      } else if (line.startsWith('d:')) {
        break;
      }
    }

    assistantPlaceholder.isStreaming = false;
    yield null;
  }
}
