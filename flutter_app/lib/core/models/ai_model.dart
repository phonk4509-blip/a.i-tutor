class AIModel {
  final String id;
  final String name;
  final String provider;
  final String? description;
  final bool isDefault;

  AIModel({
    required this.id,
    required this.name,
    required this.provider,
    this.description,
    this.isDefault = false,
  });

  factory AIModel.fromJson(Map<String, dynamic> json) {
    return AIModel(
      id: json['id'] as String? ?? json['name'] as String? ?? '',
      name: json['name'] as String? ?? json['id'] as String? ?? '',
      provider: json['provider'] as String? ?? 'Custom',
      description: json['description'] as String?,
      isDefault: json['isDefault'] as bool? ?? false,
    );
  }

  static List<AIModel> fallbackModels() => [
    AIModel(
      id: 'nvidia/nemotron-3.5-super-vi-120b',
      name: 'Nemotron 3.5 Super (NVIDIA NIM)',
      provider: 'NVIDIA',
      description: 'Ultra fast frontier reasoning model with vision',
      isDefault: true,
    ),
    AIModel(
      id: 'claude-3-7-sonnet',
      name: 'Claude 3.7 Sonnet (Thinking)',
      provider: 'Anthropic',
      description: 'Hybrid reasoning and creative coding frontier model',
    ),
    AIModel(
      id: 'gemini-2.5-flash',
      name: 'Gemini 2.5 Flash',
      provider: 'Google',
      description: 'High speed, multimodal lightweight model',
    ),
    AIModel(
      id: 'gpt-4o',
      name: 'GPT-4o',
      provider: 'OpenAI',
      description: 'Flagship omni model for general intelligence',
    ),
    AIModel(
      id: 'llama-3.3-70b',
      name: 'Llama 3.3 70B (Groq)',
      provider: 'Groq',
      description: 'Ultra-low latency inference engine',
    ),
  ];
}

