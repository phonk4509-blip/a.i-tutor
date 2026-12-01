/**
 * Self-contained 3D Teacher (Three.js) + Interactive Digital Chalkboard HTML engine.
 * Runs identically in Next.js (iframe + postMessage) and Flutter WebView (TutorBridge).
 */
export function buildClassroomHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<title>Live AI Classroom</title>
<style>
  :root {
    --bg: #09090b;
    --surface: #18181b;
    --card: #27272a;
    --border: #3f3f46;
    --text: #fafafa;
    --muted: #a1a1aa;
    --sky: #38bdf8;
    --indigo: #818cf8;
    --emerald: #34d399;
    --amber: #fbbf24;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%; height: 100%;
    background: var(--bg);
    color: var(--text);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
    overflow: hidden;
    -webkit-tap-highlight-color: transparent;
  }
  .classroom {
    display: grid;
    grid-template-columns: 320px 1fr;
    width: 100%; height: 100%;
    gap: 12px;
    padding: 12px;
  }
  @media (max-width: 780px) {
    .classroom {
      grid-template-columns: 1fr;
      grid-template-rows: 220px 1fr;
      gap: 10px;
      padding: 8px;
    }
  }
  .teacher-stage {
    position: relative;
    background: radial-gradient(circle at 50% 35%, rgba(56,189,248,0.14), rgba(24,24,27,0.96) 72%);
    border: 1px solid var(--border);
    border-radius: 16px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  #teacher-canvas {
    width: 100%;
    height: 100%;
    display: block;
  }
  .teacher-hud {
    position: absolute;
    top: 10px; left: 10px; right: 10px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    pointer-events: none;
  }
  .emotion-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 999px;
    background: rgba(9,9,11,0.78);
    border: 1px solid var(--border);
    font-size: 11px;
    font-weight: 600;
    color: var(--sky);
    backdrop-filter: blur(8px);
    text-transform: capitalize;
  }
  .emotion-dot {
    width: 7px; height: 7px;
    border-radius: 50%;
    background: var(--sky);
    box-shadow: 0 0 8px var(--sky);
  }
  .subtitle-bar {
    position: absolute;
    left: 10px; right: 10px; bottom: 10px;
    padding: 8px 11px;
    border-radius: 10px;
    background: rgba(9,9,11,0.84);
    border: 1px solid rgba(63,63,70,0.9);
    font-size: 12px;
    line-height: 1.4;
    color: var(--text);
    backdrop-filter: blur(8px);
    max-height: 76px;
    overflow-y: auto;
    transition: opacity 0.2s ease-out;
  }
  .board-panel {
    position: relative;
    background:
      linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px),
      #0c0c10;
    background-size: 24px 24px;
    border: 1px solid var(--border);
    border-radius: 16px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .board-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    background: rgba(24,24,27,0.9);
    border-bottom: 1px solid var(--border);
    font-size: 12px;
    color: var(--muted);
  }
  .board-header strong {
    color: var(--text);
    font-size: 12.5px;
    display: flex;
    align-items: center;
    gap: 7px;
  }
  .tap-hint {
    font-size: 11px;
    color: var(--sky);
    background: rgba(56,189,248,0.1);
    border: 1px solid rgba(56,189,248,0.28);
    padding: 2px 8px;
    border-radius: 999px;
  }
  .board-scroll {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .board-empty {
    margin: auto;
    text-align: center;
    max-width: 340px;
    color: var(--muted);
    font-size: 13px;
    line-height: 1.5;
  }
  .board-empty h3 {
    color: var(--text);
    font-size: 15px;
    margin-bottom: 6px;
  }
  .board-title {
    font-size: 18px;
    font-weight: 700;
    color: var(--text);
    padding-bottom: 8px;
    border-bottom: 2px solid rgba(56,189,248,0.5);
    animation: slideUp 0.28s ease-out;
  }
  .board-item {
    background: rgba(24,24,27,0.9);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 11px 13px;
    cursor: pointer;
    transition: transform 0.16s ease-out, border-color 0.16s ease-out, box-shadow 0.16s ease-out;
    animation: slideUp 0.25s ease-out;
  }
  .board-item:hover, .board-item:active {
    border-color: var(--sky);
    transform: translateY(-1px);
  }
  .board-item.highlighted {
    border-color: var(--sky);
    box-shadow: 0 0 0 2px rgba(56,189,248,0.25), 0 8px 24px rgba(56,189,248,0.12);
    background: rgba(56,189,248,0.08);
  }
  .board-item-label {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--sky);
    margin-bottom: 4px;
    display: flex;
    justify-content: space-between;
  }
  .board-item-ask {
    font-size: 10px;
    color: var(--muted);
    font-weight: 500;
    text-transform: none;
  }
  .board-item-body {
    font-size: 13.5px;
    line-height: 1.5;
    color: var(--text);
    white-space: pre-wrap;
  }
  .board-code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12.5px;
    line-height: 1.55;
    color: #e4e4e7;
    background: #09090b;
    border: 1px solid #27272a;
    border-radius: 8px;
    padding: 10px 12px;
    overflow-x: auto;
    white-space: pre;
  }
  .diagram-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .diagram-node {
    background: rgba(129,140,248,0.12);
    border: 1px solid rgba(129,140,248,0.45);
    border-radius: 10px;
    padding: 8px 12px;
    font-size: 12.5px;
    font-weight: 600;
    color: var(--text);
    cursor: pointer;
    transition: border-color 0.16s, transform 0.16s;
  }
  .diagram-node:hover { border-color: var(--sky); transform: scale(1.02); }
  .diagram-arrow {
    color: var(--sky);
    font-weight: 700;
    font-size: 14px;
  }
  .anim-box {
    border: 1px solid var(--border);
    border-radius: 12px;
    overflow: hidden;
    background: #09090b;
    animation: slideUp 0.28s ease-out;
  }
  .anim-box-head {
    padding: 7px 11px;
    background: var(--surface);
    border-bottom: 1px solid var(--border);
    font-size: 11.5px;
    font-weight: 600;
    color: var(--indigo);
    display: flex;
    justify-content: space-between;
  }
  .anim-canvas {
    width: 100%;
    height: 165px;
    display: block;
  }
  .quiz-card {
    background: rgba(52,211,153,0.06);
    border: 1px solid rgba(52,211,153,0.35);
    border-radius: 12px;
    padding: 13px;
    animation: slideUp 0.28s ease-out;
  }
  .quiz-q {
    font-size: 13.5px;
    font-weight: 600;
    margin-bottom: 10px;
    color: var(--text);
  }
  .quiz-opts {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .quiz-btn {
    text-align: left;
    padding: 9px 11px;
    border-radius: 9px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: 12.5px;
    cursor: pointer;
    transition: border-color 0.15s, background 0.15s;
  }
  .quiz-btn:hover { border-color: var(--sky); }
  .quiz-btn.correct {
    border-color: var(--emerald);
    background: rgba(52,211,153,0.16);
    color: #ecfdf5;
  }
  .quiz-btn.wrong {
    border-color: #f87171;
    background: rgba(248,113,113,0.16);
  }
  .quiz-feedback {
    margin-top: 8px;
    font-size: 12px;
    color: var(--muted);
    line-height: 1.45;
  }
  @keyframes slideUp {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: translateY(0); }
  }
</style>
</head>
<body>
<div class="classroom">
  <!-- 3D Teacher Stage -->
  <div class="teacher-stage">
    <canvas id="teacher-canvas"></canvas>
    <div class="teacher-hud">
      <div class="emotion-pill" id="emotion-pill">
        <span class="emotion-dot" id="emotion-dot"></span>
        <span id="emotion-label">Ready</span>
      </div>
    </div>
    <div class="subtitle-bar" id="subtitle-bar">
      Ask a question with the mic or type below—I'll explain it step-by-step on the board!
    </div>
  </div>

  <!-- Interactive Digital Chalkboard -->
  <div class="board-panel">
    <div class="board-header">
      <strong><span>🧑‍🏫</span> Digital Chalkboard</strong>
      <span class="tap-hint">Tap any card to ask about it</span>
    </div>
    <div class="board-scroll" id="board-scroll">
      <div class="board-empty" id="board-empty">
        <h3>Interactive Classroom Ready</h3>
        <p>Tap the <strong>Mic</strong> to ask your teacher anything, or pick a topic. Diagrams, code, and 60fps animations will appear here step-by-step.</p>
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

  const state = {
    emotion: 'explaining',
    gesture: 'idle',
    isSpeaking: false,
    isListening: false,
    speechIntensity: 0,
    diagramNodes: [],
    diagramContainer: null,
    activeAnimRaf: null,
  };

  const EMOTION_COLORS = {
    explaining: '#38bdf8',
    happy: '#34d399',
    encouraging: '#34d399',
    thinking: '#fbbf24',
    surprised: '#f472b6',
    listening: '#818cf8',
  };

  function emitToHost(type, payload) {
    const msg = JSON.stringify({ type, payload });
    try {
      if (window.TutorBridge && typeof window.TutorBridge.postMessage === 'function') {
        window.TutorBridge.postMessage(msg);
      }
    } catch (_) {}
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ source: 'ai-tutor-classroom', type, payload }, '*');
      }
    } catch (_) {}
  }

  function updateEmotionHud() {
    const label = state.isListening ? 'Listening...' : state.emotion;
    const color = EMOTION_COLORS[state.isListening ? 'listening' : state.emotion] || '#38bdf8';
    emotionLabel.textContent = label;
    emotionDot.style.background = color;
    emotionDot.style.boxShadow = '0 0 8px ' + color;
  }

  // ---------------- 3D TEACHER (THREE.JS + FALLBACK) ----------------
  let useThree = typeof window.THREE !== 'undefined';
  let threeRefs = null;

  function initThreeTeacher() {
    const THREE = window.THREE;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 1.35, 3.6);
    camera.lookAt(0, 1.15, 0);

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.75);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xe0f2fe, 1.4);
    keyLight.position.set(2.5, 4, 3);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0x38bdf8, 2.2, 8);
    rimLight.position.set(-2, 2.2, -1.5);
    scene.add(rimLight);

    // Teacher Root Group
    const root = new THREE.Group();
    scene.add(root);

    // Materials
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfcd5b5, roughness: 0.55 });
    const coatMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.5 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.75 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.3 });
    const mouthMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.4 });
    const glassesMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.3 });

    // Torso
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 1.1, 24), coatMat);
    torso.position.y = 0.65;
    root.add(torso);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.2, 20), shirtMat);
    collar.position.y = 1.18;
    root.add(collar);

    // Head Pivot
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.56, 0);
    root.add(headGroup);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 32, 32), skinMat);
    head.scale.set(0.96, 1.05, 0.96);
    headGroup.add(head);

    // Hair cap
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.395, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.54),
      hairMat
    );
    hair.position.y = 0.04;
    hair.rotation.x = -0.18;
    headGroup.add(hair);

    // Eyes
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 16), darkMat);
    leftEye.position.set(-0.13, 0.05, 0.34);
    const rightEye = leftEye.clone();
    rightEye.position.x = 0.13;
    headGroup.add(leftEye, rightEye);

    // Glasses frames
    const leftRim = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.011, 10, 24), glassesMat);
    leftRim.position.set(-0.13, 0.05, 0.355);
    const rightRim = leftRim.clone();
    rightRim.position.x = 0.13;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.012, 0.012), glassesMat);
    bridge.position.set(0, 0.055, 0.36);
    headGroup.add(leftRim, rightRim, bridge);

    // Eyebrows
    const leftBrow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.025), hairMat);
    leftBrow.position.set(-0.13, 0.16, 0.35);
    const rightBrow = leftBrow.clone();
    rightBrow.position.x = 0.13;
    headGroup.add(leftBrow, rightBrow);

    // Mouth (dynamic lip-sync)
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.032, 0.03), mouthMat);
    mouth.position.set(0, -0.13, 0.35);
    headGroup.add(mouth);

    // Arms (Right = pointing arm toward board)
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.52, 1.08, 0);
    const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.55, 8, 16), coatMat);
    leftArm.position.y = -0.32;
    const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), skinMat);
    leftHand.position.y = -0.65;
    leftArmPivot.add(leftArm, leftHand);
    root.add(leftArmPivot);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.52, 1.08, 0);
    const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.55, 8, 16), coatMat);
    rightArm.position.y = -0.32;
    const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), skinMat);
    rightHand.position.y = -0.65;
    rightArmPivot.add(rightArm, rightHand);
    root.add(rightArmPivot);

    // Glowing podium ring
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.018, 12, 48), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.06;
    root.add(ring);

    threeRefs = {
      renderer, scene, camera, root, headGroup,
      leftEye, rightEye, leftBrow, rightBrow, mouth,
      leftArmPivot, rightArmPivot, rimLight, ringMat
    };

    function resize() {
      const w = canvas.clientWidth || 300;
      const h = canvas.clientHeight || 220;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    window.addEventListener('resize', resize);
    resize();

    let t = 0;
    let nextBlink = 2.5;
    function animate() {
      requestAnimationFrame(animate);
      const dt = 0.016;
      t += dt;

      // Subtle breathing
      root.position.y = Math.sin(t * 1.8) * 0.02;

      // Blinking
      let eyeScaleY = 1;
      if (t > nextBlink) {
        const blinkElapsed = t - nextBlink;
        if (blinkElapsed < 0.14) {
          eyeScaleY = 0.12;
        } else {
          nextBlink = t + 2.2 + Math.random() * 2.5;
        }
      }
      leftEye.scale.y = eyeScaleY;
      rightEye.scale.y = eyeScaleY;

      // Emotion targets
      let targetHeadX = 0, targetHeadY = 0, targetHeadZ = 0;
      let browAngle = 0, browY = 0.16;
      let targetRightArmZ = 0.15, targetRightArmX = 0;
      let targetLeftArmZ = -0.15, targetLeftArmX = 0;

      const emo = state.isListening ? 'listening' : state.emotion;
      if (emo === 'happy' || emo === 'encouraging') {
        browY = 0.19;
        browAngle = 0.12;
        targetHeadZ = Math.sin(t * 2) * 0.04;
      } else if (emo === 'thinking') {
        browAngle = -0.18;
        targetHeadZ = 0.1;
        targetHeadY = -0.12;
      } else if (emo === 'surprised') {
        browY = 0.21;
      } else if (emo === 'listening') {
        targetHeadX = 0.08;
        targetHeadZ = 0.06;
        browY = 0.18;
      }

      // Gesture targets
      const gest = state.gesture;
      if (gest === 'point_board') {
        targetRightArmZ = 1.25;
        targetRightArmX = -0.25;
        targetHeadY = 0.18;
      } else if (gest === 'open_hands') {
        targetRightArmZ = 0.55;
        targetRightArmX = -0.45;
        targetLeftArmZ = -0.55;
        targetLeftArmX = -0.45;
      } else if (gest === 'thinking_chin') {
        targetRightArmZ = 0.45;
        targetRightArmX = -1.25;
      } else if (gest === 'nod') {
        targetHeadX = Math.sin(t * 5) * 0.12;
      }

      // Lerp head & arms
      headGroup.rotation.x += (targetHeadX - headGroup.rotation.x) * 0.1;
      headGroup.rotation.y += (targetHeadY - headGroup.rotation.y) * 0.1;
      headGroup.rotation.z += (targetHeadZ - headGroup.rotation.z) * 0.1;
      leftBrow.position.y += (browY - leftBrow.position.y) * 0.12;
      rightBrow.position.y += (browY - rightBrow.position.y) * 0.12;
      leftBrow.rotation.z += (browAngle - leftBrow.rotation.z) * 0.12;
      rightBrow.rotation.z += (-browAngle - rightBrow.rotation.z) * 0.12;

      rightArmPivot.rotation.z += (targetRightArmZ - rightArmPivot.rotation.z) * 0.1;
      rightArmPivot.rotation.x += (targetRightArmX - rightArmPivot.rotation.x) * 0.1;
      leftArmPivot.rotation.z += (targetLeftArmZ - leftArmPivot.rotation.z) * 0.1;
      leftArmPivot.rotation.x += (targetLeftArmX - leftArmPivot.rotation.x) * 0.1;

      // Lip-sync mouth
      let mouthScaleY = 1;
      if (state.isSpeaking) {
        const wave = Math.abs(Math.sin(t * 16)) * 0.7 + Math.abs(Math.sin(t * 23)) * 0.5;
        mouthScaleY = 1.0 + wave * (1.8 + state.speechIntensity);
      }
      mouth.scale.y += (mouthScaleY - mouth.scale.y) * 0.35;
      mouth.scale.x = (emo === 'happy' || emo === 'encouraging') ? 1.25 : 1.0;

      // Ring & rim color
      const hex = parseInt((EMOTION_COLORS[emo] || '#38bdf8').replace('#', ''), 16);
      rimLight.color.setHex(hex);
      ringMat.color.setHex(hex);

      renderer.render(scene, camera);
    }
    animate();
  }

  function initFallback2DTeacher() {
    const ctx = canvas.getContext('2d');
    let t = 0;
    function draw() {
      requestAnimationFrame(draw);
      t += 0.016;
      const w = canvas.width = canvas.clientWidth || 300;
      const h = canvas.height = canvas.clientHeight || 220;
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2, cy = h * 0.45 + Math.sin(t * 2) * 3;
      const emo = state.isListening ? 'listening' : state.emotion;
      const accent = EMOTION_COLORS[emo] || '#38bdf8';

      // Glow
      const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 90);
      grad.addColorStop(0, accent + '44');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Shoulders
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 72, 54, 34, 0, Math.PI, 0);
      ctx.fill();

      // Head
      ctx.fillStyle = '#fcd5b5';
      ctx.beginPath();
      ctx.arc(cx, cy, 38, 0, Math.PI * 2);
      ctx.fill();

      // Eyes
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(cx - 13, cy - 4, 4, 0, Math.PI * 2);
      ctx.arc(cx + 13, cy - 4, 4, 0, Math.PI * 2);
      ctx.fill();

      // Mouth
      const mouthH = state.isSpeaking ? 4 + Math.abs(Math.sin(t * 16)) * 10 : 3;
      ctx.fillStyle = '#be123c';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 15, 11, mouthH, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    draw();
  }

  if (useThree) {
    try {
      initThreeTeacher();
    } catch (_) {
      initFallback2DTeacher();
    }
  } else {
    initFallback2DTeacher();
  }

  // ---------------- DIGITAL CHALKBOARD RENDERER ----------------
  function clearEmpty() {
    const empty = document.getElementById('board-empty');
    if (empty) empty.remove();
  }

  function makeTapCard(id, label, bodyHtml) {
    const el = document.createElement('div');
    el.className = 'board-item';
    el.dataset.boardId = id;
    el.innerHTML =
      '<div class="board-item-label"><span>' + escapeHtml(label) + '</span><span class="tap-ask board-item-ask">Tap to ask</span></div>' +
      bodyHtml;
    el.addEventListener('click', () => {
      highlightId(id);
      emitToHost('board_tap', { id, label, content: el.innerText.slice(0, 260) });
    });
    return el;
  }

  function highlightId(id) {
    document.querySelectorAll('.board-item.highlighted').forEach(n => n.classList.remove('highlighted'));
    if (!id) return;
    const target = document.querySelector('[data-board-id="' + CSS.escape(id) + '"]');
    if (target) {
      target.classList.add('highlighted');
      target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function startMiniCanvasAnim(canvasEl, animId) {
    const ctx = canvasEl.getContext('2d');
    let t = 0;
    function frame() {
      state.activeAnimRaf = requestAnimationFrame(frame);
      t += 0.02;
      const w = canvasEl.width = canvasEl.clientWidth || 360;
      const h = canvasEl.height = 165;
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, w, h);

      if (animId === 'binary-search') {
        const arr = [4, 9, 15, 22, 31, 44, 58, 70];
        const step = Math.floor(t * 0.6) % 3;
        const lows = [0, 4, 4], highs = [7, 7, 4], mids = [3, 5, 4];
        const boxW = Math.min(38, (w - 40) / arr.length);
        const startX = (w - boxW * arr.length) / 2;
        arr.forEach((v, i) => {
          const x = startX + i * boxW;
          const active = i >= lows[step] && i <= highs[step];
          const isMid = i === mids[step];
          ctx.fillStyle = isMid ? '#38bdf8' : active ? '#27272a' : '#121216';
          ctx.strokeStyle = isMid ? '#38bdf8' : '#3f3f46';
          ctx.fillRect(x + 2, 58, boxW - 4, 42);
          ctx.strokeRect(x + 2, 58, boxW - 4, 42);
          ctx.fillStyle = isMid ? '#09090b' : active ? '#fafafa' : '#52525b';
          ctx.font = 'bold 13px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(String(v), x + boxW / 2, 84);
        });
        ctx.fillStyle = '#38bdf8';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Target: 31  |  Checking mid index ' + mids[step], w / 2, 132);
      } else if (animId === 'how-loops-work') {
        const iter = Math.floor(t * 0.9) % 4;
        for (let i = 0; i < 4; i++) {
          const x = 40 + i * ((w - 80) / 4);
          ctx.fillStyle = i === iter ? 'rgba(56,189,248,0.22)' : '#18181b';
          ctx.strokeStyle = i === iter ? '#38bdf8' : '#3f3f46';
          ctx.fillRect(x, 54, 54, 44);
          ctx.strokeRect(x, 54, 54, 44);
          ctx.fillStyle = '#fafafa';
          ctx.font = 'bold 12px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('i = ' + i, x + 27, 80);
        }
        ctx.strokeStyle = '#818cf8';
        ctx.beginPath();
        ctx.arc(w / 2, 118, 22, 0, Math.PI, false);
        ctx.stroke();
        ctx.fillStyle = '#818cf8';
        ctx.font = '12px sans-serif';
        ctx.fillText('Looping... iteration ' + (iter + 1) + ' of 4', w / 2, 152);
      } else {
        // Packet / Node flow animation (Internet, Databases, Arrays, etc.)
        const nodes = ['Client', 'Router / API', 'Server / DB'];
        const xs = [w * 0.16, w * 0.5, w * 0.84];
        ctx.strokeStyle = '#3f3f46';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(xs[0], 78);
        ctx.lineTo(xs[2], 78);
        ctx.stroke();

        const px = xs[0] + ((Math.sin(t * 2.2) + 1) / 2) * (xs[2] - xs[0]);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(px, 78, 7, 0, Math.PI * 2);
        ctx.fill();

        nodes.forEach((n, idx) => {
          ctx.fillStyle = '#18181b';
          ctx.strokeStyle = '#818cf8';
          ctx.fillRect(xs[idx] - 44, 54, 88, 48);
          ctx.strokeRect(xs[idx] - 44, 54, 88, 48);
          ctx.fillStyle = '#fafafa';
          ctx.font = 'bold 11.5px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(n, xs[idx], 82);
        });
      }
    }
    if (state.activeAnimRaf) cancelAnimationFrame(state.activeAnimRaf);
    frame();
  }

  function renderBoardAction(action) {
    if (!action || !action.type) return;
    clearEmpty();
    const id = action.id || ('item-' + Date.now());

    if (action.type === 'title') {
      const h = document.createElement('div');
      h.className = 'board-title';
      h.textContent = action.content || action.label || 'Lesson';
      boardScroll.appendChild(h);
    } else if (action.type === 'bullet') {
      const card = makeTapCard(
        id,
        action.label || 'Key Idea',
        '<div class="board-item-body">' + escapeHtml(action.content || '') + '</div>'
      );
      boardScroll.appendChild(card);
    } else if (action.type === 'code') {
      const card = makeTapCard(
        id,
        (action.label || 'Code') + (action.language ? ' (' + action.language + ')' : ''),
        '<pre class="board-code">' + escapeHtml(action.content || '') + '</pre>'
      );
      boardScroll.appendChild(card);
    } else if (action.type === 'diagram_node') {
      if (!state.diagramContainer) {
        const wrap = document.createElement('div');
        wrap.className = 'board-item';
        wrap.innerHTML = '<div class="board-item-label"><span>Flow Diagram</span><span class="board-item-ask">Tap any node</span></div><div class="diagram-row"></div>';
        boardScroll.appendChild(wrap);
        state.diagramContainer = wrap.querySelector('.diagram-row');
      }
      if (state.diagramContainer.children.length > 0) {
        const arrow = document.createElement('span');
        arrow.className = 'diagram-arrow';
        arrow.textContent = '→';
        state.diagramContainer.appendChild(arrow);
      }
      const node = document.createElement('div');
      node.className = 'diagram-node';
      node.dataset.boardId = id;
      node.textContent = action.label || action.content || id;
      node.addEventListener('click', () => {
        emitToHost('board_tap', { id, label: node.textContent, content: action.content || node.textContent });
      });
      state.diagramContainer.appendChild(node);
    } else if (action.type === 'highlight') {
      highlightId(action.id);
    } else if (action.type === 'animation') {
      const box = document.createElement('div');
      box.className = 'anim-box';
      box.innerHTML =
        '<div class="anim-box-head"><span>⚡ Live 60fps Simulation</span><span>' + escapeHtml(action.animationId || 'interactive') + '</span></div>' +
        '<canvas class="anim-canvas"></canvas>';
      boardScroll.appendChild(box);
      startMiniCanvasAnim(box.querySelector('canvas'), action.animationId || 'internet');
    } else if (action.type === 'checkpoint') {
      const quiz = document.createElement('div');
      quiz.className = 'quiz-card';
      const opts = Array.isArray(action.options) ? action.options : [];
      const correctIdx = typeof action.correctIndex === 'number' ? action.correctIndex : 0;
      quiz.innerHTML =
        '<div class="board-item-label" style="color:#34d399"><span>Quick Understanding Check</span></div>' +
        '<div class="quiz-q">' + escapeHtml(action.question || 'Check your understanding:') + '</div>' +
        '<div class="quiz-opts"></div>' +
        '<div class="quiz-feedback" style="display:none"></div>';
      const optsWrap = quiz.querySelector('.quiz-opts');
      const fb = quiz.querySelector('.quiz-feedback');
      opts.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.className = 'quiz-btn';
        btn.textContent = opt;
        btn.addEventListener('click', () => {
          const isRight = idx === correctIdx;
          optsWrap.querySelectorAll('button').forEach((b, j) => {
            b.disabled = true;
            if (j === correctIdx) b.classList.add('correct');
            else if (j === idx && !isRight) b.classList.add('wrong');
          });
          fb.style.display = 'block';
          fb.textContent = (isRight ? 'Nice job! ' : 'Not quite — ') + (action.explanation || '');
          state.emotion = isRight ? 'happy' : 'encouraging';
          state.gesture = isRight ? 'nod' : 'open_hands';
          updateEmotionHud();
          emitToHost('quiz_answer', { correct: isRight, question: action.question });
        });
        optsWrap.appendChild(btn);
      });
      boardScroll.appendChild(quiz);
    }

    boardScroll.scrollTop = boardScroll.scrollHeight;
  }

  // ---------------- PUBLIC ENGINE API ----------------
  window.ClassroomEngine = {
    resetBoard() {
      if (state.activeAnimRaf) cancelAnimationFrame(state.activeAnimRaf);
      state.diagramContainer = null;
      boardScroll.innerHTML = '';
      subtitleBar.textContent = 'Preparing your lesson...';
    },
    applyBeat(beat) {
      if (!beat) return;
      state.emotion = beat.emotion || 'explaining';
      state.gesture = beat.gesture || 'point_board';
      if (beat.speak) subtitleBar.textContent = beat.speak;
      updateEmotionHud();
      if (beat.boardAction) renderBoardAction(beat.boardAction);
    },
    setSpeaking(speaking, intensity) {
      state.isSpeaking = Boolean(speaking);
      state.speechIntensity = typeof intensity === 'number' ? intensity : 0.6;
    },
    setListening(listening) {
      state.isListening = Boolean(listening);
      if (listening) {
        subtitleBar.textContent = 'Listening to your question...';
      }
      updateEmotionHud();
    },
    setEmotion(emotion) {
      state.emotion = emotion || 'explaining';
      updateEmotionHud();
    },
  };

  window.addEventListener('message', (event) => {
    const data = event.data;
    if (!data || !data.cmd) return;
    if (data.cmd === 'resetBoard') window.ClassroomEngine.resetBoard();
    if (data.cmd === 'applyBeat') window.ClassroomEngine.applyBeat(data.beat);
    if (data.cmd === 'setSpeaking') window.ClassroomEngine.setSpeaking(data.speaking, data.intensity);
    if (data.cmd === 'setListening') window.ClassroomEngine.setListening(data.listening);
    if (data.cmd === 'setEmotion') window.ClassroomEngine.setEmotion(data.emotion);
  });

  updateEmotionHud();
})();
</script>
</body>
</html>`;
}
