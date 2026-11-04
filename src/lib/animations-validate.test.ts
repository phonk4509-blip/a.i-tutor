import { describe, expect, it } from "vitest";
import { validateAnimationForChat, validateAnimationHtml } from "./animation-html";

const VALID = `<!doctype html>
<html><head><meta charset="utf-8"><title>Test</title>
<style>html,body{margin:0;height:100%;overflow:hidden;background:#0b1020}</style>
</head><body><canvas id="c"></canvas>
<div id="overlay">▶ Click to start</div>
<div id="cap"></div>
<script>"use strict";
const ac=new AudioContext();
const cv=document.getElementById("c"),cx=cv.getContext("2d");
let t=0;
function loop(){t++;cx.fillStyle="#fff";cx.fillRect((Math.sin(t/20)*50)+60,0,20,20);requestAnimationFrame(loop);}
document.getElementById("overlay").addEventListener("click",()=>{ac.resume();loop();});
</script></body></html>`;

describe("validateAnimationHtml", () => {
  it("accepts a well-formed animation document", () => {
    expect(validateAnimationHtml(VALID)).toBeNull();
  });

  it("rejects a non-document", () => {
    expect(validateAnimationHtml("just some text")).toMatch(/doctype/);
  });

  it("rejects unbalanced div tags (the </canvas>-for-</div> bug)", () => {
    const broken = VALID.replace('<div id="cap"></div>', '<div id="cap">');
    const err = validateAnimationHtml(broken);
    expect(err).toMatch(/<\/div>/);
    expect(err).toMatch(/call the tool again/);
  });

  it("rejects missing AudioContext", () => {
    const err = validateAnimationHtml(
      VALID.replace("new AudioContext()", "null"),
    );
    expect(err).toMatch(/Web Audio/);
  });

  it("rejects missing requestAnimationFrame", () => {
    const err = validateAnimationHtml(
      VALID.replace(/requestAnimationFrame/g, "setTimeout"),
    );
    expect(err).toMatch(/requestAnimationFrame/);
  });

  it("rejects missing start overlay", () => {
    const err = validateAnimationHtml(
      VALID.replace("▶ Click to start", "Start"),
    );
    expect(err).toMatch(/Click to start/);
  });

  it("rejects a missing closing html tag", () => {
    const err = validateAnimationHtml(VALID.replace("</html>", ""));
    expect(err).toMatch(/<\/html>/);
  });

  it("rejects a canvas that is never drawn to", () => {
    const err = validateAnimationHtml(
      VALID.replace('cv.getContext("2d")', "null").replace(/cx\./g, "null."),
    );
    expect(err).toMatch(/drawing context|draw/i);
  });

  it("rejects a loop that does not advance over time", () => {
    const err = validateAnimationHtml(
      VALID.replace("t++;", "").replace(/t%100/g, "0"),
    );
    expect(err).toMatch(/over time|performance\.now/);
  });
});

const RICH = `<!doctype html>
<html><head><meta charset="utf-8"><title>Rich</title>
<style>html,body{margin:0;height:100%;overflow:hidden;background:#0b1020;color:#eef3ff}canvas{display:block}
#overlay{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(6,10,22,.92);color:#fff;cursor:pointer;z-index:10}
#cap{position:fixed;left:0;right:0;bottom:14px;text-align:center;color:#fff;font-size:16px}</style>
</head><body><canvas id="c"></canvas>
<div id="overlay">▶ Click to start</div>
<div id="cap"></div>
<script>"use strict";
const cv=document.getElementById("c"),cx=cv.getContext("2d");
let audio=null,t=0;
const lerp=(a,b,u)=>a+(b-a)*u;
const ease=u=>1-Math.pow(1-u,3);
function size(){cv.width=innerWidth;cv.height=innerHeight;}size();
addEventListener("resize",size);
function tone(f){audio=audio||new AudioContext();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;o.connect(g);g.connect(audio.destination);o.start();}
function loop(){
 t++;
 const W=cv.width,H=cv.height;
 const bg=cx.createLinearGradient(0,0,0,H);bg.addColorStop(0,"#0b1020");bg.addColorStop(1,"#152038");
 cx.fillStyle=bg;cx.fillRect(0,0,W,H);
 for(let i=0;i<10;i++){
  cx.fillStyle="rgba(238,243,255,.5)";
  cx.beginPath();cx.arc((t*2+i*140)%W,(i*67)%H,3+Math.sin(t*.05+i),0,Math.PI*2);cx.fill();
 }
 const u=ease((t%180)/180), px=lerp(60,W-200,u);
 cx.shadowBlur=24;cx.shadowColor="#4cc9f0";cx.fillStyle="#4cc9f0";cx.fillRect(px,H*.4,140,50);
 cx.shadowBlur=0;
 cx.fillStyle="#eef3ff";cx.font="20px sans-serif";cx.fillText("Stage "+(1+Math.floor(t/180)%3),40,50);
 cx.strokeStyle="#ffd166";cx.strokeRect(40,H-110,220,60);
 cx.fillStyle="#ffd166";cx.fillRect(50,H-95,60,20);cx.fillRect(130,H-95,80,20);
 cx.beginPath();cx.moveTo(40,H-60);cx.lineTo(260,H-60);cx.stroke();
 cx.globalAlpha=.6;cx.fillStyle="#4cc9f0";cx.fillRect(W-160,60,120,30);cx.fillRect(W-160,100,120,10);cx.globalAlpha=1;
 requestAnimationFrame(loop);
}
document.getElementById("overlay").addEventListener("click",()=>{tone(300);loop();});
</script></body></html>`;

describe("validateAnimationForChat (quality gate)", () => {
  it("accepts a rich animation that runs 900 frames", () => {
    expect(validateAnimationForChat(RICH)).toBeNull();
  });

  it("rejects a call to a non-existent function (Math.lerp) found by the sandbox run", () => {
    const broken = RICH.replace(
      "const u=ease((t%180)/180), px=lerp(60,W-200,u);",
      "const u=ease((t%180)/180), px=Math.lerp(60,W-200,u);",
    );
    const err = validateAnimationForChat(broken);
    expect(err).toMatch(/Math\.lerp/);
    expect(err).toMatch(/900 frames/);
  });

  it("rejects a JavaScript syntax error", () => {
    const err = validateAnimationForChat(
      RICH.replace("function loop(){", "function loop( {"),
    );
    expect(err).toMatch(/on load/);
  });

  it("rejects output with too few drawing statements", () => {
    const err = validateAnimationForChat(VALID);
    expect(err).toMatch(/Too simple/);
    expect(err).toMatch(/10\+/);
  });

  it("rejects a scene that paints an identical frame forever", () => {
    const staticScene = RICH.replace(
      "const u=ease((t%180)/180), px=lerp(60,W-200,u);",
      "const px=200;",
    )
      .replace(
        "cx.arc((t*2+i*140)%W,(i*67)%H,3+Math.sin(t*.05+i),0,Math.PI*2)",
        "cx.arc(100+i*30,200,5,0,Math.PI*2)",
      )
      .replace(
        'cx.fillText("Stage "+(1+Math.floor(t/180)%3),40,50)',
        'cx.fillText("Stage 1",40,50)',
      );
    const err = validateAnimationForChat(staticScene);
    expect(err).toMatch(/static/i);
  });
});
