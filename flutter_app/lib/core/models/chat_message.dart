class AnimationData {
  final String id;
  final String name;
  final String? url;

  AnimationData({
    required this.id,
    required this.name,
    this.url,
  });

  factory AnimationData.fromJson(Map<String, dynamic> json) {
    return AnimationData(
      id: json['id'] as String? ?? '',
      name: json['name'] as String? ?? 'Interactive Animation',
      url: json['url'] as String?,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'name': name,
    if (url != null) 'url': url,
  };
}

class ChatMessage {
  final String id;
  final String role; // 'user' | 'assistant'
  String content;
  String? reasoning;
  String? toolName;
  AnimationData? animation;
  final DateTime timestamp;
  bool isStreaming;

  ChatMessage({
    required this.id,
    required this.role,
    required this.content,
    this.reasoning,
    this.toolName,
    this.animation,
    required this.timestamp,
    this.isStreaming = false,
  });

  bool get isUser => role == 'user';
  bool get hasAnimation => animation != null;
  bool get hasReasoning => reasoning != null && reasoning!.trim().isNotEmpty;
  bool get hasToolCall => toolName != null;

  factory ChatMessage.fromJson(Map<String, dynamic> json) {
    return ChatMessage(
      id: json['id'] as String,
      role: json['role'] as String,
      content: json['content'] as String? ?? '',
      reasoning: json['reasoning'] as String?,
      toolName: json['toolName'] as String?,
      animation: json['animation'] != null
          ? AnimationData.fromJson(json['animation'] as Map<String, dynamic>)
          : null,
      timestamp: DateTime.parse(json['timestamp'] as String),
      isStreaming: false,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'role': role,
    'content': content,
    if (reasoning != null) 'reasoning': reasoning,
    if (toolName != null) 'toolName': toolName,
    if (animation != null) 'animation': animation!.toJson(),
    'timestamp': timestamp.toIso8601String(),
  };
}

