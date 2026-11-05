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
      provider: json['provider'] as String? ?? 'NVIDIA NIM',
      description: json['description'] as String?,
      isDefault: json['isDefault'] as bool? ?? false,
    );
  }

  // Active NVIDIA NIM fallback models (only active models for user's configured provider)
  static List<AIModel> fallbackModels() => [
    AIModel(
      id: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
      name: 'Nemotron 3.5 Super VL 120B',
      provider: 'NVIDIA NIM',
      description: 'Flagship frontier reasoning model with multimodal vision & math',
      isDefault: true,
    ),
    AIModel(
      id: 'nvidia/nemotron-3-super-120b-a12b',
      name: 'Nemotron 3 Super 120B',
      provider: 'NVIDIA NIM',
      description: 'High throughput reasoning & complex problem solving',
    ),
    AIModel(
      id: 'deepseek-ai/deepseek-v4.1-flash',
      name: 'DeepSeek V4.1 Flash',
      provider: 'NVIDIA NIM',
      description: 'Ultra fast coding & instruction following reasoning model',
    ),
    AIModel(
      id: 'nvidia/llama-3.1-nemotron-70b-instruct',
      name: 'Llama 3.1 Nemotron 70B',
      provider: 'NVIDIA NIM',
      description: 'Specialized for helpfulness, accuracy, and synthetic data guidance',
    ),
    AIModel(
      id: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning',
      name: 'Nemotron 3 Nano Omni Reasoning',
      provider: 'NVIDIA NIM',
      description: 'Lightweight deep reasoning with step-by-step thinking trace',
    ),
    AIModel(
      id: 'nvidia/nemotron-3.5-lightning-30b-a3b',
      name: 'Nemotron 3.5 Lightning 30B',
      provider: 'NVIDIA NIM',
      description: 'Sub-second real-time streaming inference',
    ),
  ];
}
