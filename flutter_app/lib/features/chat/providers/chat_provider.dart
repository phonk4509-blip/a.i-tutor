import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';
import '../../../core/constants/api_constants.dart';
import '../../../core/models/ai_model.dart';
import '../../../core/models/chat_message.dart';
import '../../../core/services/api_service.dart';
import '../../../core/services/storage_service.dart';

final apiServiceProvider = Provider<ApiService>((ref) => ApiService());

final selectedModelProvider = StateNotifierProvider<SelectedModelNotifier, String>((ref) {
  return SelectedModelNotifier();
});

class SelectedModelNotifier extends StateNotifier<String> {
  SelectedModelNotifier() : super(ApiConstants.defaultModel) {
    _load();
  }

  Future<void> _load() async {
    state = await StorageService.getSelectedModel();
  }

  Future<void> setModel(String modelId) async {
    state = modelId;
    await StorageService.setSelectedModel(modelId);
  }
}

final modelsListProvider = FutureProvider<List<AIModel>>((ref) async {
  final api = ref.watch(apiServiceProvider);
  return api.getModels();
});

class ChatState {
  final List<ChatMessage> messages;
  final bool isGenerating;
  final String? error;

  ChatState({
    required this.messages,
    this.isGenerating = false,
    this.error,
  });

  ChatState copyWith({
    List<ChatMessage>? messages,
    bool? isGenerating,
    String? error,
  }) {
    return ChatState(
      messages: messages ?? this.messages,
      isGenerating: isGenerating ?? this.isGenerating,
      error: error,
    );
  }
}

final chatProvider = StateNotifierProvider<ChatNotifier, ChatState>((ref) {
  final api = ref.watch(apiServiceProvider);
  final model = ref.watch(selectedModelProvider);
  return ChatNotifier(api: api, selectedModel: model);
});

class ChatNotifier extends StateNotifier<ChatState> {
  final ApiService _api;
  final String _selectedModel;
  final _uuid = const Uuid();

  ChatNotifier({required ApiService api, required String selectedModel})
      : _api = api,
        _selectedModel = selectedModel,
        super(ChatState(messages: [])) {
    _loadInitialMessages();
  }

  Future<void> _loadInitialMessages() async {
    final history = await StorageService.loadMessages();
    state = state.copyWith(messages: history);
  }

  Future<void> sendMessage(String text) async {
    final trimmed = text.trim();
    if (trimmed.isEmpty || state.isGenerating) return;

    final userMessage = ChatMessage(
      id: _uuid.v4(),
      role: 'user',
      content: trimmed,
      timestamp: DateTime.now(),
    );

    final assistantMessage = ChatMessage(
      id: _uuid.v4(),
      role: 'assistant',
      content: '',
      timestamp: DateTime.now(),
      isStreaming: true,
    );

    final updated = [...state.messages, userMessage, assistantMessage];
    state = state.copyWith(messages: updated, isGenerating: true);

    try {
      await for (final _ in _api.streamChat(
        conversationHistory: state.messages.where((m) => m != assistantMessage).toList(),
        assistantPlaceholder: assistantMessage,
        modelId: _selectedModel,
      )) {
        // Trigger UI rebuild as chunks stream in
        state = state.copyWith(messages: [...state.messages]);
      }
    } catch (e) {
      assistantMessage.content = 'Connection error: ${e.toString()}';
      assistantMessage.isStreaming = false;
      state = state.copyWith(messages: [...state.messages], error: e.toString());
    } finally {
      assistantMessage.isStreaming = false;
      state = state.copyWith(isGenerating: false);
      await StorageService.saveMessages(state.messages);
    }
  }

  Future<void> clearChat() async {
    await StorageService.clearMessages();
    state = ChatState(messages: []);
  }
}

