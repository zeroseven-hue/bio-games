// Joint coordinates and overlapping cut lines in each portrait's native pixels.
// Chains run shoulder–elbow–wrist and hip–knee–ankle. Draw hands last.
(() => {
  const rigs = {
    researcher: {
      neck:[171,121], hip:[182,259], eyes:[[146,103],[169,95]],
      head:'108 28 210 29 210 106 191 110 174 135 154 137 112 107',
      body:'147 136 167 119 190 106 227 118 231 163 235 210 300 313 260 358 242 320 224 296 203 280 185 276 145 302 100 350 91 302 150 214 141 177',
      arms:[
        [[151,151,134,200,103,222], '154 129 162 173 146 211 114 206 130 142','119 186 148 202 115 239 90 220','110 213 116 235 81 265 62 253 68 230',1],
        [[218,139,259,156,279,135],'201 121 231 111 261 130 276 166 252 179 207 152','244 144 269 128 299 143 282 172 250 172','253 135 277 96 317 97 316 156 294 154 271 146',-1]
      ],
      legs:[
        [[165,263,141,330,141,399],'153 243 190 262 157 345 122 345 129 304','124 316 157 317 158 408 120 406','123 391 157 390 167 450 91 454 91 421 119 407'],
        [[207,263,225,332,248,402],'185 268 213 249 233 281 246 343 207 349','207 319 238 313 269 401 234 413','229 396 265 389 284 459 231 463']
      ]
    },
    hazmat: {
      neck:[188,130], hip:[162,259], eyes:[[194,91],[217,86]],
      head:'141 72 156 28 247 28 237 115 220 145 191 151 163 135 146 109',
      body:'40 52 149 40 171 104 209 102 228 122 222 199 238 253 190 293 135 300 81 274 90 234 49 252',
      arms:[
        [[109,135,90,200,127,230],'76 106 117 87 143 128 119 201 95 226 57 204 59 154','67 199 102 181 148 218 116 264 86 229','110 238 129 209 179 227 182 256 137 280 110 261',-1],
        [[225,134,257,193,295,211],'222 98 253 116 284 179 263 220 219 176','238 192 265 166 313 197 290 232 253 217','277 213 291 193 331 191 349 236 325 256 288 233',-1]
      ],
      legs:[
        [[126,272,103,343,78,414],'81 254 153 279 129 360 62 356 71 293','63 328 120 353 95 422 41 424','46 413 98 403 106 464 36 464'],
        [[202,270,231,330,227,400],'175 277 216 245 265 296 268 345 203 354','194 329 260 320 249 409 201 414','199 394 246 387 290 412 284 450 191 441']
      ]
    },
    tyrant: {
      neck:[218,112], hip:[207,265], eyes:[[222,84],[238,88]],
      head:'180 41 252 31 252 103 238 123 211 118 187 100',
      body:'140 97 190 76 244 100 277 121 264 196 247 229 267 269 223 309 156 274 153 226 165 213 136 184',
      arms:[
        [[135,138,94,208,98,281],'89 131 128 86 159 101 172 145 112 218 75 207','67 187 101 184 130 207 116 281 78 288','76 275 111 264 139 299 119 326 79 320',1],
        [[278,137,285,213,331,281],'257 99 314 118 299 174 309 216 268 231 264 180','260 215 317 176 358 239 354 279 296 295','292 277 347 258 375 302 353 366 291 351',-1]
      ],
      legs:[
        [[179,270,148,360,119,447],'151 245 209 277 194 332 163 382 112 365','114 345 177 358 139 459 91 451','98 436 145 439 145 507 82 498'],
        [[242,273,268,356,260,441],'213 286 252 247 292 335 283 375 236 371','232 351 294 345 281 442 230 454','235 425 279 430 334 467 322 496 223 475']
      ]
    }
  };

  const cache = new Map();
  const rad = Math.PI/180;
  const clamp = x => Math.min(1,Math.max(0,x));
  const smooth = x => x*x*(3-2*x);
  // Cache tightly cropped textures. No pixel readback or per-frame masking.
  function cut(img, points) {
    const v = points.split(' ').map(Number);
    const xs = v.filter((_,i)=>!(i%2)), ys = v.filter((_,i)=>i%2);
    const x = Math.min(...xs), y = Math.min(...ys);
    const tile = document.createElement('canvas');
    tile.width = Math.max(...xs)-x;
    tile.height = Math.max(...ys)-y;
    const c = tile.getContext('2d');
    c.translate(-x,-y);
    xs.forEach((px,i)=>c.lineTo(px,ys[i]));
    c.clip();
    c.drawImage(img,0,0);
    return ctx => ctx.drawImage(tile,x,y);
  }
  function prepare(img,key) {
    if (cache.has(key)) return cache.get(key);
    const r = rigs[key];
    const chain = ([j,a,b,c,side]) => ({j, a:cut(img,a), b:cut(img,b), c:cut(img,c), side});
    const model = {...r, head:cut(img,r.head), body:cut(img,r.body),
      arms:r.arms.map(chain), legs:r.legs.map(chain)};
    // The near hand has separate overlapping palm and distal claw plates.
    const hand = {
      researcher:['253 135 277 96 289 96 298 117 295 133 272 147',288,121,
        '283 109 292 100 316 112 316 157 298 154 296 135 282 130'],
      hazmat:['277 213 291 193 323 193 330 214 314 232 288 233',316,216,
        '310 203 323 191 347 210 348 240 316 255 309 227'],
      tyrant:['292 277 347 258 372 297 353 319 323 306 313 340 291 335',345,307,
        '330 295 366 301 367 345 335 363 308 353 334 321']
    }[key];
    model.palm = cut(img,hand[0]);
    model.fingers = cut(img,hand[3]);
    model.knuckle = hand.slice(1,3);
    cache.set(key,model);
    return model;
  }
  function pivot(c,x,y,angle,scale=1) {
    c.translate(x,y);
    c.rotate(angle*rad);
    c.scale(scale,scale);
    c.translate(-x,-y);
  }
  // Map each bone to its own endpoint pair. Keep its width as it foreshortens.
  function bone(c,draw,x,y,u,v,X,Y,U,V) {
    const a = Math.atan2(v-y,u-x);
    c.save();
    c.translate(X,Y);
    c.rotate(Math.atan2(V-Y,U-X));
    c.scale(Math.hypot(V-Y,U-X)/Math.hypot(v-y,u-x),1);
    c.rotate(-a);
    c.translate(-x,-y);
    draw(c);
    c.restore();
  }
  const actors = [];
  let glassSound, delay = 1.3, strike = null, preferBack = false;
  function quiet() {
    if (strike) glassSound?.('stop');
    strike = null;
    delay = 1.2 + Math.random()*1.4;
  }
  let onLand, enabled, lastDistance;
  const stage = document.getElementById('zombieStageLayer');
  const meter = document.getElementById('zombieDistBadge');
  // Fixed glass coordinates, independent of each actor's movement and scale.
  const pane = document.createElement('canvas');
  pane.width = 768;
  pane.height = 1080;
  pane.setAttribute('aria-hidden','true');
  pane.className = 'impact-glass';
  pane.style.cssText = 'position:absolute;left:0;top:0;width:40%;height:100%;z-index:5;pointer-events:none';
  stage.after(pane);
  const glass = pane.getContext('2d');
  const scars = [];
  let damage = 0, target = 0, start = 0, time = 0, duration = 0;
  function clearPane() {
    scars.length = 0;
    damage = target = duration = 0;
    glass.clearRect(0,0,768,1080);
  }
  function changeDamage(value,seconds) {
    start = damage;
    target = value;
    duration = seconds;
    time = 0;
  }
  function hitPane(sprite,point) {
    const r = sprite.getBoundingClientRect(), p = pane.getBoundingClientRect();
    if (!p.width || !p.height) return;
    const x = (r.left + point.x*r.width/sprite.width - p.left)*768/p.width;
    const y = (r.top + point.y*r.height/sprite.height - p.top)*1080/p.height;
    const existing = scars.find(s => Math.hypot(s.x-x,s.y-y)<82);
    if (!existing && scars.length<3) scars.push({x,y,angle:Math.random()});
    changeDamage(Math.min(5,target+1),.32);
  }
  let protectedAreas = [];
  function protectClues() {
    const p = pane.getBoundingClientRect();
    if (!p.width || !p.height) return;
    const sx = 768/p.width, sy = 1080/p.height;
    protectedAreas = Array.from(document.querySelectorAll('#roomHotspots .clue-hotspot, #roomHotspots .hs-badge'))
      .map(el => el.getBoundingClientRect())
      .filter(r => r.width && r.left < p.right+8)
      .map(r => [(r.left-p.left-8)*sx,(r.top-p.top-8)*sy,(r.width+16)*sx,(r.height+16)*sy]);
    if (damage) drawPane();
  }
  new ResizeObserver(protectClues).observe(pane);
  new MutationObserver(protectClues).observe(document.getElementById('roomHotspots'),{childList:true});
  function drawPane() {
    glass.clearRect(0,0,768,1080);
    if (!damage) return;
    glass.save();
    glass.globalAlpha = Math.min(1,damage*1.4)*(.65+.045*damage);
    glass.lineJoin = 'round';
    glass.lineCap = 'round';
    for (const scar of scars) {
      glass.save();
      glass.translate(scar.x,scar.y);
      glass.rotate(scar.angle);
      glass.beginPath();
      for (let i=0;i<9;i++) {
        glass.rotate(Math.PI*2/9);
        const len = (64+damage*36)*(.82+.17*Math.sin(i*4.73));
        // Extend the same jagged paths, leaving the inner segments in place.
        glass.moveTo(0,0);
        for (let j=1;j<=10;j++) {
          const x = j*26, y = 9*Math.sin(i*7+j*4);
          const f = clamp((len-x+26)/26);
          const prev = j===1 ? 0 : 9*Math.sin(i*7+(j-1)*4);
          glass.lineTo(x-26+26*f,prev+(y-prev)*f);
          if (f<1) break;
          if ((i+j)%3===0) {
            const b = clamp((len-x)/36);
            glass.lineTo(x+15*b,y-21*b);
            glass.lineTo(x+31*b,y-27*b);
            glass.moveTo(x,y);
          }
        }
      }
      glass.strokeStyle = '#132f45aa';
      glass.lineWidth = 4;
      glass.stroke();
      glass.strokeStyle = '#d3f6ff';
      glass.lineWidth = 1.9;
      glass.stroke();
      glass.restore();
    }
    glass.restore();
    // Soften the edge before the equipment zone, including on narrow screens.
    glass.save();
    glass.globalCompositeOperation = 'destination-in';
    const fade = glass.createLinearGradient(565,0,645,0);
    fade.addColorStop(0,'#fff');
    fade.addColorStop(1,'transparent');
    glass.fillStyle = fade;
    glass.fillRect(0,0,768,1080);
    glass.restore();
    for (const area of protectedAreas) glass.clearRect(...area);
  }
  function updatePane(dt) {
    if (!duration) return;
    time += dt;
    const f = clamp(time/duration);
    damage = start+(target-start)*smooth(f);
    if (f===1) {
      duration = 0;
      if (!target) return clearPane();
    }
    drawPane();
  }
  function actor(id,back) {
    const img = document.getElementById(id+'Img');
    const canvas = document.createElement('canvas');
    canvas.className = 'joint-sprite';
    canvas.setAttribute('aria-hidden','true');
    img.after(canvas);
    const c = canvas.getContext('2d');
    const button = img.parentElement;
    const steps = back ? 11 : 9;
    let progress, recoil, attack, origin, model, key, width, height, floor, elapsed, stride, pressure, lastStep, feet;
    function bind() {
      const name = Object.keys(rigs).find(k => img.src.includes(k));
      if (name && name !== key) {
        key = '';
        model = null;
        c.clearRect(0, 0, canvas.width, canvas.height);
      }
      if (!img.complete || !img.naturalWidth || !name || name === key) return;
      key = name;
      width = img.naturalWidth;
      height = img.naturalHeight;
      floor = height-24;
      canvas.width = width*2;
      canvas.height = height*1.6;
      model = prepare(img,key);
      reset();
      paint(0,0);
      img.parentElement.classList.add('articulated');
    }
    function reset() {
      elapsed = pressure = 0;
      lastStep = -1;
      stride = 0;
      progress = 0;
      recoil = attack = -1;
      origin = 0;
      feet = [null,null];
    }
    function react(hit) {
      if (!model) return;
      origin = progress;
      recoil = hit ? 0 : -1;
      attack = hit ? -1 : 0;
      feet = [null,null];
      stride = Math.round(stride);
      lastStep = -1;
    }
    function paint(dt,level) {
      if (!model) return;
      const boss = key === 'tyrant';
      elapsed += dt;
      pressure += (level-pressure)*(1-Math.exp(-dt*2.2));
      // One completed stride advances one floor interval. Rest at the camera.
      const speed = (1.23+.31*pressure)*(back ? .85 : boss ? .87 : 1);
      let kick = 0;
      if (recoil >= 0) {
        recoil += dt;
        const f = clamp((recoil-(back ? .09:0))/.56);
        kick = Math.sin(Math.PI*Math.sqrt(f));
        progress = origin - Math.min(origin+1,back ? 3 : 5)*smooth(clamp(f*1.45));
        if (f===1) { progress = Math.round(progress); recoil = -1; }
      } else if (attack >= 0) {
        attack += dt;
        if (attack >= .58) {
          progress = Math.min(steps,Math.round(origin)+2);
          attack = -1;
          feet = [null,null];
        }
      } else if (progress < steps && elapsed > (back ? .42:.12)) {
        const advance = Math.min(dt*speed,steps-progress);
        stride += advance;
        progress += advance;
        if (progress >= steps) stride = Math.round(stride);
      }
      const step = Math.floor(stride), t = stride-step;
      const walking = progress < steps && recoil < 0 && attack < 0;
      const swing = walking ? Math.sin(t*Math.PI) : 0;
      const gait = walking ? stride : Math.round(stride);
      const sway = Math.sin(gait*Math.PI);
      const depth = clamp((progress-t+smooth(t))/steps);
      if (step > lastStep && lastStep >= 0 && attack<0 && recoil<0)
        onLand?.(depth,back,boss,step%2);
      // Move the entire hit target along a perspective line, anchored at the soles.
      const active = strike?.back===back ? strike : null;
      const time = active?.time || 0;
      const thrust = smooth(clamp((time-.22)/.21))*(1-smooth(clamp((time-.51)/.46)));
      const curl = smooth(clamp((time-.42)/.13))*(1-smooth(clamp((time-.65)/.3)));
      const zoom = (back ? .48 : .46) + depth*(back ? .58 : .77) - .16*kick;
      const px = width*((back ? .30 : .015)*(1-depth) - .035*depth + kick*.13);
      const py = height*(-(back ? .42 : .38)*(1-depth) - (back ? .025:.065) - .15*kick);
      button.style.translate = (100*px/width)+'% '+(100*py/height)+'%';
      button.style.scale = zoom;
      button.style.rotate = (-16*kick)+'deg';
      button.style.setProperty('--label-scale', Math.min(1.6,1/zoom));
      if (!back) {
        const meters = Math.round(18-15*depth);
        if (meters!==lastDistance || !meter.textContent.includes(meters+'m')) {
          meter.textContent = '🧟 '+meters+'m'+(meters<=4?'!':'');
          lastDistance = meters;
        }
      }
      const [hx,hy] = model.hip;
      const bob = (boss?16:11)*(1-swing) + 2*Math.sin(elapsed*3);
      const shift = sway*10;
      const pulse = (elapsed*(.35+.075*pressure)+(back ? .58:.05))%1;
      const lunge = attack<0 || back ? 0 : smooth(clamp(attack/.19));
      const reach = Math.max(thrust,lunge,smooth(clamp((pulse-.45)/.18)) * (1-smooth(clamp((pulse-.71)/.26))));
      const grab = active ? (active.slap ? 0 : curl) : lunge ? smooth(clamp((attack-.21)/.13)) : smooth(clamp((pulse-.61)/.1)) * (1-smooth(clamp((pulse-.77)/.19)));
      const lean = (back?-1:2) + 2.8*sway + reach*(boss?9:6) + thrust*6;
      c.clearRect(0,0,canvas.width,canvas.height);
      c.save();
      c.translate(width,height*.54+floor);
      c.translate(-width/2,-floor);
      // Plant the supporting boot in stage coordinates as the body moves past it.
      function leg(i) {
        const part = model.legs[i];
        const [x,y,k,l,u,v] = part.j;
        const sign = i?1:-1;
        const moving = walking && step%2 === i;
        const lift = moving ? swing : 0;
        const homeX = (u-width/2)*zoom+px;
        const homeY = (v-floor)*zoom+py;
        // Recoil and rush can end on the same step index. Always seed the next swing.
        if (!feet[i] || !walking) feet[i] = {x:homeX,y:homeY,x0:homeX,y0:homeY};
        const foot = feet[i];
        if (lastStep !== step) {
          foot.x0 = foot.x;
          foot.y0 = foot.y;
        }
        if (moving) {
          const f = smooth(t);
          foot.x = foot.x0 + (homeX+zoom*sign*4-foot.x0)*f;
          foot.y = foot.y0 + (homeY+zoom*5-foot.y0)*f;
        }
        const X = (foot.x-px)/zoom+width/2;
        const ground = (foot.y-py)/zoom+floor;
        const Y = ground-lift*(boss?42:36);
        const K = k+shift*.45+sign*lift*13+lift*17+(X-u)*.42;
        const L = l+bob*.55+(Y-v)*.66-lift*13;
        c.save();
        c.fillStyle = 'rgba(0,7,12,'+(.52-lift*.29)+')';
        c.beginPath();
        c.ellipse(X,ground+(floor-v)-(i===0&&key==="researcher"?13:0)-(i===1&&key!=="researcher"?16:0),39-lift*9,7,0,0,Math.PI*2);
        c.fill();
        c.restore();
        // Fill the joint behind the coat when the raised thigh clears its hem.
        if (key==='researcher') {
          c.fillStyle = '#292a30';
          c.beginPath();
          c.ellipse(x+shift,y+bob+4,20,19,0,0,Math.PI*2);
          c.fill();
        }
        bone(c,part.a,x,y,k,l,x+shift,y+bob,K,L);
        bone(c,part.b,k,l,u,v,K,L,X,Y);
        c.save();
        c.translate(X-u,Y-v);
        pivot(c,u,v,sign*lift*(t<.5?12:-7),1+lift*.09);
        part.c(c);
        c.restore();
      }
      leg(1-step%2);
      leg(step%2);
      lastStep = step;
      c.translate(shift,bob);
      pivot(c,hx,hy,lean,1+thrust*.12);
      function arm(i) {
        const a = model.arms[i];
        const [x,y,k,l,u,v] = a.j;
        const sign = i?1:-1;
        const stretch = reach*(i ? 1 : key==='hazmat' ? .82 : .53);
        const swingArm = sign*Math.cos(gait*Math.PI+.45)*(walking?1:.24);
        const K = k+sign*(stretch*17+swingArm*7);
        const L = l-stretch*(boss?33:19)+swingArm*12;
        const X = u-(i ? 61*thrust : 0)+sign*(stretch*(boss?23:28)+swingArm*12)-sign*grab*12;
        const Y = v-(i ? 20*thrust : 0)-stretch*(boss?100:key==='researcher'&&i?19:56)+swingArm*19+grab*12;
        bone(c,a.a,x,y,k,l,x,y,K,L);
        bone(c,a.b,k,l,u,v,K,L,X,Y);
        c.save();
        c.translate(X-u,Y-v);
        pivot(c,u,v,sign*(-29*stretch+43*grab+7*swingArm),1+stretch*(.49+pressure*.105)+(i ? thrust*(active?.slap ? .84 : 1.13) : 0));
        if (i) {
          model.palm(c);
          if (active && time>=.43 && !active.point) {
            active.point = c.getTransform().transformPoint({x:model.knuckle[0], y:model.knuckle[1]});
            if (active.slap) hitPane(canvas,active.point);
            glassSound?.(active.slap ? 'hit' : 'scrape',boss);
          }
          pivot(c,...model.knuckle,grab*34-stretch*12);
          model.fingers(c);
        } else a.c(c);
        c.restore();
      }
      if (key==='researcher') arm(0);
      model.body(c);
      c.save();
      const [nx,ny] = model.neck;
      const twitch = Math.pow(Math.max(0,Math.sin(elapsed*3.2)),12);
      pivot(c,nx,ny,-lean*.8+7*Math.sin((walking?stride:elapsed*.57)*Math.PI-.9)+twitch*8-10*reach,1+reach*.09);
      model.head(c);
      if (pressure>.05 || reach>.35) {
        c.globalAlpha = clamp(.28*pressure+.53*reach);
        c.fillStyle = boss?'#ffcb61':'#caff89';
        c.shadowColor = boss?'#ff6522':'#96ff3d';
        c.shadowBlur = 9;
        for (const [x,y] of model.eyes) {
          c.beginPath(); c.ellipse(x,y,4,2.6,0,0,2*Math.PI); c.fill();
        }
      }
      c.restore();
      if (key!=='researcher') arm(0);
      arm(1);
      c.restore();

    }
    img.addEventListener('load',bind);
    bind();
    actors.push({paint,reset,bind,react,near:()=>progress>=steps && attack<0 && recoil<0});
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let raf=0, last=0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (document.hidden || reduced.matches || !enabled?.() || document.querySelector('.hive-modal-overlay.active')) {
      if (strike) quiet();
      last = 0;
      return;
    }
    if (now-last < 33) return;
    const dt = last ? Math.min(.08,(now-last)/1000) : 0;
    last = now;
    updatePane(dt);
    const threat = document.getElementById('zombieStageLayer').dataset.threat;
    if (strike) {
      strike.time += dt;
      if (strike.time>1.28) {
        strike = null;
        delay = 3.1 + Math.random()*3.4;
      }
    } else if (actors[1].near() && (delay-=dt)<=0) {
      const back = preferBack && actors[0].near();
      strike = {back,time:0,slap:!back || Math.random()<.36};
      preferBack = !back;
      glassSound?.('growl',false);
    }
    for (const a of actors) a.paint(dt,threat==='danger'?2:threat==='caution'?1:0);
  }
  actor('zombieBack',true);
  actor('zombieFront',false);
  window.HiveActors = {
    quiet,
    impact(correct) {
      quiet();
      if (reduced.matches) return;
      for (const a of actors) a.react(correct);
      if (correct) {
        if (scars.length) changeDamage(0,2.6);
        return;
      }
      const front = document.getElementById('zombieFront');
      const canvas = front.querySelector('canvas');
      if (!front.classList.contains('articulated') || !canvas.animate) return;
      const room = stage.getBoundingClientRect(), r = front.getBoundingClientRect();
      const z = r.width/front.offsetWidth;
      const x = (room.left+room.width*.47-r.left-r.width/2)/z;
      const y = (room.top+room.height*.43-r.top-r.height*.29)/z;
      const size = room.height*1.93/r.height;
      // Continue from the live pose. The anchor is on the upper chest.
      stage.classList.add('lunging');
      const rush = canvas.animate([
        { transform:'none' },
        { transform:'translate('+x+'px,'+y+'px) scale('+size+') rotate(-6deg)', offset:.39 },
        { transform:'translate('+x+'px,'+y+'px) scale('+(size*.91)+') rotate(2deg)', offset:.69 },
        { transform:'none' }
      ],{duration:580,easing:'cubic-bezier(.34,.12,.6,1)'});
      rush.onfinish = rush.oncancel = () => stage.classList.remove('lunging');
    },
    enter(land,active,sound) {
      quiet();
      clearPane();
      preferBack = false;
      glassSound = sound;
      onLand = land;
      enabled = active;
      last = 0;
      for (const a of actors) { a.bind(); a.reset(); }
      if (!raf) raf = requestAnimationFrame(frame);
    },
    stop() { clearPane(); quiet(); cancelAnimationFrame(raf); raf = last = 0; }
  };
})();
