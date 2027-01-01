/* Vashishta Bolloju — site behaviour
   1. The jump: leaving a page, the stars go to warp and the next aircraft flies in from the distance.
   2. The fleet on the home page: six aircraft, smallest to largest, one after another.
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
    strip.scrollLeft = here.offsetLeft - strip.offsetLeft - 24;
  }

  /* ---------- 2. The fleet ---------- */

  var fleet = document.querySelector('.fleet');
  if (fleet) {
    var crafts = Array.prototype.slice.call(fleet.querySelectorAll('.fleet__craft'));
    var stops = Array.prototype.slice.call(document.querySelectorAll('.rail a'));
    var roName = document.getElementById('ro-name');
    var roPay = document.getElementById('ro-payload');
    var roRange = document.getElementById('ro-range');
    var at = -1, timer = null, held = false;

    var show = function (i) {
      if (i === at) return;
      crafts.forEach(function (el, k) {
        el.classList.toggle('is-on', k === i);
        el.classList.toggle('is-past', k < i);
      });
      stops.forEach(function (el, k) { el.classList.toggle('is-on', k === i); });
      var d = crafts[i].dataset;
      roName.textContent = d.name;
      roPay.textContent = d.payload;
      roPay.parentNode.hidden = !d.payload;
      roRange.textContent = d.range;
      if (at >= 0 && window.Space) window.Space.pulse();
      at = i;
    };

    var tick = function () { if (!held) show((at + 1) % crafts.length); };
    show(0);
    if (!reduce) timer = window.setInterval(tick, 3200);

    stops.forEach(function (el, k) {
      var hold = function () { held = true; show(k); };
      var release = function () { held = false; };
      el.addEventListener('pointerenter', hold);
      el.addEventListener('focus', hold);
      el.addEventListener('pointerleave', release);
      el.addEventListener('blur', release);
    });
    fleet.addEventListener('pointerenter', function () { held = true; });
    fleet.addEventListener('pointerleave', function () { held = false; });
    document.addEventListener('visibilitychange', function () { held = document.hidden; });
  }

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
