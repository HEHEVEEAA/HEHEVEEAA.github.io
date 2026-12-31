/* Vashishta Bolloju — site behaviour
   1. The lifter: a multirotor slings the current page away and lowers the next one in.
   2. Frame diagrams: top views of each aircraft, used as navigation.
   3. Albums and the photo viewer on the Aircraft page. */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  /* Drafting white for the aircraft, connector yellow for slings and trays, sheet blue for cut-outs. */
  var INK = '#eef3ff', STRAP = '#ffc629', STRAW = '#ffc629', SHEET = '#11378a';
  var root = document.documentElement;
  var payload = document.getElementById('payload');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function svgEl(name, attrs, parent) {
    var node = document.createElementNS(NS, name);
    for (var key in attrs) node.setAttribute(key, attrs[key]);
    if (parent) parent.appendChild(node);
    return node;
  }

  /* Which aircraft flies to which page. Going home, you ride the one you arrived on. */
  var ROUTES = { work: 'hexa', aircraft: 'x8', projects: 'fpv', about: 'quad' };
  function slug(pathname) {
    var last = pathname.split('/').pop().replace(/\.html?$/, '');
    return last || 'index';
  }
  function craftFor(dest, here) {
    return ROUTES[dest] || ROUTES[here] || 'x8';
  }

  /* ---------- 1. the lifter ---------- */

  /* Front views. Units are px before scaling; origin is the ground under the aircraft.
     Pods are [x, y, scale] for the right-hand side and are mirrored to the left. */
  var FRONT = {
    quad: { body: [64, 20, -60], far: [[86, -67, 0.82]], near: [[124, -49, 1]], prop: 56, pod: [13, 15], legs: true, hook: -40 },
    hexa: { body: [70, 22, -62], far: [[58, -72, 0.78]], mid: [[140, -59, 0.9]], near: [[78, -47, 1]], prop: 46, pod: [13, 15], legs: true, hook: -40 },
    x8: { body: [72, 22, -72], far: [[90, -80, 0.82]], near: [[132, -60, 1]], prop: 62, pod: [16, 26], coax: true, legs: true, tray: true, hook: -11 },
    fpv: { body: [38, 9, -39], far: [[37, -43, 0.8]], near: [[52, -33, 1]], prop: 30, pod: [8, 9], pack: true, hook: -30 }
  };

  function drawFront(type, g) {
    var c = FRONT[type] || FRONT.x8;
    var bw = c.body[0], bh = c.body[1], by = c.body[2];
    var armY = by + bh / 2;

    function pods(list) {
      (list || []).forEach(function (p) {
        [-1, 1].forEach(function (side) {
          var x = side * p[0], y = p[1], s = p[2];
          var w = c.pod[0] * s, h = c.pod[1] * s;
          svgEl('line', { x1: side * bw * 0.35, y1: armY, x2: x, y2: y, stroke: INK, 'stroke-width': 6 * s, 'stroke-linecap': 'round' }, g);
          svgEl('rect', { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 2, fill: INK }, g);
          svgEl('ellipse', { 'class': 'prop', cx: x, cy: y - h / 2 - 3, rx: c.prop * s, ry: 2.3, fill: INK, opacity: 0.78 }, g);
          if (c.coax) svgEl('ellipse', { 'class': 'prop', cx: x, cy: y + h / 2 + 3, rx: c.prop * s, ry: 2.3, fill: INK, opacity: 0.78 }, g);
        });
      });
    }

    pods(c.far);
    if (c.legs) {
      [-1, 1].forEach(function (side) {
        svgEl('path', {
          d: 'M' + side * 17 + ',' + (by + bh - 2) + ' L' + side * 33 + ',-5 q' + side * 2 + ',5 ' + side * 9 + ',4',
          fill: 'none', stroke: INK, 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
        }, g);
      });
    }
    svgEl('rect', { x: -bw / 2, y: by, width: bw, height: bh, rx: 4, fill: INK }, g);
    if (c.pack) {
      svgEl('rect', { x: -15, y: by - 10, width: 30, height: 10, rx: 2, fill: INK }, g);
      svgEl('line', { x1: 9, y1: by - 10, x2: 19, y2: by - 24, stroke: INK, 'stroke-width': 2, 'stroke-linecap': 'round' }, g);
      svgEl('circle', { cx: 0, cy: by + bh / 2, r: 3.2, fill: SHEET }, g);
    } else {
      svgEl('line', { x1: -11, y1: by, x2: -11, y2: by - 13, stroke: INK, 'stroke-width': 2.4 }, g);
      svgEl('ellipse', { cx: -11, cy: by - 14, rx: 7, ry: 2.6, fill: INK }, g);
      svgEl('line', { x1: 13, y1: by, x2: 13, y2: by - 17, stroke: INK, 'stroke-width': 2.4, 'stroke-linecap': 'round' }, g);
    }
    if (c.tray) {
      svgEl('rect', { x: -18, y: -31, width: 36, height: 16, rx: 2, fill: INK }, g);
      svgEl('rect', { x: -31, y: -15, width: 62, height: 4, rx: 1, fill: STRAW }, g);
    }
    pods(c.mid);
    pods(c.near);
    return c;
  }

  function geometry() {
    var vw = root.clientWidth, vh = window.innerHeight, sy = window.scrollY;
    var k = Math.max(0.62, Math.min(1.1, vw / 1100));
    var yR = 14 + 98 * k;                 /* where the aircraft's feet sit in the viewport */
    var drop = 58 * k;                    /* sling length, feet to the top of the page */
    var cardTop = yR + drop;
    var s = Math.max(0.45, (vh - 20 - cardTop) / vh);
    var height = payload.offsetHeight;
    return {
      vw: vw, vh: vh, sy: sy, k: k, yR: yR, drop: drop, s: s,
      cx: vw / 2,
      ty: cardTop - vh * (1 - s) / 2,
      top: sy,
      bottom: Math.max(0, height - sy - vh),
      dx: Math.min(s * vw / 2 - 18, 210 * k),
      travel: vh + 60
    };
  }

  function buildRig(type, g) {
    var lifter = document.createElement('div');
    lifter.className = 'lifter';
    lifter.setAttribute('aria-hidden', 'true');
    var rig = document.createElement('div');
    rig.className = 'rig';
    var svg = svgEl('svg', { focusable: 'false' }, null);
    var scaled = svgEl('g', { transform: 'scale(' + g.k + ')' }, svg);
    var slings = svgEl('g', {}, scaled);
    var craft = svgEl('g', {}, scaled);
    var spec = drawFront(type, craft);
    var tethers = [-1, 1].map(function (side) {
      return svgEl('line', {
        x1: 0, y1: spec.hook, x2: side * g.dx / g.k, y2: g.drop / g.k,
        stroke: STRAP, 'stroke-width': 2.6, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': 1
      }, slings);
    });
    rig.appendChild(svg);
    lifter.appendChild(rig);
    document.body.appendChild(lifter);
    return { lifter: lifter, rig: rig, tethers: tethers };
  }

  var busy = false;
  var current = null;

  function clip(g, radius) {
    return 'inset(' + g.top + 'px 0px ' + g.bottom + 'px 0px round ' + radius + 'px)';
  }

  function settle() {
    if (current) { current.lifter.remove(); current = null; }
    payload.getAnimations().forEach(function (a) { a.cancel(); });
    payload.style.transformOrigin = '';
    root.classList.remove('arriving');
    busy = false;
  }

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  /* Leave: the aircraft drops in, hooks the page and lifts it out of view. */
  function airlift(href, type) {
    if (busy) return;
    busy = true;
    var g = geometry();
    var r = current = buildRig(type, g);
    var slung = function (y) { return 'translateY(' + (g.ty + y) + 'px) scale(' + g.s + ')'; };
    var hover = function (y) { return 'translate(' + g.cx + 'px,' + (g.yR + y) + 'px)'; };
    var gone = false;
    function go() {
      if (gone) return;
      gone = true;
      try { sessionStorage.setItem('airlift', type); } catch (err) { /* private mode */ }
      window.location.href = href;
    }
    setTimeout(go, 2200);

    payload.style.transformOrigin = g.cx + 'px ' + (g.sy + g.vh / 2) + 'px';
    var form = payload.animate(
      [{ transform: 'translateY(0px) scale(1)', clipPath: clip(g, 0) }, { transform: slung(0), clipPath: clip(g, 14 / g.s) }],
      { duration: 440, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'forwards' }
    );
    r.rig.animate([{ transform: hover(-g.yR - 120 * g.k) }, { transform: hover(0) }],
      { duration: 400, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
    r.tethers.forEach(function (t) {
      t.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 190, delay: 290, fill: 'both' });
    });

    form.finished.then(function () { return wait(110); }).then(function () {
      var timing = { duration: 680, easing: 'cubic-bezier(.55,0,.85,.45)', fill: 'forwards' };
      r.rig.animate([{ transform: hover(0) }, { transform: hover(9), offset: 0.16 }, { transform: hover(-g.travel) }], timing);
      return payload.animate(
        [{ transform: slung(0), clipPath: clip(g, 14 / g.s) }, { transform: slung(9), clipPath: clip(g, 14 / g.s), offset: 0.16 }, { transform: slung(-g.travel), clipPath: clip(g, 14 / g.s) }],
        timing
      ).finished;
    }).then(go, go);
  }

  /* Arrive: the aircraft lowers the new page, lets go and flies off. */
  function airdrop(type) {
    busy = true;
    var g = geometry();
    var r = current = buildRig(type, g);
    var slung = function (y) { return 'translateY(' + (g.ty + y) + 'px) scale(' + g.s + ')'; };
    var hover = function (x, y, tilt) { return 'translate(' + (g.cx + x) + 'px,' + (g.yR + y) + 'px) rotate(' + tilt + 'deg)'; };
    var radius = 14 / g.s;

    payload.style.transformOrigin = g.cx + 'px ' + (g.sy + g.vh / 2) + 'px';
    var timing = { duration: 780, easing: 'cubic-bezier(.15,.55,.3,1)', fill: 'forwards' };
    var lower = payload.animate(
      [{ transform: slung(-g.travel), clipPath: clip(g, radius) }, { transform: slung(8), clipPath: clip(g, radius), offset: 0.86 }, { transform: slung(0), clipPath: clip(g, radius) }],
      timing
    );
    r.rig.animate([{ transform: hover(0, -g.travel, 0) }, { transform: hover(0, 8, 0), offset: 0.86 }, { transform: hover(0, 0, 0) }], timing);
    root.classList.remove('arriving');

    lower.finished.then(function () {
      r.tethers.forEach(function (t) {
        t.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: 1 }], { duration: 170, delay: 80, fill: 'both' });
      });
      r.rig.animate(
        [{ transform: hover(0, 0, 0) }, { transform: hover(g.vw * 0.16, -26 * g.k, 11), offset: 0.38 }, { transform: hover(g.vw * 0.75, -g.yR - 140 * g.k, 14) }],
        { duration: 760, delay: 200, easing: 'cubic-bezier(.45,0,.9,.6)', fill: 'forwards' }
      );
      return payload.animate(
        [{ transform: slung(0), clipPath: clip(g, radius) }, { transform: 'translateY(0px) scale(1)', clipPath: clip(g, 0) }],
        { duration: 480, delay: 200, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'forwards' }
      ).finished;
    }).then(function () { return wait(520); }).then(settle, settle);
  }

  if (payload) {
    var arrivingOn = null;
    try {
      arrivingOn = sessionStorage.getItem('airlift');
      sessionStorage.removeItem('airlift');
    } catch (err) { /* private mode */ }
    if (arrivingOn && !reduce && payload.animate) airdrop(arrivingOn);
    else root.classList.remove('arriving');

    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest ? e.target.closest('a[href]') : null;
      if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self')) return;
      var url = new URL(a.href, window.location.href);
      if (url.protocol !== window.location.protocol || url.host !== window.location.host) return;
      if (!/(\.html?|\/)$/.test(url.pathname)) return;
      var dest = slug(url.pathname), here = slug(window.location.pathname);
      if (dest === here) return;
      if (reduce || !payload.animate) return;
      e.preventDefault();
      airlift(url.href, a.getAttribute('data-craft') || craftFor(dest, here));
    });

    /* Coming back with the browser's Back button restores the page mid-flight: put it down. */
    window.addEventListener('pageshow', function (e) { if (e.persisted) settle(); });
  }

  /* ---------- 2. frame diagrams (top views) ---------- */

  function ring(count, radius, offset) {
    var out = [];
    for (var i = 0; i < count; i++) {
      var a = (offset + i * 360 / count) * Math.PI / 180;
      out.push([Math.sin(a) * radius, -Math.cos(a) * radius]);
    }
    return out;
  }

  var TOP = {
    quad: { motors: ring(4, 80, 45), disc: 33, arm: 7, body: [34, 50] },
    hexa: { motors: ring(6, 68, 30), disc: 26, arm: 6, body: [40, 44] },
    x8: { motors: ring(4, 80, 45), disc: 34, arm: 9, body: [46, 54], coax: true },
    fpv: { motors: [[45, -42], [49, 46], [-49, 46], [-45, -42]], disc: 37, arm: 6, body: [20, 74], cam: true }
  };

  function topView(type) {
    var c = TOP[type] || TOP.quad;
    var svg = svgEl('svg', { viewBox: '-100 -100 200 200', 'aria-hidden': 'true', focusable: 'false' }, null);
    c.motors.forEach(function (m) {
      svgEl('line', { x1: 0, y1: 0, x2: m[0], y2: m[1], stroke: INK, 'stroke-width': c.arm, 'stroke-linecap': 'round' }, svg);
    });
    var bw = c.body[0], bh = c.body[1];
    svgEl('rect', { x: -bw / 2, y: -bh / 2, width: bw, height: bh, rx: 6, fill: INK }, svg);
    if (c.cam) svgEl('rect', { x: -7, y: -bh / 2 - 7, width: 14, height: 9, rx: 2, fill: INK }, svg);
    svgEl('path', { d: 'M0,' + (-bh / 2 + 7) + ' l6,10 h-12z', fill: SHEET }, svg);
    c.motors.forEach(function (m, i) {
      var g = svgEl('g', { transform: 'translate(' + m[0] + ' ' + m[1] + ')' }, svg);
      svgEl('circle', { r: c.disc, fill: 'rgba(238,243,255,0.1)', stroke: INK, 'stroke-width': 1.6 }, g);
      if (c.coax) svgEl('circle', { r: c.disc - 6, fill: 'none', stroke: INK, 'stroke-width': 1.2, 'stroke-dasharray': '3 4' }, g);
      var turn = svgEl('g', { transform: 'rotate(' + (25 + i * 47) + ')' }, g);
      svgEl('rect', {
        'class': 'blade' + (i % 2 ? ' blade--ccw' : ''),
        x: -c.disc + 3, y: -1.9, width: 2 * c.disc - 6, height: 3.8, rx: 1.9, fill: INK
      }, turn);
      svgEl('circle', { r: 4.6, fill: INK }, g);
    });
    return svg;
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-diagram]'), function (node) {
    node.insertBefore(topView(node.getAttribute('data-diagram')), node.firstChild);
  });

  /* ---------- 3. albums and viewer ---------- */

  var albumsHost = document.getElementById('albums');
  if (albumsHost && window.ALBUMS) {
    var viewer = document.createElement('dialog');
    viewer.className = 'viewer';
    viewer.innerHTML = '<div class="viewer__stage"></div><div class="viewer__bar"><p></p><button type="button">Close</button></div>';
    document.body.appendChild(viewer);
    var stage = viewer.querySelector('.viewer__stage');
    var note = viewer.querySelector('p');
    viewer.querySelector('button').addEventListener('click', function () { viewer.close(); });
    viewer.addEventListener('click', function (e) { if (e.target === viewer) viewer.close(); });
    viewer.addEventListener('close', function () { stage.innerHTML = ''; });

    var show = function (item) {
      stage.innerHTML = '';
      var media;
      if (item.video) {
        media = document.createElement('video');
        media.src = item.video;
        media.controls = true;
        media.autoplay = true;
        media.playsInline = true;
      } else {
        media = document.createElement('img');
        media.src = item.src;
        media.alt = item.caption || '';
      }
      stage.appendChild(media);
      note.textContent = item.caption || '';
      if (viewer.showModal) viewer.showModal(); else window.open(item.video || item.src);
    };

    window.ALBUMS.forEach(function (album) {
      var block = document.createElement('section');
      block.className = 'block';
      block.id = album.id;
      var h2 = document.createElement('h2');
      h2.textContent = album.title;
      var head = document.createElement('div');
      head.appendChild(h2);
      if (album.note) {
        var sub = document.createElement('p');
        sub.className = 'block__note';
        sub.textContent = album.note;
        head.appendChild(sub);
      }
      var body = document.createElement('div');
      body.className = 'block__body';
      if (album.text) {
        var p = document.createElement('p');
        p.textContent = album.text;
        body.appendChild(p);
      }
      var grid = document.createElement('div');
      grid.className = 'album__grid';

      (album.items || []).forEach(function (item) {
        var fig = document.createElement('figure');
        fig.className = 'shot' + (item.size ? ' shot--' + item.size : '');
        var btn = document.createElement('button');
        btn.type = 'button';
        /* Each picture keeps its own shape; rows are justified to equal height. */
        var shape = function (w, h) {
          if (item.size === 'lead' || !w || !h) return;
          var ratio = w / h;
          fig.style.flex = ratio + ' 1 ' + Math.round(ratio * 190) + 'px';
          fig.style.maxWidth = Math.round(ratio * 440) + 'px';
          btn.style.aspectRatio = String(ratio);
        };
        shape(4, 3);
        if (item.video) {
          var v = document.createElement('video');
          v.src = item.video + '#t=0.5';
          v.muted = true;
          v.playsInline = true;
          v.preload = 'metadata';
          v.tabIndex = -1;
          v.addEventListener('loadedmetadata', function () { shape(v.videoWidth, v.videoHeight); });
          btn.appendChild(v);
          var play = document.createElement('span');
          play.className = 'shot__play';
          play.textContent = 'Play video';
          btn.appendChild(play);
          btn.setAttribute('aria-label', 'Play video: ' + (item.caption || album.title));
        } else {
          var img = document.createElement('img');
          img.src = item.src;
          img.alt = item.alt || item.caption || album.title;
          img.loading = 'lazy';
          img.addEventListener('load', function () { shape(img.naturalWidth, img.naturalHeight); });
          btn.appendChild(img);
          btn.setAttribute('aria-label', 'Enlarge photo: ' + (item.caption || album.title));
        }
        btn.addEventListener('click', function () { show(item); });
        fig.appendChild(btn);
        if (item.caption) {
          var cap = document.createElement('figcaption');
          cap.textContent = item.caption;
          fig.appendChild(cap);
        }
        grid.appendChild(fig);
      });

      if (!album.items || !album.items.length) {
        var slot = document.createElement('div');
        slot.className = 'slot';
        /* Visitors see this; how to fill the album is explained at the top of photos.js. */
        slot.innerHTML = '<strong>Photos to come</strong><span>No pictures of this aircraft are posted yet.</span>';
        grid.appendChild(slot);
      }

      body.appendChild(grid);
      block.appendChild(head);
      block.appendChild(body);
      albumsHost.appendChild(block);
    });
  }
})();
