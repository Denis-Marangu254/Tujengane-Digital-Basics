/* Course-complete celebration: flowers and balloons rain for 4 seconds, with a short cheer, then everything stops.
   No libraries. Draws on one temporary canvas that never blocks clicks and is removed at the end. */
(function () {
  'use strict';
  var DURATION = 4000, running = null;
  var ITEMS = ['🌸', '🌼', '🌺', '🌷', '🎈', '🎈', '🎉'];
  function stop() {
    if (!running) return;
    cancelAnimationFrame(running.raf); clearTimeout(running.t);
    if (running.canvas.parentNode) running.canvas.parentNode.removeChild(running.canvas);
    try { var a = document.getElementById('cheerAudio'); if (a) { a.pause(); a.currentTime = 0; a.loop = false; a.volume = 0.7; } } catch (e) {}
    running = null;
  }
  function run() {
    if (running) return;
    var reduce = false; try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    var cheer = null; try { cheer = document.getElementById('cheerAudio'); if (cheer) { cheer.loop = false; cheer.currentTime = 0; cheer.volume = 0.7; cheer.play().catch(function () {}); } } catch (e) {}
    var canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:100000';
    var dpr = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr; (document.fullscreenElement || document.webkitFullscreenElement || document.body).appendChild(canvas);
    var ctx = canvas.getContext('2d'); if (!ctx) { document.body.removeChild(canvas); return; }
    ctx.scale(dpr, dpr);
    var st = { canvas: canvas, raf: 0, t: 0 }; running = st;
    st.t = setTimeout(stop, DURATION + 60);
    if (reduce) return; // quiet mode: only the cheer, no motion
    var parts = [], start = performance.now(), last = start, size0 = W < 600 ? 26 : 34, perSec = W < 600 ? 16 : 26;
    function spawn(n) {
      for (var i = 0; i < n; i++) {
        var e = ITEMS[(Math.random() * ITEMS.length) | 0], balloon = e === '🎈';
        parts.push({ e: e, x: Math.random() * W, y: -40 - Math.random() * 60, vy: (H / 1.5) * (0.8 + Math.random() * 0.6), ph: Math.random() * 6.28, sw: 18 + Math.random() * 26, s: size0 * (balloon ? 1.25 : 0.85 + Math.random() * 0.5), rot: (Math.random() - .5) * 2, rv: balloon ? 0 : (Math.random() - .5) * 3 });
      }
    }
    var acc = 0;
    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000), el = now - start; last = now;
      ctx.clearRect(0, 0, W, H);
      if (el < DURATION - 1500) { acc += perSec * dt; var n = acc | 0; if (n) { spawn(n); acc -= n; } }
      var fade = el > DURATION - 500 ? Math.max(0, (DURATION - el) / 500) : 1;
      ctx.globalAlpha = fade; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i]; p.y += p.vy * dt; p.ph += dt * 3; p.rot += p.rv * dt;
        if (p.y > H + 60) { parts.splice(i, 1); continue; }
        ctx.save(); ctx.translate(p.x + Math.sin(p.ph) * p.sw, p.y); ctx.rotate(p.rot); ctx.font = p.s + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.fillText(p.e, 0, 0); ctx.restore();
      }
      if (cheer && el > DURATION - 700) { try { cheer.volume = Math.max(0, 0.7 * (DURATION - el) / 700); } catch (e) {} }
      if (el < DURATION) st.raf = requestAnimationFrame(frame);
    }
    st.raf = requestAnimationFrame(frame);
  }
  window.TJCelebrate = { run: run, stop: stop, duration: DURATION };
})();
