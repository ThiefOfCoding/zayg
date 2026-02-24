/* =======================
   CONFIG
======================= */
const IMAGE_URL = "https://i.ibb.co/JRS4gkSj/19528cfbc6608a159c5e437b68b3b415.jpg";

/* =======================
   BACKGROUND: CONFETTI DOTS
======================= */
(() => {
  const c = document.getElementById("bgDots");
  const ctx = c.getContext("2d", { alpha: true });

  let w = 0, h = 0;
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  const dots = [];
  const DOT_COUNT = 160;

  const rand = (a,b)=>Math.random()*(b-a)+a;

  function resize(){
    w = Math.floor(innerWidth);
    h = Math.floor(innerHeight);
    c.width = Math.floor(w*dpr);
    c.height = Math.floor(h*dpr);
    c.style.width = w+"px";
    c.style.height = h+"px";
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }

  function seed(){
    dots.length = 0;
    for(let i=0;i<DOT_COUNT;i++){
      dots.push({
        x: rand(0,w),
        y: rand(0,h),
        r: rand(0.6, 2.1),
        vx: rand(-0.06, 0.06),
        vy: rand(-0.26, -0.08),
        a: rand(0.10, 0.55),
        tw: rand(0.002, 0.012),
        pink: Math.random() < 0.08
      });
    }
  }

  function loop(){
    ctx.clearRect(0,0,w,h);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    ctx.fillRect(0,0,w,h);

    for(const p of dots){
      p.x += p.vx;
      p.y += p.vy;
      p.a += Math.sin((p.x+p.y)*0.001)*p.tw;

      if(p.y < -10){ p.y = h+10; p.x = rand(0,w); }
      if(p.x < -10) p.x = w+10;
      if(p.x > w+10) p.x = -10;

      ctx.globalAlpha = Math.max(0.05, Math.min(0.75, p.a));
      ctx.fillStyle = p.pink ? "rgba(255,77,141,1)" : "rgba(233,236,255,1)";
      ctx.beginPath();
      ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
      ctx.fill();
    }
    requestAnimationFrame(loop);
  }

  addEventListener("resize", ()=>{ resize(); seed(); });
  resize(); seed(); loop();
})();

/* =======================
   PORTRAIT: VHS + RGB SPLIT + SMOOTH GLITCH DISSOLVE
======================= */
(() => {
  const canvas = document.getElementById("portraitFx");
  const ctx = canvas.getContext("2d", { alpha: false });

  const w = canvas.width, h = canvas.height;

  // Offscreens
  const baseC = document.createElement("canvas");
  baseC.width = w; baseC.height = h;
  const baseX = baseC.getContext("2d");

  const tempC = document.createElement("canvas");
  tempC.width = w; tempC.height = h;
  const tempX = tempC.getContext("2d");

  const noiseC = document.createElement("canvas");
  noiseC.width = Math.floor(w/2);
  noiseC.height = Math.floor(h/2);
  const noiseX = noiseC.getContext("2d", { willReadFrequently:true });

  const rand = (a,b)=>Math.random()*(b-a)+a;

  // Floating particles (inside portrait, like recorded specks)
  const motes = Array.from({length: 38}).map(() => ({
    x: Math.random()*w,
    y: Math.random()*h,
    r: rand(0.7, 2.6),
    vx: rand(-0.10, 0.10),
    vy: rand(-0.35, -0.08),
    a: rand(0.08, 0.35),
    red: Math.random() < 0.22
  }));

  // Glitch scheduling
  let nextGlitchAt = performance.now() + rand(900, 2200);
  let glitchEnd = 0;
  let glitchIntensity = 0; // eased 0..1

  // VHS wobble state
  let tapeWobble = 0;

  function makeNoise(){
    const imgd = noiseX.createImageData(noiseC.width, noiseC.height);
    const d = imgd.data;
    for(let i=0;i<d.length;i+=4){
      const v = (Math.random()*255)|0;
      d[i]=v; d[i+1]=v; d[i+2]=v; d[i+3]=255;
    }
    noiseX.putImageData(imgd,0,0);
  }

  function coverDrawImage(x, img, time){
    const cw = w, ch = h;
    const ir = img.width / img.height;
    const cr = cw / ch;

    let dw, dh, dx, dy;
    if(ir > cr){
      dh = ch;
      dw = dh * ir;
      dx = (cw - dw) / 2;
      dy = 0;
    }else{
      dw = cw;
      dh = dw / ir;
      dx = 0;
      dy = (ch - dh) / 2;
    }

    // subtle drift + micro rotate + “tape wobble”
    const floatY = Math.sin(time*1.4) * 3.2;
    const floatX = Math.cos(time*1.0) * 2.6;
    const rot = Math.sin(time*0.65) * 0.008;

    x.save();
    x.translate(cw/2, ch/2);
    x.rotate(rot);
    x.translate(-cw/2 + floatX, -ch/2 + floatY);

    // tiny horizontal wobble (VHS tracking feel)
    const wob = Math.sin(time*10.0) * 1.2 + tapeWobble * 2.0;
    x.drawImage(img, dx + wob, dy, dw, dh);

    x.restore();
  }

  function drawVhsColorGrade(x, time){
    // subtle dark edges + tiny contrast change using overlays
    x.save();
    x.globalCompositeOperation = "multiply";
    x.globalAlpha = 0.18;
    x.fillStyle = "rgb(0,0,0)";
    x.fillRect(0,0,w,h);
    x.restore();

    // faint tint (magenta/cyan breathing)
    x.save();
    x.globalCompositeOperation = "screen";
    x.globalAlpha = 0.04 + 0.02*Math.sin(time*1.2);
    x.fillStyle = "rgb(255,77,141)";
    x.fillRect(w*0.55,0,w*0.45,h);
    x.globalAlpha = 0.03 + 0.02*Math.cos(time*1.0);
    x.fillStyle = "rgb(77,252,255)";
    x.fillRect(0,0,w*0.25,h);
    x.restore();
  }

  function drawScanBands(x, time, strength){
    // horizontal banding + rolling bar
    x.save();
    x.globalCompositeOperation = "overlay";

    // rolling bright bar
    const barY = (time*120) % (h+80) - 80;
    x.globalAlpha = 0.10 * strength;
    x.fillStyle = "rgba(255,255,255,1)";
    x.fillRect(0, barY, w, 38);

    // thin bands
    x.globalCompositeOperation = "multiply";
    for(let y=0; y<h; y+=4){
      const a = (0.035 + 0.02*Math.sin(time*3 + y*0.08)) * strength;
      x.globalAlpha = a;
      x.fillStyle = "rgba(0,0,0,1)";
      x.fillRect(0, y, w, 1);
    }
    x.restore();
  }

  function drawGrain(x, time, strength){
    if(((time*60)|0) % 2 === 0) makeNoise();

    x.save();
    x.imageSmoothingEnabled = false;
    x.globalCompositeOperation = "overlay";
    x.globalAlpha = 0.10 * strength;
    x.drawImage(noiseC, 0, 0, noiseC.width, noiseC.height, 0, 0, w, h);
    x.restore();
    x.imageSmoothingEnabled = true;
  }

  function drawMotes(x){
    x.save();
    for(const m of motes){
      m.x += m.vx;
      m.y += m.vy;
      if(m.y < -10){ m.y = h+10; m.x = rand(0,w); }
      if(m.x < -10) m.x = w+10;
      if(m.x > w+10) m.x = -10;

      x.globalAlpha = m.a;
      x.fillStyle = m.red ? "rgba(255,77,141,1)" : "rgba(255,255,255,1)";
      x.beginPath();
      x.arc(m.x, m.y, m.r, 0, Math.PI*2);
      x.fill();
    }
    x.restore();
  }

  function rgbSplitComposite(){
    // Take base frame -> draw with channel offsets (chromatic aberration)
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle = "#07070e";
    ctx.fillRect(0,0,w,h);

    const off = 1.2 + glitchIntensity * 5.5; // bigger during glitch
    const off2 = 0.6 + glitchIntensity * 3.0;

    // draw base
    ctx.drawImage(baseC, 0, 0);

    // Additive channel tints with offsets
    ctx.save();
    ctx.globalCompositeOperation = "screen";

    // Red
    ctx.globalAlpha = 0.22 + glitchIntensity * 0.20;
    ctx.drawImage(baseC, off, 0);

    // Cyan/Blue-ish (approx)
    ctx.globalAlpha = 0.18 + glitchIntensity * 0.16;
    ctx.drawImage(baseC, -off2, 0);

    // Green-ish slight
    ctx.globalAlpha = 0.10 + glitchIntensity * 0.12;
    ctx.drawImage(baseC, 0, off2);

    ctx.restore();
    ctx.globalCompositeOperation = "source-over";
  }

  function smoothGlitchDissolve(time){
    // Copy current composed frame
    tempX.clearRect(0,0,w,h);
    tempX.drawImage(canvas, 0, 0);

    // Slice displacement (smooth)
    const slices = 18;
    const maxShift = 28 * glitchIntensity;

    ctx.clearRect(0,0,w,h);

    for(let i=0;i<slices;i++){
      const y = Math.floor((h/slices)*i);
      const sh = Math.ceil(h/slices);

      // weighted shift more on right side feel
      const bias = (i%3===0) ? 1.15 : 0.75;
      const shift = (Math.sin(time*30 + i*2.1) * 0.5 + (Math.random()-0.5)*0.5) * maxShift * bias;

      ctx.drawImage(tempC, 0, y, w, sh, shift, y, w, sh);
    }

    // Dissolve mask: sparkly squares, denser on right half
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const n = Math.floor(500 + 1600*glitchIntensity);
    for(let i=0;i<n;i++){
      const x = rand(w*0.45, w);
      const y = rand(0, h);
      const s = rand(1, 4.2);
      const a = rand(0.03, 0.18) * (0.4 + glitchIntensity);
      ctx.globalAlpha = a;
      ctx.fillStyle = "rgba(255,255,255,1)";
      ctx.fillRect(x, y, s, s);
    }
    // slight magenta sweep during dissolve
    ctx.globalAlpha = 0.05 * glitchIntensity;
    ctx.fillStyle = "rgba(255,77,141,1)";
    ctx.fillRect(w*0.55, 0, w*0.45, h);
    ctx.restore();
    ctx.globalCompositeOperation = "source-over";
  }

  function tick(now, img){
    const time = now / 1000;

    // schedule glitch bursts
    if(now >= nextGlitchAt){
      glitchEnd = now + rand(220, 420);
      nextGlitchAt = now + rand(1200, 2600);
      tapeWobble = rand(-1, 1);
    }

    // ease glitchIntensity up/down (smooth)
    const target = now < glitchEnd ? 1 : 0;
    glitchIntensity += (target - glitchIntensity) * (target ? 0.18 : 0.10);
    glitchIntensity = Math.max(0, Math.min(1, glitchIntensity));

    // base frame
    baseX.clearRect(0,0,w,h);
    baseX.fillStyle = "#07070e";
    baseX.fillRect(0,0,w,h);

    coverDrawImage(baseX, img, time);

    // VHS layers on base
    drawVhsColorGrade(baseX, time);
    drawScanBands(baseX, time, 0.85 + glitchIntensity*0.6);
    drawGrain(baseX, time, 1.0 + glitchIntensity*0.9);
    drawMotes(baseX);

    // compose with RGB split
    rgbSplitComposite();

    // extra glitch dissolve overlay when active
    if(glitchIntensity > 0.02){
      smoothGlitchDissolve(time);
    }

    requestAnimationFrame((t)=>tick(t, img));
  }

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = IMAGE_URL;

  img.onload = () => {
    makeNoise();
    requestAnimationFrame((t)=>tick(t, img));
  };

  img.onerror = () => {
    ctx.fillStyle = "#0c0d13";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#ffffff";
    ctx.font = "16px system-ui, sans-serif";
    ctx.fillText("Image failed to load (CORS or blocked URL).", 18, 28);
    ctx.fillText("Try hosting on ImgBB/Postimages or use a local file.", 18, 52);
  };
})();

/* =========================================================
   EXTRA EFFECTS (added BELOW, VHS script above unchanged)
   ✅ cursor aura glow
   ✅ heartbeat boost on bass
   ✅ hover distortion tilt
   ✅ ambient music reactive glow (no external audio file)
   ✅ Y2K HUD timer
   ✅ logo micro-jitter on beat
========================================================= */
(() => {
  const aura = document.getElementById("aura");
  const shell = document.getElementById("portraitShell");
  const wrap = document.getElementById("portraitWrap");
  const hudTime = document.getElementById("hudTime");
  const musicBtn = document.getElementById("musicBtn");
  const vuBars = document.querySelectorAll(".vu span");
  const chromeGhost = document.querySelector(".chromeGhost");

  /* cursor aura follow (smoothed) */
  let mx = innerWidth * 0.5, my = innerHeight * 0.5;
  let ax = mx, ay = my;

  addEventListener("mousemove", (e) => {
    mx = e.clientX; my = e.clientY;
  });

  function auraLoop(){
    ax += (mx - ax) * 0.16;
    ay += (my - ay) * 0.16;
    aura.style.left = ax + "px";
    aura.style.top = ay + "px";
    requestAnimationFrame(auraLoop);
  }
  auraLoop();

  /* hover distortion tilt (mouse move) */
  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }

  addEventListener("mousemove", (e) => {
    const r = wrap.getBoundingClientRect();
    const cx = r.left + r.width/2;
    const cy = r.top + r.height/2;

    const dx = (e.clientX - cx) / (r.width/2);
    const dy = (e.clientY - cy) / (r.height/2);

    const tx = clamp(dx, -1, 1);
    const ty = clamp(dy, -1, 1);

    // tilt & subtle skew for “distortion”
    wrap.style.transform =
      `perspective(900px)
       rotateY(${tx * 6}deg)
       rotateX(${ty * -6}deg)
       skewX(${tx * 1.2}deg)
       translateZ(0)`;

    // aura intensifies near portrait
    const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
    const near = clamp(1 - dist / 520, 0, 1);
    aura.style.opacity = (0.65 + near * 0.35).toFixed(3);
  });

  addEventListener("mouseleave", () => {
    wrap.style.transform = "translateZ(0)";
    aura.style.opacity = "0.85";
  });

  /* Y2K HUD timer */
  const tStart = Date.now();
  function pad(n){ return String(n).padStart(2,"0"); }
  setInterval(() => {
    const s = Math.floor((Date.now() - tStart)/1000);
    const hh = Math.floor(s/3600);
    const mm = Math.floor((s%3600)/60);
    const ss = s%60;
    hudTime.textContent = `${pad(hh)}:${pad(mm)}:${pad(ss)}`;
  }, 250);

  /* Ambient music reactive glow (WebAudio oscillator)
     - user gesture required (button)
  */
  let audioCtx = null;
  let analyser = null;
  let data = null;
  let source = null;
  let gain = null;
  let isOn = false;

  function setMusicLevel(v){
    // v 0..1
    document.documentElement.style.setProperty("--music", v.toFixed(3));
    // vu bars
    vuBars.forEach((b, i) => {
      const vv = clamp(v * (0.6 + i*0.12) + (Math.sin(performance.now()/180 + i)*0.06), 0, 1);
      b.style.transform = `scaleY(${0.22 + vv*1.15})`;
      b.style.opacity = (0.45 + vv*0.55).toFixed(3);
    });

    // heartbeat boost on bass-ish level
    const beat = 1 + v * 0.012;
    shell.style.transform = `translateY(0) scale(${beat})`;

    // logo micro jitter on beat
    if (chromeGhost){
      const jx = (Math.random()-0.5) * v * 3.0;
      const jy = (Math.random()-0.5) * v * 2.0;
      chromeGhost.style.transform = `translate(${2 + jx}px, ${-1 + jy}px)`;
      chromeGhost.style.opacity = (0.45 + v*0.25).toFixed(3);
    }
  }

  function startAudio(){
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 1024;
    data = new Uint8Array(analyser.frequencyBinCount);

    // Ambient stack: two oscillators + subtle noise
    const osc1 = audioCtx.createOscillator();
    osc1.type = "sine";
    osc1.frequency.value = 56; // low hum

    const osc2 = audioCtx.createOscillator();
    osc2.type = "triangle";
    osc2.frequency.value = 112;

    // LFO for breathing
    const lfo = audioCtx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.12;

    const lfoGain = audioCtx.createGain();
    lfoGain.gain.value = 18;

    // master gain
    gain = audioCtx.createGain();
    gain.gain.value = 0.0; // start muted, fade in

    // route
    lfo.connect(lfoGain);
    lfoGain.connect(osc2.frequency);

    // mix
    const mix = audioCtx.createGain();
    mix.gain.value = 0.55;

    osc1.connect(mix);
    osc2.connect(mix);
    mix.connect(analyser);
    analyser.connect(gain);
    gain.connect(audioCtx.destination);

    osc1.start();
    osc2.start();
    lfo.start();

    source = { osc1, osc2, lfo, mix, lfoGain };
  }

  function stopAudio(){
    if (!audioCtx) return;
    try{
      source.osc1.stop();
      source.osc2.stop();
      source.lfo.stop();
    }catch(e){}
    audioCtx.close();
    audioCtx = null;
    analyser = null;
    data = null;
    source = null;
    gain = null;
  }

  function audioLoop(){
    if (!analyser || !data) return;

    analyser.getByteFrequencyData(data);

    // energy from low bins
    let sum = 0;
    const bins = Math.min(18, data.length);
    for (let i=1;i<bins;i++) sum += data[i];
    const level = sum / (bins * 255); // 0..1

    // smooth
    const v = Math.max(0, Math.min(1, level * 2.3));
    setMusicLevel(v);

    requestAnimationFrame(audioLoop);
  }

  musicBtn.addEventListener("click", async () => {
    if (!isOn){
      if (!audioCtx) startAudio();
      if (audioCtx.state === "suspended") await audioCtx.resume();

      // fade in
      gain.gain.cancelScheduledValues(audioCtx.currentTime);
      gain.gain.setValueAtTime(gain.gain.value, audioCtx.currentTime);
      gain.gain.linearRampToValueAtTime(0.12, audioCtx.currentTime + 0.6);

      isOn = true;
      musicBtn.textContent = "❚❚";
      audioLoop();
    } else {
      // fade out then stop
      if (audioCtx && gain){
        gain.gain.cancelScheduledValues(audioCtx.currentTime);
        gain.gain.setValueAtTime(gain.gain.value, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0.0, audioCtx.currentTime + 0.35);
        setTimeout(() => stopAudio(), 420);
      }
      isOn = false;
      musicBtn.textContent = "▶";
      setMusicLevel(0);
    }
  });

  // default music level off
  setMusicLevel(0);
})();
/* =======================
   BASIC PROTECTION (deterrent only)
   Put this at the VERY END of script.js
======================= */
(() => {
  // Disable right click
  document.addEventListener("contextmenu", (e) => e.preventDefault(), { passive: false });

  // Disable dragging images/links and page dragging
  document.addEventListener("dragstart", (e) => e.preventDefault(), { passive: false });

  // Disable text selection (optional; comment out if annoying)
  document.addEventListener("selectstart", (e) => e.preventDefault(), { passive: false });

  // Block common shortcuts
  document.addEventListener("keydown", (e) => {
    const key = (e.key || "").toLowerCase();

    // Ctrl/Command combos
    if (e.ctrlKey || e.metaKey) {
      // view source, save, print, devtools, copy, paste, cut, select all, find
      const blocked = ["u","s","p","i","j","c","v","x","a","f"];
      if (blocked.includes(key)) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }
    }

    // F12 (DevTools)
    if (e.key === "F12") {
      e.preventDefault();
      e.stopPropagation();
      return false;
    }

    // Some browsers: Ctrl+Shift+I / Ctrl+Shift+J / Ctrl+Shift+C
    if ((e.ctrlKey || e.metaKey) && e.shiftKey) {
      const blocked2 = ["i","j","c"];
      if (blocked2.includes(key)) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }
    }
  }, { capture: true });

  // Optional: disable long-press context menu on mobile
  document.addEventListener("touchstart", () => {}, { passive: true });
})();
