/* Vashishta Bolloju — space
   The sky behind every page: a field of stars you are slowly flying into, with the odd meteor,
   and a handful of small lit drones crossing it, seen from above.
   Between pages the field goes to warp: site.js asks for it on the way out, and the next
   page starts at full warp and slows down as the aircraft arrives. */
(function () {
  var canvas = document.getElementById('space');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TAU = Math.PI * 2;

  var TINTS = ['238,241,255', '238,241,255', '238,241,255', '176,228,255', '255,216,166', '204,190,255'];
  var CRUISE = 0.012;     // depth units per second, drifting
  var WARP = 1.7;         // extra depth units per second at full warp

  var W = 0, H = 0, dpr = 1;
  var stars = [], meteors = [], fleet = [];
  var warp = 0, from = 0, to = 0, t0 = 0, dur = 0;
  var last = 0, nextMeteor = 4, clock = 0, running = false;

  /* ---------- The drones: only a few, small, each with its navigation lights ---------- */

  var LIGHT = { amber: '255,180,84', cyan: '86,216,255', white: '240,243,255', green: '96,240,160', red: '255,92,92' };
  var KINDS = ['quad', 'hexa', 'octa', 'wing', 'quad'];
  var EDGE = 60;          // how far past the edge a drone flies before it comes round again
  var U = 128;            // each aircraft is drawn once at this size and stamped small
  var REACH = 0.31;       // centre to motor, as a share of that drawing

  function ring(n, turn) {
    var pts = [];
    for (var i = 0; i < n; i++) { var a = turn + i * TAU / n; pts.push([Math.sin(a), -Math.cos(a)]); }
    return pts;
  }
  var MOTORS = { quad: ring(4, TAU / 8), octa: ring(4, TAU / 8), hexa: ring(6, TAU / 12) };

  function shade(g, y0, y1) {
    var grad = g.createLinearGradient(0, y0, 0, y1);
    grad.addColorStop(0, '#5260ad');
    grad.addColorStop(1, '#1b2258');
    return grad;
  }

  function rotor(g, x, y, r, twin) {
    var grad = g.createRadialGradient(x, y, r * 0.15, x, y, r);
    grad.addColorStop(0, 'rgba(150,205,255,0.03)');
    grad.addColorStop(0.75, 'rgba(150,205,255,0.13)');
    grad.addColorStop(1, 'rgba(170,220,255,0.3)');
    g.fillStyle = grad;
    g.strokeStyle = 'rgba(205,232,255,0.55)';
    g.lineWidth = 1;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke();
    if (twin) { g.beginPath(); g.arc(x, y, r * 0.68, 0, TAU); g.stroke(); }
    g.fillStyle = '#0e1338';
    g.strokeStyle = 'rgba(190,204,255,0.9)';
    g.beginPath(); g.arc(x, y, U * 0.024, 0, TAU); g.fill(); g.stroke();
  }

  // An aircraft seen from above, nose up the page.
  function drawing(kind) {
    var c = document.createElement('canvas');
    c.width = c.height = U;
    var g = c.getContext('2d'), i;
    g.translate(U / 2, U / 2);
    g.lineCap = 'round'; g.lineJoin = 'round';

    if (kind === 'wing') {
      var lift = [[-0.2, -0.25], [0.2, -0.25], [-0.2, 0.19], [0.2, 0.19]];
      g.strokeStyle = '#2a3370'; g.lineWidth = U * 0.026;
      g.beginPath();
      g.moveTo(-0.2 * U, -0.25 * U); g.lineTo(-0.2 * U, 0.19 * U);
      g.moveTo(0.2 * U, -0.25 * U); g.lineTo(0.2 * U, 0.19 * U);
      g.stroke();
      g.fillStyle = shade(g, -0.12 * U, 0.08 * U);
      g.strokeStyle = 'rgba(184,198,255,0.85)'; g.lineWidth = 1.2;
      g.beginPath();                                   // main wing
      g.moveTo(0, -0.12 * U); g.lineTo(0.47 * U, -0.05 * U); g.lineTo(0.47 * U, 0.015 * U);
      g.lineTo(0, 0.04 * U); g.lineTo(-0.47 * U, 0.015 * U); g.lineTo(-0.47 * U, -0.05 * U);
      g.closePath(); g.fill(); g.stroke();
      g.beginPath();                                   // tailplane
      g.moveTo(0, 0.27 * U); g.lineTo(0.16 * U, 0.31 * U); g.lineTo(0.16 * U, 0.35 * U);
      g.lineTo(-0.16 * U, 0.35 * U); g.lineTo(-0.16 * U, 0.31 * U);
      g.closePath(); g.fill(); g.stroke();
      g.fillStyle = shade(g, -0.36 * U, 0.36 * U);
      g.beginPath(); g.ellipse(0, 0, 0.045 * U, 0.36 * U, 0, 0, TAU); g.fill(); g.stroke();
      for (i = 0; i < lift.length; i++) rotor(g, lift[i][0] * U, lift[i][1] * U, 0.085 * U, false);
      return c;
    }

    var motors = MOTORS[kind], reach = REACH * U, rr = (kind === 'hexa' ? 0.135 : 0.175) * U;
    g.strokeStyle = '#2a3370'; g.lineWidth = U * 0.042;
    g.beginPath();
    for (i = 0; i < motors.length; i++) { g.moveTo(0, 0); g.lineTo(motors[i][0] * reach, motors[i][1] * reach); }
    g.stroke();
    g.strokeStyle = 'rgba(176,190,255,0.75)'; g.lineWidth = 1;
    g.stroke();
    for (i = 0; i < motors.length; i++) rotor(g, motors[i][0] * reach, motors[i][1] * reach, rr, kind === 'octa');

    var bw = 0.085 * U, top = -0.17 * U, bot = 0.16 * U;   // the body: a rounded capsule
    g.fillStyle = shade(g, top, bot);
    g.strokeStyle = 'rgba(190,204,255,0.9)'; g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-bw, top + bw); g.arc(0, top + bw, bw, Math.PI, 0); g.lineTo(bw, bot - bw);
    g.arc(0, bot - bw, bw, 0, Math.PI); g.closePath();
    g.fill(); g.stroke();
    g.fillStyle = 'rgba(86,216,255,0.6)';                 // canopy at the nose
    g.beginPath(); g.arc(0, top + bw, bw * 0.62, Math.PI, 0); g.closePath(); g.fill();
    return c;
  }

  var CRAFT = {}, GLOW = {};
  ['quad', 'hexa', 'octa', 'wing'].forEach(function (kind) { CRAFT[kind] = drawing(kind); });
  Object.keys(LIGHT).forEach(function (name) {
    var c = document.createElement('canvas');
    c.width = c.height = 64;
    var g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.14, 'rgba(' + LIGHT[name] + ',0.95)');
    grad.addColorStop(0.42, 'rgba(' + LIGHT[name] + ',0.2)');
    grad.addColorStop(1, 'rgba(' + LIGHT[name] + ',0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    GLOW[name] = c;
  });

  function drone(n) {
    var kind = KINDS[n % KINDS.length], wing = kind === 'wing';
    return {
      kind: kind,
      x: Math.random() * (W + 2 * EDGE) - EDGE, y: Math.random() * (H + 2 * EDGE) - EDGE,
      span: (13 + Math.random() * 8) * (wing ? 1.35 : 1),      // motor to motor, in pixels
      h: Math.random() * TAU,
      v: wing ? 26 + Math.random() * 12 : 7 + Math.random() * 9,
      front: wing ? 'red' : (n % 2 ? 'white' : 'amber'), rear: wing ? 'green' : 'cyan',
      phase: Math.random() * TAU, period: 1.4 + Math.random() * 1.6
    };
  }

  function lamp(name, x, y, r, alpha) {
    ctx.globalAlpha = alpha;
    ctx.drawImage(GLOW[name], x - r, y - r, r * 2, r * 2);
  }

  function drones(dt, scroll) {
    var show = 1 - Math.min(1, warp * 2.5);
    if (show <= 0) return;
    var spanX = W + 2 * EDGE, spanY = H + 2 * EDGE;
    for (var n = 0; n < fleet.length; n++) {
      var o = fleet[n], i;
      o.x += Math.sin(o.h) * o.v * dt;
      o.y -= Math.cos(o.h) * o.v * dt;
      var x = ((o.x + EDGE) % spanX + spanX) % spanX - EDGE;
      var y = ((o.y - scroll * 0.06 + EDGE) % spanY + spanY) % spanY - EDGE;
      var size = o.span / (2 * REACH), glow = Math.max(2.2, o.span * 0.16);
      var strobe = ((clock + o.phase) % o.period) < 0.1;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(o.h);
      ctx.globalAlpha = 0.75 * show;
      ctx.drawImage(CRAFT[o.kind], -size / 2, -size / 2, size, size);
      ctx.globalCompositeOperation = 'lighter';
      if (o.kind === 'wing') {
        lamp('red', -0.47 * size, -0.02 * size, glow, 0.9 * show);
        lamp('green', 0.47 * size, -0.02 * size, glow, 0.9 * show);
        if (strobe) lamp('white', 0, 0.34 * size, glow * 1.8, show);
      } else {
        var motors = MOTORS[o.kind], reach = o.span / 2;
        for (i = 0; i < motors.length; i++) {
          lamp(motors[i][1] < -0.01 ? o.front : o.rear, motors[i][0] * reach, motors[i][1] * reach, glow, 0.9 * show);
        }
        if (strobe) lamp('white', 0, 0.1 * size, glow * 1.8, show);
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ---------- The stars ---------- */

  function star(anyDepth) {
    return {
      x: Math.random() * 2 - 1, y: Math.random() * 2 - 1,
      z: anyDepth ? 0.05 + Math.random() * 0.95 : 1,
      r: 0.35 + Math.random() * 1.1,
      tint: TINTS[(Math.random() * TINTS.length) | 0],
      phase: Math.random() * 6.283, rate: 0.5 + Math.random() * 1.9,
      px: null, py: null
    };
  }

  function fit() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var want = Math.max(140, Math.min(460, Math.round(W * H / 4200)));
    while (stars.length < want) stars.push(star(true));
    stars.length = want;
    for (var i = 0; i < stars.length; i++) { stars[i].px = null; }
    var few = W < 700 ? 2 : W < 1500 ? 4 : 5;
    while (fleet.length < few) fleet.push(drone(fleet.length));
    fleet.length = few;
    if (reduce) draw(0);
  }

  function place(s, scroll) {
    var half = Math.max(W, H) * 0.5;
    var sx = W * 0.5 + (s.x / s.z) * half;
    var sy = H * 0.5 + (s.y / s.z) * half - scroll * 0.1 * (1 - s.z);
    if (warp < 0.02) { var span = H + 40; sy = ((sy + 20) % span + span) % span - 20; }
    return [sx, sy];
  }

  function draw(dt) {
    ctx.clearRect(0, 0, W, H);
    var scroll = window.pageYOffset || 0;
    var speed = CRUISE + warp * warp * WARP;
    ctx.lineCap = 'round';

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      s.z -= speed * dt;
      if (s.z <= 0.03) { stars[i] = s = star(false); }
      var p = place(s, scroll);
      var sx = p[0], sy = p[1];
      if (warp > 0.02 && (sx < -60 || sx > W + 60 || sy < -60 || sy > H + 60)) { stars[i] = star(false); continue; }

      var near = 1 - s.z;
      var size = Math.min(2.7, s.r * (0.55 + near * 1.5));
      var glint = 0.58 + 0.42 * Math.sin(clock * s.rate + s.phase);
      var alpha = Math.min(1, 0.22 + near * 1.6) * (warp > 0.1 ? 1 : glint);

      if (warp > 0.02 && s.px !== null && Math.abs(sy - s.py) < H * 0.5) {
        ctx.strokeStyle = 'rgba(' + s.tint + ',' + alpha + ')';
        ctx.lineWidth = size * 1.25;
        ctx.beginPath(); ctx.moveTo(s.px, s.py); ctx.lineTo(sx, sy); ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(' + s.tint + ',' + alpha + ')';
        ctx.beginPath(); ctx.arc(sx, sy, size, 0, 6.283); ctx.fill();
        if (size > 1.9) {
          ctx.fillStyle = 'rgba(' + s.tint + ',' + alpha * 0.16 + ')';
          ctx.beginPath(); ctx.arc(sx, sy, size * 3.2, 0, 6.283); ctx.fill();
        }
      }
      s.px = sx; s.py = sy;
    }

    for (var m = meteors.length - 1; m >= 0; m--) {
      var me = meteors[m];
      me.age += dt;
      var k = me.age / me.life;
      if (k >= 1) { meteors.splice(m, 1); continue; }
      var hx = me.x + me.dx * k, hy = me.y + me.dy * k;
      var tail = Math.min(k, 0.28);
      var tx = me.x + me.dx * (k - tail), ty = me.y + me.dy * (k - tail);
      var g = ctx.createLinearGradient(tx, ty, hx, hy);
      var fade = Math.sin(k * 3.1416);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(255,236,204,' + 0.9 * fade + ')');
      ctx.strokeStyle = g; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
    }

    drones(dt, scroll);
  }

  function frame(now) {
    if (!running) return;
    var dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now; clock += dt;

    if (dur > 0) {
      var k = Math.min(1, (now - t0) / dur);
      var e = to > from ? k * k : 1 - (1 - k) * (1 - k);
      warp = from + (to - from) * e;
      if (k >= 1) dur = 0;
    }

    nextMeteor -= dt;
    if (nextMeteor <= 0 && warp < 0.05) {
      var left = Math.random() < 0.5;
      var len = 180 + Math.random() * 260;
      var ang = (left ? 0.62 : 2.52) + (Math.random() - 0.5) * 0.3;
      meteors.push({
        x: W * (left ? Math.random() * 0.5 : 0.5 + Math.random() * 0.5), y: H * Math.random() * 0.35,
        dx: Math.cos(ang) * len, dy: Math.sin(ang) * len, age: 0, life: 0.7 + Math.random() * 0.5
      });
      nextMeteor = 5 + Math.random() * 8;
    }

    draw(dt);
    window.requestAnimationFrame(frame);
  }

  function setWarp(target, ms) {
    if (reduce) return;
    from = warp; to = target; t0 = performance.now(); dur = Math.max(1, ms);
  }

  window.Space = {
    warp: setWarp,
    pulse: function () {
      if (reduce || warp > 0.4) return;
      setWarp(0.42, 260);
      window.setTimeout(function () { if (to === 0.42) setWarp(0, 900); }, 270);
    }
  };

  window.addEventListener('resize', fit);
  fit();
  if (reduce) return;

  if (document.documentElement.classList.contains('arriving')) { warp = 1; setWarp(0, 1400); }
  running = true;
  last = performance.now();
  window.requestAnimationFrame(frame);
})();
