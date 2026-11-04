export type ComposedAnimation = {
  name: string;
  html: string;
  scene: string;
  /** false when no built-in scene matched the idea (html is a generic aurora fallback) */
  matched: boolean;
};

type Palette = { main: string; second: string; accent: string };

const COLOR_WORDS: Record<string, string> = {
  red: "#ff4d6d",
  orange: "#ff9a3c",
  yellow: "#ffd93d",
  gold: "#f5c518",
  golden: "#f5c518",
  green: "#3ddc84",
  lime: "#a3e635",
  blue: "#4cc9f0",
  indigo: "#6366f1",
  purple: "#b388ff",
  violet: "#9d4edd",
  pink: "#ff6ec7",
  magenta: "#e040fb",
  cyan: "#22d3ee",
  teal: "#2dd4bf",
  white: "#f8fafc",
};

const COLOR_FALLBACKS: Record<string, Palette> = {
  fireworks: { main: "#ff6ec7", second: "#4cc9f0", accent: "#ffd93d" },
  neon: { main: "#ff2d95", second: "#22d3ee", accent: "#b388ff" },
  space: { main: "#8ecae6", second: "#c77dff", accent: "#ffd93d" },
  matrix: { main: "#00ff41", second: "#7dffb2", accent: "#c8ffd9" },
  rain: { main: "#7dd3fc", second: "#38bdf8", accent: "#e0f2fe" },
  snow: { main: "#e0f2fe", second: "#bae6fd", accent: "#f8fafc" },
  ocean: { main: "#22d3ee", second: "#3b82f6", accent: "#a5f3fc" },
  flame: { main: "#ff9a3c", second: "#ffd93d", accent: "#ff4d2e" },
  hearts: { main: "#ff6ec7", second: "#ff8fa3", accent: "#ffd6e0" },
  particles: { main: "#c77dff", second: "#ffd93d", accent: "#22d3ee" },
  bounce: { main: "#4cc9f0", second: "#ffd93d", accent: "#ff6ec7" },
  database: { main: "#38bdf8", second: "#a78bfa", accent: "#34d399" },
  internet: { main: "#38bdf8", second: "#a78bfa", accent: "#34d399" },
  loop: { main: "#38bdf8", second: "#fbbf24", accent: "#34d399" },
  array: { main: "#38bdf8", second: "#c084fc", accent: "#34d399" },
  callstack: { main: "#38bdf8", second: "#f472b6", accent: "#34d399" },
  train: { main: "#38bdf8", second: "#f59e0b", accent: "#ef4444" },
  cat: { main: "#f97316", second: "#f43f5e", accent: "#fef08a" },
  concept: { main: "#38bdf8", second: "#818cf8", accent: "#34d399" },
  aurora: { main: "#4ade80", second: "#22d3ee", accent: "#c77dff" },
};

type Route = {
  id: string;
  label: string;
  kws: string[];
  build: (palette: Palette, text: string) => string;
};

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wordMatch(idea: string, kws: string[]): boolean {
  const src = idea.toLowerCase();
  return kws.some(kw =>
    new RegExp(
      `(?:^|[^a-z0-9])${kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9])`,
      "i",
    ).test(src),
  );
}

function extractPalette(idea: string, scene: string): Palette {
  const fallback = COLOR_FALLBACKS[scene] ?? COLOR_FALLBACKS.aurora;
  const words = idea.toLowerCase().split(/[^a-z0-9#]+/).filter(Boolean);
  const found: string[] = [];
  for (const w of words) {
    const hex = COLOR_WORDS[w];
    if (hex && !found.includes(hex)) found.push(hex);
  }
  if (found.length === 0) return fallback;
  return {
    main: found[0],
    second: found[1] ?? fallback.second,
    accent: found[2] ?? fallback.accent,
  };
}

function extractText(idea: string, fallback: string): string {
  const quoted = idea.match(/["“']([^"”']{1,32})["”']/);
  if (quoted?.[1]) return quoted[1].trim();
  const afterWord = idea.match(
    /\b(?:name|called|says?|reads?|text|word)\s+(?:is\s+)?([A-Za-z0-9 !?'&.-]{1,32})/i,
  );
  if (afterWord?.[1]) return afterWord[1].trim().replace(/[.,!?]+$/, "");
  return fallback;
}

function titleFrom(idea: string, label: string): string {
  const clean = idea.trim().replace(/\s+/g, " ");
  if (!clean) return label;
  const capped = clean.length > 60 ? `${clean.slice(0, 57)}...` : clean;
  return capped.charAt(0).toUpperCase() + capped.slice(1);
}

const SHARED_AUDIO = `
function tone(freq,dur,type,vol,when){
  if(!ac)return;
  type=type||"sine";vol=vol==null?0.12:vol;when=when||0;
  const o=ac.createOscillator(),g=ac.createGain();
  o.type=type;o.frequency.value=freq;
  const s=ac.currentTime+when;
  g.gain.setValueAtTime(0.0001,s);
  g.gain.exponentialRampToValueAtTime(vol,s+0.01);
  g.gain.exponentialRampToValueAtTime(0.0001,s+dur);
  o.connect(g);g.connect(ac.destination);o.start(s);o.stop(s+dur+0.05);
}
function noise(dur,vol,freq,q,type){
  if(!ac)return;
  type=type||"bandpass";freq=freq||800;q=q||1;
  const n=ac.createBufferSource();
  const len=Math.max(1,Math.floor(ac.sampleRate*dur));
  const buf=ac.createBuffer(1,len,ac.sampleRate);
  const d=buf.getChannelData(0);
  for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);
  n.buffer=buf;
  const f=ac.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;
  const g=ac.createGain();g.gain.value=vol==null?0.2:vol;
  n.connect(f);f.connect(g);g.connect(ac.destination);n.start();
}
function pad(freqs,vol){
  if(!ac)return;
  freqs.forEach(function(fr,i){
    const o=ac.createOscillator(),g=ac.createGain();
    o.type="sine";o.frequency.value=fr;
    g.gain.value=0.0001;
    const lfo=ac.createOscillator(),lg=ac.createGain();
    lfo.frequency.value=0.06+i*0.03;lg.gain.value=vol;
    lfo.connect(lg);lg.connect(g.gain);
    g.gain.setValueAtTime(0.0001,ac.currentTime);
    g.gain.linearRampToValueAtTime(vol,ac.currentTime+2);
    o.connect(g);g.connect(ac.destination);
    o.start();lfo.start();
  });
}
function loopNoise(freq,q,vol,type){
  if(!ac)return;
  const n=ac.createBufferSource();
  const len=ac.sampleRate*3;
  const buf=ac.createBuffer(1,len,ac.sampleRate);
  const d=buf.getChannelData(0);
  for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
  n.buffer=buf;n.loop=true;
  const f=ac.createBiquadFilter();f.type=type||"lowpass";f.frequency.value=freq;f.Q.value=q||1;
  const g=ac.createGain();g.gain.value=vol;
  n.connect(f);f.connect(g);g.connect(ac.destination);n.start();
  return g;
}
`;

function doc(title: string, css: string, js: string): string {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#0b1020;font-family:system-ui,sans-serif}
canvas{display:block}
#overlay{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(8,10,18,.93);color:#e8ecf8;cursor:pointer;z-index:2;user-select:none}
#overlay .box{text-align:center}
#overlay .play{font-size:52px;line-height:1}
#overlay .hint{font-size:15px;margin-top:12px;opacity:.85}
${css}
</style>
</head>
<body>
<canvas id="c"></canvas>
<div id="overlay"><div class="box"><div class="play">▶</div><div class="hint">Click to start (enables sound)</div></div></div>
<script>
const cv=document.getElementById("c"),cx=cv.getContext("2d");
let W=0,H=0,ac=null,t=0;
function resize(){W=cv.width=innerWidth;H=cv.height=innerHeight}
addEventListener("resize",resize);resize();
${SHARED_AUDIO}
${js}
document.getElementById("overlay").addEventListener("click",function(){
  try{ac=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}
  this.remove();
  start();
});
</script>
</body>
</html>`;
}

const fireworks = (p: Palette): string =>
  doc(
    "Fireworks",
    "",
    `
const COLS=["${p.main}","${p.second}","${p.accent}","#ffffff","#ffd93d"];
let rockets=[],sparks=[],nextLaunch=20;
function launch(){
  rockets.push({x:W*(0.15+Math.random()*0.7),y:H+8,
    vx:(Math.random()-0.5)*1.2,vy:-(H*(0.42+Math.random()*0.28)),
    col:COLS[Math.floor(Math.random()*COLS.length)]});
}
function explode(r){
  const n=55+Math.floor(Math.random()*45);
  for(let i=0;i<n;i++){
    const a=Math.random()*Math.PI*2,sp=1+Math.random()*5.5;
    sparks.push({x:r.x,y:r.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:1,col:r.col});
  }
  noise(0.45,0.3,200,0.7,"lowpass");
  tone(65,0.3,"sine",0.22);
}
function start(){
  cx.fillStyle="#0b1020";cx.fillRect(0,0,W,H);
  (function loop(){
    t++;
    cx.fillStyle="rgba(11,16,32,0.22)";cx.fillRect(0,0,W,H);
    if(t>=nextLaunch){launch();nextLaunch=t+35+Math.floor(Math.random()*55);}
    rockets=rockets.filter(function(r){
      r.x+=r.vx;r.y+=r.vy;r.vy+=0.055;
      cx.fillStyle=r.col;cx.fillRect(r.x-1.5,r.y-1.5,3,3);
      if(r.vy>=-1){explode(r);return false;}
      return true;
    });
    sparks=sparks.filter(function(s){
      s.x+=s.vx;s.y+=s.vy;s.vy+=0.045;s.vx*=0.985;s.life-=0.011;
      if(s.life<=0)return false;
      cx.globalAlpha=Math.max(0,s.life);
      cx.fillStyle=s.col;
      cx.beginPath();cx.arc(s.x,s.y,2.2,0,7);cx.fill();
      cx.globalAlpha=1;
      return true;
    });
    requestAnimationFrame(loop);
  })();
}`,
  );

const neon = (p: Palette, text: string): string =>
  doc(
    `Neon ${text}`,
    "",
    `
const TEXT=${JSON.stringify(text)};
let size=120,flick=1,flickNext=30,hum=false;
function fit(){
  size=Math.min(H*0.34,W*0.86/Math.max(1,TEXT.length*0.62));
}
fit();
addEventListener("resize",fit);
function start(){
  if(!hum){
    hum=true;
    const o=ac.createOscillator(),g=ac.createGain(),f=ac.createBiquadFilter();
    o.type="sawtooth";o.frequency.value=58;
    f.type="lowpass";f.frequency.value=220;
    g.gain.value=0.035;
    o.connect(f);f.connect(g);g.connect(ac.destination);o.start();
  }
  (function loop(){
    t++;
    cx.fillStyle="#0a0a12";cx.fillRect(0,0,W,H);
    if(t>flickNext){
      flick=Math.random()<0.09?0.3:1;
      flickNext=t+12+Math.floor(Math.random()*45);
      if(flick<1)tone(1400,0.05,"square",0.05);
    }
    cx.save();
    cx.globalAlpha=flick;
    cx.font="700 "+size+"px system-ui,sans-serif";
    cx.textAlign="center";cx.textBaseline="middle";
    cx.shadowColor="${p.main}";
    cx.shadowBlur=38;
    cx.fillStyle="${p.second}";
    cx.fillText(TEXT,W/2,H/2);
    cx.shadowBlur=14;
    cx.fillStyle="#ffffff";
    cx.fillText(TEXT,W/2,H/2);
    cx.restore();
    requestAnimationFrame(loop);
  })();
}`,
  );

const space = (p: Palette): string =>
  doc(
    "Space",
    "",
    `
const stars=[];
for(let i=0;i<140;i++)stars.push({x:Math.random(),y:Math.random(),z:Math.random()*0.8+0.2,ph:Math.random()*7});
let shoot=-999,shootX=0,shootY=0;
function start(){
  pad([110,164.8,220],0.035);
  (function loop(){
    t++;
    cx.fillStyle="rgba(5,6,16,0.4)";cx.fillRect(0,0,W,H);
    for(const s of stars){
      s.x-=0.00012*s.z;
      if(s.x<0)s.x+=1;
      const a=0.35+0.65*Math.abs(Math.sin(t*0.02+s.ph));
      cx.globalAlpha=a*(0.4+s.z*0.6);
      cx.fillStyle=s.z>0.7?"#ffffff":"${p.main}";
      cx.fillRect(s.x*W,s.y*H,s.z*2+0.6,s.z*2+0.6);
    }
    cx.globalAlpha=1;
    const nx=W*0.72+Math.sin(t*0.004)*20,ny=H*0.3+Math.cos(t*0.005)*14;
    const g=cx.createRadialGradient(nx,ny,4,nx,ny,Math.min(W,H)*0.22);
    g.addColorStop(0,"${p.second}66");g.addColorStop(1,"transparent");
    cx.fillStyle=g;cx.fillRect(0,0,W,H);
    const g2=cx.createRadialGradient(W*0.2,H*0.7,6,W*0.2,H*0.7,Math.min(W,H)*0.26);
    g2.addColorStop(0,"${p.accent}44");g2.addColorStop(1,"transparent");
    cx.fillStyle=g2;cx.fillRect(0,0,W,H);
    if(t-shoot>420){shoot=t;shootX=Math.random()*W*0.7;shootY=Math.random()*H*0.4;noise(0.35,0.1,3000,2,"highpass");}
    const st=t-shoot;
    if(st<26){
      const pr=st/26;
      cx.strokeStyle="rgba(255,255,255,"+(1-pr)+")";
      cx.lineWidth=2;
      cx.beginPath();
      cx.moveTo(shootX+pr*260,shootY+pr*130);
      cx.lineTo(shootX+pr*260+40,shootY+pr*130+20);
      cx.stroke();
    }
    requestAnimationFrame(loop);
  })();
}`,
  );

const matrix = (p: Palette): string =>
  doc(
    "Matrix",
    "",
    `
const SET="アイウエオカキクケコサシスセソ0123456789ABCDEF";
const STEP=15;
let cols=[];
function init(){cols=[];const n=Math.floor(W/STEP);for(let i=0;i<n;i++)cols.push({x:i*STEP+STEP/2,y:-Math.random()*H,sp:2.5+Math.random()*3.5,trail:[]});}
init();addEventListener("resize",init);
function start(){
  (function loop(){
    t++;
    cx.fillStyle="rgba(2,8,6,0.16)";cx.fillRect(0,0,W,H);
    cx.font="14px monospace";cx.textAlign="center";
    for(const c of cols){
      c.y+=c.sp;
      const ch=SET[Math.floor(Math.random()*SET.length)];
      c.trail.push({y:c.y,c:ch});
      if(c.trail.length>16)c.trail.shift();
      for(let i=0;i<c.trail.length;i++){
        const it=c.trail[i];
        if(it.y<-10||it.y>H+10)continue;
        const head=i===c.trail.length-1;
        cx.fillStyle=head?"#eaffef":"${p.main}";
        cx.globalAlpha=head?1:(i/c.trail.length)*0.75;
        cx.fillText(it.c,c.x,it.y);
      }
      cx.globalAlpha=1;
      if(c.y>H+160)c.y=-Math.random()*160;
      if(Math.random()<0.018)tone(500+Math.random()*900,0.04,"square",0.025);
    }
    requestAnimationFrame(loop);
  })();
}`,
  );

const rain = (p: Palette): string =>
  doc(
    "Rain",
    "",
    `
const drops=[],splashes=[];
for(let i=0;i<320;i++)drops.push({x:Math.random()*1.4-0.2,y:Math.random(),len:8+Math.random()*14,sp:9+Math.random()*8});
let flash=0,thunderAt=0,ambient=null;
function start(){
  ambient=loopNoise(1400,0.7,0.07,"lowpass");
  (function loop(){
    t++;
    cx.fillStyle="#0b1220";cx.fillRect(0,0,W,H);
    if(t>thunderAt){flash=8;thunderAt=t+500+Math.floor(Math.random()*700);}
    if(flash>0){cx.fillStyle="rgba(220,235,255,"+(flash/8)*0.55+")";cx.fillRect(0,0,W,H);if(flash===8)noise(1.1,0.35,110,0.6,"lowpass");flash--;}
    cx.strokeStyle="${p.main}";cx.lineWidth=1.2;
    cx.beginPath();
    for(const d of drops){
      d.y+=(d.sp*0.011);d.x-=0.004;
      if(d.y>1){d.y=-0.05;d.x=Math.random()*1.4-0.2;
        if(Math.random()<0.06)splashes.push({x:d.x*W,y:H-6-Math.random()*30,r:1,life:1});}
      const x=d.x*W,y=d.y*H;
      cx.moveTo(x,y);cx.lineTo(x+d.len*0.35,y+d.len);
    }
    cx.stroke();
    for(let i=splashes.length-1;i>=0;i--){
      const s=splashes[i];s.r+=0.7;s.life-=0.03;
      if(s.life<=0){splashes.splice(i,1);continue;}
      cx.globalAlpha=s.life*0.6;
      cx.strokeStyle="${p.accent}";
      cx.beginPath();cx.ellipse(s.x,s.y,s.r,s.r*0.35,0,0,7);cx.stroke();
      cx.globalAlpha=1;
    }
    cx.fillStyle="${p.second}44";
    for(let i=0;i<18;i++){
      const x=(i*97+t*1.7)%W;
      cx.fillRect(x,H-3-(i%3),2,2);
    }
    requestAnimationFrame(loop);
  })();
}`,
  );

const snow = (p: Palette): string =>
  doc(
    "Snow",
    "",
    `
const flakes=[];
for(let i=0;i<170;i++)flakes.push({x:Math.random(),y:Math.random(),r:1+Math.random()*3,sp:0.001+Math.random()*0.002,ph:Math.random()*7});
const SCALE=[523.25,587.33,659.25,783.99,880];
let nextChime=80;
function start(){
  (function loop(){
    t++;
    const g=cx.createLinearGradient(0,0,0,H);
    g.addColorStop(0,"#0b1424");g.addColorStop(1,"#122036");
    cx.fillStyle=g;cx.fillRect(0,0,W,H);
    for(const f of flakes){
      f.y+=f.sp;f.x+=Math.sin(t*0.01+f.ph)*0.0007;
      if(f.y>1){f.y=-0.03;f.x=Math.random();}
      cx.globalAlpha=0.5+f.r*0.15;
      cx.fillStyle="${p.main}";
      cx.beginPath();cx.arc(f.x*W,f.y*H,f.r,0,7);cx.fill();
    }
    cx.globalAlpha=1;
    if(t>nextChime){
      tone(SCALE[Math.floor(Math.random()*SCALE.length)],0.7,"sine",0.05);
      nextChime=t+70+Math.floor(Math.random()*110);
    }
    requestAnimationFrame(loop);
  })();
}`,
  );

const ocean = (p: Palette): string =>
  doc(
    "Ocean",
    "",
    `
let swell=null;
function start(){
  swell=loopNoise(480,0.8,0.06,"bandpass");
  if(swell){
    const lfo=ac.createOscillator(),lg=ac.createGain();
    lfo.frequency.value=0.11;lg.gain.value=0.05;
    lfo.connect(lg);lg.connect(swell.gain);lfo.start();
  }
  (function loop(){
    t++;
    const sky=cx.createLinearGradient(0,0,0,H*0.55);
    sky.addColorStop(0,"#0e1a33");sky.addColorStop(1,"#1c3358");
    cx.fillStyle=sky;cx.fillRect(0,0,W,H);
    cx.fillStyle="${p.accent}cc";
    cx.beginPath();cx.arc(W*0.78,H*0.22,Math.min(W,H)*0.07,0,7);cx.fill();
    cx.fillStyle="rgba(165,243,252,0.12)";
    cx.beginPath();cx.arc(W*0.78,H*0.22,Math.min(W,H)*0.13,0,7);cx.fill();
    const layers=[{base:0.55,amp:16,freq:0.008,sp:0.02,col:"${p.second}"},
                  {base:0.68,amp:24,freq:0.006,sp:0.014,col:"${p.main}"},
                  {base:0.84,amp:30,freq:0.005,sp:0.009,col:"#0e7490"}];
    for(const L of layers){
      cx.fillStyle=L.col;
      cx.beginPath();cx.moveTo(0,H);
      for(let x=0;x<=W;x+=8){
        const y=H*L.base+Math.sin(x*L.freq+t*L.sp)*L.amp+Math.sin(x*L.freq*2.3+t*L.sp*1.7)*L.amp*0.4;
        cx.lineTo(x,y);
      }
      cx.lineTo(W,H);cx.closePath();cx.fill();
      cx.strokeStyle="rgba(255,255,255,0.25)";cx.lineWidth=1.4;
      cx.beginPath();
      for(let x=0;x<=W;x+=8){
        const y=H*L.base+Math.sin(x*L.freq+t*L.sp)*L.amp+Math.sin(x*L.freq*2.3+t*L.sp*1.7)*L.amp*0.4;
        x===0?cx.moveTo(x,y):cx.lineTo(x,y);
      }
      cx.stroke();
    }
    cx.fillStyle="rgba(255,255,255,0.7)";
    for(let i=0;i<14;i++){
      const x=((i*173+t*0.6)%W);
      const y=H*0.68+Math.sin(x*0.006+t*0.02)*24-4;
      cx.fillRect(x,y,3,3);
    }
    requestAnimationFrame(loop);
  })();
}`,
  );

const flame = (p: Palette): string =>
  doc(
    "Campfire",
    "",
    `
const parts=[],embers=[];
function spawn(){
  parts.push({x:W/2+(Math.random()-0.5)*46,y:H*0.82,
    vx:(Math.random()-0.5)*0.6,vy:-(1.4+Math.random()*2),
    life:1,r:14+Math.random()*18});
}
let crackle=0;
function start(){
  loopNoise(110,0.8,0.05,"lowpass");
  (function loop(){
    t++;
    cx.fillStyle="rgba(10,8,8,0.3)";cx.fillRect(0,0,W,H);
    cx.fillStyle="#3b2417";
    cx.save();cx.translate(W/2,H*0.86);cx.rotate(0.12);
    cx.fillRect(-70,-9,140,18);cx.restore();
    cx.save();cx.translate(W/2,H*0.88);cx.rotate(-0.16);
    cx.fillRect(-62,-8,124,16);cx.restore();
    for(let i=0;i<4;i++)spawn();
    for(let i=parts.length-1;i>=0;i--){
      const q=parts[i];
      q.x+=q.vx+Math.sin((t+i)*0.08)*0.5;q.y+=q.vy;q.life-=0.02;q.r*=0.985;
      if(q.life<=0){parts.splice(i,1);continue;}
      const col=q.life>0.7?"${p.accent}":q.life>0.4?"${p.main}":"${p.second}";
      cx.globalAlpha=q.life*0.85;
      cx.fillStyle=col;
      cx.beginPath();cx.arc(q.x,q.y,q.r,0,7);cx.fill();
    }
    cx.globalAlpha=1;
    if(Math.random()<0.3)embers.push({x:W/2+(Math.random()-0.5)*50,y:H*0.82,life:1,ph:Math.random()*7});
    for(let i=embers.length-1;i>=0;i--){
      const e=embers[i];e.y-=1.2;e.life-=0.008;e.x+=Math.sin(t*0.05+e.ph)*0.8;
      if(e.life<=0){embers.splice(i,1);continue;}
      cx.globalAlpha=e.life;cx.fillStyle="${p.second}";
      cx.fillRect(e.x,e.y,2,2);
    }
    cx.globalAlpha=1;
    crackle--;
    if(crackle<=0){
      noise(0.04,0.12,2400+Math.random()*3000,3,"highpass");
      crackle=6+Math.floor(Math.random()*22);
    }
    requestAnimationFrame(loop);
  })();
}`,
  );

const hearts = (p: Palette): string =>
  doc(
    "Hearts",
    "",
    `
const floaters=[];
for(let i=0;i<26;i++)floaters.push({x:Math.random(),y:Math.random(),s:10+Math.random()*22,sp:0.0015+Math.random()*0.002,ph:Math.random()*7});
const SCALE=[523.25,587.33,659.25,783.99];
let nextNote=40;
function heart(x,y,s,rot){
  cx.save();cx.translate(x,y);cx.rotate(rot);cx.scale(s/30,s/30);
  cx.beginPath();
  cx.moveTo(0,10);
  cx.bezierCurveTo(-16,-6,-30,8,0,26);
  cx.bezierCurveTo(30,8,16,-6,0,10);
  cx.closePath();cx.fill();
  cx.restore();
}
function start(){
  (function loop(){
    t++;
    cx.fillStyle="#160b16";cx.fillRect(0,0,W,H);
    const pulse=1+Math.sin(t*0.05)*0.08;
    cx.fillStyle="${p.main}";
    cx.globalAlpha=0.9;
    heart(W/2,H/2,90*pulse,Math.sin(t*0.02)*0.1);
    cx.globalAlpha=1;
    for(const f of floaters){
      f.y-=f.sp;if(f.y<-0.1){f.y=1.1;f.x=Math.random();}
      const sway=Math.sin(t*0.02+f.ph)*0.03;
      cx.globalAlpha=0.55;
      cx.fillStyle="\${f.s>24?p.second:p.accent}";
      heart((f.x+sway)*W,f.y*H,f.s,Math.sin(f.ph+t*0.01)*0.4);
    }
    cx.globalAlpha=1;
    if(t>nextNote){
      tone(SCALE[Math.floor(Math.random()*SCALE.length)],0.45,"sine",0.06);
      nextNote=t+55+Math.floor(Math.random()*70);
    }
    requestAnimationFrame(loop);
  })();
}`,
  );

const particles = (p: Palette): string =>
  doc(
    "Particles",
    "",
    `
const ps=[];
for(let i=0;i<170;i++){
  const a=Math.random()*Math.PI*2;
  ps.push({a:a,r:40+Math.random()*260,sp:(0.002+Math.random()*0.006)*(Math.random()<0.5?-1:1),
    ph:Math.random()*7,col:[ "${p.main}","${p.second}","${p.accent}" ][i%3]});
}
let nextPluck=60;
function start(){
  cx.fillStyle="#0b1020";cx.fillRect(0,0,W,H);
  (function loop(){
    t++;
    cx.fillStyle="rgba(11,16,32,0.2)";cx.fillRect(0,0,W,H);
    const cxp=W/2,cyp=H/2;
    for(const q of ps){
      q.a+=q.sp*(60/Math.max(40,q.r))*3;
      const rr=q.r+Math.sin(t*0.01+q.ph)*14;
      const x=cxp+Math.cos(q.a)*rr,y=cyp+Math.sin(q.a)*rr*0.72;
      const tw=0.5+0.5*Math.sin(t*0.05+q.ph);
      cx.globalAlpha=0.35+tw*0.6;
      cx.fillStyle=q.col;
      cx.beginPath();cx.arc(x,y,1.6+tw*1.6,0,7);cx.fill();
    }
    cx.globalAlpha=1;
    const g=cx.createRadialGradient(cxp,cyp,2,cxp,cyp,90);
    g.addColorStop(0,"${p.accent}aa");g.addColorStop(1,"transparent");
    cx.fillStyle=g;
    cx.beginPath();cx.arc(cxp,cyp,90,0,7);cx.fill();
    if(t>nextPluck){
      tone([440,554.37,659.25,880][Math.floor(Math.random()*4)],0.25,"triangle",0.05);
      nextPluck=t+45+Math.floor(Math.random()*80);
    }
    requestAnimationFrame(loop);
  })();
}`,
  );

const bounce = (p: Palette): string =>
  doc(
    "Bouncing balls",
    "",
    `
const COLS=["${p.main}","${p.second}","${p.accent}","#a3e635","#ff9a3c"];
const balls=[];
for(let i=0;i<7;i++){
  balls.push({x:80+Math.random()*200,y:60+Math.random()*120,
    vx:(Math.random()-0.5)*7,vy:Math.random()*2,
    r:16+Math.random()*22,col:COLS[i%COLS.length],sq:0,ph:Math.random()*7});
}
function start(){
  (function loop(){
    t++;
    const g=cx.createLinearGradient(0,0,0,H);
    g.addColorStop(0,"#0d1424");g.addColorStop(1,"#141e36");
    cx.fillStyle=g;cx.fillRect(0,0,W,H);
    cx.fillStyle="rgba(255,255,255,0.05)";
    cx.fillRect(0,H-26,W,26);
    for(const b of balls){
      b.vy+=0.42;b.x+=b.vx;b.y+=b.vy;
      if(b.y>H-26-b.r){b.y=H-26-b.r;b.vy*=-0.86;b.vx+=(Math.random()-0.5)*0.6;
        if(Math.abs(b.vy)>1.4){b.sq=1;tone(180+ (60-b.r)*6,0.12,"sine",0.1);}}
      if(b.x<b.r){b.x=b.r;b.vx=Math.abs(b.vx)*0.9;b.sq=1;tone(320,0.08,"sine",0.07);}
      if(b.x>W-b.r){b.x=W-b.r;b.vx=-Math.abs(b.vx)*0.9;b.sq=1;tone(320,0.08,"sine",0.07);}
      if(b.y<26){b.y=26;b.vy=Math.abs(b.vy)*0.8;}
      b.sq*=0.86;
      cx.fillStyle="rgba(0,0,0,0.3)";
      cx.beginPath();cx.ellipse(b.x,H-22,b.r*0.9,5,0,0,7);cx.fill();
      cx.save();cx.translate(b.x,b.y);
      cx.scale(1+b.sq*0.35,1-b.sq*0.3);
      cx.fillStyle=b.col;
      cx.beginPath();cx.arc(0,0,b.r,0,7);cx.fill();
      cx.fillStyle="rgba(255,255,255,0.35)";
      cx.beginPath();cx.arc(-b.r*0.35,-b.r*0.35,b.r*0.28,0,7);cx.fill();
      cx.restore();
    }
    requestAnimationFrame(loop);
  })();
}`,
  );

const aurora = (p: Palette): string =>
  doc(
    "Aurora",
    "",
    `
const stars=[];
for(let i=0;i<110;i++)stars.push({x:Math.random(),y:Math.random(),ph:Math.random()*7});
function start(){
  pad([98,146.83,196],0.03);
  (function loop(){
    t++;
    cx.fillStyle="#060a14";cx.fillRect(0,0,W,H);
    for(const s of stars){
      cx.globalAlpha=0.3+0.7*Math.abs(Math.sin(t*0.015+s.ph));
      cx.fillStyle="#ffffff";
      cx.fillRect(s.x*W,s.y*H*0.7,1.6,1.6);
    }
    cx.globalAlpha=1;
    const bands=[
      {y:H*0.34,c:"${p.main}",amp:52,sp:0.011,fr:0.007},
      {y:H*0.44,c:"${p.second}",amp:66,sp:0.008,fr:0.005},
      {y:H*0.55,c:"${p.accent}",amp:44,sp:0.014,fr:0.009}
    ];
    for(const B of bands){
      const g=cx.createLinearGradient(0,B.y-70,0,B.y+130);
      g.addColorStop(0,"transparent");
      g.addColorStop(0.35,B.c+"55");
      g.addColorStop(1,"transparent");
      cx.fillStyle=g;
      cx.beginPath();cx.moveTo(0,H);
      for(let x=0;x<=W;x+=10){
        const y=B.y+Math.sin(x*B.fr+t*B.sp)*B.amp+Math.sin(x*B.fr*2.1+t*B.sp*1.6)*B.amp*0.4;
        cx.lineTo(x,y);
      }
      for(let x=W;x>=0;x-=10){
        const y=B.y+90+Math.sin(x*B.fr+t*B.sp+1.2)*B.amp*0.7;
        cx.lineTo(x,y);
      }
      cx.closePath();cx.fill();
    }
    requestAnimationFrame(loop);
  })();
}`,
  );

const database = (p: Palette): string =>
  doc(
    "How a Database Works",
    `
#cap{position:fixed;left:0;right:0;bottom:12px;text-align:center;color:#fff;font-size:15px;font-weight:600;letter-spacing:.02em;text-shadow:0 2px 6px rgba(0,0,0,.85);z-index:5;pointer-events:none;padding:0 16px}
#stage{position:fixed;top:10px;left:14px;color:${p.main};font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;z-index:5;pointer-events:none;opacity:.95}
`,
    `
const MAIN="${p.main}",SECOND="${p.second}",ACC="${p.accent}";
const cap=document.createElement("div");cap.id="cap";document.body.appendChild(cap);
const badge=document.createElement("div");badge.id="stage";document.body.appendChild(badge);
const T=[
 {label:"users",x:.04,y:.16,w:.28,rows:["1  Ada","2  Linus","3  Grace"],hl:-1,newRow:"4  Margaret",ins:0},
 {label:"orders",x:.36,y:.16,w:.28,rows:["10  user 1","11  user 9","12  user 1"],hl:-1},
 {label:"products",x:.68,y:.16,w:.28,rows:["7  Keyboard","8  Mouse","9  Cable"],hl:-1}
];
const STAGES=[
 {name:"01 · INSERT",cap:"INSERT — a new row is written into the users table",dur:150},
 {name:"02 · SELECT",cap:"SELECT — scan every row; 2 rows match the condition",dur:200},
 {name:"03 · INDEX",cap:"INDEX — a B-tree narrows the lookup to O(log n)",dur:180},
 {name:"04 · JOIN",cap:"JOIN — users and orders are combined on user_id",dur:200}
];
let si=0,st=0,prevIdx=-1,inserted=false,fired={};
function once(k,fn){if(!fired[k]){fired[k]=1;fn();}}
function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath();}
function lerp(a,b,x){return a+(b-a)*x;}
function ease(x){return 1-Math.pow(1-x,3);}
function rowH(rh){return (rh-46)/4;}
function rowY(ry,rh,i){return ry+40+i*rowH(rh);}
function drawTables(){
  const fs=Math.max(11,Math.round(W*0.015));
  const hfs=Math.max(12,Math.round(W*0.017));
  for(const tb of T){
    const rx=W*tb.x,ry=H*tb.y,rw=W*tb.w,rh=H*.5;
    cx.fillStyle="rgba(255,255,255,0.05)";rr(rx,ry,rw,rh,10);cx.fill();
    cx.fillStyle="rgba(255,255,255,0.10)";rr(rx,ry,rw,30,10);cx.fill();
    cx.fillRect(rx,ry+18,rw,12);
    cx.fillStyle=MAIN;cx.font="700 "+hfs+"px system-ui";cx.textBaseline="middle";
    cx.fillText(tb.label,rx+12,ry+15);
    for(let i=0;i<tb.rows.length;i++){
      const y=rowY(ry,rh,i);
      const scanning=si===1&&tb.hl===i;
      const matching=si===1&&st>150&&tb===T[0]&&(i===0||i===2);
      const puls=.55+.45*Math.sin(t*.25);
      if(matching){cx.fillStyle=ACC;rr(rx+8,y,rw-16,rowH(rh)-6,6);cx.fill();}
      else if(scanning){cx.fillStyle=SECOND+"88";rr(rx+8,y,rw-16,rowH(rh)-6,6);cx.fill();}
      else{cx.fillStyle="rgba(255,255,255,0.07)";rr(rx+8,y,rw-16,rowH(rh)-6,6);cx.fill();}
      if(matching){cx.strokeStyle=ACC;cx.lineWidth=1.5+1.5*puls;rr(rx+8,y,rw-16,rowH(rh)-6,6);cx.stroke();}
      cx.fillStyle=(matching||scanning)?"#0b1020":"#eef3ff";
      cx.font=(matching?"700 ":"")+fs+"px system-ui";
      cx.fillText(tb.rows[i],rx+16,y+rowH(rh)/2-2);
    }
    if(tb===T[0]){
      const y=rowY(ry,rh,3);
      if(inserted||ins()>0){
        const e=ins();
        const yy=lerp(ry+6,y,ease(e));
        cx.globalAlpha=e<=0?0:1;
        cx.fillStyle=ACC;rr(rx+8,yy,rw-16,rowH(rh)-6,6);cx.fill();
        cx.fillStyle="#0b1020";cx.font="700 "+fs+"px system-ui";
        cx.fillText(tb.newRow,rx+16,yy+rowH(rh)/2-2);
        cx.globalAlpha=1;
        if(e<1&&e>0){
          cx.fillStyle=ACC;cx.beginPath();
          const ax=rx+rw/2;
          cx.moveTo(ax,yy-8);cx.lineTo(ax-6,yy-16);cx.lineTo(ax+6,yy-16);cx.closePath();cx.fill();
        }
      }
    }
  }
  cx.textBaseline="alphabetic";
}
function ins(){return si>0?1:T[0].ins;}
function drawInsert(){
  if(!inserted){
    if(st<15){T[0].ins=0;return;}
    const x=Math.min(1,(st-15)/60);
    T[0].ins=x;
    if(x>=1){inserted=true;T[0].ins=1;once("land",()=>{tone(660,.1,"square",.15);tone(990,.14,"sine",.12,.09);});}
  }else if(st<30){once("flash",()=>tone(660,.08,"square",.1));}
}
function drawSelect(){
  const u=T[0];
  if(st<=10){u.hl=-1;prevIdx=-1;return;}
  if(st<=150){
    const idx=Math.min(u.rows.length-1,Math.floor((st-10)/45));
    u.hl=idx;
    if(idx!==prevIdx){prevIdx=idx;tone(400+idx*120,.06,"square",.08);}
  }else{
    u.hl=-1;
    once("ding",()=>{tone(880,.16,"sine",.12);tone(1174,.2,"sine",.1,.12);});
    const rx=W*u.x,rw=W*u.w;
    const label="2 rows match";
    cx.font="700 "+Math.max(12,Math.round(W*.016))+"px system-ui";
    const tw=cx.measureText(label).width+24;
    const bx=rx+rw-tw-6,by=H*u.y-34;
    cx.fillStyle="rgba(6,10,22,.95)";rr(bx,by,tw,26,13);cx.fill();
    cx.strokeStyle=ACC;cx.lineWidth=1.5;rr(bx,by,tw,26,13);cx.stroke();
    cx.fillStyle=ACC;cx.fillText(label,bx+12,by+17);
  }
}
function node(x,y,label,lit,w){
  w=w||76;
  const h=22;
  cx.fillStyle=lit?ACC:"rgba(255,255,255,.10)";
  rr(x-w/2,y-h/2,w,h,6);cx.fill();
  if(lit){cx.strokeStyle=ACC;cx.lineWidth=2;rr(x-w/2,y-h/2,w,h,6);cx.stroke();}
  cx.fillStyle=lit?"#0b1020":"#eef3ff";
  cx.font="600 "+Math.max(10,Math.round(W*.013))+"px system-ui";
  cx.textAlign="center";cx.fillText(label,x,y+4);cx.textAlign="left";
}
function edge(x1,y1,x2,y2,lit){
  cx.strokeStyle=lit?ACC:"rgba(255,255,255,.25)";
  cx.lineWidth=lit?2:1;
  cx.beginPath();cx.moveTo(x1,y1);cx.lineTo(x2,y2);cx.stroke();
}
function drawIndex(){
  const px=W*.26,py=H*.20,pw=W*.48,ph=H*.56;
  cx.fillStyle="rgba(6,10,22,.96)";rr(px,py,pw,ph,14);cx.fill();
  cx.strokeStyle=MAIN;cx.lineWidth=1.5;rr(px,py,pw,ph,14);cx.stroke();
  cx.fillStyle=MAIN;cx.font="700 "+Math.max(11,Math.round(W*.015))+"px system-ui";
  cx.fillText("B-tree index on users.id",px+16,py+22);
  const rootY=py+54,midY=py+96,leafY=py+138;
  const c=px+pw/2,l=px+pw*.28,r=px+pw*.72;
  const p1=st>35,p2=st>80,p3=st>125;
  edge(c,rootY+11,l,midY-11,p1);
  edge(c,rootY+11,r,midY-11,false);
  edge(l,midY+11,px+pw*.17,leafY-11,p2);
  edge(l,midY+11,px+pw*.40,leafY-11,p3);
  edge(r,midY+11,px+pw*.62,leafY-11,false);
  edge(r,midY+11,px+pw*.85,leafY-11,false);
  node(c,rootY,"keys 1 · 3",st>10,86);
  node(l,midY,"< 3",p1&&st>60);
  node(r,midY,"≥ 3",false);
  node(px+pw*.17,leafY,"row p4",p2&&st>100,64);
  node(px+pw*.40,leafY,"row p9",p3,64);
  node(px+pw*.62,leafY,"row p2",false,64);
  node(px+pw*.85,leafY,"row p7",false,64);
  if(p1)once("n1",()=>tone(523,.08,"sine",.1));
  if(p2)once("n2",()=>tone(659,.08,"sine",.1));
  if(p3)once("n3",()=>tone(784,.12,"sine",.12));
  if(st>150){
    cx.font="700 "+Math.max(12,Math.round(W*.016))+"px system-ui";
    const label="row found in 3 steps";
    const tw=cx.measureText(label).width+24;
    cx.fillStyle="rgba(6,10,22,.95)";rr(px+pw-tw-14,py+14,tw,26,13);cx.fill();
    cx.strokeStyle=ACC;cx.lineWidth=1.5;rr(px+pw-tw-14,py+14,tw,26,13);cx.stroke();
    cx.fillStyle=ACC;cx.fillText(label,px+pw-tw-2,py+31);
    once("found",()=>tone(1046,.18,"sine",.12));
  }
}
function drawJoin(){
  const u=T[0],o=T[1];
  const urx=W*u.x,urw=W*u.w,orx=W*.36,orw=W*.28;
  const uy=H*u.y,rh=H*.5;
  const pairs=[[0,0],[0,2]];
  for(const [ui,oi] of pairs){
    const y1=rowY(uy,rh,ui)+rowH(rh)/2-3;
    const y2=rowY(uy,rh,oi)+rowH(rh)/2-3;
    const x1=urx+urw,x2=orx;
    const mx=(x1+x2)/2;
    cx.strokeStyle=SECOND;cx.lineWidth=2;
    cx.setLineDash([7,7]);cx.lineDashOffset=-t*1.2;
    cx.beginPath();cx.moveTo(x1,y1);cx.quadraticCurveTo(mx,(y1+y2)/2-18,x2,y2);cx.stroke();
    cx.setLineDash([]);
    if(st>30){
      cx.fillStyle="rgba(6,10,22,.95)";
      const lab="user_id";
      cx.font="600 "+Math.max(10,Math.round(W*.013))+"px system-ui";
      const tw=cx.measureText(lab).width+14;
      rr(mx-tw/2,(y1+y2)/2-30,tw,20,10);cx.fill();
      cx.fillStyle=SECOND;cx.fillText(lab,mx-tw/2+7,(y1+y2)/2-16);
    }
  }
  u.hl=-1;
  if(st>20)once("j1",()=>tone(392,.14,"triangle",.12));
  if(st>70)once("j2",()=>{tone(523,.14,"triangle",.12);tone(659,.2,"sine",.1,.1);});
}
function loop(){
  t++;
  cx.fillStyle="#0b1020";cx.fillRect(0,0,W,H);
  cx.fillStyle="rgba(255,255,255,.03)";
  for(let gx=0;gx<W;gx+=48)for(let gy=0;gy<H;gy+=48)cx.fillRect(gx,gy,1,1);
  if(si===0)drawInsert();
  if(si===1&&st>10&&st<=150)T[0].hl=Math.min(2,Math.floor((st-10)/45));
  drawTables();
  if(si===1)drawSelect();
  if(si===2)drawIndex();
  if(si===3)drawJoin();
  st++;
  if(st>STAGES[si].dur){
    si=(si+1)%STAGES.length;st=0;fired={};prevIdx=-1;
    if(si>0)T[0].ins=1;
    cap.textContent=STAGES[si].cap;badge.textContent=STAGES[si].name;
    tone(523,.09,"sine",.08);
  }
  requestAnimationFrame(loop);
}
function start(){
  cap.textContent=STAGES[0].cap;badge.textContent=STAGES[0].name;
  requestAnimationFrame(loop);
}
`,
  );

const internet = (p: Palette): string =>
  doc(
    "How the Internet & HTTP Work",
    `
#cap{position:fixed;left:0;right:0;bottom:12px;text-align:center;color:#fff;font-size:15px;font-weight:600;letter-spacing:.02em;text-shadow:0 2px 6px rgba(0,0,0,.85);z-index:5;pointer-events:none;padding:0 16px}
#stage{position:fixed;top:10px;left:14px;color:${p.main};font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;z-index:5;pointer-events:none;opacity:.95}
`,
    `
const MAIN="${p.main}",SECOND="${p.second}",ACC="${p.accent}";
const cap=document.createElement("div");cap.id="cap";document.body.appendChild(cap);
const badge=document.createElement("div");badge.id="stage";document.body.appendChild(badge);

const STAGES=[
  {name:"01 · CLIENT DISPATCH",cap:"Client browser prepares HTTP request: POST /v1/users { name: 'Ada' }",dur:160},
  {name:"02 · DNS RESOLUTION",cap:"DNS query: resolving 'api.cloud.com' → IP address 192.0.2.42",dur:160},
  {name:"03 · TCP & TLS HANDSHAKE",cap:"3-way TCP handshake + TLS key exchange establishes secure encrypted tunnel",dur:180},
  {name:"04 · SERVER PROCESSING",cap:"HTTP payload arrives at server — database query executed & response generated",dur:180},
  {name:"05 · HTTP RESPONSE (200 OK)",cap:"Server streams HTTP 200 OK with JSON data back to browser for rendering",dur:200}
];

let si=0,st=0,fired={};
function once(k,fn){if(!fired[k]){fired[k]=1;fn();}}
function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath();}
function lerp(a,b,x){return a+(b-a)*x;}
function ease(x){return 1-Math.pow(1-x,3);}

function drawBoxes(){
  const bx=W*0.06,by=H*0.25,bw=W*0.24,bh=H*0.48;
  const sx=W*0.70,sy=H*0.25,sw=W*0.24,sh=H*0.48;
  const dx=W*0.38,dy=H*0.10,dw=W*0.24,dh=H*0.18;
  const dbx=W*0.70,dby=H*0.78,dbw=W*0.24,dbh=H*0.14;

  cx.fillStyle="rgba(255,255,255,0.06)";rr(bx,by,bw,bh,12);cx.fill();
  cx.fillStyle="rgba(255,255,255,0.12)";rr(bx,by,bw,36,12);cx.fill();
  cx.fillRect(bx,by+24,bw,12);
  cx.fillStyle=MAIN;cx.font="700 "+Math.max(12,Math.round(W*0.014))+"px system-ui";
  cx.fillText("🌐 Client (Browser / App)",bx+16,by+23);

  cx.fillStyle="rgba(0,0,0,0.35)";rr(bx+12,by+48,bw-24,28,6);cx.fill();
  cx.strokeStyle="rgba(255,255,255,0.15)";cx.lineWidth=1;rr(bx+12,by+48,bw-24,28,6);cx.stroke();
  cx.fillStyle="#93c5fd";cx.font="500 "+Math.max(10,Math.round(W*0.011))+"px monospace";
  cx.fillText("https://api.cloud.com/v1/users",bx+20,by+66);

  cx.fillStyle="rgba(0,0,0,0.45)";rr(bx+12,by+88,bw-24,bh-102,8);cx.fill();
  cx.fillStyle="#e2e8f0";cx.font="500 "+Math.max(10,Math.round(W*0.011))+"px monospace";
  cx.fillText("POST /v1/users HTTP/2",bx+20,by+110);
  cx.fillStyle="#94a3b8";
  cx.fillText("Host: api.cloud.com",bx+20,by+130);
  cx.fillText("Content-Type: application/json",bx+20,by+148);
  cx.fillStyle=ACC;
  cx.fillText('{ "name": "Ada", "role": "dev" }',bx+20,by+174);
  if(si===4&&st>80){
    cx.fillStyle=ACC;rr(bx+12,by+bh-42,bw-24,30,6);cx.fill();
    cx.fillStyle="#0b1020";cx.font="700 "+Math.max(11,Math.round(W*0.012))+"px system-ui";
    cx.fillText("✓ DOM Rendered: User #42 Created",bx+20,by+bh-23);
  }

  const dnsLit=si===1;
  cx.fillStyle=dnsLit?"rgba(167,139,250,0.15)":"rgba(255,255,255,0.05)";rr(dx,dy,dw,dh,10);cx.fill();
  cx.strokeStyle=dnsLit?SECOND:"rgba(255,255,255,0.15)";cx.lineWidth=dnsLit?2:1;rr(dx,dy,dw,dh,10);cx.stroke();
  cx.fillStyle=SECOND;cx.font="700 "+Math.max(11,Math.round(W*0.013))+"px system-ui";
  cx.fillText("🗄️ DNS Resolver (8.8.8.8)",dx+14,dy+26);
  cx.fillStyle="#e2e8f0";cx.font="500 "+Math.max(10,Math.round(W*0.011))+"px monospace";
  cx.fillText("Query: api.cloud.com",dx+14,dy+54);
  cx.fillStyle=dnsLit?ACC:"#94a3b8";
  cx.fillText("Answer: 192.0.2.42 (IP)",dx+14,dy+74);

  const srvLit=si===3||si===4;
  cx.fillStyle=srvLit?"rgba(52,211,153,0.12)":"rgba(255,255,255,0.06)";rr(sx,sy,sw,sh,12);cx.fill();
  cx.strokeStyle=srvLit?ACC:"rgba(255,255,255,0.15)";cx.lineWidth=srvLit?2:1;rr(sx,sy,sw,sh,12);cx.stroke();
  cx.fillStyle="rgba(255,255,255,0.12)";rr(sx,sy,sw,36,12);cx.fill();
  cx.fillRect(sx,sy+24,sw,12);
  cx.fillStyle=ACC;cx.font="700 "+Math.max(12,Math.round(W*0.014))+"px system-ui";
  cx.fillText("⚡ Cloud API Server (192.0.2.42)",sx+16,sy+23);

  cx.fillStyle="rgba(0,0,0,0.45)";rr(sx+12,sy+48,sw-24,sh-62,8);cx.fill();
  cx.fillStyle="#38bdf8";cx.font="500 "+Math.max(10,Math.round(W*0.011))+"px monospace";
  cx.fillText("Route: POST /v1/users",sx+20,sy+72);
  cx.fillStyle="#94a3b8";
  cx.fillText("TLS: TLS_AES_128_GCM_SHA256",sx+20,sy+94);
  cx.fillText("Auth: Bearer Token OK",sx+20,sy+114);
  if(si>=3){
    cx.fillStyle=SECOND;
    cx.fillText("DB Query: INSERT INTO users ...",sx+20,sy+138);
    cx.fillStyle=ACC;
    cx.fillText("Result: 1 row inserted (id: 42)",sx+20,sy+160);
    cx.fillStyle="#4ade80";
    cx.fillText("HTTP/2 200 OK (38ms)",sx+20,sy+186);
  }

  const dbLit=si===3&&st>80;
  cx.fillStyle=dbLit?"rgba(52,211,153,0.18)":"rgba(255,255,255,0.05)";rr(dbx,dby,dbw,dbh,10);cx.fill();
  cx.strokeStyle=dbLit?ACC:"rgba(255,255,255,0.15)";cx.lineWidth=dbLit?2:1;rr(dbx,dby,dbw,dbh,10);cx.stroke();
  cx.fillStyle=dbLit?ACC:MAIN;cx.font="700 "+Math.max(11,Math.round(W*0.012))+"px system-ui";
  cx.fillText("🗄️ Primary PostgreSQL DB",dbx+14,dby+24);
  cx.fillStyle="#94a3b8";cx.font="500 "+Math.max(10,Math.round(W*0.010))+"px monospace";
  cx.fillText("users: 42 rows | WAL synced",dbx+14,dby+46);
}

function drawPipelines(){
  const bx=W*0.30,by=H*0.48;
  const sx=W*0.70,sy=H*0.48;

  const isEncrypted=si>=2;
  cx.strokeStyle=isEncrypted?ACC:"rgba(255,255,255,0.2)";
  cx.lineWidth=isEncrypted?3:2;
  if(isEncrypted){cx.setLineDash([8,6]);cx.lineDashOffset=-t*1.5;}
  cx.beginPath();cx.moveTo(bx,by);cx.lineTo(sx,sy);cx.stroke();
  cx.setLineDash([]);

  cx.strokeStyle=si===1?SECOND:"rgba(255,255,255,0.15)";
  cx.lineWidth=si===1?2:1;
  cx.setLineDash([5,5]);cx.lineDashOffset=-t;
  cx.beginPath();cx.moveTo(W*0.20,H*0.25);cx.quadraticCurveTo(W*0.30,H*0.14,W*0.38,H*0.18);cx.stroke();
  cx.setLineDash([]);

  cx.strokeStyle=si===3&&st>60?ACC:"rgba(255,255,255,0.15)";
  cx.lineWidth=2;
  cx.beginPath();cx.moveTo(W*0.82,H*0.73);cx.lineTo(W*0.82,H*0.78);cx.stroke();

  if(si===0){
    const p=Math.min(1,st/80);
    const px=lerp(W*0.18,W*0.30,ease(p)),py=by;
    drawPacket(px,py,"POST /v1/users",MAIN,p);
    if(p>0.8)once("s0",()=>tone(440,0.08,"sine",0.1));
  }

  if(si===1){
    if(st<=80){
      const p=st/80;
      const px=lerp(W*0.20,W*0.42,ease(p));
      const py=lerp(H*0.25,H*0.18,ease(p));
      drawPacket(px,py,"DNS Query: api.cloud.com",SECOND,1);
    }else{
      const p=(st-80)/80;
      const px=lerp(W*0.42,W*0.20,ease(p));
      const py=lerp(H*0.18,H*0.25,ease(p));
      drawPacket(px,py,"DNS Answer: 192.0.2.42",ACC,1);
      once("s1",()=>tone(880,0.12,"sine",0.12));
    }
  }

  if(si===2){
    const cycle=(st%60)/60;
    const forward=Math.floor(st/60)%2===0;
    const px=forward?lerp(bx,sx,ease(cycle)):lerp(sx,bx,ease(cycle));
    const label=st<60?"SYN":st<120?"SYN-ACK":"ACK + TLS Secret";
    drawPacket(px,by,label,SECOND,1);
    if(st===30)once("h1",()=>tone(523,0.08,"triangle",0.1));
    if(st===90)once("h2",()=>tone(659,0.08,"triangle",0.1));
    if(st===150)once("h3",()=>tone(784,0.12,"sine",0.15));
  }

  if(si===3){
    if(st<=100){
      const p=st/100;
      const px=lerp(bx,sx,ease(p));
      drawPacket(px,by,"HTTP POST (Encrypted)",MAIN,1);
      if(p>0.9)once("srv",()=>tone(600,0.1,"square",0.1));
    }else{
      const dp=(st-100)/80;
      const py=lerp(H*0.73,H*0.78,ease(dp));
      drawPacket(W*0.82,py,"SQL INSERT",ACC,1);
      once("db",()=>tone(523,0.1,"triangle",0.1));
    }
  }

  if(si===4){
    const p=Math.min(1,st/110);
    const px=lerp(sx,bx,ease(p));
    drawPacket(px,by,"200 OK + JSON (id: 42)",ACC,1);
    if(p>0.95)once("ok",()=>{tone(659,0.12,"sine",0.15);tone(988,0.2,"sine",0.12,0.1);});
  }
}

function drawPacket(x,y,label,col,scale){
  cx.save();
  cx.translate(x,y);
  cx.scale(scale,scale);
  cx.fillStyle="rgba(6,10,22,0.95)";
  cx.font="700 "+Math.max(10,Math.round(W*0.011))+"px system-ui";
  const tw=cx.measureText(label).width+24;
  rr(-tw/2,-14,tw,28,8);cx.fill();
  cx.strokeStyle=col;cx.lineWidth=2;
  rr(-tw/2,-14,tw,28,8);cx.stroke();
  cx.fillStyle=col;cx.textAlign="center";cx.textBaseline="middle";
  cx.fillText(label,0,0);
  cx.restore();
}

function loop(){
  t++;
  cx.fillStyle="#0b1020";cx.fillRect(0,0,W,H);
  cx.fillStyle="rgba(255,255,255,.03)";
  for(let gx=0;gx<W;gx+=48)for(let gy=0;gy<H;gy+=48)cx.fillRect(gx,gy,1,1);
  drawBoxes();
  drawPipelines();
  st++;
  if(st>STAGES[si].dur){
    si=(si+1)%STAGES.length;st=0;fired={};
    cap.textContent=STAGES[si].cap;badge.textContent=STAGES[si].name;
    tone(440,0.06,"sine",0.06);
  }
  requestAnimationFrame(loop);
}
function start(){
  cap.textContent=STAGES[0].cap;badge.textContent=STAGES[0].name;
  requestAnimationFrame(loop);
}
`
  );

const loopAnim = (p: Palette): string =>
  doc(
    "How Loops Work in Code",
    `
#cap{position:fixed;left:0;right:0;bottom:12px;text-align:center;color:#fff;font-size:15px;font-weight:600;letter-spacing:.02em;text-shadow:0 2px 6px rgba(0,0,0,.85);z-index:5;pointer-events:none;padding:0 16px}
#stage{position:fixed;top:10px;left:14px;color:${p.main};font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;z-index:5;pointer-events:none;opacity:.95}
`,
    `
const MAIN="${p.main}",SECOND="${p.second}",ACC="${p.accent}";
const cap=document.createElement("div");cap.id="cap";document.body.appendChild(cap);
const badge=document.createElement("div");badge.id="stage";document.body.appendChild(badge);

const ITEMS=["Ada","Grace","Linus","Margaret"];
const STAGES=[
  {name:"01 · INITIALIZATION",cap:"Step 1: let i = 0 initializes loop index at slot [0]",dur:130,i:0,line:1},
  {name:"02 · TEST CONDITION",cap:"Step 2: Check condition (0 < 4) → TRUE, proceed to body",dur:120,i:0,line:2},
  {name:"03 · EXECUTE (i = 0)",cap:"Step 3: process(items[0]) executes with 'Ada'",dur:130,i:0,line:3},
  {name:"04 · INCREMENT (i++)",cap:"Step 4: i++ advances index from 0 to 1",dur:110,i:1,line:2},
  {name:"05 · EXECUTE (i = 1)",cap:"Execute body for items[1] ('Grace')",dur:130,i:1,line:3},
  {name:"06 · INCREMENT (i++)",cap:"Step 6: i++ advances index from 1 to 2",dur:110,i:2,line:2},
  {name:"07 · EXECUTE (i = 2)",cap:"Execute body for items[2] ('Linus')",dur:130,i:2,line:3},
  {name:"08 · INCREMENT (i++)",cap:"Step 8: i++ advances index from 2 to 3",dur:110,i:3,line:2},
  {name:"09 · EXECUTE (i = 3)",cap:"Execute body for items[3] ('Margaret')",dur:130,i:3,line:3},
  {name:"10 · TERMINATION",cap:"Final check: i = 4; condition (4 < 4) is FALSE → Loop exits cleanly!",dur:180,i:4,line:4}
];

let si=0,st=0,fired={};
function once(k,fn){if(!fired[k]){fired[k]=1;fn();}}
function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath();}

function drawLoopScene(){
  const cur=STAGES[si];
  const cxCode=W*0.06,cyCode=H*0.14,cwCode=W*0.44,chCode=H*0.42;
  const ax=W*0.54,ay=H*0.14,aw=W*0.40,ah=H*0.42;
  const rx=W*0.18,ry=H*0.62,rw=W*0.64,rh=H*0.22;

  cx.fillStyle="rgba(255,255,255,0.06)";rr(cxCode,cyCode,cwCode,chCode,12);cx.fill();
  cx.fillStyle="rgba(255,255,255,0.10)";rr(cxCode,cyCode,cwCode,34,12);cx.fill();
  cx.fillRect(cxCode,cyCode+22,cwCode,12);
  cx.fillStyle=MAIN;cx.font="700 "+Math.max(12,Math.round(W*0.014))+"px system-ui";
  cx.fillText("📜 for Loop Execution Flow",cxCode+16,cyCode+22);

  const lines=[
    'let items = ["Ada", "Grace", "Linus", "Margaret"];',
    'for (let i = 0; i < items.length; i++) {',
    '  process(items[i]);',
    '}'
  ];
  const lineH=Math.max(22,Math.round(H*0.048));
  for(let l=0;l<lines.length;l++){
    const ly=cyCode+56+l*lineH;
    const isLit=cur.line===(l+1);
    if(isLit){
      cx.fillStyle="rgba(56,189,248,0.22)";rr(cxCode+8,ly-4,cwCode-16,lineH,6);cx.fill();
      cx.fillStyle=MAIN;cx.fillRect(cxCode+8,ly-4,4,lineH);
    }
    cx.fillStyle=isLit?"#ffffff":"#94a3b8";
    cx.font=(isLit?"700 ":"500 ")+Math.max(11,Math.round(W*0.012))+"px monospace";
    cx.fillText((l+1)+".  "+lines[l],cxCode+20,ly+lineH/2);
  }

  cx.fillStyle="rgba(255,255,255,0.06)";rr(ax,ay,aw,ah,12);cx.fill();
  cx.fillStyle="rgba(255,255,255,0.10)";rr(ax,ay,aw,34,12);cx.fill();
  cx.fillRect(ax,ay+22,aw,12);
  cx.fillStyle=SECOND;cx.font="700 "+Math.max(12,Math.round(W*0.014))+"px system-ui";
  cx.fillText("📦 Array in Memory: items",ax+16,ay+22);

  const slotW=(aw-40)/4,slotH=ah-64,slotY=ay+46;
  for(let i=0;i<ITEMS.length;i++){
    const sx=ax+16+i*(slotW+2);
    const isAct=cur.i===i&&cur.line===3;
    const isPast=cur.i>i||(si===9);
    cx.fillStyle=isAct?ACC:isPast?"rgba(52,211,153,0.16)":"rgba(255,255,255,0.07)";
    rr(sx,slotY,slotW-4,slotH-10,8);cx.fill();
    if(isAct){
      cx.strokeStyle=ACC;cx.lineWidth=2;rr(sx,slotY,slotW-4,slotH-10,8);cx.stroke();
    }
    cx.fillStyle="#94a3b8";cx.font="600 "+Math.max(10,Math.round(W*0.010))+"px monospace";
    cx.fillText("["+i+"]",sx+8,slotY+20);

    cx.fillStyle=isAct?"#0b1020":isPast?ACC:"#e2e8f0";
    cx.font="700 "+Math.max(12,Math.round(W*0.013))+"px system-ui";
    cx.fillText(ITEMS[i],sx+8,slotY+slotH/2);

    if(isPast){
      cx.fillStyle=ACC;cx.font="600 "+Math.max(9,Math.round(W*0.009))+"px system-ui";
      cx.fillText("✓ Done",sx+8,slotY+slotH-20);
    }
  }

  cx.fillStyle="rgba(255,255,255,0.06)";rr(rx,ry,rw,rh,14);cx.fill();
  cx.strokeStyle="rgba(255,255,255,0.12)";cx.lineWidth=1.5;rr(rx,ry,rw,rh,14);cx.stroke();

  const idxBoxX=rx+24,idxBoxY=ry+20,idxBoxW=W*0.14,idxBoxH=rh-40;
  cx.fillStyle="rgba(0,0,0,0.4)";rr(idxBoxX,idxBoxY,idxBoxW,idxBoxH,8);cx.fill();
  cx.fillStyle="#94a3b8";cx.font="600 "+Math.max(10,Math.round(W*0.011))+"px system-ui";
  cx.fillText("INDEX REGISTER",idxBoxX+14,idxBoxY+22);
  cx.fillStyle=MAIN;cx.font="700 "+Math.max(22,Math.round(W*0.026))+"px monospace";
  cx.fillText("i = "+cur.i,idxBoxX+14,idxBoxY+idxBoxH-18);

  const condX=idxBoxX+idxBoxW+20,condY=ry+20,condW=W*0.22,condH=rh-40;
  cx.fillStyle="rgba(0,0,0,0.4)";rr(condX,condY,condW,condH,8);cx.fill();
  cx.fillStyle="#94a3b8";cx.font="600 "+Math.max(10,Math.round(W*0.011))+"px system-ui";
  cx.fillText("CONDITION CHECK (i < 4)",condX+14,condY+22);
  const condTrue=cur.i<4;
  cx.fillStyle=condTrue?ACC:"#ef4444";
  cx.font="700 "+Math.max(16,Math.round(W*0.018))+"px monospace";
  cx.fillText(cur.i+" < 4 → "+(condTrue?"TRUE (Continue)":"FALSE (Break)"),condX+14,condY+condH-18);

  const outX=condX+condW+20,outY=ry+20,outW=rx+rw-outX-24,outH=rh-40;
  cx.fillStyle="rgba(0,0,0,0.4)";rr(outX,outY,outW,outH,8);cx.fill();
  cx.fillStyle="#94a3b8";cx.font="600 "+Math.max(10,Math.round(W*0.011))+"px system-ui";
  cx.fillText("STATUS",outX+14,outY+22);
  cx.fillStyle=cur.line===3?ACC:cur.line===4?"#f87171":"#e2e8f0";
  cx.font="700 "+Math.max(13,Math.round(W*0.014))+"px system-ui";
  cx.fillText(cur.line===3?"Processing item: "+ITEMS[cur.i]:cur.line===4?"Loop Terminated Cleanly":"Incrementing & Testing",outX+14,outY+outH-18);

  if(cur.line===3)once("exec_"+si,()=>tone(520+cur.i*110,0.1,"sine",0.12));
  if(cur.line===2&&st===1)once("chk_"+si,()=>tone(440,0.06,"square",0.08));
  if(si===9)once("done",()=>{tone(659,0.15,"sine",0.15);tone(988,0.25,"sine",0.12,0.1);});
}

function loop(){
  t++;
  cx.fillStyle="#0b1020";cx.fillRect(0,0,W,H);
  cx.fillStyle="rgba(255,255,255,.03)";
  for(let gx=0;gx<W;gx+=48)for(let gy=0;gy<H;gy+=48)cx.fillRect(gx,gy,1,1);
  drawLoopScene();
  st++;
  if(st>STAGES[si].dur){
    si=(si+1)%STAGES.length;st=0;fired={};
    cap.textContent=STAGES[si].cap;badge.textContent=STAGES[si].name;
    tone(440,0.06,"sine",0.06);
  }
  requestAnimationFrame(loop);
}
function start(){
  cap.textContent=STAGES[0].cap;badge.textContent=STAGES[0].name;
  requestAnimationFrame(loop);
}
`
  );

const arrayAnim = (p: Palette): string =>
  doc(
    "How Arrays Work in Memory",
    `
#cap{position:fixed;left:0;right:0;bottom:12px;text-align:center;color:#fff;font-size:15px;font-weight:600;letter-spacing:.02em;text-shadow:0 2px 6px rgba(0,0,0,.85);z-index:5;pointer-events:none;padding:0 16px}
#stage{position:fixed;top:10px;left:14px;color:${p.main};font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;z-index:5;pointer-events:none;opacity:.95}
`,
    `
const MAIN="${p.main}",SECOND="${p.second}",ACC="${p.accent}";
const cap=document.createElement("div");cap.id="cap";document.body.appendChild(cap);
const badge=document.createElement("div");badge.id="stage";document.body.appendChild(badge);

const STAGES=[
  {name:"01 · CONTIGUOUS RAM",cap:"Arrays are stored as one contiguous block in RAM — zero fragmentation",dur:160},
  {name:"02 · O(1) RANDOM ACCESS",cap:"Formula: Address = Base (0x1000) + Index × 4. Instant O(1) direct pointer jump!",dur:180},
  {name:"03 · INSERTION SHIFT O(N)",cap:"Inserting 99 at index [1] forces subsequent elements to shift right in memory",dur:200},
  {name:"04 · BOUNDS CHECK",cap:"Accessing arr[5] checks allocated limit: 0x1014 is out of bounds → prevents memory corruption",dur:180}
];

let si=0,st=0,fired={};
function once(k,fn){if(!fired[k]){fired[k]=1;fn();}}
function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath();}

function drawArrayScene(){
  const px=W*0.10,py=H*0.16,pw=W*0.80,ph=H*0.48;

  cx.fillStyle="rgba(255,255,255,0.06)";rr(px,py,pw,ph,14);cx.fill();
  cx.fillStyle="rgba(255,255,255,0.10)";rr(px,py,pw,38,14);cx.fill();
  cx.fillRect(px,py+26,pw,12);
  cx.fillStyle=MAIN;cx.font="700 "+Math.max(12,Math.round(W*0.014))+"px system-ui";
  cx.fillText("🧠 Hardware RAM Layout: int32 arr[4] (4 bytes per element)",px+18,py+24);

  const cellW=(pw-60)/5,cellH=H*0.24,cellY=py+58;
  const vals=si===2&&st>60?[10,99,25,42,88]:[10,25,42,88,null];
  const addresses=["0x1000","0x1004","0x1008","0x100C","0x1010"];

  for(let i=0;i<5;i++){
    const cxCell=px+24+i*(cellW+6);
    const isTarget=si===1&&i===2;
    const isNew=si===2&&i===1&&st>60;
    const isOutOfBounds=si===3&&i===4;

    cx.fillStyle=isTarget?ACC:isNew?SECOND:isOutOfBounds?"rgba(239,68,68,0.2)":vals[i]!=null?"rgba(255,255,255,0.08)":"rgba(255,255,255,0.02)";
    rr(cxCell,cellY,cellW,cellH,10);cx.fill();

    cx.strokeStyle=isTarget?ACC:isNew?SECOND:isOutOfBounds?"#ef4444":"rgba(255,255,255,0.15)";
    cx.lineWidth=isTarget||isNew||isOutOfBounds?2:1;
    rr(cxCell,cellY,cellW,cellH,10);cx.stroke();

    cx.fillStyle="#94a3b8";cx.font="600 "+Math.max(10,Math.round(W*0.011))+"px monospace";
    cx.fillText("Index: ["+i+"]",cxCell+12,cellY+24);

    cx.fillStyle=MAIN;cx.font="500 "+Math.max(9,Math.round(W*0.010))+"px monospace";
    cx.fillText(addresses[i],cxCell+12,cellY+44);

    if(vals[i]!=null){
      cx.fillStyle=isTarget?"#0b1020":isNew?"#ffffff":"#f1f5f9";
      cx.font="700 "+Math.max(16,Math.round(W*0.020))+"px system-ui";
      cx.fillText(String(vals[i]),cxCell+12,cellY+cellH/2+10);
    }else{
      cx.fillStyle="rgba(255,255,255,0.2)";
      cx.font="500 "+Math.max(11,Math.round(W*0.012))+"px system-ui";
      cx.fillText("Unallocated",cxCell+12,cellY+cellH/2+10);
    }
  }

  const fx=px,fy=py+ph+20,fw=pw,fh=H*0.20;
  cx.fillStyle="rgba(0,0,0,0.45)";rr(fx,fy,fw,fh,12);cx.fill();
  cx.strokeStyle="rgba(255,255,255,0.12)";cx.lineWidth=1;rr(fx,fy,fw,fh,12);cx.stroke();

  cx.fillStyle="#94a3b8";cx.font="600 "+Math.max(11,Math.round(W*0.012))+"px system-ui";
  cx.fillText("POINTER ARITHMETIC EXPLAINED",fx+20,fy+28);

  if(si===1){
    cx.fillStyle=ACC;cx.font="700 "+Math.max(13,Math.round(W*0.015))+"px monospace";
    cx.fillText("Lookup arr[2] → Address = Base (0x1000) + (2 × 4) = 0x1008  [1 CPU Instruction: O(1)]",fx+20,fy+62);
    once("f1",()=>tone(880,0.15,"sine",0.15));
  }else if(si===2){
    cx.fillStyle=SECOND;cx.font="700 "+Math.max(13,Math.round(W*0.015))+"px monospace";
    cx.fillText("insert(index: 1, val: 99) → Elements at [1, 2, 3] shifted right by 4 bytes [Cost: O(n)]",fx+20,fy+62);
    once("f2",()=>tone(523,0.12,"triangle",0.12));
  }else if(si===3){
    cx.fillStyle="#ef4444";cx.font="700 "+Math.max(13,Math.round(W*0.015))+"px monospace";
    cx.fillText("Access arr[5] → Target 0x1014 exceeds buffer capacity [IndexOutOfBoundsException]",fx+20,fy+62);
    once("f3",()=>tone(320,0.18,"sawtooth",0.15));
  }else{
    cx.fillStyle=MAIN;cx.font="700 "+Math.max(13,Math.round(W*0.015))+"px monospace";
    cx.fillText("Base address: 0x1000 | sizeof(int) = 4 bytes | Contiguous in hardware L1 cache",fx+20,fy+62);
  }
}

function loop(){
  t++;
  cx.fillStyle="#0b1020";cx.fillRect(0,0,W,H);
  cx.fillStyle="rgba(255,255,255,.03)";
  for(let gx=0;gx<W;gx+=48)for(let gy=0;gy<H;gy+=48)cx.fillRect(gx,gy,1,1);
  drawArrayScene();
  st++;
  if(st>STAGES[si].dur){
    si=(si+1)%STAGES.length;st=0;fired={};
    cap.textContent=STAGES[si].cap;badge.textContent=STAGES[si].name;
    tone(440,0.06,"sine",0.06);
  }
  requestAnimationFrame(loop);
}
function start(){
  cap.textContent=STAGES[0].cap;badge.textContent=STAGES[0].name;
  requestAnimationFrame(loop);
}
`
  );

const callstackAnim = (p: Palette): string =>
  doc(
    "How Recursion & Call Stack Work",
    `
#cap{position:fixed;left:0;right:0;bottom:12px;text-align:center;color:#fff;font-size:15px;font-weight:600;letter-spacing:.02em;text-shadow:0 2px 6px rgba(0,0,0,.85);z-index:5;pointer-events:none;padding:0 16px}
#stage{position:fixed;top:10px;left:14px;color:${p.main};font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;z-index:5;pointer-events:none;opacity:.95}
`,
    `
const MAIN="${p.main}",SECOND="${p.second}",ACC="${p.accent}";
const cap=document.createElement("div");cap.id="cap";document.body.appendChild(cap);
const badge=document.createElement("div");badge.id="stage";document.body.appendChild(badge);

const STAGES=[
  {name:"01 · INITIAL CALL",cap:"factorial(3) is called and pushed onto the Call Stack frame 1",dur:140},
  {name:"02 · RECURSIVE STEP",cap:"factorial(2) called — stack frame 2 pushes on top of stack frame 1",dur:140},
  {name:"03 · BASE CASE HIT",cap:"factorial(1) called — base case if (n <= 1) return 1 reached! Stack stops growing",dur:160},
  {name:"04 · STACK UNWIND",cap:"Frames pop from top: 1 returns to frame 2 (2 × 1 = 2) → returns to frame 1 (3 × 2 = 6)",dur:200}
];

let si=0,st=0,fired={};
function once(k,fn){if(!fired[k]){fired[k]=1;fn();}}
function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath();}

function drawStackScene(){
  const cxCode=W*0.06,cyCode=H*0.16,cwCode=W*0.44,chCode=H*0.62;
  const sx=W*0.54,sy=H*0.16,sw=W*0.40,sh=H*0.62;

  cx.fillStyle="rgba(255,255,255,0.06)";rr(cxCode,cyCode,cwCode,chCode,12);cx.fill();
  cx.fillStyle="rgba(255,255,255,0.10)";rr(cxCode,cyCode,cwCode,36,12);cx.fill();
  cx.fillRect(cxCode,cyCode+24,cwCode,12);
  cx.fillStyle=MAIN;cx.font="700 "+Math.max(12,Math.round(W*0.014))+"px system-ui";
  cx.fillText("📜 Recursive Function Definition",cxCode+18,cyCode+24);

  const lines=[
    "function factorial(n) {",
    "  if (n <= 1) {",
    "    return 1; // Base case",
    "  }",
    "  return n * factorial(n - 1); // Recursive",
    "}"
  ];
  const lineH=Math.max(22,Math.round(H*0.048));
  for(let l=0;l<lines.length;l++){
    const ly=cyCode+64+l*lineH;
    const isLit=(si===2&&l===2)||(si<2&&l===4)||(si===3&&l===4);
    if(isLit){
      cx.fillStyle="rgba(56,189,248,0.2)";rr(cxCode+10,ly-4,cwCode-20,lineH,6);cx.fill();
    }
    cx.fillStyle=isLit?"#ffffff":"#94a3b8";
    cx.font=(isLit?"700 ":"500 ")+Math.max(11,Math.round(W*0.012))+"px monospace";
    cx.fillText(lines[l],cxCode+20,ly+lineH/2);
  }

  cx.fillStyle="rgba(255,255,255,0.06)";rr(sx,sy,sw,sh,12);cx.fill();
  cx.fillStyle="rgba(255,255,255,0.10)";rr(sx,sy,sw,36,12);cx.fill();
  cx.fillRect(sx,sy+24,sw,12);
  cx.fillStyle=SECOND;cx.font="700 "+Math.max(12,Math.round(W*0.014))+"px system-ui";
  cx.fillText("🥞 Call Stack (LIFO: Last In, First Out)",sx+18,sy+24);

  const frameW=sw-36,frameH=H*0.12;
  const f3Y=sy+sh-frameH-16;
  const f2Y=f3Y-frameH-12;
  const f1Y=f2Y-frameH-12;

  if(si===0||si===1||si===2||(si===3&&st<160)){
    cx.fillStyle=si===3&&st>120?ACC:"rgba(56,189,248,0.18)";rr(sx+18,f3Y,frameW,frameH,8);cx.fill();
    cx.strokeStyle=MAIN;cx.lineWidth=2;rr(sx+18,f3Y,frameW,frameH,8);cx.stroke();
    cx.fillStyle="#ffffff";cx.font="700 "+Math.max(12,Math.round(W*0.013))+"px monospace";
    cx.fillText("Frame 1: factorial(3)",sx+30,f3Y+28);
    cx.fillStyle=si===3&&st>120?ACC:"#94a3b8";cx.font="500 "+Math.max(11,Math.round(W*0.011))+"px monospace";
    cx.fillText(si===3&&st>120?"Returns 3 * 2 = 6 ✓ (Final Answer)":"Waiting: 3 * factorial(2)",sx+30,f3Y+frameH-18);
  }

  if(si===1||si===2||(si===3&&st<100)){
    cx.fillStyle=si===3&&st>50?ACC:"rgba(167,139,250,0.22)";rr(sx+18,f2Y,frameW,frameH,8);cx.fill();
    cx.strokeStyle=SECOND;cx.lineWidth=2;rr(sx+18,f2Y,frameW,frameH,8);cx.stroke();
    cx.fillStyle="#ffffff";cx.font="700 "+Math.max(12,Math.round(W*0.013))+"px monospace";
    cx.fillText("Frame 2: factorial(2)",sx+30,f2Y+28);
    cx.fillStyle=si===3&&st>50?ACC:"#94a3b8";cx.font="500 "+Math.max(11,Math.round(W*0.011))+"px monospace";
    cx.fillText(si===3&&st>50?"Returns 2 * 1 = 2":"Waiting: 2 * factorial(1)",sx+30,f2Y+frameH-18);
  }

  if(si===2||(si===3&&st<40)){
    cx.fillStyle=ACC;rr(sx+18,f1Y,frameW,frameH,8);cx.fill();
    cx.strokeStyle=ACC;cx.lineWidth=2;rr(sx+18,f1Y,frameW,frameH,8);cx.stroke();
    cx.fillStyle="#0b1020";cx.font="700 "+Math.max(12,Math.round(W*0.013))+"px monospace";
    cx.fillText("Frame 3: factorial(1) [BASE CASE]",sx+30,f1Y+28);
    cx.fillText("Returns 1 directly without calling again!",sx+30,f1Y+frameH-18);
  }

  if(si===0)once("f1",()=>tone(440,0.1,"sine",0.12));
  if(si===1)once("f2",()=>tone(554,0.1,"sine",0.12));
  if(si===2)once("f3",()=>tone(659,0.15,"sine",0.15));
  if(si===3&&st===40)once("p1",()=>tone(659,0.1,"square",0.1));
  if(si===3&&st===100)once("p2",()=>tone(554,0.1,"square",0.1));
  if(si===3&&st===160)once("p3",()=>tone(880,0.2,"sine",0.15));
}

function loop(){
  t++;
  cx.fillStyle="#0b1020";cx.fillRect(0,0,W,H);
  cx.fillStyle="rgba(255,255,255,.03)";
  for(let gx=0;gx<W;gx+=48)for(let gy=0;gy<H;gy+=48)cx.fillRect(gx,gy,1,1);
  drawStackScene();
  st++;
  if(st>STAGES[si].dur){
    si=(si+1)%STAGES.length;st=0;fired={};
    cap.textContent=STAGES[si].cap;badge.textContent=STAGES[si].name;
    tone(440,0.06,"sine",0.06);
  }
  requestAnimationFrame(loop);
}
function start(){
  cap.textContent=STAGES[0].cap;badge.textContent=STAGES[0].name;
  requestAnimationFrame(loop);
}
`
  );

const conceptExplainer = (p: Palette, idea: string): string => {
  const title = titleFrom(idea, "System Architecture & Flow");
  return doc(
    title,
    `
#cap{position:fixed;left:0;right:0;bottom:12px;text-align:center;color:#fff;font-size:15px;font-weight:600;letter-spacing:.02em;text-shadow:0 2px 6px rgba(0,0,0,.85);z-index:5;pointer-events:none;padding:0 16px}
#stage{position:fixed;top:10px;left:14px;color:${p.main};font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;z-index:5;pointer-events:none;opacity:.95}
`,
    `
const MAIN="${p.main}",SECOND="${p.second}",ACC="${p.accent}";
const TITLE=${JSON.stringify(title)};
const cap=document.createElement("div");cap.id="cap";document.body.appendChild(cap);
const badge=document.createElement("div");badge.id="stage";document.body.appendChild(badge);

const STAGES=[
  {name:"01 · INGESTION & DISPATCH",cap:"Step 1: Input events and requests are received and validated",dur:150},
  {name:"02 · PIPELINE PROCESSING",cap:"Step 2: Core processing engine executes transformation rules",dur:160},
  {name:"03 · STATE RESOLUTION",cap:"Step 3: State is synchronized and validated across dependent nodes",dur:160},
  {name:"04 · EMIT & DELIVER",cap:"Step 4: Output data stream is dispatched to consuming clients",dur:180}
];

let si=0,st=0,fired={};
function once(k,fn){if(!fired[k]){fired[k]=1;fn();}}
function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath();}
function lerp(a,b,x){return a+(b-a)*x;}
function ease(x){return 1-Math.pow(1-x,3);}

function drawConceptPipeline(){
  const n1x=W*0.12,n1y=H*0.42,nw=W*0.20,nh=H*0.28;
  const n2x=W*0.40,n2y=H*0.42;
  const n3x=W*0.68,n3y=H*0.42;

  cx.fillStyle="rgba(255,255,255,0.06)";rr(W*0.12,H*0.14,W*0.76,H*0.16,12);cx.fill();
  cx.fillStyle=MAIN;cx.font="700 "+Math.max(14,Math.round(W*0.016))+"px system-ui";
  cx.fillText("⚡ "+TITLE,W*0.14,H*0.22);
  cx.fillStyle="#94a3b8";cx.font="500 "+Math.max(11,Math.round(W*0.012))+"px system-ui";
  cx.fillText("Real-time simulation of data flow, transformation states, and execution lifecycle",W*0.14,H*0.26);

  const nodes=[
    {label:"Input / Source",sub:"Incoming Stream",x:n1x,y:n1y,lit:si===0},
    {label:"Processing Engine",sub:"Transform & State",x:n2x,y:n2y,lit:si===1||si===2},
    {label:"Output / Sink",sub:"Resolved Delivery",x:n3x,y:n3y,lit:si===3}
  ];

  cx.strokeStyle="rgba(255,255,255,0.18)";cx.lineWidth=3;
  cx.beginPath();cx.moveTo(n1x+nw,n1y+nh/2);cx.lineTo(n2x,n2y+nh/2);cx.stroke();
  cx.beginPath();cx.moveTo(n2x+nw,n2y+nh/2);cx.lineTo(n3x,n3y+nh/2);cx.stroke();

  if(si===0||si===1){
    const p=(st%90)/90;
    const px=lerp(n1x+nw,n2x,ease(p));
    drawPkt(px,n1y+nh/2,MAIN);
  }
  if(si===2||si===3){
    const p=(st%90)/90;
    const px=lerp(n2x+nw,n3x,ease(p));
    drawPkt(px,n2y+nh/2,ACC);
  }

  for(let i=0;i<nodes.length;i++){
    const n=nodes[i];
    cx.fillStyle=n.lit?"rgba(56,189,248,0.14)":"rgba(255,255,255,0.06)";
    rr(n.x,n.y,nw,nh,12);cx.fill();
    cx.strokeStyle=n.lit?ACC:"rgba(255,255,255,0.12)";cx.lineWidth=n.lit?2:1;
    rr(n.x,n.y,nw,nh,12);cx.stroke();

    cx.fillStyle=n.lit?ACC:MAIN;cx.font="700 "+Math.max(12,Math.round(W*0.014))+"px system-ui";
    cx.fillText(n.label,n.x+18,n.y+36);
    cx.fillStyle="#94a3b8";cx.font="500 "+Math.max(10,Math.round(W*0.011))+"px system-ui";
    cx.fillText(n.sub,n.x+18,n.y+60);

    const pulse=n.lit?0.5+0.5*Math.sin(t*0.2):0;
    if(n.lit){
      cx.fillStyle=ACC;cx.beginPath();cx.arc(n.x+nw-24,n.y+32,4+2*pulse,0,Math.PI*2);cx.fill();
    }
  }

  if(si===0)once("s0",()=>tone(440,0.08,"sine",0.1));
  if(si===1)once("s1",()=>tone(554,0.08,"sine",0.1));
  if(si===2)once("s2",()=>tone(659,0.08,"sine",0.1));
  if(si===3)once("s3",()=>tone(880,0.15,"sine",0.12));
}

function drawPkt(x,y,col){
  cx.fillStyle="rgba(6,10,22,0.95)";rr(x-30,y-14,60,28,8);cx.fill();
  cx.strokeStyle=col;cx.lineWidth=2;rr(x-30,y-14,60,28,8);cx.stroke();
  cx.fillStyle=col;cx.font="700 "+Math.max(9,Math.round(W*0.010))+"px monospace";
  cx.textAlign="center";cx.textBaseline="middle";cx.fillText("DATA",x,y);
  cx.textAlign="left";cx.textBaseline="alphabetic";
}

function loop(){
  t++;
  cx.fillStyle="#0b1020";cx.fillRect(0,0,W,H);
  cx.fillStyle="rgba(255,255,255,.03)";
  for(let gx=0;gx<W;gx+=48)for(let gy=0;gy<H;gy+=48)cx.fillRect(gx,gy,1,1);
  drawConceptPipeline();
  st++;
  if(st>STAGES[si].dur){
    si=(si+1)%STAGES.length;st=0;fired={};
    cap.textContent=STAGES[si].cap;badge.textContent=STAGES[si].name;
    tone(440,0.06,"sine",0.06);
  }
  requestAnimationFrame(loop);
}
function start(){
  cap.textContent=STAGES[0].cap;badge.textContent=STAGES[0].name;
  requestAnimationFrame(loop);
}
`
  );
};

const trainAnim = (p: Palette): string =>
  doc(
    "Train Moving Along Tracks",
    `
#cap{position:fixed;left:0;right:0;bottom:12px;text-align:center;color:#fff;font-size:15px;font-weight:600;letter-spacing:.02em;text-shadow:0 2px 6px rgba(0,0,0,.85);z-index:5;pointer-events:none;padding:0 16px}
#stage{position:fixed;top:10px;left:14px;color:${p.main};font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;z-index:5;pointer-events:none;opacity:.95}
`,
    `
const cap=document.createElement("div");cap.id="cap";document.body.appendChild(cap);
const badge=document.createElement("div");badge.id="stage";document.body.appendChild(badge);

cap.textContent="Locomotive cruising along mountain tracks under the night sky";
badge.textContent="EXPRESS STEAM LOCOMOTIVE · 90 KM/H";

let smoke=[],stars=[],trees=[];
function initWorld(){
  for(let i=0;i<70;i++)stars.push({x:Math.random(),y:Math.random()*0.55,s:0.5+Math.random()*1.8,b:Math.random()});
  for(let i=0;i<18;i++)trees.push({x:Math.random()*1.2,h:30+Math.random()*45,w:18+Math.random()*16});
}
initWorld();

function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath();}

function drawSkyAndMountains(){
  const grad=cx.createLinearGradient(0,0,0,H*0.75);
  grad.addColorStop(0,"#050814");grad.addColorStop(0.6,"#0e162e");grad.addColorStop(1,"#1a2444");
  cx.fillStyle=grad;cx.fillRect(0,0,W,H);

  for(const st of stars){
    const tw=0.4+0.6*Math.sin(t*0.05+st.b*10);
    cx.globalAlpha=tw;cx.fillStyle="#e0f2fe";
    cx.fillRect(st.x*W,st.y*H,st.s,st.s);
  }
  cx.globalAlpha=1;

  const mx=W*0.82,my=H*0.22,mr=38;
  cx.fillStyle="#fef3c7";cx.beginPath();cx.arc(mx,my,mr,0,Math.PI*2);cx.fill();
  cx.fillStyle="#0e162e";cx.beginPath();cx.arc(mx+14,my-8,mr-4,0,Math.PI*2);cx.fill();

  cx.fillStyle="#101935";
  cx.beginPath();cx.moveTo(0,H*0.65);
  const mOff=(t*0.4)%(W*0.5);
  for(let x=-mOff;x<=W+100;x+=120){
    const peak=H*0.42+Math.sin((x+mOff)*0.005)*55;
    cx.lineTo(x,peak);
    cx.lineTo(x+60,H*0.62);
  }
  cx.lineTo(W,H*0.75);cx.lineTo(0,H*0.75);cx.closePath();cx.fill();

  cx.fillStyle="#0a1226";
  cx.beginPath();cx.moveTo(0,H*0.72);
  const hOff=(t*1.2)%(W*0.4);
  for(let x=-hOff;x<=W+100;x+=80){
    cx.lineTo(x,H*0.56+Math.cos((x+hOff)*0.01)*30);
  }
  cx.lineTo(W,H*0.75);cx.lineTo(0,H*0.75);cx.closePath();cx.fill();

  cx.fillStyle="#070c1a";
  for(const tr of trees){
    tr.x-=0.004;
    if(tr.x<-0.1)tr.x=1.1;
    const tx=tr.x*W,ty=H*0.66;
    cx.beginPath();
    cx.moveTo(tx,ty-tr.h);cx.lineTo(tx+tr.w/2,ty);cx.lineTo(tx-tr.w/2,ty);
    cx.closePath();cx.fill();
  }
}

function drawTracks(trackY){
  cx.fillStyle="#080c16";cx.fillRect(0,trackY+12,W,H-(trackY+12));

  const tieW=14,tieH=16,tieSpacing=32;
  const off=(t*9)%tieSpacing;
  cx.fillStyle="#271c14";
  for(let x=-tieSpacing;x<W+tieSpacing;x+=tieSpacing){
    cx.fillRect(x-off,trackY+10,tieW,tieH);
    cx.fillStyle="rgba(0,0,0,0.4)";cx.fillRect(x-off+tieW-3,trackY+10,3,tieH);
    cx.fillStyle="#271c14";
  }

  const railG=cx.createLinearGradient(0,trackY,0,trackY+10);
  railG.addColorStop(0,"#94a3b8");railG.addColorStop(0.4,"#f1f5f9");railG.addColorStop(1,"#475569");
  cx.fillStyle=railG;cx.fillRect(0,trackY+4,W,6);
  cx.fillStyle="#334155";cx.fillRect(0,trackY+10,W,4);
  cx.fillStyle="rgba(255,255,255,0.3)";cx.fillRect(0,trackY+5,W,1.5);
}

function drawSteamPuffs(stackX,stackY){
  if(t%5===0){
    smoke.push({
      x:stackX+(Math.random()-0.5)*6,
      y:stackY,
      vx:-(3.5+Math.random()*2),
      vy:-(1.2+Math.random()*1.5),
      r:8+Math.random()*6,
      a:0.75
    });
    if(t%20===0)tone(140+Math.random()*40,0.06,"square",0.04);
  }

  smoke=smoke.filter(function(s){
    s.x+=s.vx;s.y+=s.vy;s.r+=0.55;s.a-=0.012;
    if(s.a<=0)return false;
    cx.save();
    cx.globalAlpha=s.a;
    const g=cx.createRadialGradient(s.x,s.y,s.r*0.2,s.x,s.y,s.r);
    g.addColorStop(0,"rgba(255,255,255,0.85)");
    g.addColorStop(0.6,"rgba(226,232,240,0.5)");
    g.addColorStop(1,"rgba(148,163,184,0)");
    cx.fillStyle=g;
    cx.beginPath();cx.arc(s.x,s.y,s.r,0,Math.PI*2);cx.fill();
    cx.restore();
    return true;
  });
}

function drawWheel(x,y,r,angle){
  cx.save();cx.translate(x,y);cx.rotate(angle);
  cx.fillStyle="#1e293b";cx.beginPath();cx.arc(0,0,r,0,Math.PI*2);cx.fill();
  cx.strokeStyle="#94a3b8";cx.lineWidth=3.5;cx.beginPath();cx.arc(0,0,r-1,0,Math.PI*2);cx.stroke();
  cx.fillStyle="#0f172a";cx.beginPath();cx.arc(0,0,r-4,0,Math.PI*2);cx.fill();

  cx.strokeStyle="#64748b";cx.lineWidth=2.5;
  for(let i=0;i<8;i++){
    const th=(i*Math.PI)/4;
    cx.beginPath();cx.moveTo(0,0);cx.lineTo(Math.cos(th)*(r-5),Math.sin(th)*(r-5));cx.stroke();
  }

  cx.fillStyle="#cbd5e1";cx.beginPath();cx.arc(0,0,r*0.32,0,Math.PI*2);cx.fill();
  cx.fillStyle="#0f172a";cx.beginPath();cx.arc(0,0,3,0,Math.PI*2);cx.fill();
  cx.restore();
}

function drawTrain(trackY){
  const bob=Math.sin(t*0.5)*1.2;
  const trainX=W*0.22,trainY=trackY-84+bob;
  const wheelR=24;
  const wheelAngle=-(t*0.18);

  cx.save();
  const lightStart=trainX+410,lightY=trainY+36;
  const lg=cx.createRadialGradient(lightStart,lightY,10,lightStart+320,lightY+40,400);
  lg.addColorStop(0,"rgba(254,240,138,0.7)");
  lg.addColorStop(0.3,"rgba(254,240,138,0.25)");
  lg.addColorStop(1,"rgba(254,240,138,0)");
  cx.fillStyle=lg;
  cx.beginPath();
  cx.moveTo(lightStart,lightY);
  cx.lineTo(lightStart+520,lightY-80);
  cx.lineTo(lightStart+560,trackY+14);
  cx.lineTo(lightStart,lightY+16);
  cx.closePath();cx.fill();
  cx.restore();

  const coachW=220,coachH=76;
  const coachX=trainX-coachW-18,coachY=trainY+6;
  cx.fillStyle="#1e293b";rr(coachX,coachY,coachW,coachH,8);cx.fill();
  cx.strokeStyle="#334155";cx.lineWidth=2;rr(coachX,coachY,coachW,coachH,8);cx.stroke();
  cx.fillStyle="#0f172a";rr(coachX-4,coachY-6,coachW+8,12,6);cx.fill();
  for(let w=0;w<4;w++){
    const wx=coachX+18+w*48,wy=coachY+16;
    cx.fillStyle="#fef08a";rr(wx,wy,32,24,4);cx.fill();
    cx.fillStyle="rgba(254,240,138,0.3)";cx.beginPath();cx.arc(wx+16,wy+12,20,0,Math.PI*2);cx.fill();
  }
  drawWheel(coachX+36,trackY+4,15,wheelAngle);
  drawWheel(coachX+72,trackY+4,15,wheelAngle);
  drawWheel(coachX+coachW-72,trackY+4,15,wheelAngle);
  drawWheel(coachX+coachW-36,trackY+4,15,wheelAngle);
  cx.fillStyle="#475569";cx.fillRect(coachX+coachW,coachY+coachH-28,22,10);

  const cabX=trainX,cabY=trainY-14,cabW=110,cabH=96;
  cx.fillStyle="#1e293b";rr(cabX,cabY,cabW,cabH,6);cx.fill();
  cx.fillStyle="#0f172a";rr(cabX-6,cabY-8,cabW+12,12,6);cx.fill();
  cx.fillStyle="#fef08a";rr(cabX+48,cabY+16,36,32,4);cx.fill();
  cx.fillStyle="#0f172a";cx.beginPath();cx.arc(cabX+66,cabY+32,10,0,Math.PI*2);cx.fill();

  const boilerX=cabX+cabW,boilerY=trainY+8,boilerW=260,boilerH=74;
  const bg=cx.createLinearGradient(boilerX,boilerY,boilerX,boilerY+boilerH);
  bg.addColorStop(0,"#475569");bg.addColorStop(0.3,"#1e293b");bg.addColorStop(0.8,"#0f172a");bg.addColorStop(1,"#1e293b");
  cx.fillStyle=bg;rr(boilerX,boilerY,boilerW,boilerH,8);cx.fill();
  cx.strokeStyle="#64748b";cx.lineWidth=2;
  for(let b=1;b<=4;b++){
    cx.beginPath();cx.moveTo(boilerX+b*52,boilerY);cx.lineTo(boilerX+b*52,boilerY+boilerH);cx.stroke();
  }

  const frontX=boilerX+boilerW,frontY=trainY+12,frontW=36,frontH=68;
  cx.fillStyle="#0f172a";rr(frontX,frontY,frontW,frontH,4);cx.fill();

  const stackX=boilerX+boilerW-26,stackY=boilerY-36;
  cx.fillStyle="#0f172a";rr(stackX-10,stackY,20,38,3);cx.fill();
  cx.fillStyle="#334155";rr(stackX-14,stackY-4,28,8,3);cx.fill();
  cx.fillStyle="#334155";cx.beginPath();cx.arc(boilerX+90,boilerY,18,Math.PI,0);cx.fill();

  cx.fillStyle="#dc2626";
  cx.beginPath();
  cx.moveTo(frontX+frontW,trackY-2);
  cx.lineTo(frontX+frontW+32,trackY+4);
  cx.lineTo(frontX+frontW,trackY+12);
  cx.closePath();cx.fill();
  cx.strokeStyle="#ffffff";cx.lineWidth=2;
  for(let c=0;c<4;c++){
    cx.beginPath();
    cx.moveTo(frontX+frontW+c*7,trackY-2+c*3);
    cx.lineTo(frontX+frontW+c*7,trackY+10);
    cx.stroke();
  }

  cx.fillStyle="#f59e0b";rr(frontX+frontW-4,frontY+16,18,22,4);cx.fill();
  cx.fillStyle="#fef08a";cx.beginPath();cx.arc(frontX+frontW+12,frontY+27,8,0,Math.PI*2);cx.fill();

  drawSteamPuffs(stackX,stackY);

  const w1x=boilerX+36,w2x=boilerX+112,w3x=boilerX+188;
  const wheelY=trackY-wheelR+8;
  drawWheel(w1x,wheelY,wheelR,wheelAngle);
  drawWheel(w2x,wheelY,wheelR,wheelAngle);
  drawWheel(w3x,wheelY,wheelR,wheelAngle);

  const pinOffX=Math.cos(wheelAngle)*(wheelR*0.55);
  const pinOffY=Math.sin(wheelAngle)*(wheelR*0.55);
  cx.strokeStyle="#cbd5e1";cx.lineWidth=5;cx.lineCap="round";
  cx.beginPath();
  cx.moveTo(w1x+pinOffX,wheelY+pinOffY);
  cx.lineTo(w3x+pinOffX,wheelY+pinOffY);
  cx.stroke();
  cx.lineCap="butt";

  drawWheel(frontX+10,trackY+4,14,wheelAngle*1.6);
  drawWheel(frontX+32,trackY+4,14,wheelAngle*1.6);

  if(t%16===0)tone(65,0.08,"square",0.09);
  if(t%16===8)tone(85,0.06,"triangle",0.07);
  if(t%240===60){tone(440,0.4,"sawtooth",0.08);tone(554,0.45,"sawtooth",0.06,0.05);}
}

function loop(){
  t++;
  const trackY=H*0.72;
  drawSkyAndMountains();
  drawTracks(trackY);
  drawTrain(trackY);
  requestAnimationFrame(loop);
}
function start(){
  requestAnimationFrame(loop);
}
`
  );

const catLaserAnim = (p: Palette): string =>
  doc(
    "Cartoon Cat Chasing Red Laser",
    `
#cap{position:fixed;left:0;right:0;bottom:12px;text-align:center;color:#fff;font-size:15px;font-weight:600;letter-spacing:.02em;text-shadow:0 2px 6px rgba(0,0,0,.85);z-index:5;pointer-events:none;padding:0 16px}
#stage{position:fixed;top:10px;left:14px;color:#f43f5e;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;z-index:5;pointer-events:none;opacity:.95}
`,
    `
const cap=document.createElement("div");cap.id="cap";document.body.appendChild(cap);
const badge=document.createElement("div");badge.id="stage";document.body.appendChild(badge);

cap.textContent="Playful cat stalking, pouncing, and chasing the elusive red laser dot";
badge.textContent="PLAYFUL CAT · LASER POINTER CHASE";

let catX=0,catY=0,catAngle=0,pounce=0,swipes=[];
let laserX=0,laserY=0,targetX=0,targetY=0,nextDart=30;

function rr(x,y,w,h,r){cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath();}

function updateLaser(){
  if(t>=nextDart){
    targetX=W*(0.15+Math.random()*0.70);
    targetY=H*(0.25+Math.random()*0.55);
    nextDart=t+40+Math.floor(Math.random()*60);
    tone(700+Math.random()*400,0.04,"sine",0.05);
  }
  laserX+=(targetX-laserX)*0.08;
  laserY+=(targetY-laserY)*0.08;
}

function drawRoom(){
  const fl=cx.createLinearGradient(0,0,0,H);
  fl.addColorStop(0,"#1e1b18");fl.addColorStop(0.3,"#2b241e");fl.addColorStop(1,"#1c1611");
  cx.fillStyle=fl;cx.fillRect(0,0,W,H);

  cx.strokeStyle="rgba(0,0,0,0.3)";cx.lineWidth=2;
  const plankH=H*0.11;
  for(let y=0;y<H;y+=plankH){
    cx.beginPath();cx.moveTo(0,y);cx.lineTo(W,y);cx.stroke();
  }
}

function drawLaser(){
  const pulse=1+0.2*Math.sin(t*0.4);
  const lg=cx.createRadialGradient(laserX,laserY,1,laserX,laserY,24*pulse);
  lg.addColorStop(0,"#ffffff");
  lg.addColorStop(0.2,"#ff2255");
  lg.addColorStop(0.6,"rgba(255,34,85,0.4)");
  lg.addColorStop(1,"rgba(255,34,85,0)");
  cx.fillStyle=lg;
  cx.beginPath();cx.arc(laserX,laserY,24*pulse,0,Math.PI*2);cx.fill();

  cx.fillStyle="#ffffff";
  cx.beginPath();cx.arc(laserX,laserY,4,0,Math.PI*2);cx.fill();
}

function drawCat(){
  if(t<2){catX=W*0.3;catY=H*0.6;}
  const dx=laserX-catX,dy=laserY-catY;
  const dist=Math.hypot(dx,dy);
  const targetAngle=Math.atan2(dy,dx);
  catAngle+=(targetAngle-catAngle)*0.08;

  if(dist>90){
    const sp=Math.min(dist*0.04,4.2);
    catX+=Math.cos(catAngle)*sp;
    catY+=Math.sin(catAngle)*sp;
    pounce=0;
  }else{
    pounce=Math.min(1,pounce+0.1);
    if(pounce===0.2){
      tone(350,0.08,"triangle",0.12);
      swipes.push({x:laserX,y:laserY,life:1});
    }
  }

  cx.save();
  cx.translate(catX,catY);
  cx.rotate(catAngle);

  cx.fillStyle="rgba(0,0,0,0.45)";
  cx.beginPath();cx.ellipse(-10,12,48,22,0,0,Math.PI*2);cx.fill();

  const tailWag=Math.sin(t*0.25)*16;
  cx.strokeStyle="#ea580c";cx.lineWidth=9;cx.lineCap="round";
  cx.beginPath();
  cx.moveTo(-42,0);
  cx.quadraticCurveTo(-65,tailWag,-80,tailWag*0.6);
  cx.stroke();

  cx.fillStyle="#f97316";
  cx.beginPath();cx.ellipse(-10,0,42,28,0,0,Math.PI*2);cx.fill();
  cx.strokeStyle="#c2410c";cx.lineWidth=3;
  cx.beginPath();cx.moveTo(-16,-22);cx.lineTo(-10,-6);cx.stroke();
  cx.beginPath();cx.moveTo(-6,-24);cx.lineTo(0,-8);cx.stroke();

  const headX=24,headY=0;
  cx.fillStyle="#fb923c";
  cx.beginPath();cx.arc(headX,headY,24,0,Math.PI*2);cx.fill();

  cx.fillStyle="#ea580c";
  cx.beginPath();cx.moveTo(headX+4,-18);cx.lineTo(headX+18,-38);cx.lineTo(headX+24,-14);cx.closePath();cx.fill();
  cx.beginPath();cx.moveTo(headX-14,-16);cx.lineTo(headX-6,-38);cx.lineTo(headX+8,-18);cx.closePath();cx.fill();
  cx.fillStyle="#fecdd3";
  cx.beginPath();cx.moveTo(headX+6,-18);cx.lineTo(headX+16,-32);cx.lineTo(headX+20,-16);cx.closePath();cx.fill();
  cx.beginPath();cx.moveTo(headX-10,-16);cx.lineTo(headX-4,-32);cx.lineTo(headX+4,-18);cx.closePath();cx.fill();

  const eyeX1=headX+12,eyeY1=-6;
  const eyeX2=headX+12,eyeY2=8;
  cx.fillStyle="#fef08a";
  cx.beginPath();cx.ellipse(eyeX1,eyeY1,8,6,0,0,Math.PI*2);cx.fill();
  cx.beginPath();cx.ellipse(eyeX2,eyeY2,8,6,0,0,Math.PI*2);cx.fill();

  cx.fillStyle="#0f172a";
  cx.beginPath();cx.arc(eyeX1+2,eyeY1,4.5,0,Math.PI*2);cx.fill();
  cx.beginPath();cx.arc(eyeX2+2,eyeY2,4.5,0,Math.PI*2);cx.fill();
  cx.fillStyle="#ffffff";
  cx.beginPath();cx.arc(eyeX1+3,eyeY1-1.5,1.8,0,Math.PI*2);cx.fill();
  cx.beginPath();cx.arc(eyeX2+3,eyeY2-1.5,1.8,0,Math.PI*2);cx.fill();

  cx.fillStyle="#fb7185";
  cx.beginPath();cx.arc(headX+24,headY+1,3.5,0,Math.PI*2);cx.fill();
  cx.strokeStyle="#ffffff";cx.lineWidth=1.5;
  cx.beginPath();cx.moveTo(headX+22,-4);cx.lineTo(headX+42,-12);cx.stroke();
  cx.beginPath();cx.moveTo(headX+22,0);cx.lineTo(headX+44,2);cx.stroke();
  cx.beginPath();cx.moveTo(headX+22,6);cx.lineTo(headX+40,16);cx.stroke();

  const pawReach=pounce*24;
  cx.fillStyle="#fed7aa";
  cx.beginPath();cx.ellipse(headX+12+pawReach,-16,10,7,0.3,0,Math.PI*2);cx.fill();
  cx.beginPath();cx.ellipse(headX+12+pawReach,16,10,7,-0.3,0,Math.PI*2);cx.fill();

  cx.restore();

  swipes=swipes.filter(function(sw){
    sw.life-=0.03;
    if(sw.life<=0)return false;
    cx.strokeStyle="rgba(255,255,255,"+(sw.life*0.6)+")";cx.lineWidth=2;
    cx.beginPath();
    cx.moveTo(sw.x-14,sw.y-10);cx.lineTo(sw.x+14,sw.y+10);
    cx.moveTo(sw.x-10,sw.y-14);cx.lineTo(sw.x+18,sw.y+6);
    cx.stroke();
    return true;
  });
}

function loop(){
  t++;
  drawRoom();
  updateLaser();
  drawLaser();
  drawCat();
  requestAnimationFrame(loop);
}
function start(){
  requestAnimationFrame(loop);
}
`
  );


const codeAnimation = (
  p: Palette,
  rawCode: string,
  styleHint: string = "stepper",
  langHint: string = "typescript",
): string => {
  const cleanCode = rawCode.trim();
  const title = titleFrom(cleanCode, "Code Execution Visualizer");
  const codeLines = cleanCode.split("\n").slice(0, 18);
  const jsonLines = JSON.stringify(codeLines.length > 0 && cleanCode.includes("\n") ? codeLines : [
    "function binarySearch(arr, target) {",
    "  let low = 0;",
    "  let high = arr.length - 1;",
    "  while (low <= high) {",
    "    const mid = Math.floor((low + high) / 2);",
    "    if (arr[mid] === target) return mid; // match!",
    "    if (arr[mid] < target) low = mid + 1;",
    "    else high = mid - 1;",
    "  }",
    "  return -1;",
    "}"
  ]);

  return doc(
    title,
    `
#hdr{position:fixed;top:12px;left:16px;right:16px;display:flex;align-items:center;justify-content:space-between;pointer-events:none;z-index:1}
.tag{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:9999px;font-size:11px;font-family:ui-monospace,monospace;font-weight:600;letter-spacing:.04em;background:rgba(15,23,42,.85);color:${p.main};border:1px solid rgba(56,189,248,.3);backdrop-filter:blur(8px)}
.dots{display:flex;gap:6px}.dot{width:10px;height:10px;border-radius:50%}.d-r{background:#ff5f56}.d-y{background:#ffbd2e}.d-g{background:#27c93f}
#badge{position:fixed;bottom:16px;left:16px;background:rgba(15,23,42,.88);border:1px solid rgba(255,255,255,.1);color:#e2e8f0;padding:6px 14px;border-radius:8px;font-size:12px;font-family:ui-monospace,monospace;backdrop-filter:blur(8px)}
#cap{position:fixed;bottom:16px;right:16px;background:rgba(15,23,42,.88);border:1px solid rgba(255,255,255,.1);color:${p.accent};padding:6px 14px;border-radius:8px;font-size:12px;font-weight:600;font-family:system-ui,sans-serif;backdrop-filter:blur(8px)}
`,
    `
const CODE=${jsonLines};
const STYLE="${styleHint}";
const LANG="${langHint}";
const MAIN="${p.main}", SECOND="${p.second}", ACCENT="${p.accent}";

const ARRAY=[4,9,14,19,28,35,42,56];
const TARGET=28;
const STEPS=[
  {line:1,desc:"Initialize search window",low:0,high:7,mid:3,comp:"low=0, high=7",action:"init"},
  {line:4,desc:"Calculate midpoint: mid = Math.floor((0 + 7) / 2) = 3",low:0,high:7,mid:3,comp:"arr[3] = 19",action:"mid"},
  {line:6,desc:"Compare: arr[3] (19) < target (28) -> true",low:0,high:7,mid:3,comp:"19 < 28 -> search right",action:"compare"},
  {line:6,desc:"Eliminate left partition: low = mid + 1 = 4",low:4,high:7,mid:3,comp:"new window [4..7]",action:"eliminate"},
  {line:4,desc:"Calculate midpoint: mid = Math.floor((4 + 7) / 2) = 5",low:4,high:7,mid:5,comp:"arr[5] = 35",action:"mid"},
  {line:7,desc:"Compare: arr[5] (35) > target (28) -> search left",low:4,high:7,mid:5,comp:"35 > 28 -> search left",action:"compare"},
  {line:7,desc:"Eliminate right partition: high = mid - 1 = 4",low:4,high:4,mid:5,comp:"new window [4..4]",action:"eliminate"},
  {line:4,desc:"Calculate midpoint: mid = Math.floor((4 + 4) / 2) = 4",low:4,high:4,mid:4,comp:"arr[4] = 28",action:"mid"},
  {line:5,desc:"Target found! arr[4] === 28. Return index 4",low:4,high:4,mid:4,comp:"MATCH! Index 4",action:"match"}
];

let stepIdx=0, stepTimer=0;
const STEP_DUR=90;

const hdr=document.createElement("div");hdr.id="hdr";
hdr.innerHTML='<div class="dots"><div class="dot d-r"></div><div class="dot d-y"></div><div class="dot d-g"></div></div><div class="tag">CODE TO ANIMATION · ' + LANG.toUpperCase() + '</div>';
document.body.appendChild(hdr);

const badge=document.createElement("div");badge.id="badge";
document.body.appendChild(badge);

const cap=document.createElement("div");cap.id="cap";
document.body.appendChild(cap);

function drawCodePanel(x, y, w, h, curLine) {
  cx.save();
  const bgGrad=cx.createLinearGradient(x,y,x,y+h);
  bgGrad.addColorStop(0,"rgba(15,23,42,0.92)");
  bgGrad.addColorStop(1,"rgba(10,15,30,0.96)");
  cx.fillStyle=bgGrad;
  cx.strokeStyle="rgba(255,255,255,0.08)";
  cx.lineWidth=1;
  cx.beginPath();
  cx.roundRect(x,y,w,h,12);
  cx.fill();
  cx.stroke();

  // Tab bar
  cx.fillStyle="rgba(255,255,255,0.04)";
  cx.beginPath();
  cx.roundRect(x,y,w,36,[12,12,0,0]);
  cx.fill();
  cx.fillStyle="#94a3b8";
  cx.font="600 11px ui-monospace,monospace";
  cx.fillText("solution." + (LANG === "python" ? "py" : "ts"), x + 16, y + 22);

  // Line items
  const startY = y + 54;
  const lineH = Math.min(24, Math.floor((h - 64) / Math.max(1, CODE.length)));
  cx.font="12px ui-monospace,SFMono-Regular,Menlo,monospace";

  for(let i=0; i<CODE.length; i++){
    const ly = startY + i * lineH;
    const isAct = (i === curLine);
    if(isAct){
      cx.fillStyle="rgba(56,189,248,0.16)";
      cx.beginPath();
      cx.roundRect(x+6, ly - 14, w - 12, lineH, 6);
      cx.fill();
      cx.fillStyle=MAIN;
      cx.fillRect(x+6, ly - 14, 3, lineH);
    }

    cx.fillStyle=isAct ? MAIN : "#475569";
    cx.fillText(String(i+1).padStart(2," "), x + 14, ly);

    const txt = CODE[i];
    cx.fillStyle = isAct ? "#f8fafc" : "#94a3b8";
    if(txt.includes("function") || txt.includes("let") || txt.includes("const") || txt.includes("def") || txt.includes("while") || txt.includes("if") || txt.includes("return")){
      cx.fillStyle = isAct ? ACCENT : "#38bdf8";
    }
    cx.fillText(txt, x + 44, ly);
  }
  cx.restore();
}

function drawArrayViz(x, y, w, h, s) {
  cx.save();
  const bgGrad=cx.createLinearGradient(x,y,x,y+h);
  bgGrad.addColorStop(0,"rgba(15,23,42,0.85)");
  bgGrad.addColorStop(1,"rgba(10,15,30,0.92)");
  cx.fillStyle=bgGrad;
  cx.strokeStyle="rgba(255,255,255,0.08)";
  cx.lineWidth=1;
  cx.beginPath();
  cx.roundRect(x,y,w,h,12);
  cx.fill();
  cx.stroke();

  // Title
  cx.fillStyle="#e2e8f0";
  cx.font="600 13px system-ui,sans-serif";
  cx.fillText("Active State & Execution Visualizer", x + 18, y + 28);

  cx.fillStyle="#64748b";
  cx.font="11px ui-monospace,monospace";
  cx.fillText("Target Value = " + TARGET, x + w - 140, y + 28);

  // Array cards
  const n = ARRAY.length;
  const cardW = Math.min(52, Math.floor((w - 40) / n - 8));
  const cardH = 64;
  const totalW = n * cardW + (n - 1) * 8;
  const startX = x + (w - totalW) / 2;
  const centerY = y + 110;

  for(let i=0; i<n; i++){
    const cxPos = startX + i * (cardW + 8);
    const inRange = (i >= s.low && i <= s.high);
    const isMid = (i === s.mid);
    const isMatch = (s.action === "match" && isMid);

    cx.save();
    if(!inRange){
      cx.globalAlpha = 0.22;
    }

    if(isMatch){
      cx.shadowColor = ACCENT;
      cx.shadowBlur = 18;
      cx.fillStyle = "rgba(52,211,153,0.3)";
      cx.strokeStyle = ACCENT;
      cx.lineWidth = 2;
    } else if(isMid){
      cx.shadowColor = MAIN;
      cx.shadowBlur = 14;
      cx.fillStyle = "rgba(56,189,248,0.22)";
      cx.strokeStyle = MAIN;
      cx.lineWidth = 2;
    } else if(inRange){
      cx.fillStyle = "rgba(30,41,59,0.8)";
      cx.strokeStyle = "rgba(255,255,255,0.15)";
      cx.lineWidth = 1;
    } else {
      cx.fillStyle = "rgba(15,23,42,0.6)";
      cx.strokeStyle = "rgba(255,255,255,0.05)";
      cx.lineWidth = 1;
    }

    cx.beginPath();
    cx.roundRect(cxPos, centerY, cardW, cardH, 8);
    cx.fill();
    cx.stroke();

    // Value
    cx.fillStyle = isMatch ? ACCENT : isMid ? MAIN : "#f8fafc";
    cx.font = "bold 16px ui-monospace,monospace";
    cx.textAlign = "center";
    cx.fillText(String(ARRAY[i]), cxPos + cardW / 2, centerY + 38);

    // Index
    cx.fillStyle = "#64748b";
    cx.font = "10px ui-monospace,monospace";
    cx.fillText("[" + i + "]", cxPos + cardW / 2, centerY + cardH + 18);

    // Pointer labels
    if(inRange){
      if(i === s.low){
        cx.fillStyle = MAIN;
        cx.font = "bold 11px ui-monospace,monospace";
        cx.fillText("L", cxPos + cardW / 2 - (i === s.mid ? 10 : 0), centerY - 10);
      }
      if(i === s.high){
        cx.fillStyle = SECOND;
        cx.font = "bold 11px ui-monospace,monospace";
        cx.fillText("H", cxPos + cardW / 2 + (i === s.mid ? 10 : 0), centerY - 10);
      }
      if(isMid){
        cx.fillStyle = isMatch ? ACCENT : "#fbbf24";
        cx.font = "bold 11px ui-monospace,monospace";
        cx.fillText("MID", cxPos + cardW / 2, centerY - 24);
      }
    }
    cx.restore();
  }

  // Action status card
  const statusY = centerY + cardH + 48;
  const statusH = h - (statusY - y) - 20;
  if(statusH > 60){
    cx.fillStyle = "rgba(30,41,59,0.5)";
    cx.strokeStyle = "rgba(255,255,255,0.06)";
    cx.beginPath();
    cx.roundRect(x + 20, statusY, w - 40, statusH, 8);
    cx.fill();
    cx.stroke();

    cx.fillStyle = "#94a3b8";
    cx.font = "11px system-ui,sans-serif";
    cx.textAlign = "left";
    cx.fillText("Current Evaluation:", x + 34, statusY + 24);

    cx.fillStyle = s.action === "match" ? ACCENT : MAIN;
    cx.font = "600 13px ui-monospace,monospace";
    cx.fillText(s.comp, x + 34, statusY + 46);
  }

  cx.restore();
}

function loop(){
  t++;
  cx.fillStyle="#080c16";
  cx.fillRect(0,0,W,H);

  // Subtle background grid
  cx.fillStyle="rgba(255,255,255,0.02)";
  for(let gx=0; gx<W; gx+=40){
    for(let gy=0; gy<H; gy+=40){
      cx.fillRect(gx, gy, 1, 1);
    }
  }

  // Floating particles
  cx.fillStyle="rgba(56,189,248,0.12)";
  for(let pi=0; pi<16; pi++){
    const px = (Math.sin(t*0.01 + pi*1.5) * 0.4 + 0.5) * W;
    const py = (Math.cos(t*0.012 + pi*1.2) * 0.4 + 0.5) * H;
    cx.beginPath();
    cx.arc(px, py, 2, 0, Math.PI*2);
    cx.fill();
  }

  const cur = STEPS[stepIdx];
  const pad = 20;
  const topPad = 60;
  const isStacked = W < 800;

  if(!isStacked){
    const panelW = (W - pad * 3) / 2;
    const panelH = H - topPad - pad;
    drawCodePanel(pad, topPad, panelW, panelH, cur.line);
    drawArrayViz(pad * 2 + panelW, topPad, panelW, panelH, cur);
  } else {
    const panelH = (H - topPad - pad * 2) / 2;
    drawCodePanel(pad, topPad, W - pad * 2, panelH, cur.line);
    drawArrayViz(pad, topPad + panelH + pad, W - pad * 2, panelH, cur);
  }

  stepTimer++;
  if(stepTimer > STEP_DUR){
    stepTimer = 0;
    stepIdx = (stepIdx + 1) % STEPS.length;
    badge.textContent = "Step " + (stepIdx + 1) + " of " + STEPS.length;
    cap.textContent = STEPS[stepIdx].desc;
    if(STEPS[stepIdx].action === "match"){
      tone(523, 0.15, "triangle", 0.15, 0);
      tone(659, 0.2, "sine", 0.15, 0.08);
      tone(784, 0.25, "sine", 0.15, 0.16);
    } else {
      tone(360 + stepIdx * 25, 0.06, "sine", 0.09);
    }
  }

  requestAnimationFrame(loop);
}

function start(){
  badge.textContent = "Step 1 of " + STEPS.length;
  cap.textContent = STEPS[0].desc;
  requestAnimationFrame(loop);
}
`
  );
};

const ROUTES: Route[] = [
  {
    id: "train",
    label: "Train Moving Along Tracks",
    kws: [
      "train",
      "trains",
      "locomotive",
      "railway",
      "railroad",
      "tracks",
      "steam train",
      "steam engine",
      "train moving along tracks",
      "train on tracks",
    ],
    build: p => trainAnim(p),
  },
  {
    id: "cat",
    label: "Cartoon Cat Chasing Red Laser",
    kws: [
      "cat",
      "kitten",
      "kitty",
      "laser",
      "cat chasing laser",
      "red laser",
      "pouncing cat",
      "cartoon cat",
      "chasing a red laser",
    ],
    build: p => catLaserAnim(p),
  },
  {
    id: "callstack",
    label: "Recursion & Call Stack Explainer",
    kws: [
      "recursion",
      "recursive",
      "call stack",
      "callstack",
      "stack frame",
      "factorial",
    ],
    build: p => callstackAnim(p),
  },
  {
    id: "internet",
    label: "Internet & HTTP Explainer",
    kws: [
      "internet",
      "network",
      "api",
      "http",
      "https",
      "request",
      "response",
      "web request",
      "client server",
      "rest api",
      "packet",
      "dns",
      "tcp",
      "handshake",
    ],
    build: p => internet(p),
  },
  {
    id: "loop",
    label: "Loop Execution Explainer",
    kws: [
      "loop",
      "loops",
      "for loop",
      "while loop",
      "iteration",
      "iterating",
      "iterate",
      "how loop works",
    ],
    build: p => loopAnim(p),
  },
  {
    id: "array",
    label: "Array Memory Explainer",
    kws: [
      "array",
      "arrays",
      "contiguous",
      "memory allocation",
      "ram address",
      "how array works",
    ],
    build: p => arrayAnim(p),
  },
  {
    id: "code",
    label: "Algorithm & Code Stepper",
    kws: [
      "binary search",
      "bubble sort",
      "quicksort",
      "merge sort",
      "sorting algorithm",
      "event loop",
      "tree traversal",
      "code animation",
      "algorithm visualizer",
      "data structure visualizer",
    ],
    build: (p, text) => codeAnimation(p, text, "stepper", "typescript"),
  },
  {
    id: "database",
    label: "Database explainer",
    kws: [
      "database",
      "databases",
      "sql",
      "query",
      "queries",
      "schema",
      "postgres",
      "mysql",
      "sqlite",
      "mongodb",
      "crud",
      "table",
      "tables",
      "indexes",
      "rows",
      "join",
    ],
    build: p => database(p),
  },
  {
    id: "fireworks",
    label: "Fireworks",
    kws: [
      "fireworks",
      "firework",
      "diwali",
      "new year",
      "independence",
      "celebrate",
      "celebration",
      "celebrating",
      "festival",
      "party",
    ],
    build: p => fireworks(p),
  },
  {
    id: "matrix",
    label: "Matrix",
    kws: ["matrix", "hacker", "hacking", "code rain", "green code"],
    build: p => matrix(p),
  },
  {
    id: "neon",
    label: "Neon sign",
    kws: [
      "neon",
      "sign",
      "signs",
      "marquee",
      "billboard",
      "led",
      "cyberpunk",
      "glow sign",
      "glowing sign",
    ],
    build: (p, text) => neon(p, text),
  },
  {
    id: "space",
    label: "Space",
    kws: [
      "space",
      "galaxy",
      "star",
      "stars",
      "planet",
      "planets",
      "rocket",
      "spaceship",
      "astronaut",
      "cosmos",
      "nebula",
      "moon",
      "orbit",
      "universe",
    ],
    build: p => space(p),
  },
  {
    id: "rain",
    label: "Rain",
    kws: [
      "rain",
      "raining",
      "rainy",
      "drizzle",
      "monsoon",
      "storm",
      "lightning",
      "thunder",
      "pouring",
    ],
    build: p => rain(p),
  },
  {
    id: "snow",
    label: "Snow",
    kws: [
      "snow",
      "snowing",
      "snowfall",
      "winter",
      "christmas",
      "frost",
      "snowflake",
    ],
    build: p => snow(p),
  },
  {
    id: "ocean",
    label: "Ocean",
    kws: [
      "ocean",
      "sea",
      "wave",
      "waves",
      "beach",
      "underwater",
      "fish",
      "dolphin",
      "water",
      "surf",
    ],
    build: p => ocean(p),
  },
  {
    id: "flame",
    label: "Campfire",
    kws: [
      "fire",
      "flame",
      "flames",
      "campfire",
      "fireplace",
      "candle",
      "burning",
      "blaze",
      "bonfire",
    ],
    build: p => flame(p),
  },
  {
    id: "hearts",
    label: "Hearts",
    kws: ["heart", "hearts", "love", "valentine", "romance", "romantic"],
    build: p => hearts(p),
  },
  {
    id: "particles",
    label: "Particles",
    kws: [
      "particle",
      "particles",
      "sparkle",
      "sparkles",
      "dust",
      "magic",
      "fairy",
      "glitter",
      "confetti",
      "stardust",
    ],
    build: p => particles(p),
  },
  {
    id: "bounce",
    label: "Bouncing balls",
    kws: [
      "bounce",
      "bouncing",
      "ball",
      "balls",
      "bouncy",
      "playful",
      "juggle",
      "bubble",
      "bubbles",
    ],
    build: p => bounce(p),
  },
  {
    id: "aurora",
    label: "Aurora",
    kws: ["aurora", "northern lights", "polar lights", "ribbons"],
    build: p => aurora(p),
  },
];

function routeFor(idea: string): Route | null {
  for (const route of ROUTES) {
    if (wordMatch(idea, route.kws)) return route;
  }
  return null;
}

export function composeAnimationFromIdea(rawIdea: string): ComposedAnimation {
  const idea = rawIdea.trim();
  const route = routeFor(idea);
  const isConceptExplainer =
    !route &&
    /\b(how|works?|explain|system|pipeline|process|lifecycle|flow|diagram|architecture|protocol|algorithm|data structure|lifecycle)\b/i.test(
      idea,
    );
  const scene = route?.id ?? (isConceptExplainer ? "concept" : "aurora");
  const palette = extractPalette(idea, scene);
  const text = extractText(idea, "HELLO");
  const label = route?.label ?? (isConceptExplainer ? "Concept Flow" : "Aurora");
  const name = titleFrom(idea, label);
  const html = route
    ? route.build(palette, text)
    : isConceptExplainer
      ? conceptExplainer(palette, idea)
      : aurora(palette);
  return { name, html, scene, matched: route !== null || isConceptExplainer };
}

export function composeAnimationFromCode(
  rawCode: string,
  options?: {
    title?: string;
    language?: string;
    style?: "stepper" | "sorting" | "binary-search" | "pipeline" | "tree" | "callstack";
  },
): ComposedAnimation {
  const code = rawCode.trim();
  const title = options?.title ?? "Code Execution Stepper";
  const style = options?.style ?? "stepper";
  const lang = options?.language ?? "typescript";
  const palette = COLOR_FALLBACKS.database;
  const html = codeAnimation(palette, code, style, lang);
  return {
    name: title,
    html,
    scene: "code",
    matched: true,
  };
}
