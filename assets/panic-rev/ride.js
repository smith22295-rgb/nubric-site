(() => {
  'use strict';
  const hero = document.querySelector('.rev-hero');
  document.addEventListener('DOMContentLoaded', () => {
    const panel = document.querySelector('.analytics-choice');
    if (panel && 'ResizeObserver' in window) {
      new ResizeObserver(() => {
        hero.style.setProperty('--prompt-height', panel.offsetHeight+'px');
      }).observe(panel);
    }
  });
  const canvas = hero.querySelector('canvas');
  const ctx = canvas.getContext('2d', {alpha:false});
  if (!ctx) return;
  const {sin, cos, max, min} = Math;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = n => max(0, min(1, n));
  let w, h, sky;
  let economy=false, movingResolution=false, overBudget=0;
  // A fixed distribution avoids flicker and keeps redraws stable.
  const dust = Array.from({length:380}, (_, n) => [
    (n*.75487766)%1, (n*.56984029)%1, (n*.3233101)%1
  ]);
  const left = 72;
  const count = 2*left + 1;
  const step = .8;
  const rows = 120;
  const samples = Array.from({length: rows}, () => ({
    id: null, y: new Float32Array(count)
  }));
  const offsets = Float32Array.from({length:count}, (_, i) => {
    const d = i - left;
    return d * (.23 + .00019*d*d);
  });
  const x0 = new Float32Array(count), y0 = new Float32Array(count);
  const x1 = new Float32Array(count), y1 = new Float32Array(count);

  // Course coordinates in metres. Cache cross sections as they enter view.
  function line(z) { return 6.7*sin(z*.064+.4) + 11*sin(z*.029-1.3) + 2.1*sin(z*.117+1.2); }
  function rise(z) { return .74*sin(z*.143+2) + 1.1*cos(z*.071+1) + .19*sin(z*.33); }
  function section(id) {
    const r = samples[(id%rows + rows)%rows];
    if (r.id === id) return r;
    r.id = id;
    const z = id*step;
    r.x = line(z);
    const base = rise(z);
    for (let i=0;i<count;i++) {
      const u = offsets[i], d = Math.abs(u);
      const berm = clamp((d-2.4)*.28);
      const shoulder = max(0,d-3);
      const hills = 1.3*sin(u*.52+z*.13)+1.7*sin(z*.215-u*.29)+
        1.2*cos(u*.23-z*.18)+.43*cos(z*.38+u*.86)+.21*cos(1.41*u+.57*z);
      const rut = .065*sin(u*4.8+.6*cos(z*.4))+.043*sin(10*u+z*.28);
      r.y[i] = base + rut + berm*(.75+.52*cos(z*.34-u*.7)) +
        min(shoulder,24) * (.4 + .08*cos(.165*z+u*.09) + .09*cos(.32*u+.104*z)) +
        clamp(shoulder/11)*hills*.74;
    }
    return r;
  }

  // Join successive edges at the same projected width, including on tight turns.
  function ribbon(x,y,near,px,py,far,color) {
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.moveTo(x-near,y);
    ctx.lineTo(x+near,y);
    ctx.lineTo(px+far,py);
    ctx.lineTo(px-far,py);
    ctx.closePath();
    ctx.fill();
  }

  function draw(s, power) {
    if (!w || !h) return;
    const scale = min(h*1.23, max(.59*w,.54*h)) * (1 - power*.13);
    const horizon = .69 - power*.22;
    const mid = w*.5;
    const start = Math.floor(s/step) + 1;
    const cx = line(s);
    const ground = rise(s);
    const eye = ground + 2.5 - power*.78;
    const aim = (line(s+17)-cx)/17;
    const pitch = (rise(s+12)-ground)/12*.68;
    const roll = power * .28 * (line(s+10)+line(s-10)-2*cx)/10;
    ctx.drawImage(sky, 0, -h*.21*power, w, h*(1+.21*power));
    ctx.save();
    ctx.translate(mid,h*horizon);
    ctx.rotate(roll);
    ctx.lineJoin='bevel';
    let prevX=x0, prevY=y0, X=x1,Y=y1;
    let far = 0;
    for (let j=rows-1; j>=0; j--) {
      const id=start+j, z=id*step-s;
      if (z < 1.2) break;
      // Fix detail levels to world coordinates so the wireframe travels with the terrain.
      const stride = z>48 ? 4 : z>23 ? 2 : 1;
      if (id%stride !== 0) continue;
      const spacing = z>20 || (economy && (opening || speed>0)) ? 2 : 1;
      const r = section(id);
      const rel = r.x - cx - z*aim;
      const factor = scale/z;
      const strength = Math.exp(-z*.033);
      const b = 1-strength;
      let first=0, last=count-1;
      const bound = mid+h*.23;
      for (let i=0; i<count; i++) {
        X[i]=(rel+offsets[i])*factor;
        Y[i]=(eye-r.y[i])*factor+pitch*scale;
        if(X[i] < -bound) first=i;
        if(last===count-1 && X[i] > bound) last=i;
      }
      first-=first%spacing;
      last+=last%spacing;
      if(far) {
        // Painter's algorithm keeps the far slope behind each crest.
        ctx.beginPath();
        ctx.moveTo(X[first],Y[first]);
        for(let i=first+spacing;i<=last;i+=spacing) ctx.lineTo(X[i],Y[i]);
        for(let i=last;i>=first;i-=spacing) ctx.lineTo(prevX[i],prevY[i]);
        ctx.closePath();
        ctx.fillStyle='rgb('+(1+b*3)+','+(7+b*24)+','+(10+b*37)+')';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(X[first],Y[first]);
        for(let i=first+spacing;i<=last;i+=spacing)ctx.lineTo(X[i],Y[i]);
        ctx.lineWidth=min(1.5,.65+5/z);
        ctx.strokeStyle='rgba(29,220,249,'+((.48+power*.22)*strength+.052)+')';
        ctx.stroke();
        ctx.beginPath();
        for(let i=first;i<=last;i+=spacing){
          ctx.moveTo(X[i],Y[i]); ctx.lineTo(prevX[i],prevY[i]);
        }
        ctx.lineWidth=.8;
        ctx.strokeStyle='rgba(46,203,255,'+(.26*strength)+')';
        ctx.stroke();
        // Track stakes pass either side of the rider.
        if(id%16===0) {
          for (const k of [left-14,left+14]) {
            const x=X[k], y=Y[k];
            ctx.fillStyle='rgba(1,27,36,'+min(1,strength*2)+')';
            ctx.fillRect(x,y-factor*.97,factor*.085,factor);
            ctx.fillStyle='rgba(125,247,255,'+min(1,strength*1.75)+')';
            ctx.fillRect(x,y-factor*.97,factor*.085,factor*.31);
          }
        }
        // Continuous edge lights.
        for(const k of [left-12,left+12]) {
          if(k>last || k<first)continue;
          ribbon(X[k],Y[k],factor*.13,prevX[k],prevY[k],far*.13,
            'rgba(0,205,255,'+(.24*strength)+')');
          ribbon(X[k],Y[k],max(.63,factor*.026),prevX[k],prevY[k],max(.63,far*.026),
            'rgba(87,245,255,'+min(1,1.55*strength)+')');
        }
      }
      far=factor;
      [prevX,X]=[X,prevX]; [prevY,Y]=[Y,prevY];
    }
    ctx.restore();
    ctx.fillStyle='#bafcff';
    for(const [a,b,c] of dust) {
      const depth = (c+s*.009)%1;
      const spread = .4 + .75*depth*depth;
      const x=(a-.5)*spread*w+mid, y=(b-.5)*spread*h+h*horizon;
      const radius = .34+1.75*depth*depth*depth;
      ctx.globalAlpha = (.5+.42*power)*depth*(1-depth)*3;
      ctx.fillRect(x,y,radius,radius);
    }
    ctx.globalAlpha=1;
  }
  function resolution() {
    movingResolution = economy && (opening || speed>0);
    const pixel = min(window.devicePixelRatio||1, movingResolution ? 1 : 1.5, (movingResolution ? 960 : 2000)/max(w,h*.75));
    canvas.width=Math.round(w*pixel);
    canvas.height=Math.round(h*pixel);
    ctx.setTransform(pixel,0,0,pixel,0,0);
  }
  function size() {
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(!w || !h) return;
    resolution();
    sky=document.createElement('canvas');
    sky.width=w; sky.height=h;
    const bg = sky.getContext('2d');
    bg.scale(1,.65);
    const mist=bg.createRadialGradient(w*.5,h*.9,0,w*.5,h*.9,max(w*.59,h*.73));
    mist.addColorStop(0,'#0997b9');mist.addColorStop(.29,'#02364b');
    mist.addColorStop(.69,'#031016');mist.addColorStop(1,'#020608');
    bg.fillStyle=mist;
    bg.fillRect(0,0,w,h*2);
    draw(distance, motion.matches ? 0 : speed);
  }

  // A short single-cylinder exhaust pulse, played only with explicit sound opt-in.
  // The buffer has one firing every two crank revolutions at a reference 6,000 RPM.
  function engineVoice() {
    const context = new AudioContext();
    const source = context.createBufferSource();
    const volume = context.createGain();
    const tone = context.createBiquadFilter();
    const buffer = context.createBuffer(1,context.sampleRate,context.sampleRate);
    const signal = buffer.getChannelData(0);
    let hit = 1;
    for (let i=0; i<signal.length; i++) {
      const phase = (i*50/context.sampleRate)%1;
      if(phase<50/context.sampleRate) hit = .82 + .18*Math.random();
      const pipe = sin(phase*14) + .38*sin(phase*33) + .2*sin(phase*74);
      const air = (Math.random()-.5)*.65;
      signal[i] = Math.tanh((pipe+air)*hit*2.6*Math.exp(-phase*5));
    }
    source.buffer = buffer;
    source.loop = true;
    volume.gain.value = 0;
    tone.frequency.value = 650;
    source.connect(tone).connect(volume).connect(context.destination);
    source.start();
    let sleep;
    const standby = () => { sleep = setTimeout(()=>context.suspend(),300); };
    return {
      start() {
        clearTimeout(sleep);
        return context.resume();
      },
      update(rpm, power) {
        const now = context.currentTime;
        if (!power) {
          clearTimeout(sleep);
          standby();
        }
        source.playbackRate.setTargetAtTime(rpm/6000,now,.026);
        tone.frequency.setTargetAtTime(650+power*1800,now,.04);
        volume.gain.setTargetAtTime(power ? .145*Math.sqrt(power) : 0,now,.038);
      },
      close() {
        clearTimeout(sleep);
        context.close();
      }
    };
  }

  const button = hero.querySelector('.rev-throttle');
  const sound = hero.querySelector('.rev-sound');
  const gauge = hero.querySelector('.rev-dash');
  const readout = gauge.querySelector('.rev-value');
  const hint = document.getElementById('ride-hint');
  const originalHint = hint.textContent;
  const label = button.querySelector('span');
  let engine, held = false, input, coastTimer, frame;
  let last = 0, speed = 0, distance = 32;
  const rpmLabel = new Intl.NumberFormat('en-US');
  const opened = performance.now();
  let opening = !motion.matches && !location.hash && !scrollY;
  if (opening) distance=12;

  function update(now) {
    frame = 0;
    // Keep high-refresh monitors from spending two frames on a single small movement.
    if ((held || opening || speed) && now-last < 12) {
      frame=requestAnimationFrame(update);
      return;
    }
    const dt = min(.08,max(0,(now-last)/1000));
    last = now;
    const target = held ? 1 : 0;
    speed += (target-speed)*(1-Math.exp(-dt*(held ? 2.7 : 3.5)));
    if (!held && speed<.007) speed=0;
    if (opening) {
      const t = clamp((now-opened)/1680);
      distance = 32 - 20*(1-t)**2;
      opening = t<1;
    } else if(!motion.matches) {
      distance += dt*speed*24;
    }
    const rpm = Math.round((1800+speed*(9950+sin(now*.044)*170))/50)*50;
    readout.textContent = rpmLabel.format(rpm);
    gauge.style.setProperty('--remaining', (100-5*Math.round(rpm/600))+'%');
    if (engine) engine.update(rpm,speed);
    if (!motion.matches) {
      if (!economy && (held || opening) && dt>.03 && ++overBudget>=5) economy=true;
      if (economy && Boolean(speed || opening)!==movingResolution) {
        resolution();
      }
      draw(distance,speed);
    }
    if (held || speed || opening) frame=requestAnimationFrame(update);
  }

  function start(source) {
    if (input!==undefined) return;
    input=source;
    clearTimeout(coastTimer);
    opening=false;
    held=true;
    hero.classList.add('is-riding');
    label.textContent='Release';
    if (engine) engine.start().catch(disableSound);
    if (!frame) {
      last=performance.now();
      frame=requestAnimationFrame(update);
    }
  }
  function finish() {
    held=false;
    hero.classList.remove('is-riding');
    label.textContent = motion.matches ? 'Hold to rev' : 'Hold to ride';
  }
  function release(source) {
    if (source!==input) return;
    input=undefined;
    // Give a tap a short burst as well. Never require a sustained press.
    if(speed<.53) coastTimer=setTimeout(finish,340);
    else finish();
  }
  function stop() {
    clearTimeout(coastTimer);
    input=undefined;
    opening=false;
    speed=0;
    finish();
    cancelAnimationFrame(frame);
    update(performance.now());
  }
  function disableSound() {
    engine?.close();
    engine=null;
    sound.setAttribute('aria-pressed','false');
    sound.querySelector('span').textContent='Sound off';
  }
  sound.addEventListener('click', () => {
    if (engine) return disableSound();
    try {
      engine=engineVoice();
      sound.setAttribute('aria-pressed','true');
      sound.querySelector('span').textContent='Sound on';
      engine.start().catch(disableSound);
      if (!speed && !held) engine.update(1800,0);
    } catch {
      disableSound();
      sound.hidden=true;
    }
  });

  button.addEventListener('pointerdown', e => {
    if(!e.isPrimary || e.button!==0 || input!==undefined) return;
    button.setPointerCapture(e.pointerId);
    start(e.pointerId);
  });
  button.addEventListener('lostpointercapture',e=>release(e.pointerId));
  button.addEventListener('pointerup',e=>release(e.pointerId));
  button.addEventListener('pointercancel',stop);
  button.addEventListener('contextmenu',e=>e.preventDefault());
  button.addEventListener('keydown',e=>{
    if(![' ','Enter'].includes(e.key))return;
    e.preventDefault();
    if(!e.repeat)start(e.key);
  });
  button.addEventListener('keyup',e=>release(e.key));
  button.addEventListener('click',e=>{
    if(e.detail===0 && input===undefined) {
      start('tap');
      release('tap');
    }
  });
  // WebKit blurs a previously focused button after the next touch.
  button.addEventListener('blur',()=>{if (input===' ' || input==='Enter') stop();});
  window.addEventListener('blur',stop);
  window.addEventListener('pagehide',()=>{stop();disableSound();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  function preference() {
    stop();
    hint.textContent=motion.matches ? 'Hold to raise the engine speed. Release to return to idle.' : originalHint;
    size();
  }
  motion.addEventListener('change',preference);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries=>{
      if (!entries[0].isIntersecting && frame) stop();
    });
    observer.observe(hero);
  }
  button.hidden=gauge.hidden=false;
  sound.hidden=typeof AudioContext==='undefined';
  if(motion.matches) preference();
  else {
    size();
    if(opening) {
      last=opened;
      frame=requestAnimationFrame(update);
    }
  }
  if ('ResizeObserver' in window) new ResizeObserver(size).observe(canvas);
  else window.addEventListener('resize',size);
})();
