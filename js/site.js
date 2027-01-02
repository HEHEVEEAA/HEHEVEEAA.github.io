/* Vashishta Bolloju — site behaviour
   1. The jump: leaving a page, the sky rushes past and the next aircraft flies in from the distance.
   2. The escort: on the home page an aircraft takes off and lands beside each section as you reach it.
   3. The gallery and the photo viewer. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. The jump ---------- */

  var CRAFT = {
    'ten-inch.html': 'ten', 'thirteen-inch.html': 'thirteen', 'quadcopter.html': 'quad',
    'hexacopter.html': 'hexa', 'octacopter.html': 'octa', 'vtol.html': 'vtol'
  };
  var leaving = false;

  function fileOf(url) { return url.pathname.split('/').pop() || 'index.html'; }

  function craftFor(url) {
    var key = CRAFT[fileOf(url)];
    return key ? 'craft/' + key + '.png' : null;
  }

  function internal(a) {
    if (!a || a.target || a.hasAttribute('download')) return null;
    var url;
    try { url = new URL(a.href, window.location.href); } catch (e) { return null; }
    if (url.origin !== window.location.origin) return null;
    var file = fileOf(url);
    if (!/\.html$/.test(file)) return null;
    if (file === fileOf(window.location)) return null;
    return url;
  }

  function leave(url) {
    if (leaving) return;
    leaving = true;
    try { window.sessionStorage.setItem('jump', String(Date.now())); } catch (e) {}
    root.classList.add('leaving');
    if (window.Space) window.Space.warp(1, 620);

    var src = craftFor(url);
    if (src) {
      var layer = document.createElement('div');
      layer.className = 'jump';
      var img = new Image();
      img.alt = '';
      img.src = src;
      layer.appendChild(img);
      document.body.appendChild(layer);
      if (img.animate) {
        img.animate(
          [{ transform: 'scale(0.03)', opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: 'scale(1)', opacity: 1 }],
          { duration: 720, easing: 'cubic-bezier(0.45, 0, 0.9, 0.6)', fill: 'both' }
        );
      }
    }
    window.setTimeout(function () { window.location.href = url.href; }, src ? 740 : 560);
  }

  if (!reduce) {
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest ? e.target.closest('a[href]') : null;
      var url = internal(a);
      if (!url) return;
      e.preventDefault();
      leave(url);
    });

    // Have the next aircraft's picture ready before it is needed.
    var warmed = {};
    var warm = function (e) {
      var a = e.target.closest ? e.target.closest('a[href]') : null;
      var url = internal(a);
      var src = url && craftFor(url);
      if (src && !warmed[src]) { warmed[src] = true; new Image().src = src; }
    };
    document.addEventListener('pointerover', warm);
    document.addEventListener('focusin', warm);

    // Coming back with the browser's Back button restores the page as it was left.
    window.addEventListener('pageshow', function (e) {
      if (!e.persisted) return;
      leaving = false;
      root.classList.remove('leaving');
      var old = document.querySelector('.jump');
      if (old) old.remove();
      if (window.Space) window.Space.warp(0, 500);
    });
  }

  // On a narrow screen the rail scrolls sideways: bring the current stop into view.
  var here = document.querySelector('.rail a[aria-current="page"]');
  if (here) {
    var strip = here.closest('ol');
    var spot = here.getBoundingClientRect(), view = strip.getBoundingClientRect();
    if (spot.right > view.right) strip.scrollLeft += spot.left - view.left - 24;
  }

  /* ---------- 2. The escort ----------
     On the home page one aircraft keeps you company. It waits on the horizon under the introduction,
     and each time a new section comes up it takes off and lands beside that section's heading.
     A menu link flies it there while the page scrolls. */

  var homeHero = document.querySelector('.hero--home');
  var pageEl = document.getElementById('page');
  if (homeHero && pageEl && !reduce && window.requestAnimationFrame) (function () {
    var REST = 0.8;       // size on the ground, against 1 in the air
    var OUT = 150;        // how far outside the window it waits for a heading that is not in view yet
    var K = 42, C = 10.5; // the spring that pulls it to where it is going

    var pads = [], byId = {};
    function addPad(host, id, extra) {
      var el = document.createElement('span');
      el.className = 'pad' + (extra ? ' ' + extra : '');
      el.setAttribute('aria-hidden', 'true');
      host.appendChild(el);
      var p = { el: el, x: 0, y: 0 };
      pads.push(p);
      if (id) byId[id] = pads.length - 1;
    }
    addPad(homeHero, '', 'pad--rim');
    Array.prototype.forEach.call(document.querySelectorAll('.band[id] > h2'), function (h2) { addPad(h2, h2.parentNode.id); });
    if (pads.length < 2) return;

    // The aircraft is drawn, not photographed: a quadcopter seen from above, nose up the page.
    function rotorMark(px, py, back) {
      return '<g transform="translate(' + px + ' ' + py + ')">' +
        '<circle r="19.5" fill="url(#esc-disc)" stroke="#cde8ff" stroke-opacity=".38" stroke-width=".6"/>' +
        '<g class="escort__blade' + (back ? ' escort__blade--back' : '') + '">' +
        '<path d="M0 0L18.6 -5A19.2 19.2 0 0 1 18.6 5ZM0 0L-18.6 5A19.2 19.2 0 0 1 -18.6 -5Z" fill="#dcefff" fill-opacity=".13"/>' +
        '<path d="M0 0L19 -1.8A19.2 19.2 0 0 1 19 1.8ZM0 0L-19 1.8A19.2 19.2 0 0 1 -19 -1.8Z" fill="#eef6ff" fill-opacity=".42"/></g>' +
        '<circle r="4" fill="#0b0f2c" stroke="#9fb0ff" stroke-width=".9"/><circle r="1.3" fill="#9fb0ff"/></g>';
    }
    function lampMark(name, rgb) {
      return '<radialGradient id="esc-' + name + '"><stop offset="0" stop-color="#fff"/><stop offset=".28" stop-color="' + rgb +
        '"/><stop offset="1" stop-color="' + rgb + '" stop-opacity="0"/></radialGradient>';
    }
    var craft = document.createElement('div');
    craft.className = 'escort';
    craft.setAttribute('aria-hidden', 'true');
    craft.innerHTML = '<svg viewBox="-60 -60 120 120" focusable="false"><defs>' +
      '<radialGradient id="esc-disc"><stop offset=".15" stop-color="#96cdff" stop-opacity=".03"/>' +
      '<stop offset=".75" stop-color="#96cdff" stop-opacity=".13"/><stop offset="1" stop-color="#aadcff" stop-opacity=".32"/></radialGradient>' +
      '<linearGradient id="esc-body" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a4590"/><stop offset="1" stop-color="#10153c"/></linearGradient>' +
      lampMark('amber', '#ffb454') + lampMark('cyan', '#56d8ff') + lampMark('white', '#eef1ff') + '</defs>' +
      // carbon arms, then rotors, then the centre plates with battery, camera and GPS
      '<path d="M-33 -33L33 33M33 -33L-33 33" stroke="#1c2357" stroke-width="4.6" stroke-linecap="round"/>' +
      '<path d="M-33 -33L33 33M33 -33L-33 33" stroke="#8c9cf0" stroke-opacity=".7" stroke-width=".7" stroke-linecap="round"/>' +
      rotorMark(-33, -33, false) + rotorMark(33, -33, true) + rotorMark(33, 33, false) + rotorMark(-33, 33, true) +
      '<path d="M-7 -21H7L11.5 -13V12L7 20H-7L-11.5 12V-13Z" fill="url(#esc-body)" stroke="#aab8ff" stroke-width="1" stroke-linejoin="round"/>' +
      '<rect x="-6.5" y="-9" width="13" height="19" rx="1.6" fill="#0d1236" stroke="#7f90e6" stroke-width=".7"/>' +
      '<path d="M-6.5 -3H6.5M-6.5 4H6.5" stroke="#ffb454" stroke-opacity=".75" stroke-width="1.1"/>' +
      '<circle cx="0" cy="-23" r="3.6" fill="#0b0f2c" stroke="#56d8ff" stroke-width=".9"/><circle cx="0" cy="-23" r="1.3" fill="#56d8ff"/>' +
      '<circle cx="0" cy="15" r="2.6" fill="#2c376f" stroke="#aab8ff" stroke-width=".6"/>' +
      '<circle cx="-22" cy="-22" r="5" fill="url(#esc-amber)"/><circle cx="22" cy="-22" r="5" fill="url(#esc-amber)"/>' +
      '<circle cx="-22" cy="22" r="5" fill="url(#esc-cyan)"/><circle cx="22" cy="22" r="5" fill="url(#esc-cyan)"/>' +
      '<circle class="escort__strobe" cx="0" cy="15" r="7" fill="url(#esc-white)"/></svg>';
    pageEl.appendChild(craft);

    var cur = 0, flying = false, gliding = false, raf = 0, glideRaf = 0, lastT = 0, tick = 0;
    var x = 0, y = 0, vx = 0, vy = 0;          // where it is on the page, and how fast it is moving
    var alt = 0, yaw = 0, born = 1;
    var aimY = null, lastTop = null, w = 0, h = 0;

    function locate(p) {
      var r = p.el.getBoundingClientRect();
      p.x = r.left + r.width / 2 + window.pageXOffset;
      p.y = r.top + r.height / 2 + window.pageYOffset;
    }

    function measure() {
      w = craft.offsetWidth || 88;
      h = craft.offsetHeight || w;
      pads.forEach(locate);
    }

    // The section the page is showing: the last heading that has come up into the top of the window.
    function showing() {
      var top = window.pageYOffset, vh = window.innerHeight, best = 0, i;
      for (i = 1; i < pads.length; i++) if (pads[i].y <= top + vh * 0.62) best = i;
      if (top + vh >= document.documentElement.scrollHeight - 2) {
        for (i = best + 1; i < pads.length; i++) if (pads[i].y < top + vh - 20) best = i;
      }
      return best;
    }

    function put(px, py, tilt, scale) {
      craft.style.transform = 'translate3d(' + (px - w / 2).toFixed(1) + 'px,' + (py - h / 2).toFixed(1) + 'px,0) rotate(' +
        tilt.toFixed(2) + 'deg) scale(' + scale.toFixed(3) + ')';
    }

    function light(n) {
      pads.forEach(function (p, i) { p.el.classList.toggle('is-lit', i === n); });
    }

    function settle(n) {
      cur = n; flying = false; vx = vy = 0; alt = 0; yaw = 0; born = 1;
      x = pads[n].x; y = pads[n].y;
      light(n);
      put(x, y, 0, REST);
    }

    function step(now) {
      raf = 0;
      var dt = Math.min(0.04, Math.max(0.001, (now - lastT) / 1000));
      lastT = now; tick += dt;
      var top = window.pageYOffset, vw = window.innerWidth, vh = window.innerHeight;
      var p = pads[cur];
      locate(p);
      var dx = p.x - x, dy = p.y - y, dist = Math.sqrt(dx * dx + dy * dy);

      // Aim for the heading once it is in reach. Until then hold a place in the window (or just outside it),
      // and always a little to one side of the straight line, so the path bends into the landing.
      var line = p.y - top;
      line = gliding ? Math.max(vh * 0.26, Math.min(vh * 0.68, line)) : Math.max(-OUT, Math.min(vh + OUT, line));
      line += top;
      // While a menu link is scrolling the page, the aircraft rides with the window, so it never falls behind
      // and out of sight. Otherwise it only has to keep up with a place that moves as the page scrolls.
      var ride = 0, carry = 0;
      if (gliding) { ride = lastTop === null ? 0 : top - lastTop; y += ride; }
      else if (aimY !== null) carry = Math.max(-6000, Math.min(6000, (line - aimY) / dt));
      aimY = line; lastTop = top;
      // The bend always leans toward the middle of the window, and is gone by the last few lengths.
      var bend = Math.min(Math.max(0, dist - 45) * 0.36, vw * 0.2);
      if (-dy * (vw / 2 - (p.x - window.pageXOffset)) < 0) bend = -bend;
      var tx = p.x, ty = line;
      if (dist > 0.5) { tx += -dy / dist * bend; ty += dx / dist * bend; }

      vx += (K * (tx - x) - C * vx) * dt;
      vy += (K * (ty - y) + C * (carry - vy)) * dt;
      x += vx * dt; y += vy * dt;

      alt += ((dist > 110 ? 1 : dist / 110) - alt) * Math.min(1, dt * 5);
      born += (1 - born) * Math.min(1, dt * 4.5);
      // The nose follows the direction of travel, and comes back to straight up the page for the landing.
      var along = vy + ride / dt;
      var want = dist > 70 && vx * vx + along * along > 900 ? Math.atan2(vx, -along) * 57.2958 : 0;
      yaw += (((want - yaw) % 360 + 540) % 360 - 180) * Math.min(1, dt * 7);
      yaw = ((yaw % 360) + 540) % 360 - 180;

      if (dist < 1 && Math.abs(vx) + Math.abs(vy) < 10 && Math.abs(yaw) < 3) {
        craft.classList.remove('is-flying');
        settle(cur);
        return;
      }
      put(x, y + Math.sin(tick * 5) * 2 * alt, yaw, (REST + (1 - REST) * alt) * born);
      raf = window.requestAnimationFrame(step);
    }

    function fly(n, link) {
      if (n === cur && !flying) return;
      var top = window.pageYOffset, vh = window.innerHeight;
      if (!flying) {
        x = pads[cur].x; y = pads[cur].y; vx = vy = 0;
        var seen = y - top;
        if (link && (seen < 40 || seen - h * 0.5 > vh)) {
          // Not in view: take off from the link that was pressed.
          var r = link.getBoundingClientRect();
          x = r.left + r.width / 2 + window.pageXOffset;
          y = r.bottom + h * 0.45 + top;
          born = 0.25;
        } else if (seen < -OUT) { y = top - OUT; }
        else if (seen > vh + OUT) { y = top + vh + OUT; }
        aimY = null; lastTop = null;
      }
      light(-1);
      cur = n; flying = true;
      craft.classList.add('is-flying');
      if (!raf) { lastT = performance.now(); raf = window.requestAnimationFrame(step); }
    }

    function stopGlide() {
      if (!gliding) return;
      gliding = false;
      window.cancelAnimationFrame(glideRaf);
      root.style.scrollBehavior = '';
    }

    // Scroll to a section at the aircraft's pace, not the browser's.
    function glide(to, done) {
      stopGlide();
      var start = window.pageYOffset;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      to = Math.max(0, Math.min(max, to));
      var dist = to - start;
      if (Math.abs(dist) < 2) { done(); return; }
      var ms = Math.max(800, Math.min(1700, 650 + Math.abs(dist) * 0.32)), t0 = performance.now();
      root.style.scrollBehavior = 'auto';
      gliding = true;
      var turn = function (now) {
        var k = Math.min(1, Math.max(0, (now - t0) / ms));
        var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        window.scrollTo(0, start + dist * e);
        if (k < 1) { glideRaf = window.requestAnimationFrame(turn); return; }
        gliding = false;
        root.style.scrollBehavior = '';
        done();
      };
      glideRaf = window.requestAnimationFrame(turn);
    }

    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest ? e.target.closest('a[href]') : null;
      if (!a || a.target || a.hasAttribute('download')) return;
      var url;
      try { url = new URL(a.href, window.location.href); } catch (err) { return; }
      if (url.origin !== window.location.origin || fileOf(url) !== fileOf(window.location) || url.hash.length < 2) return;
      var id = decodeURIComponent(url.hash.slice(1));
      var section = document.getElementById(id);
      if (!section || byId[id] === undefined) return;
      e.preventDefault();
      measure();
      var bar = document.querySelector('.bar');
      fly(byId[id], a);
      glide(section.getBoundingClientRect().top + window.pageYOffset - (bar ? bar.offsetHeight : 0), function () {
        section.setAttribute('tabindex', '-1');
        try { section.focus({ preventScroll: true }); } catch (err) {}
      });
      try { window.history.pushState(null, '', '#' + id); } catch (err) {}
    });

    // The visitor takes over the moment they scroll for themselves.
    ['wheel', 'touchstart'].forEach(function (type) {
      window.addEventListener(type, stopGlide, { passive: true });
    });
    window.addEventListener('keydown', function (e) {
      if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End| )$/.test(e.key)) stopGlide();
    });

    window.addEventListener('scroll', function () {
      if (gliding) return;
      var n = showing();
      if (n !== cur) fly(n);
    }, { passive: true });

    function relay() {
      measure();
      if (!flying) settle(cur);
    }
    window.addEventListener('resize', relay);
    window.addEventListener('load', relay);
    if (window.ResizeObserver) new ResizeObserver(relay).observe(pageEl);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relay);

    measure();
    settle(showing());
  })();

  /* ---------- 3. Gallery and viewer ---------- */

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

  function tile(item) {
    var ratio = (item.w && item.h) ? item.w / item.h : 16 / 9;
    var style = 'flex:' + ratio.toFixed(3) + ' 1 ' + (ratio * 13).toFixed(1) + 'rem;aspect-ratio:' + ratio.toFixed(4) +
      ';max-width:' + (ratio * 30).toFixed(1) + 'rem';
    if (item.video) {
      return '<button class="shot shot--video" type="button" style="' + style + '" data-video="' + esc(item.video) +
        '" aria-label="Play video: ' + esc(item.alt) + '"><video src="' + esc(item.video) + '#t=0.5" preload="metadata" muted playsinline tabindex="-1"></video></button>';
    }
    return '<button class="shot' + (item.cut ? ' shot--cut' : '') + '" type="button" style="' + style + '" data-full="' + esc(item.src) +
      '" aria-label="Open photo: ' + esc(item.alt) + '"><img src="' + esc(item.src) + '" alt="' + esc(item.alt) + '" loading="lazy" width="' +
      item.w + '" height="' + item.h + '"></button>';
  }

  var host = document.getElementById('albums');
  if (host && window.ALBUMS) {
    var chips = document.getElementById('chips');
    var html = '', chipHtml = '';
    window.ALBUMS.forEach(function (album, n) {
      var count = album.items.length;
      chipHtml += '<a href="#' + album.id + '">' + esc(album.title) + '</a>';
      html += '<section class="band album' + (n === window.ALBUMS.length - 1 ? ' band--last' : '') + '" id="' + album.id + '">' +
        '<div class="band__head"><h2>' + esc(album.title) + '</h2><p class="album__count">' + count + (count === 1 ? ' item' : ' items') + '</p></div>' +
        '<div class="shots">' + album.items.map(tile).join('') + '</div></section>';
    });
    host.innerHTML = html;
    if (chips) chips.innerHTML = chipHtml;

    // A video's shape is only known once its header has loaded.
    Array.prototype.forEach.call(host.querySelectorAll('.shot--video video'), function (v) {
      v.addEventListener('loadedmetadata', function () {
        if (!v.videoWidth) return;
        var r = v.videoWidth / v.videoHeight, b = v.parentNode;
        b.style.flex = r.toFixed(3) + ' 1 ' + (r * 13).toFixed(1) + 'rem';
        b.style.aspectRatio = r.toFixed(4);
        b.style.maxWidth = (r * 30).toFixed(1) + 'rem';
      });
    });
    if (window.location.hash) {
      var target = document.getElementById(window.location.hash.slice(1));
      if (target) target.scrollIntoView();
    }
  }

  var viewer = null, stage = null, counter = null, shots = [], index = 0;

  function build() {
    viewer = document.createElement('dialog');
    viewer.className = 'viewer';
    viewer.setAttribute('aria-label', 'Photo viewer');
    viewer.innerHTML = '<div class="viewer__stage"></div>' +
      '<button class="viewer__close" type="button">Close</button>' +
      '<button class="viewer__prev" type="button">Previous</button>' +
      '<p class="viewer__count" aria-live="polite"></p>' +
      '<button class="viewer__next" type="button">Next</button>';
    document.body.appendChild(viewer);
    stage = viewer.querySelector('.viewer__stage');
    counter = viewer.querySelector('.viewer__count');
    viewer.querySelector('.viewer__close').addEventListener('click', function () { viewer.close(); });
    viewer.querySelector('.viewer__prev').addEventListener('click', function () { go(-1); });
    viewer.querySelector('.viewer__next').addEventListener('click', function () { go(1); });
    viewer.addEventListener('click', function (e) { if (e.target === viewer || e.target === stage) viewer.close(); });
    viewer.addEventListener('close', function () { stage.innerHTML = ''; if (shots[index]) shots[index].focus(); });
    viewer.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    });
  }

  function paint() {
    var b = shots[index];
    stage.innerHTML = '';
    if (b.dataset.video) {
      var v = document.createElement('video');
      v.src = b.dataset.video; v.controls = true; v.autoplay = true; v.playsInline = true;
      stage.appendChild(v);
    } else {
      var img = new Image();
      var small = b.querySelector('img');
      img.alt = small ? small.alt : '';
      img.src = b.dataset.full;
      if (b.classList.contains('shot--cut')) img.className = 'is-cut';
      stage.appendChild(img);
    }
    counter.textContent = (index + 1) + ' of ' + shots.length;
    var many = shots.length > 1;
    viewer.querySelector('.viewer__prev').hidden = !many;
    viewer.querySelector('.viewer__next').hidden = !many;
  }

  function go(step) {
    index = (index + step + shots.length) % shots.length;
    paint();
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.shot') : null;
    if (!b || !(b.dataset.full || b.dataset.video)) return;
    if (!viewer) build();
    if (!viewer.showModal) { window.open(b.dataset.full || b.dataset.video, '_blank'); return; }
    shots = Array.prototype.slice.call(document.querySelectorAll('.shot[data-full], .shot[data-video]'));
    index = shots.indexOf(b);
    paint();
    viewer.showModal();
  });
})();
