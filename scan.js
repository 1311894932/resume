/* ──────────────────────────────────────────────────────────────
   超分页的两件事:
   1. 一组视频同步播放 —— 进场自动播,点击暂停,彼此低频对齐
   2. 鼠标处的圆形放大镜 —— 三路结果取同一位置,按原生像素 1:1 显示
   ────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  var DPR = Math.min(window.devicePixelRatio || 1, 3);
  var raf = window.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  /* ── 一组视频:一起播、一起停、互相对齐 ─────────────────── */
  function makeGroup(root) {
    var videos = Array.prototype.slice.call(root.querySelectorAll('video'));
    if (!videos.length) return;

    var master = videos[0];
    var playing = false;
    var lastPointer = 'mouse';

    videos.forEach(function (v) {
      v.muted = true;
      v.loop = true;
      v.setAttribute('muted', '');
      v.setAttribute('playsinline', '');
    });

    function start() {
      if (playing) return;
      playing = true;
      videos.forEach(function (v) {
        if (v !== master && Math.abs(v.currentTime - master.currentTime) > 0.12) {
          v.currentTime = master.currentTime;
        }
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      });
    }

    function stop() {
      if (!playing) return;
      playing = false;
      videos.forEach(function (v) { v.pause(); });
    }

    root.addEventListener('pointerdown', function (e) {
      lastPointer = e.pointerType || 'mouse';
    }, true);

    root.addEventListener('click', function () {
      if (lastPointer === 'touch') return;   /* 触摸是用来取景的 */
      if (playing) stop(); else start();
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) start(); else stop();
        });
      }, { threshold: 0.25 }).observe(root);
    } else {
      start();
    }

    (function align() {
      if (playing) {
        for (var i = 1; i < videos.length; i++) {
          var d = videos[i].currentTime - master.currentTime;
          if (d > 0.14 || d < -0.14) videos[i].currentTime = master.currentTime;
        }
      }
      raf(align);
    })();
  }

  /* ── 放大镜 ─────────────────────────────────────────────── */
  function makeLens(root) {
    var cells = Array.prototype.slice.call(root.querySelectorAll('.scan__cell'));
    var lensCells = cells.filter(function (c) { return c.querySelector('.scan__lens'); });
    if (!lensCells.length) return;

    var frames = lensCells.map(function (c) { return c.querySelector('.scan__frame'); });
    var ref = frames[0].querySelector('video');
    var inputFrame = root.querySelector('.scan__cell--input .scan__frame');
    var mark = inputFrame && inputFrame.querySelector('.scan__mark');

    var nx = 0.5, ny = 0.5, L = 0, timer = null;

    function measure() {
      var r = frames[0].getBoundingClientRect();
      if (!r.width) return;
      var next = Math.round(clamp(Math.min(r.height * 0.84, r.width * 0.5, 136), 44, 136));
      if (next === L) return;
      L = next;
      frames.forEach(function (frame) {
        var canvas = frame.querySelector('canvas');
        canvas.style.width = L + 'px';
        canvas.style.height = L + 'px';
        canvas.width = Math.round(L * DPR);
        canvas.height = Math.round(L * DPR);
      });
    }

    function draw() {
      if (!L) return;

      for (var i = 0; i < frames.length; i++) {
        var frame = frames[i];
        var video = frame.querySelector('video');
        var canvas = frame.querySelector('canvas');
        var vw = video.videoWidth, vh = video.videoHeight;
        if (!vw || !vh || video.readyState < 2) continue;

        var r = frame.getBoundingClientRect();
        var scale = Math.max(r.width / vw, r.height / vh);       /* object-fit: cover */
        var offX = (r.width - vw * scale) / 2;
        var offY = (r.height - vh * scale) / 2;

        var cx = clamp(nx * r.width, L / 2, r.width - L / 2);
        var cy = clamp(ny * r.height, L / 2, r.height - L / 2);

        /* 透镜里放的正是 L*DPR 颗源像素,一像素对一设备像素,不糊 */
        var sw = Math.min(L * DPR, vw, vh);
        var sx = clamp((cx - offX) / scale - sw / 2, 0, Math.max(0, vw - sw));
        var sy = clamp((cy - offY) / scale - sw / 2, 0, Math.max(0, vh - sw));

        var ctx = canvas.getContext('2d');
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        ctx.clearRect(0, 0, L, L);
        ctx.drawImage(video, sx, sy, sw, sw, 0, 0, L, L);

        canvas.style.transform =
          'translate3d(' + (cx - L / 2).toFixed(2) + 'px,' + (cy - L / 2).toFixed(2) + 'px,0)';
      }

      /* 输入窗上标出透镜正在看的那一小块 */
      if (mark && inputFrame && ref.videoWidth) {
        var ir = inputFrame.getBoundingClientRect();
        var frac = clamp((L * DPR) / ref.videoWidth, 0.02, 1);
        var mw = Math.max(6, frac * ir.width);
        var mh = Math.max(6, frac * ir.height);
        var mx = clamp(nx * ir.width, mw / 2, ir.width - mw / 2);
        var my = clamp(ny * ir.height, mh / 2, ir.height - mh / 2);
        mark.style.width = mw.toFixed(1) + 'px';
        mark.style.height = mh.toFixed(1) + 'px';
        mark.style.transform =
          'translate3d(' + (mx - mw / 2).toFixed(1) + 'px,' + (my - mh / 2).toFixed(1) + 'px,0)';
      }
    }

    function moveTo(clientX, clientY, frame) {
      var r = frame.getBoundingClientRect();
      nx = clamp((clientX - r.left) / r.width, 0, 1);
      ny = clamp((clientY - r.top) / r.height, 0, 1);
    }

    cells.forEach(function (cell) {
      var frame = cell.querySelector('.scan__frame');
      if (!frame) return;

      frame.addEventListener('pointermove', function (e) {
        moveTo(e.clientX, e.clientY, frame);
        root.classList.add('is-scanning');
      });

      frame.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'touch') return;
        moveTo(e.clientX, e.clientY, frame);
        root.classList.add('is-scanning');
        if (timer) clearTimeout(timer);
        timer = setTimeout(function () { root.classList.remove('is-scanning'); }, 1600);
      });
    });

    root.addEventListener('pointerleave', function () {
      if (timer) clearTimeout(timer);
      root.classList.remove('is-scanning');
    });

    if (window.ResizeObserver) {
      new ResizeObserver(measure).observe(frames[0]);
    } else {
      window.addEventListener('resize', measure);
    }

    measure();
    window.addEventListener('load', measure);

    (function loop() {
      if (root.classList.contains('is-scanning')) draw();
      raf(loop);
    })();
  }

  /* ── 初始化 ─────────────────────────────────────────────── */
  Array.prototype.forEach.call(document.querySelectorAll('.scan, .compare'), function (el) {
    makeGroup(el);
    if (el.classList.contains('scan')) makeLens(el);
  });

})();
