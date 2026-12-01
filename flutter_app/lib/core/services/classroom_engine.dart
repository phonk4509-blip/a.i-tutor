import 'dart:convert';
import 'package:http/http.dart' as http;
import '../constants/api_constants.dart';
import 'local_db_service.dart';
import 'storage_service.dart';

class LessonBeat {
  final String id;
  final String emotion;
  final String gesture;
  final String speak;
  final Map<String, dynamic>? boardAction;

  LessonBeat({
    required this.id,
    required this.emotion,
    required this.gesture,
    required this.speak,
    this.boardAction,
  });

  factory LessonBeat.fromJson(Map<String, dynamic> json, int index) {
    return LessonBeat(
      id: json['id']?.toString() ?? 'beat-${index + 1}',
      emotion: json['emotion']?.toString() ?? 'explaining',
      gesture: json['gesture']?.toString() ?? 'point_board',
      speak: json['speak']?.toString() ?? '',
      boardAction: json['boardAction'] is Map<String, dynamic>
          ? json['boardAction'] as Map<String, dynamic>
          : null,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'emotion': emotion,
        'gesture': gesture,
        'speak': speak,
        if (boardAction != null) 'boardAction': boardAction,
      };
}

class LessonPlan {
  final String topic;
  final String styleUsed;
  final List<LessonBeat> beats;

  LessonPlan({
    required this.topic,
    required this.styleUsed,
    required this.beats,
  });
}

class ClassroomEngine {
  static const String _systemPrompt = r'''
You are a warm, expressive, real-life 3D AI Teacher standing next to an Interactive Digital Chalkboard.
Your job is to teach the student in short, synchronized Lesson Beats—never dump a giant wall of text.

Return ONLY valid JSON matching this exact structure (no markdown fences, no extra prose):
{
  "topic": "Short 2-5 word topic title",
  "styleUsed": "analogy" | "code" | "visual" | "mixed",
  "beats": [
    {
      "id": "beat-1",
      "emotion": "happy" | "explaining" | "thinking" | "encouraging" | "surprised" | "listening",
      "gesture": "open_hands" | "point_board" | "nod" | "thinking_chin" | "idle",
      "speak": "1 to 2 natural conversational spoken sentences for voice synthesis. No markdown symbols.",
      "boardAction": {
        "type": "title" | "bullet" | "code" | "diagram_node" | "highlight" | "animation" | "checkpoint",
        "id": "unique-element-id",
        "label": "Short label",
        "content": "Concise board text or code snippet",
        "language": "python | javascript | sql | text",
        "animationId": "one of: how-the-internet-works, how-databases-work, how-loops-work, how-arrays-work, binary-search",
        "question": "1-sentence Socratic check question (only for checkpoint)",
        "options": ["Option A", "Option B", "Option C"],
        "correctIndex": 0,
        "explanation": "Why the correct answer works"
      }
    }
  ]
}

Rules:
1. Produce 4 to 6 beats per lesson: Beat 1 = hook + title, Beats 2-4 = mechanism/diagram/code/animation, Final Beat = Socratic checkpoint quiz.
2. Keep "speak" natural and concise (15-35 words) for spoken voice.
3. If mode is "simpler", use an everyday physical analogy with zero jargon.
4. If mode is "example", walk through concrete real numbers.
5. If mode is "tap_explain", explain the tapped board element clearly.
''';

  static Future<LessonPlan> generateLessonPlan({
    required String question,
    required String modelId,
    String mode = 'teach',
    String? boardContext,
    List<Map<String, String>> history = const [],
  }) async {
    final nvidiaKey = await StorageService.getNvidiaApiKey();
    final openrouterKey = await StorageService.getOpenRouterApiKey();

    final isOpenRouter = modelId.startsWith('openrouter/') ||
        (openrouterKey.isNotEmpty && !modelId.startsWith('nvidia/'));
    final endpoint = isOpenRouter
        ? '${ApiConstants.openrouterBaseUrl}/chat/completions'
        : '${ApiConstants.nvidiaBaseUrl}/chat/completions';
    final apiKey = isOpenRouter ? openrouterKey : nvidiaKey;

    if (apiKey.isEmpty) {
      return _buildPedagogicalFallback(question, mode: mode, boardContext: boardContext);
    }

    final memoryContext = await LocalDbService.getStudentMemoryContext();
    final fullSystem = memoryContext.isNotEmpty
        ? '$_systemPrompt\n\n$memoryContext'
        : _systemPrompt;

    final userPrompt = [
      'Teaching Mode: $mode',
      if (boardContext != null && boardContext.isNotEmpty)
        'Current Digital Board Context:\n$boardContext',
      'Student Question: $question',
    ].join('\n\n');

    final messagesPayload = <Map<String, dynamic>>[
      {'role': 'system', 'content': fullSystem},
      ...history,
      {'role': 'user', 'content': userPrompt},
    ];

    final candidateModels = <String>{
      modelId.replaceFirst('openrouter/', ''),
      'nvidia/nemotron-3.5-lightning-30b-a3b',
      'google/gemma-3-12b-it',
    }.toList();

    for (final candidate in candidateModels) {
      try {
        final res = await http
            .post(
              Uri.parse(endpoint),
              headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer $apiKey',
              },
              body: jsonEncode({
                'model': candidate,
                'messages': messagesPayload,
                'temperature': 0.4,
                'max_tokens': 2048,
                'stream': false,
              }),
            )
            .timeout(const Duration(seconds: 25));

        if (res.statusCode == 200) {
          final body = jsonDecode(res.body) as Map<String, dynamic>;
          final choices = body['choices'] as List<dynamic>? ?? [];
          final rawText = choices.isNotEmpty
              ? (choices[0]['message']?['content']?.toString() ?? '')
              : '';
          if (rawText.trim().isNotEmpty) {
            return _parseLessonPlan(rawText, question);
          }
        }
      } catch (_) {
        // Silently cascade to next model on 402/403/429/timeout
      }
    }

    return _buildPedagogicalFallback(
      question,
      mode: mode,
      boardContext: boardContext,
    );
  }

  static LessonPlan _buildPedagogicalFallback(
    String question, {
    String mode = 'teach',
    String? boardContext,
  }) {
    final q = question.toLowerCase();
    final cleaned = question
        .replaceAll(
            RegExp(r'^(how\s+does|how\s+do|what\s+is|explain|teach\s+me)\s+',
                caseSensitive: false),
            '')
        .replaceAll(RegExp(r'[?.!]+$'), '')
        .trim();
    final topic = cleaned.isEmpty
        ? 'Core Concept'
        : cleaned.split(RegExp(r'\s+')).take(5).join(' ');

    if (mode == 'tap_explain' && boardContext != null && boardContext.isNotEmpty) {
      return LessonPlan(
        topic: 'Deep Dive: $topic',
        styleUsed: 'analogy',
        beats: [
          LessonBeat(
            id: 'beat-1',
            emotion: 'happy',
            gesture: 'point_board',
            speak:
                'Great question! Let us zoom right into the card you tapped on the board.',
            boardAction: {'type': 'title', 'id': 'tap-1', 'content': topic},
          ),
          LessonBeat(
            id: 'beat-2',
            emotion: 'explaining',
            gesture: 'open_hands',
            speak:
                'Think of this part like one station on a conveyor belt: it receives input, applies one clear rule, and passes the output forward.',
            boardAction: {
              'type': 'bullet',
              'id': 'tap-2',
              'label': 'Closer Look',
              'content': boardContext,
            },
          ),
        ],
      );
    }

    if (q.contains('binary search')) {
      return LessonPlan(
        topic: 'Binary Search',
        styleUsed: 'visual',
        beats: [
          LessonBeat(
            id: 'bs-1',
            emotion: 'happy',
            gesture: 'open_hands',
            speak:
                'Binary search finds a target inside a sorted list by cutting the search space in half every step.',
            boardAction: {
              'type': 'title',
              'id': 'bs-t',
              'content': 'Binary Search — O(log n)'
            },
          ),
          LessonBeat(
            id: 'bs-2',
            emotion: 'explaining',
            gesture: 'point_board',
            speak:
                'Watch the board simulation: we check the middle element and discard whichever half cannot contain our target.',
            boardAction: {
              'type': 'animation',
              'id': 'bs-a',
              'animationId': 'binary-search'
            },
          ),
          LessonBeat(
            id: 'bs-3',
            emotion: 'encouraging',
            gesture: 'nod',
            speak:
                'Quick check! What requirement must the list satisfy before using binary search?',
            boardAction: {
              'type': 'checkpoint',
              'id': 'bs-q',
              'question': 'What must be true about the list first?',
              'options': [
                'The list must already be sorted',
                'All elements must be strings',
                'The list must have fewer than 10 items',
              ],
              'correctIndex': 0,
              'explanation':
                  'Sorted order lets us safely discard half of the remaining items each comparison.',
            },
          ),
        ],
      );
    }

    return LessonPlan(
      topic: topic,
      styleUsed: 'mixed',
      beats: [
        LessonBeat(
          id: 'g-1',
          emotion: 'happy',
          gesture: 'open_hands',
          speak:
              'Great question! Let us break down $topic step by step on the digital chalkboard.',
          boardAction: {'type': 'title', 'id': 'gt-1', 'content': topic},
        ),
        LessonBeat(
          id: 'g-2',
          emotion: 'explaining',
          gesture: 'point_board',
          speak: mode == 'simpler'
              ? 'Imagine $topic like a kitchen station: ingredients arrive, one simple rule transforms them, and a finished result leaves.'
              : 'At its core, $topic organizes raw inputs through a clear rule to produce a predictable output.',
          boardAction: {
            'type': 'bullet',
            'id': 'gb-1',
            'label': 'Core Intuition',
            'content': '$topic: Input -> Core Rule -> Verifiable Output',
          },
        ),
        LessonBeat(
          id: 'g-3',
          emotion: 'explaining',
          gesture: 'point_board',
          speak: 'Watch the flow simulation on the board to see how data moves through each stage.',
          boardAction: {
            'type': 'animation',
            'id': 'ga-1',
            'animationId': 'how-the-internet-works'
          },
        ),
        LessonBeat(
          id: 'g-4',
          emotion: 'encouraging',
          gesture: 'nod',
          speak:
              'Try this quick check on the board, or tap any card to ask a follow-up!',
          boardAction: {
            'type': 'checkpoint',
            'id': 'gq-1',
            'question': 'What helps most when learning $topic?',
            'options': [
              'Tracing a small concrete example step by step',
              'Skipping inputs and edge cases',
              'Guessing without checking output',
            ],
            'correctIndex': 0,
            'explanation':
                'Walking through real values makes the mechanism clear immediately.',
          },
        ),
      ],
    );
  }

  static LessonPlan _parseLessonPlan(String rawText, String fallbackQuestion) {
    final cleaned = rawText
        .replaceAll(RegExp(r'^```json\s*', caseSensitive: false), '')
        .replaceAll(RegExp(r'^```\s*'), '')
        .replaceAll(RegExp(r'```\s*$'), '')
        .trim();

    final first = cleaned.indexOf('{');
    final last = cleaned.lastIndexOf('}');
    if (first != -1 && last > first) {
      try {
        final decoded =
            jsonDecode(cleaned.substring(first, last + 1)) as Map<String, dynamic>;
        final rawBeats = decoded['beats'] as List<dynamic>? ?? [];
        if (rawBeats.isNotEmpty) {
          final beats = <LessonBeat>[];
          for (var i = 0; i < rawBeats.length; i++) {
            final item = rawBeats[i];
            if (item is Map<String, dynamic>) {
              beats.add(LessonBeat.fromJson(item, i));
            }
          }
          if (beats.isNotEmpty) {
            return LessonPlan(
              topic: decoded['topic']?.toString() ?? 'Lesson',
              styleUsed: decoded['styleUsed']?.toString() ?? 'mixed',
              beats: beats,
            );
          }
        }
      } catch (_) {}
    }

    final fallbackTopic = fallbackQuestion.length > 48
        ? fallbackQuestion.substring(0, 48)
        : fallbackQuestion;
    final parts = rawText
        .split(RegExp(r'\n{2,}'))
        .map((e) => e.trim())
        .where((e) => e.isNotEmpty)
        .take(5)
        .toList();

    final list = parts.isEmpty ? [rawText.trim()] : parts;
    final beats = <LessonBeat>[];
    for (var i = 0; i < list.length; i++) {
      final t = list[i].replaceAll(RegExp(r'[#*`]'), '');
      beats.add(
        LessonBeat(
          id: 'beat-${i + 1}',
          emotion: i == 0 ? 'happy' : 'explaining',
          gesture: i == 0 ? 'open_hands' : 'point_board',
          speak: t.length > 260 ? t.substring(0, 260) : t,
          boardAction: i == 0
              ? {'type': 'title', 'id': 'title-1', 'content': fallbackTopic}
              : {
                  'type': 'bullet',
                  'id': 'pt-$i',
                  'label': 'Step $i',
                  'content': t.length > 200 ? t.substring(0, 200) : t,
                },
        ),
      );
    }

    return LessonPlan(topic: fallbackTopic, styleUsed: 'mixed', beats: beats);
  }

  static const String classroomHtml = r'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<style>
  :root {
    --bg: #09090b; --surface: #18181b; --card: #27272a; --border: #3f3f46;
    --text: #fafafa; --muted: #a1a1aa; --sky: #38bdf8; --indigo: #818cf8; --emerald: #34d399;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%; height: 100%; background: var(--bg); color: var(--text);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    overflow: hidden;
  }
  .classroom {
    display: grid; grid-template-columns: 1fr; grid-template-rows: 215px 1fr;
    gap: 8px; padding: 8px; width: 100%; height: 100%;
  }
  .teacher-stage {
    position: relative;
    background: radial-gradient(circle at 50% 35%, rgba(56,189,248,0.15), rgba(24,24,27,0.96) 72%);
    border: 1px solid var(--border); border-radius: 14px; overflow: hidden;
  }
  #teacher-canvas { width: 100%; height: 100%; display: block; }
  .teacher-hud { position: absolute; top: 8px; left: 8px; pointer-events: none; }
  .emotion-pill {
    display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px;
    border-radius: 999px; background: rgba(9,9,11,0.82); border: 1px solid var(--border);
    font-size: 11px; font-weight: 600; color: var(--sky); text-transform: capitalize;
  }
  .emotion-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--sky); box-shadow: 0 0 8px var(--sky); }
  .subtitle-bar {
    position: absolute; left: 8px; right: 8px; bottom: 8px; padding: 7px 10px;
    border-radius: 10px; background: rgba(9,9,11,0.85); border: 1px solid var(--border);
    font-size: 11.5px; line-height: 1.38; color: var(--text); max-height: 66px; overflow-y: auto;
  }
  .board-panel {
    background: linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px),
                linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px), #0c0c10;
    background-size: 22px 22px; border: 1px solid var(--border); border-radius: 14px;
    display: flex; flex-direction: column; overflow: hidden;
  }
  .board-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 8px 12px; background: rgba(24,24,27,0.92); border-bottom: 1px solid var(--border);
    font-size: 11.5px; color: var(--text); font-weight: 600;
  }
  .tap-hint {
    font-size: 10px; color: var(--sky); background: rgba(56,189,248,0.1);
    border: 1px solid rgba(56,189,248,0.28); padding: 2px 7px; border-radius: 999px;
  }
  .board-scroll { flex: 1; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  .board-empty { margin: auto; text-align: center; color: var(--muted); font-size: 12.5px; line-height: 1.45; max-width: 300px; }
  .board-empty h3 { color: var(--text); font-size: 14.5px; margin-bottom: 6px; }
  .board-title { font-size: 16px; font-weight: 700; padding-bottom: 6px; border-bottom: 2px solid rgba(56,189,248,0.5); }
  .board-item {
    background: rgba(24,24,27,0.92); border: 1px solid var(--border); border-radius: 10px;
    padding: 10px 12px; cursor: pointer;
  }
  .board-item.highlighted { border-color: var(--sky); background: rgba(56,189,248,0.08); }
  .board-item-label {
    font-size: 10.5px; font-weight: 700; text-transform: uppercase; color: var(--sky);
    margin-bottom: 4px; display: flex; justify-content: space-between;
  }
  .board-item-ask { font-size: 10px; color: var(--muted); text-transform: none; font-weight: 500; }
  .board-item-body { font-size: 13px; line-height: 1.45; white-space: pre-wrap; }
  .board-code {
    font-family: monospace; font-size: 12px; line-height: 1.5; color: #e4e4e7;
    background: #09090b; border: 1px solid #27272a; border-radius: 8px; padding: 9px; overflow-x: auto; white-space: pre;
  }
  .diagram-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .diagram-node {
    background: rgba(129,140,248,0.14); border: 1px solid rgba(129,140,248,0.45);
    border-radius: 8px; padding: 6px 10px; font-size: 12px; font-weight: 600;
  }
  .diagram-arrow { color: var(--sky); font-weight: 700; }
  .anim-box { border: 1px solid var(--border); border-radius: 10px; overflow: hidden; background: #09090b; }
  .anim-box-head { padding: 6px 10px; background: var(--surface); border-bottom: 1px solid var(--border); font-size: 11px; color: var(--indigo); font-weight: 600; }
  .anim-canvas { width: 100%; height: 150px; display: block; }
  .quiz-card { background: rgba(52,211,153,0.06); border: 1px solid rgba(52,211,153,0.35); border-radius: 10px; padding: 11px; }
  .quiz-q { font-size: 13px; font-weight: 600; margin-bottom: 8px; }
  .quiz-opts { display: flex; flex-direction: column; gap: 6px; }
  .quiz-btn { text-align: left; padding: 8px 10px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: var(--text); font-size: 12px; }
  .quiz-btn.correct { border-color: var(--emerald); background: rgba(52,211,153,0.18); }
  .quiz-btn.wrong { border-color: #f87171; background: rgba(248,113,113,0.18); }
  .quiz-feedback { margin-top: 7px; font-size: 11.5px; color: var(--muted); }
</style>
</head>
<body>
<div class="classroom">
  <div class="teacher-stage">
    <canvas id="teacher-canvas"></canvas>
    <div class="teacher-hud">
      <div class="emotion-pill"><span class="emotion-dot" id="emotion-dot"></span><span id="emotion-label">Ready</span></div>
    </div>
    <div class="subtitle-bar" id="subtitle-bar">Tap Raise Hand to ask with your voice, or type a question below!</div>
  </div>
  <div class="board-panel">
    <div class="board-header">
      <span>Digital Chalkboard</span>
      <span class="tap-hint">Tap any card to ask</span>
    </div>
    <div class="board-scroll" id="board-scroll">
      <div class="board-empty" id="board-empty">
        <h3>Live 3D Classroom</h3>
        <p>Your teacher will draw diagrams, code, and 60fps animations here step-by-step while speaking.</p>
      </div>
    </div>
  </div>
</div>
<script src="https://unpkg.com/three@0.160.0/build/three.min.js"></script>
<script>
(function() {
  const canvas = document.getElementById('teacher-canvas');
  const emotionLabel = document.getElementById('emotion-label');
  const emotionDot = document.getElementById('emotion-dot');
  const subtitleBar = document.getElementById('subtitle-bar');
  const boardScroll = document.getElementById('board-scroll');
  const state = { emotion: 'explaining', gesture: 'idle', isSpeaking: false, isListening: false, speechIntensity: 0.7, diagramContainer: null, activeAnimRaf: null };
  const EMOTION_COLORS = { explaining: '#38bdf8', happy: '#34d399', encouraging: '#34d399', thinking: '#fbbf24', surprised: '#f472b6', listening: '#818cf8' };

  function emitToHost(type, payload) {
    try { if (window.TutorBridge) window.TutorBridge.postMessage(JSON.stringify({ type, payload })); } catch (_) {}
  }
  function updateHud() {
    const k = state.isListening ? 'listening' : state.emotion;
    const c = EMOTION_COLORS[k] || '#38bdf8';
    emotionLabel.textContent = state.isListening ? 'Listening...' : state.emotion;
    emotionDot.style.background = c;
    emotionDot.style.boxShadow = '0 0 8px ' + c;
  }
  function escapeHtml(s) { return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  function initThree() {
    const THREE = window.THREE;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 1.35, 3.6);
    camera.lookAt(0, 1.15, 0);
    scene.add(new THREE.AmbientLight(0xffffff, 0.78));
    const key = new THREE.DirectionalLight(0xe0f2fe, 1.4); key.position.set(2.5, 4, 3); scene.add(key);
    const rim = new THREE.PointLight(0x38bdf8, 2.2, 8); rim.position.set(-2, 2.2, -1.5); scene.add(rim);
    const root = new THREE.Group(); scene.add(root);
    const skin = new THREE.MeshStandardMaterial({ color: 0xfcd5b5, roughness: 0.55 });
    const coat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const shirt = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.5 });
    const hairM = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.75 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.3 });
    const mouthM = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.4 });
    const glassM = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.3 });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 1.1, 24), coat); torso.position.y = 0.65; root.add(torso);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.2, 20), shirt); collar.position.y = 1.18; root.add(collar);
    const headG = new THREE.Group(); headG.position.set(0, 1.56, 0); root.add(headG);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 28, 28), skin); head.scale.set(0.96, 1.05, 0.96); headG.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.395, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.54), hairM); hair.position.y = 0.04; hair.rotation.x = -0.18; headG.add(hair);
    const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), dark); lEye.position.set(-0.13, 0.05, 0.34);
    const rEye = lEye.clone(); rEye.position.x = 0.13; headG.add(lEye, rEye);
    const lRim = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.011, 8, 20), glassM); lRim.position.set(-0.13, 0.05, 0.355);
    const rRim = lRim.clone(); rRim.position.x = 0.13; headG.add(lRim, rRim);
    const lBrow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.025), hairM); lBrow.position.set(-0.13, 0.16, 0.35);
    const rBrow = lBrow.clone(); rBrow.position.x = 0.13; headG.add(lBrow, rBrow);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.032, 0.03), mouthM); mouth.position.set(0, -0.13, 0.35); headG.add(mouth);
    const lArmP = new THREE.Group(); lArmP.position.set(-0.52, 1.08, 0);
    const lArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.55, 6, 12), coat); lArm.position.y = -0.32;
    const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), skin); lHand.position.y = -0.65; lArmP.add(lArm, lHand); root.add(lArmP);
    const rArmP = new THREE.Group(); rArmP.position.set(0.52, 1.08, 0);
    const rArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.55, 6, 12), coat); rArm.position.y = -0.32;
    const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), skin); rHand.position.y = -0.65; rArmP.add(rArm, rHand); root.add(rArmP);
    const ringM = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.018, 10, 40), ringM); ring.rotation.x = Math.PI / 2; ring.position.y = 0.06; root.add(ring);
    function resize() {
      const w = canvas.clientWidth || 300, h = canvas.clientHeight || 215;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    window.addEventListener('resize', resize); resize();
    let t = 0, nextBlink = 2.4;
    function loop() {
      requestAnimationFrame(loop); t += 0.016;
      root.position.y = Math.sin(t * 1.8) * 0.02;
      let ey = 1;
      if (t > nextBlink) { if (t - nextBlink < 0.14) ey = 0.12; else nextBlink = t + 2.2 + Math.random() * 2.5; }
      lEye.scale.y = ey; rEye.scale.y = ey;
      const emo = state.isListening ? 'listening' : state.emotion;
      let hx = 0, hy = 0, hz = 0, ba = 0, by = 0.16, raz = 0.15, rax = 0, laz = -0.15, lax = 0;
      if (emo === 'happy' || emo === 'encouraging') { by = 0.19; ba = 0.12; hz = Math.sin(t * 2) * 0.04; }
      else if (emo === 'thinking') { ba = -0.18; hz = 0.1; hy = -0.12; }
      else if (emo === 'listening') { hx = 0.08; hz = 0.06; by = 0.18; }
      if (state.gesture === 'point_board') { raz = 1.25; rax = -0.25; hy = 0.18; }
      else if (state.gesture === 'open_hands') { raz = 0.55; rax = -0.45; laz = -0.55; lax = -0.45; }
      else if (state.gesture === 'thinking_chin') { raz = 0.45; rax = -1.25; }
      else if (state.gesture === 'nod') { hx = Math.sin(t * 5) * 0.12; }
      headG.rotation.x += (hx - headG.rotation.x) * 0.1; headG.rotation.y += (hy - headG.rotation.y) * 0.1; headG.rotation.z += (hz - headG.rotation.z) * 0.1;
      lBrow.position.y += (by - lBrow.position.y) * 0.12; rBrow.position.y += (by - rBrow.position.y) * 0.12;
      lBrow.rotation.z += (ba - lBrow.rotation.z) * 0.12; rBrow.rotation.z += (-ba - rBrow.rotation.z) * 0.12;
      rArmP.rotation.z += (raz - rArmP.rotation.z) * 0.1; rArmP.rotation.x += (rax - rArmP.rotation.x) * 0.1;
      lArmP.rotation.z += (laz - lArmP.rotation.z) * 0.1; lArmP.rotation.x += (lax - lArmP.rotation.x) * 0.1;
      let msy = 1;
      if (state.isSpeaking) msy = 1 + (Math.abs(Math.sin(t * 16)) * 0.7 + Math.abs(Math.sin(t * 23)) * 0.5) * 2.4;
      mouth.scale.y += (msy - mouth.scale.y) * 0.35;
      mouth.scale.x = (emo === 'happy' || emo === 'encouraging') ? 1.25 : 1.0;
      const hex = parseInt((EMOTION_COLORS[emo] || '#38bdf8').replace('#',''), 16);
      rim.color.setHex(hex); ringM.color.setHex(hex);
      renderer.render(scene, camera);
    }
    loop();
  }
  function initFallback2D() {
    const ctx = canvas.getContext('2d'); let t = 0;
    function draw() {
      requestAnimationFrame(draw); t += 0.016;
      const w = canvas.width = canvas.clientWidth || 300, h = canvas.height = canvas.clientHeight || 215;
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h * 0.44 + Math.sin(t * 2) * 3;
      ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.ellipse(cx, cy + 68, 52, 32, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#fcd5b5'; ctx.beginPath(); ctx.arc(cx, cy, 36, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#09090b'; ctx.beginPath(); ctx.arc(cx - 12, cy - 4, 4, 0, Math.PI * 2); ctx.arc(cx + 12, cy - 4, 4, 0, Math.PI * 2); ctx.fill();
      const mh = state.isSpeaking ? 4 + Math.abs(Math.sin(t * 16)) * 9 : 3;
      ctx.fillStyle = '#be123c'; ctx.beginPath(); ctx.ellipse(cx, cy + 14, 10, mh, 0, 0, Math.PI * 2); ctx.fill();
    }
    draw();
  }
  if (typeof window.THREE !== 'undefined') { try { initThree(); } catch (_) { initFallback2D(); } } else { initFallback2D(); }

  function renderBoardAction(action) {
    if (!action || !action.type) return;
    const empty = document.getElementById('board-empty'); if (empty) empty.remove();
    const id = action.id || ('item-' + Date.now());
    if (action.type === 'title') {
      const h = document.createElement('div'); h.className = 'board-title'; h.textContent = action.content || action.label || 'Lesson'; boardScroll.appendChild(h);
    } else if (action.type === 'bullet' || action.type === 'code') {
      const el = document.createElement('div'); el.className = 'board-item'; el.dataset.boardId = id;
      const body = action.type === 'code'
        ? '<pre class="board-code">' + escapeHtml(action.content || '') + '</pre>'
        : '<div class="board-item-body">' + escapeHtml(action.content || '') + '</div>';
      el.innerHTML = '<div class="board-item-label"><span>' + escapeHtml(action.label || 'Step') + '</span><span class="board-item-ask">Tap to ask</span></div>' + body;
      el.addEventListener('click', () => emitToHost('board_tap', { id, label: action.label || 'Step', content: action.content || '' }));
      boardScroll.appendChild(el);
    } else if (action.type === 'diagram_node') {
      if (!state.diagramContainer) {
        const w = document.createElement('div'); w.className = 'board-item';
        w.innerHTML = '<div class="board-item-label"><span>Flow Diagram</span><span class="board-item-ask">Tap node</span></div><div class="diagram-row"></div>';
        boardScroll.appendChild(w); state.diagramContainer = w.querySelector('.diagram-row');
      }
      if (state.diagramContainer.children.length > 0) {
        const a = document.createElement('span'); a.className = 'diagram-arrow'; a.textContent = '→'; state.diagramContainer.appendChild(a);
      }
      const n = document.createElement('div'); n.className = 'diagram-node'; n.textContent = action.label || action.content || id;
      n.addEventListener('click', () => emitToHost('board_tap', { id, label: n.textContent, content: action.content || n.textContent }));
      state.diagramContainer.appendChild(n);
    } else if (action.type === 'animation') {
      const box = document.createElement('div'); box.className = 'anim-box';
      box.innerHTML = '<div class="anim-box-head">⚡ Live Simulation: ' + escapeHtml(action.animationId || 'interactive') + '</div><canvas class="anim-canvas"></canvas>';
      boardScroll.appendChild(box);
      const c = box.querySelector('canvas'), ctx = c.getContext('2d'); let t = 0;
      if (state.activeAnimRaf) cancelAnimationFrame(state.activeAnimRaf);
      function af() {
        state.activeAnimRaf = requestAnimationFrame(af); t += 0.02;
        const w = c.width = c.clientWidth || 320, h = c.height = 150;
        ctx.fillStyle = '#09090b'; ctx.fillRect(0, 0, w, h);
        const xs = [w * 0.18, w * 0.5, w * 0.82];
        ctx.strokeStyle = '#3f3f46'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(xs[0], 72); ctx.lineTo(xs[2], 72); ctx.stroke();
        const px = xs[0] + ((Math.sin(t * 2.2) + 1) / 2) * (xs[2] - xs[0]);
        ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(px, 72, 6, 0, Math.PI * 2); ctx.fill();
        ['Input', 'Process', 'Output'].forEach((lbl, i) => {
          ctx.fillStyle = '#18181b'; ctx.strokeStyle = '#818cf8'; ctx.fillRect(xs[i] - 38, 50, 76, 44); ctx.strokeRect(xs[i] - 38, 50, 76, 44);
          ctx.fillStyle = '#fafafa'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(lbl, xs[i], 76);
        });
      }
      af();
    } else if (action.type === 'checkpoint') {
      const quiz = document.createElement('div'); quiz.className = 'quiz-card';
      const opts = Array.isArray(action.options) ? action.options : [];
      const correctIdx = typeof action.correctIndex === 'number' ? action.correctIndex : 0;
      quiz.innerHTML = '<div class="board-item-label" style="color:#34d399"><span>Quick Check</span></div><div class="quiz-q">' + escapeHtml(action.question || '') + '</div><div class="quiz-opts"></div><div class="quiz-feedback" style="display:none"></div>';
      const ow = quiz.querySelector('.quiz-opts'), fb = quiz.querySelector('.quiz-feedback');
      opts.forEach((o, i) => {
        const b = document.createElement('button'); b.className = 'quiz-btn'; b.textContent = o;
        b.addEventListener('click', () => {
          const ok = i === correctIdx;
          ow.querySelectorAll('button').forEach((x, j) => { x.disabled = true; if (j === correctIdx) x.classList.add('correct'); else if (j === i && !ok) x.classList.add('wrong'); });
          fb.style.display = 'block'; fb.textContent = (ok ? 'Nice job! ' : 'Not quite — ') + (action.explanation || '');
          state.emotion = ok ? 'happy' : 'encouraging'; updateHud();
          emitToHost('quiz_answer', { correct: ok });
        });
        ow.appendChild(b);
      });
      boardScroll.appendChild(quiz);
    }
    boardScroll.scrollTop = boardScroll.scrollHeight;
  }

  window.ClassroomEngine = {
    resetBoard() { if (state.activeAnimRaf) cancelAnimationFrame(state.activeAnimRaf); state.diagramContainer = null; boardScroll.innerHTML = ''; subtitleBar.textContent = 'Preparing lesson...'; },
    applyBeat(beat) { if (!beat) return; state.emotion = beat.emotion || 'explaining'; state.gesture = beat.gesture || 'point_board'; if (beat.speak) subtitleBar.textContent = beat.speak; updateHud(); if (beat.boardAction) renderBoardAction(beat.boardAction); },
    setSpeaking(s) { state.isSpeaking = Boolean(s); },
    setListening(l) { state.isListening = Boolean(l); if (l) subtitleBar.textContent = 'Listening to your question...'; updateHud(); },
    setEmotion(e) { state.emotion = e || 'explaining'; updateHud(); },
  };
  updateHud();
})();
</script>
</body>
</html>''';
}
