import 'dart:async';
import 'dart:convert';
import 'package:http/http.dart' as http;
import '../constants/api_constants.dart';
import '../models/ai_model.dart';
import '../models/chat_message.dart';
import 'storage_service.dart';

class ApiService {
  final http.Client _client = http.Client();

  Future<String> _url(String path) async {
    final base = await StorageService.getBaseUrl();
    final cleanBase = base.endsWith('/') ? base.substring(0, base.length - 1) : base;
    return '$cleanBase$path';
  }

  Future<List<AIModel>> getModels() async {
    try {
      final url = await _url(ApiConstants.modelsPath);
      final resp = await _client.get(Uri.parse(url)).timeout(const Duration(seconds: 5));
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
    try {
      final url = await _url(ApiConstants.animationsPath);
      final resp = await _client.get(Uri.parse(url)).timeout(const Duration(seconds: 5));
      if (resp.statusCode == 200) {
        final data = jsonDecode(resp.body);
        if (data is List) {
          return data.map((i) => AnimationData.fromJson(i as Map<String, dynamic>)).toList();
        }
      }
    } catch (_) {}
    return [];
  }

  Future<AnimationData?> generateAnimation({
    String? idea,
    String? code,
    String? title,
  }) async {
    try {
      final url = await _url(ApiConstants.generateAnimationPath);
      final body = <String, dynamic>{};
      if (code != null && code.isNotEmpty) {
        body['code'] = code;
        if (title != null) body['title'] = title;
      } else if (idea != null && idea.isNotEmpty) {
        body['idea'] = idea;
      }

      final resp = await _client.post(
        Uri.parse(url),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode(body),
      );

      if (resp.statusCode == 200 || resp.statusCode == 201) {
        final data = jsonDecode(resp.body) as Map<String, dynamic>;
        return AnimationData.fromJson(data);
      }
    } catch (_) {}
    return null;
  }

  Stream<void> streamChat({
    required List<ChatMessage> conversationHistory,
    required ChatMessage assistantPlaceholder,
    required String modelId,
  }) async* {
    final url = await _url(ApiConstants.chatPath);
    final baseUrl = await StorageService.getBaseUrl();

    // Transform messages to the Next.js / AI SDK UI messages format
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

    final streamedResponse = await _client.send(req);

    if (streamedResponse.statusCode != 200) {
      assistantPlaceholder.content =
          'Error ${streamedResponse.statusCode}: Unable to connect to model.';
      assistantPlaceholder.isStreaming = false;
      yield null;
      return;
    }

    final stream = streamedResponse.stream.transform(utf8.decoder).transform(const LineSplitter());

    await for (final line in stream) {
      if (line.isEmpty) continue;

      // Protocol parser for AI SDK / UIMessageStream:
      // 0:"text chunk"
      // g:"reasoning chunk"
      // 9:{"toolCallId":..., "toolName":..., "args":...}
      // a:{"toolCallId":..., "result":{...}}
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
            assistantPlaceholder.reasoning = (assistantPlaceholder.reasoning ?? '') + decoded;
            yield null;
          }
        } catch (_) {}
      } else if (line.startsWith('9:')) {
        // Tool Call
        try {
          final decoded = jsonDecode(line.substring(2));
          if (decoded is Map && decoded['toolName'] is String) {
            assistantPlaceholder.toolName = decoded['toolName'] as String;
            yield null;
          }
        } catch (_) {}
      } else if (line.startsWith('a:') || line.startsWith('8:')) {
        // Tool Result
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
        // Stream completed
        break;
      }
    }

    assistantPlaceholder.isStreaming = false;
    yield null;
  }
}

