/* Vashishta Bolloju — space
   The sky behind every page: a field of stars you are slowly flying into, with the odd meteor.
   Between pages the field goes to warp: site.js asks for it on the way out, and the next
   page starts at full warp and slows down as the aircraft arrives. */
(function () {
  var canvas = document.getElementById('space');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var TINTS = ['238,241,255', '238,241,255', '238,241,255', '176,228,255', '255,216,166', '204,190,255'];
  var CRUISE = 0.012;     // depth units per second, drifting
  var WARP = 1.7;         // extra depth units per second at full warp

  var W = 0, H = 0, dpr = 1;
  var stars = [], meteors = [];
  var warp = 0, from = 0, to = 0, t0 = 0, dur = 0;
  var last = 0, nextMeteor = 4, clock = 0, running = false;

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
