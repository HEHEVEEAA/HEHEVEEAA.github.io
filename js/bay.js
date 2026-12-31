/* Vashishta Bolloju — the bay
   The drawing-board background. Small multirotors are laid out as parts, assembled,
   wired and motor-tested, flown on a circuit, landed and stripped down again.
   On the home page one larger aircraft does the same with its parts named. */
(function () {
  'use strict';

  var canvas = document.getElementById('bay');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var payload = document.getElementById('payload');
  var stage = document.getElementById('stage');
  var steps = Array.prototype.slice.call(document.querySelectorAll('[data-step]'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var LINE = '#eef3ff', DEEP = '#0a2260', XT = '#ffc629', PORT = '#ff5a4a', STBD = '#35e08f';
  var TAU = Math.PI * 2;
  var W = 0, H = 0, dpr = 1, clock = 0;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(v) { v = clamp(v); return v * v * (3 - 2 * v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function dir(deg) { var a = deg * Math.PI / 180; return [Math.sin(a), -Math.cos(a)]; }

  /* Top views. `slots` are the directions the flight controller and battery
     are pulled out to in the exploded view: the gaps between the arms. */
  var TYPES = {
    quad: { arms: 4, first: 45, R: 40, prop: 17, plate: [24, 34], slots: [270, 90] },
    hexa: { arms: 6, first: 30, R: 42, prop: 14, plate: [28, 30], slots: [300, 120] },
    x8: { arms: 4, first: 45, R: 42, prop: 19, plate: [28, 36], slots: [270, 90], coax: true }
  };
  var KINDS = ['quad', 'hexa', 'x8'];

  /* When each kind of part starts moving during assembly, as a share of the phase. */
  var START = { arm: 0.04, motor: 0.24, fc: 0.42, battery: 0.5, gnss: 0.57, prop: 0.64 };
  function seat(kind, i, n, p) { return ease((p - START[kind] - i * 0.1 / n) / 0.26); }

  var DUR = { parts: 1.6, assemble: 4.6, integrate: 4.6, takeoff: 1.3, land: 1.5, teardown: 3.2, swap: 1.1 };
  var NEXT = { parts: 'assemble', assemble: 'integrate', integrate: 'takeoff', takeoff: 'fly', fly: 'land', land: 'teardown', teardown: 'swap', swap: 'parts' };

  var drones = [], spots = [], hero = null;

  /* Small aircraft live in viewport fractions, so they stay on screen while the page
     scrolls. The hero lives in page pixels and scrolls away with the home header. */
  function screen(d, x, y) {
    return d.hero ? [x, y - window.scrollY] : [x * W, y * H];
  }

  function bez(path, u) {
    var m = 1 - u, a = m * m * m, b = 3 * m * m * u, c = 3 * m * u * u, e = u * u * u;
    return [
      a * path[0][0] + b * path[1][0] + c * path[2][0] + e * path[3][0],
      a * path[0][1] + b * path[1][1] + c * path[2][1] + e * path[3][1]
    ];
  }
  function tangent(d, path, u) {
    var m = 1 - u, a = 3 * m * m, b = 6 * m * u, c = 3 * u * u;
    var kx = d.hero ? 1 : W, ky = d.hero ? 1 : H;
    return Math.atan2(
      (a * (path[1][1] - path[0][1]) + b * (path[2][1] - path[1][1]) + c * (path[3][1] - path[2][1])) * ky,
      (a * (path[1][0] - path[0][0]) + b * (path[2][0] - path[1][0]) + c * (path[3][0] - path[2][0])) * kx
    );
  }

  function makeDrone(type, o) {
    var d = {
      type: type, spec: TYPES[type], hero: !!o.hero, scale: o.scale, alpha: o.alpha,
      x: o.x, y: o.y, rot: 0, alt: 0, p: 0, wire: 0, led: 0, lights: 0, test: -1,
      phase: 'parts', t: 0, dur: DUR.parts, fade: 0, show: 1, path: null, flown: 0, rot0: 0, spot: o.spot || null,
      spin: [], rate: []
    };
    for (var i = 0; i < 6; i++) { d.spin.push(rnd(0, TAU)); d.rate.push(0); }
    return d;
  }

  /* Plan the circuit: the hero flies a loop back to its own pad, the others cross to a free pad. */
  function plan(d) {
    var from = [d.x, d.y], path, i, len = 0, a, b;
    if (d.hero) {
      var lw = Math.min(W * 0.6, 760), lh = Math.min(H * 0.62, 440);
      path = [from, [d.x - lw * 1.3, d.y - lh * 0.5], [d.x - lw * 0.2, d.y - lh * 1.2], from];
    } else {
      var free = spots.filter(function (s) { return !s.by; });
      var to = free[Math.floor(Math.random() * free.length)] || d.spot;
      var dx = (to.x - d.x) * W, dy = (to.y - d.y) * H, dist = Math.sqrt(dx * dx + dy * dy) || 1;
      var bend = rnd(0.22, 0.45) * dist * (Math.random() < 0.5 ? -1 : 1), back = rnd(-0.5, 0.9);
      var nx = -dy / dist, ny = dx / dist;
      path = [
        from,
        [d.x + (dx * 0.3 + nx * bend) / W, d.y + (dy * 0.3 + ny * bend) / H],
        [d.x + (dx * 0.7 + nx * bend * back) / W, d.y + (dy * 0.7 + ny * bend * back) / H],
        [to.x, to.y]
      ];
      to.by = d;
      d.next = to;
    }
    a = screen(d, path[0][0], path[0][1]);
    for (i = 1; i <= 24; i++) {
      b = bez(path, i / 24);
      b = screen(d, b[0], b[1]);
      len += Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]));
      a = b;
    }
    d.path = path;
    d.flight = Math.max(5.5, Math.min(11, len / (d.hero ? 190 : 115)));
    var turn = tangent(d, path, 0) + Math.PI / 2;
    d.heading = Math.atan2(Math.sin(turn), Math.cos(turn));
  }

  function enter(d, phase) {
    d.phase = phase;
    d.t = 0;
    if (phase === 'takeoff') plan(d);
    if (phase === 'fly') {
      if (d.spot && d.next) { d.spot.by = null; d.spot = d.next; d.next = null; }
      d.flown = 0;
    }
    if (phase === 'land') {
      d.rot0 = Math.atan2(Math.sin(d.rot), Math.cos(d.rot));
    }
    if (phase === 'swap' && d.hero) { phase = d.phase = 'parts'; }
    d.swapped = false;
    d.dur = phase === 'fly' ? d.flight : DUR[phase];
  }

  function step(d, dt) {
    d.t += dt;
    d.fade = Math.min(1, d.fade + dt / 0.9);
    if (d.t >= d.dur) enter(d, NEXT[d.phase]);
    var u = clamp(d.t / d.dur), n = d.spec.arms, i, want, pos;

    switch (d.phase) {
      case 'parts':
        d.p = 0; d.wire = 0; d.lights = 0; d.led = 0; d.test = -1; d.alt = 0; d.rot = 0; d.show = 1;
        break;
      case 'assemble':
        d.p = u;
        break;
      case 'integrate':
        d.p = 1;
        d.wire = clamp(u / 0.3);
        d.test = (u > 0.34 && u < 0.8) ? Math.min(n - 1, Math.floor((u - 0.34) / 0.46 * n)) : -1;
        d.led = u < 0.84 ? 1 : 2;
        d.lights = clamp((u - 0.84) / 0.06);
        break;
      case 'takeoff':
        d.alt = ease(u);
        d.rot = d.heading * ease(u);
        break;
      case 'fly':
        d.flown = lerp(u, ease(u), 0.6);
        pos = bez(d.path, d.flown);
        d.x = pos[0]; d.y = pos[1];
        d.rot = tangent(d, d.path, Math.min(0.999, Math.max(0.001, d.flown))) + Math.PI / 2;
        d.alt = 1;
        break;
      case 'land':
        d.alt = 1 - ease(u);
        d.rot = d.rot0 * (1 - ease(u / 0.8));
        break;
      case 'teardown':
        d.alt = 0; d.rot = 0;
        d.p = 1 - u;
        d.wire = 1 - clamp(u / 0.15);
        d.lights = 1 - clamp(u / 0.1);
        d.led = 0;
        break;
      case 'swap':
        /* The parts go back on the shelf and a different airframe is laid out. */
        d.p = 0;
        d.show = Math.abs(1 - 2 * u);
        if (u >= 0.5 && !d.swapped) {
          d.swapped = true;
          d.type = KINDS[(KINDS.indexOf(d.type) + 1 + Math.floor(Math.random() * 2)) % KINDS.length];
          d.spec = TYPES[d.type];
        }
        break;
    }

    for (i = 0; i < n; i++) {
      want = 0;
      if (d.phase === 'integrate') want = d.test === i ? 26 : (u >= 0.84 ? 13 : 0);
      else if (d.phase === 'takeoff' || d.phase === 'fly') want = 44;
      else if (d.phase === 'land') want = u < 0.8 ? 40 : 0;
      d.rate[i] += (want - d.rate[i]) * Math.min(1, dt * 5);
      d.spin[i] += d.rate[i] * dt * (i % 2 ? -1 : 1);
    }
  }

  /* ---------- drawing ---------- */

  function rrect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function line(x1, y1, x2, y2) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function disc(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }

  /* The flown part of the circuit, as a dashed log line, and the pad it is heading for. */
  function drawTrack(d) {
    if (!d.path || (d.phase !== 'takeoff' && d.phase !== 'fly' && d.phase !== 'land')) return;
    var u = clamp(d.t / d.dur), i, pt, count;
    var fadeIn = d.phase === 'takeoff' ? u : 1, fadeOut = d.phase === 'land' ? 1 - u : 1;
    var end = screen(d, d.path[3][0], d.path[3][1]);
    if (end[1] < -400 && d.hero) return;
    ctx.save();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = LINE;
    ctx.globalAlpha = d.alpha * 0.4 * fadeIn * fadeOut;
    disc(end[0], end[1], 11 * d.scale); ctx.stroke();
    line(end[0] - 17 * d.scale, end[1], end[0] + 17 * d.scale, end[1]);
    line(end[0], end[1] - 17 * d.scale, end[0], end[1] + 17 * d.scale);
    if (d.phase !== 'takeoff') {
      var flown = d.phase === 'fly' ? d.flown : 1;
      ctx.strokeStyle = XT;
      ctx.globalAlpha = d.alpha * 0.7 * fadeOut;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      count = Math.max(2, Math.ceil(flown * 60));
      for (i = 0; i <= count; i++) {
        pt = bez(d.path, flown * i / count);
        pt = screen(d, pt[0], pt[1]);
        if (i) ctx.lineTo(pt[0], pt[1]); else ctx.moveTo(pt[0], pt[1]);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawDrone(d) {
    var c = d.spec, n = c.arms, R = c.R, pos = screen(d, d.x, d.y);
    var reach = R * 3.3 * d.scale;
    if (pos[1] < -reach || pos[1] > H + reach) return;
    var s = d.scale * (1 + 0.2 * d.alt), lw = (d.hero ? 1.7 : 1.25) / s;
    var alpha = d.alpha * d.fade * d.show;
    var i, u, q, r, x, y, ang, fast;
    var pw = c.plate[0], ph = c.plate[1];

    ctx.save();
    if (d.alt > 0.01) {
      ctx.globalAlpha = alpha;
      /* a soft shadow on the sheet, further away the higher it flies */
      var sx = pos[0] + 18 * d.alt * d.scale, sy = pos[1] + 26 * d.alt * d.scale, sr = R * 1.45 * d.scale;
      var shade = ctx.createRadialGradient(sx, sy, sr * 0.15, sx, sy, sr);
      shade.addColorStop(0, 'rgba(4, 13, 40, ' + (0.42 * d.alt).toFixed(3) + ')');
      shade.addColorStop(1, 'rgba(4, 13, 40, 0)');
      ctx.fillStyle = shade;
      disc(sx, sy, sr);
      ctx.fill();
    }
    ctx.translate(pos[0], pos[1]);
    ctx.rotate(d.rot);
    ctx.scale(s, s);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = lw;
    ctx.strokeStyle = LINE;

    /* dashed guides from each exploded part back to where it seats */
    if (d.p < 1) {
      ctx.setLineDash([3, 4]);
      for (i = 0; i < n; i++) {
        q = seat('prop', i, n, d.p);
        if (q >= 1) continue;
        u = dir(c.first + i * 360 / n);
        ctx.globalAlpha = alpha * 0.4 * (1 - q);
        line(u[0] * 9, u[1] * 9, u[0] * R * 2.35, u[1] * R * 2.35);
      }
      q = seat('gnss', 0, 1, d.p);
      if (q < 1) { ctx.globalAlpha = alpha * 0.4 * (1 - q); line(0, -ph / 2, 0, -R * 1.6); }
      q = seat('fc', 0, 1, d.p);
      if (q < 1) { u = dir(c.slots[0]); ctx.globalAlpha = alpha * 0.4 * (1 - q); line(u[0] * 6, u[1] * 6, u[0] * R * 1.3, u[1] * R * 1.3); }
      q = seat('battery', 0, 1, d.p);
      if (q < 1) { u = dir(c.slots[1]); ctx.globalAlpha = alpha * 0.4 * (1 - q); line(u[0] * 6, u[1] * 6, u[0] * R * 1.4, u[1] * R * 1.4); }
      ctx.setLineDash([]);
    }
    ctx.globalAlpha = alpha;

    /* arms: an outlined tube */
    for (i = 0; i < n; i++) {
      u = dir(c.first + i * 360 / n);
      r = (1 - seat('arm', i, n, d.p)) * R * 0.3;
      ctx.strokeStyle = LINE; ctx.lineWidth = 4.6;
      line(u[0] * (8 + r), u[1] * (8 + r), u[0] * (R - 6 + r), u[1] * (R - 6 + r));
      ctx.strokeStyle = DEEP; ctx.lineWidth = Math.max(0.6, 4.6 - 2 * lw);
      line(u[0] * (8 + r), u[1] * (8 + r), u[0] * (R - 6 + r), u[1] * (R - 6 + r));
    }

    /* wiring: power and signal run out along each arm, with a speed controller on the way */
    if (d.wire > 0) {
      ctx.strokeStyle = XT;
      for (i = 0; i < n; i++) {
        u = dir(c.first + i * 360 / n);
        r = lerp(6, R - 6, d.wire);
        ctx.lineWidth = lw;
        line(u[0] * 6, u[1] * 6, u[0] * r, u[1] * r);
        if (d.wire > 0.6) {
          ctx.lineWidth = 3.4; ctx.lineCap = 'butt';
          line(u[0] * R * 0.5, u[1] * R * 0.5, u[0] * R * 0.64, u[1] * R * 0.64);
          ctx.lineCap = 'round';
        }
      }
    }
    ctx.lineWidth = lw;
    ctx.strokeStyle = LINE;
    ctx.fillStyle = DEEP;

    /* frame plate, nose marked */
    rrect(-pw / 2, -ph / 2, pw, ph, 4); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-3.2, -ph / 2 + 7.5); ctx.lineTo(0, -ph / 2 + 3); ctx.lineTo(3.2, -ph / 2 + 7.5);
    ctx.stroke();

    /* battery, with its strap */
    q = seat('battery', 0, 1, d.p); u = dir(c.slots[1]);
    x = lerp(u[0] * R * 1.4, 0, q); y = lerp(u[1] * R * 1.4, 8, q);
    rrect(x - 8, y - 6, 16, 12, 1.5); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = XT; ctx.lineCap = 'butt';
    line(x - 2.6, y - 6, x - 2.6, y + 6); line(x + 2.6, y - 6, x + 2.6, y + 6);
    ctx.strokeStyle = LINE; ctx.lineCap = 'round';

    /* flight controller and its status light */
    q = seat('fc', 0, 1, d.p); u = dir(c.slots[0]);
    x = lerp(u[0] * R * 1.3, 0, q); y = lerp(u[1] * R * 1.3, -8, q);
    rrect(x - 5, y - 5, 10, 10, 1); ctx.fill(); ctx.stroke();
    if (d.led === 2 || (d.led === 1 && Math.floor(clock * 7) % 2)) {
      ctx.fillStyle = d.led === 2 ? STBD : XT;
      disc(x, y, 2); ctx.fill();
      ctx.fillStyle = DEEP;
    } else {
      disc(x, y, 1.6); ctx.stroke();
    }

    /* GNSS puck on the nose */
    q = seat('gnss', 0, 1, d.p);
    y = lerp(-R * 1.6, -ph / 2 - 6, q);
    disc(0, y, 3.8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = LINE; disc(0, y, 1); ctx.fill(); ctx.fillStyle = DEEP;

    /* motors, with navigation lights once the aircraft is armed: red to port, green to starboard */
    for (i = 0; i < n; i++) {
      u = dir(c.first + i * 360 / n);
      r = lerp(R * 1.55, R, seat('motor', i, n, d.p));
      ctx.fillStyle = DEEP;
      disc(u[0] * r, u[1] * r, 5.2); ctx.fill(); ctx.stroke();
      if (d.lights > 0) {
        ctx.globalAlpha = alpha * d.lights;
        ctx.fillStyle = u[0] < 0 ? PORT : STBD;
        disc(u[0] * r, u[1] * r, 2.9); ctx.fill();
        ctx.globalAlpha = alpha;
      }
    }

    /* propellers: laid tangentially when exploded, a blurred disc at speed */
    for (i = 0; i < n; i++) {
      u = dir(c.first + i * 360 / n);
      q = seat('prop', i, n, d.p);
      r = lerp(R * 2.35, R, q);
      x = u[0] * r; y = u[1] * r;
      ang = lerp(Math.atan2(u[0], -u[1]), d.spin[i], q);
      fast = Math.abs(d.rate[i]) > 15;
      if (fast) {
        ctx.globalAlpha = alpha * 0.13; ctx.fillStyle = LINE;
        disc(x, y, c.prop); ctx.fill();
        ctx.globalAlpha = alpha * 0.5; ctx.lineWidth = lw * 0.7;
        ctx.stroke();
        ctx.lineWidth = lw;
      }
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.globalAlpha = alpha * (fast ? 0.5 : 1);
      ctx.fillStyle = DEEP;
      ctx.beginPath(); ctx.ellipse(0, 0, c.prop, 2.4, 0, 0, TAU); ctx.fill(); ctx.stroke();
      if (c.coax) {
        ctx.rotate(Math.PI / 2 - 2 * ang);
        ctx.beginPath(); ctx.ellipse(0, 0, c.prop * 0.9, 2.2, 0, 0, TAU); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = LINE;
      disc(x, y, 1.5); ctx.fill();
    }
    ctx.restore();

    if (d.hero && d.p < 0.999 && d.type !== 'hexa') drawNames(d, pos, s, alpha);
  }

  /* Part names on the hero's exploded view. Each fades as its part seats. */
  function drawNames(d, pos, s, alpha) {
    var c = d.spec, n = c.arms, R = c.R, u, r, q;
    ctx.save();
    ctx.font = '600 12.5px Archivo, "Segoe UI", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#c5d3f5';
    function name(text, x, y, align, a) {
      if (a < 0.03) return;
      ctx.globalAlpha = alpha * a;
      ctx.textAlign = align;
      ctx.fillText(text, pos[0] + x, pos[1] + y);
    }
    u = dir(c.first); q = seat('prop', 0, n, d.p); r = lerp(R * 2.35, R, q);
    name('Propeller', u[0] * r * s, (u[1] * r - c.prop * 0.72) * s - 13, 'center', 1 - q);
    u = dir(c.first + 3 * 360 / n); q = seat('motor', 3, n, d.p); r = lerp(R * 1.55, R, q);
    name('Motor', (u[0] * r - 5.2) * s - 9, u[1] * r * s, 'right', 1 - q);
    u = dir(c.first + 2 * 360 / n); q = seat('arm', 2, n, d.p); r = R * 0.5 + (1 - q) * R * 0.3;
    name('Arm', u[0] * r * s - 12, u[1] * r * s, 'right', 1 - q);
    name('Frame', 0, c.plate[1] / 2 * s + 15, 'center', 1 - ease(d.p / 0.3));
    u = dir(c.slots[0]); q = seat('fc', 0, 1, d.p);
    name('Flight controller', (lerp(u[0] * R * 1.3, 0, q) - 5) * s - 9, lerp(u[1] * R * 1.3, -8, q) * s, 'right', 1 - q);
    u = dir(c.slots[1]); q = seat('battery', 0, 1, d.p);
    name('Battery', (lerp(u[0] * R * 1.4, 0, q) + 8) * s + 9, lerp(u[1] * R * 1.4, 8, q) * s, 'left', 1 - q);
    q = seat('gnss', 0, 1, d.p);
    name('GNSS', 3.8 * s + 9, lerp(-R * 1.6, -c.plate[1] / 2 - 6, q) * s, 'left', 1 - q);
    ctx.restore();
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var i;
    for (i = 0; i < drones.length; i++) drawTrack(drones[i]);
    for (i = 0; i < drones.length; i++) if (drones[i].alt < 0.5) drawDrone(drones[i]);
    for (i = 0; i < drones.length; i++) if (drones[i].alt >= 0.5) drawDrone(drones[i]);
  }

  /* ---------- the four steps under the home header ---------- */

  function report(d) {
    if (!steps.length) return;
    var u = clamp(d.t / d.dur), n = d.spec.arms, key, fill, note;
    switch (d.phase) {
      case 'parts': key = 'assemble'; fill = 0.2 * u; note = 'Parts laid out'; break;
      case 'assemble':
        key = 'assemble'; fill = 0.2 + 0.8 * u;
        note = u < 0.24 ? 'Arms' : u < 0.42 ? 'Motors' : u < 0.64 ? 'Flight controller, battery, GNSS' : 'Propellers';
        break;
      case 'integrate':
        key = 'integrate'; fill = u;
        note = u < 0.32 ? 'Wiring' : d.test >= 0 ? 'Motor test ' + (d.test + 1) + ' of ' + n : u < 0.84 ? 'Checks' : 'Armed';
        break;
      case 'takeoff': key = 'fly'; fill = 0.12 * u; note = 'Take-off'; break;
      case 'fly': key = 'fly'; fill = 0.12 + 0.76 * u; note = 'Circuit'; break;
      case 'land': key = 'fly'; fill = 0.88 + 0.12 * u; note = 'Landing'; break;
      default: key = 'disassemble'; fill = u; note = u < 0.4 ? 'Propellers and electronics off' : 'Motors and arms off';
    }
    steps.forEach(function (li) {
      var on = li.getAttribute('data-step') === key;
      var text = on ? note : li.getAttribute('data-note');
      var noteEl = li.lastElementChild;
      if (on !== li.classList.contains('is-on')) li.classList.toggle('is-on', on);
      li.style.setProperty('--fill', on ? fill.toFixed(3) : '0');
      if (noteEl.textContent !== text) noteEl.textContent = text;
    });
  }

  /* ---------- set-up ---------- */

  function offsetIn(node, root) {
    var x = 0, y = 0;
    while (node && node !== root) { x += node.offsetLeft; y += node.offsetTop; node = node.offsetParent; }
    return [x, y];
  }

  function build() {
    var narrow = W < 700, home = !!stage, count, i, d, list, begin;
    drones = []; hero = null;

    if (home) {
      list = narrow ? [[0.16, 0.85], [0.84, 0.85], [0.84, 0.5]] : [[0.6, 0.13], [0.93, 0.15], [0.52, 0.8], [0.94, 0.8]];
      count = narrow ? 1 : 2;
    } else {
      /* On wide screens most pads sit in the left rail, clear of the text and photo column. */
      list = narrow ? [[0.82, 0.14], [0.2, 0.5], [0.8, 0.86], [0.24, 0.9]]
        : [[0.56, 0.11], [0.16, 0.3], [0.38, 0.22], [0.15, 0.86], [0.93, 0.74], [0.5, 0.9]];
      count = narrow ? 2 : 3;
    }
    spots = list.map(function (p) { return { x: p[0], y: p[1], by: null }; });

    if (home) {
      var at = offsetIn(stage, payload);
      var size = Math.min(stage.offsetWidth, stage.offsetHeight);
      hero = makeDrone('quad', {
        hero: true, alpha: 1,
        scale: Math.max(0.95, Math.min(2.1, size / 282)),
        x: at[0] + stage.offsetWidth / 2, y: at[1] + stage.offsetHeight / 2
      });
      hero.t = 0.7;
      drones.push(hero);
    }

    begin = ['assemble', 'integrate', 'parts'];
    for (i = 0; i < count; i++) {
      d = makeDrone(KINDS[(i + (home ? 1 : 0)) % KINDS.length], {
        alpha: narrow ? 0.6 : 0.78,
        scale: narrow ? 0.44 : (home ? 0.56 : 0.6 + 0.1 * (i % 2)),
        x: spots[i].x, y: spots[i].y, spot: spots[i]
      });
      spots[i].by = d;
      enter(d, begin[i % begin.length]);
      d.t = rnd(0.1, 0.6) * d.dur;
      drones.push(d);
    }

    if (reduce) {
      /* No motion: the hero stays as a named exploded view, the others sit assembled. */
      drones.forEach(function (one) {
        one.fade = 1;
        one.phase = 'parts';
        if (!one.hero) { one.p = 1; one.wire = 1; one.led = 2; one.lights = 1; }
      });
    }
  }

  function fit() {
    var w = canvas.clientWidth, h = canvas.clientHeight, widthChanged = w !== W;
    W = w; H = h;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    return widthChanged;
  }

  var last = 0;
  function frame(now) {
    var dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
    last = now;
    clock += dt;
    for (var i = 0; i < drones.length; i++) step(drones[i], dt);
    render();
    if (hero) report(hero);
    window.requestAnimationFrame(frame);
  }

  fit();
  build();
  window.addEventListener('resize', function () {
    if (fit()) build();
    if (reduce) render();
  });

  if (reduce) {
    render();
    var queued = false;
    window.addEventListener('scroll', function () {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(function () { queued = false; render(); });
    }, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(render);
  } else {
    window.requestAnimationFrame(frame);
  }
})();
