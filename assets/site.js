// The phone menu and the lesson videos on the home page; the contents column on Support and Privacy that marks where
// you are.
(function () {
  var button = document.querySelector('.menu-btn');
  if (button) {
    var header = button.closest('header');
    var set = function (open) {
      header.classList.toggle('open', open);
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    button.addEventListener('click', function () { set(!header.classList.contains('open')); });
    header.querySelectorAll('nav a').forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
  }

  // The lesson scenes play while they are on screen. With Reduce Motion they stay on their poster until their button
  // is pressed; a scene paused with its button stays paused.
  var videos = Array.prototype.slice.call(document.querySelectorAll('video.demo'));
  videos.forEach(function (v) {
    var play = v.parentNode.querySelector('button.play');
    if (!play) return;
    var sync = function () {
      var playing = !v.paused;
      play.classList.toggle('playing', playing);
      play.setAttribute('aria-label', (playing ? 'Pause: ' : 'Play: ') + play.getAttribute('data-name'));
    };
    play.addEventListener('click', function () {
      if (v.paused) { v.held = false; v.play().catch(function () {}); } else { v.held = true; v.pause(); }
    });
    v.addEventListener('play', sync);
    v.addEventListener('pause', sync);
  });
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (videos.length && !still && 'IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { if (!v.held) v.play().catch(function () {}); } else if (!v.paused) v.pause();
      });
    }, { threshold: 0.3 });
    videos.forEach(function (v) { seen.observe(v); });
  }

  var toc = document.querySelector('.toc');
  if (toc) {
    var links = Array.prototype.slice.call(toc.querySelectorAll('a'));
    var heads = links.map(function (a) { return document.getElementById(a.hash.slice(1)); });
    var queued = false;
    var mark = function () {
      queued = false;
      var current = 0;
      heads.forEach(function (h, i) { if (h && h.getBoundingClientRect().top < 140) current = i; });
      // At the bottom of the page the last heading may never reach the top: mark it then.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) current = heads.length - 1;
      links.forEach(function (a, i) {
        a.classList.toggle('on', i === current);
        if (i === current) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      });
    };
    window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true });
    mark();
  }
})();

// "Copy prompt": the install steps for an AI assistant, from a <template>, onto the clipboard.
(function () {
  var done = document.querySelector('.ai-done');
  document.querySelectorAll('[data-copy]').forEach(function (button) {
    button.addEventListener('click', function () {
      var source = document.getElementById(button.getAttribute('data-copy'));
      if (!source) return;
      var text = source.content.textContent.trim();
      var say = function (word) { if (done) { done.textContent = word; setTimeout(function () { done.textContent = ''; }, 2500); } };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { say('Copied'); }, function () { say('Copy failed'); });
      } else { say('Copy failed'); }
    });
  });
})();

// The theme button, as in the iPhone app: System (the system's look; dark when it has none), Light or Dark. Nothing is
// stored, so every visit starts on System. The new theme grows in a circle from the button (0.6 s, the app's curve);
// with Reduce Motion it cross-fades; without View Transitions it switches at once.
(function () {
  var wrap = document.querySelector('.theme');
  if (!wrap) return;
  var root = document.documentElement;
  var button = wrap.querySelector('.theme-btn');
  var menu = wrap.querySelector('.theme-menu');
  var items = Array.prototype.slice.call(menu.querySelectorAll('[data-theme-pick]'));
  var light = window.matchMedia('(prefers-color-scheme: light)');
  var metas = Array.prototype.slice.call(document.querySelectorAll('meta[name="theme-color"]'));
  var tints = metas.map(function (m) { return m.getAttribute('content'); });
  var bars = { dark: '#131311', light: '#f4f2ec' };
  var current = 'system';
  var looks = function (pick) { return pick === 'system' ? (light.matches ? 'light' : 'dark') : pick; };

  var apply = function (pick) {
    current = pick;
    if (pick === 'system') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', pick);
    metas.forEach(function (m, i) { m.setAttribute('content', pick === 'system' ? tints[i] : bars[pick]); });
    items.forEach(function (it) { it.setAttribute('aria-checked', it.getAttribute('data-theme-pick') === pick ? 'true' : 'false'); });
  };
  var isOpen = function () { return !menu.hidden; };
  var focusItem = function (i) { items[(i + items.length) % items.length].focus(); };
  var open = function (at) {
    menu.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    focusItem(at === undefined ? items.findIndex(function (it) { return it.getAttribute('aria-checked') === 'true'; }) : at);
  };
  var close = function (refocus) {
    if (!isOpen()) return;
    menu.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    if (refocus) button.focus();
  };

  var pick = function (value) {
    close(true);
    if (value === current) return;
    // A pick that keeps the look (System while the system already looks that way) just applies.
    if (looks(value) === looks(current) || !document.startViewTransition) { apply(value); return; }
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var r = button.getBoundingClientRect();
    var x = r.left + r.width / 2, y = r.top + r.height / 2;
    var w = root.clientWidth, h = window.innerHeight;
    var radius = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
    var mode = still ? 'vt-fade' : 'vt-reveal';
    root.classList.add(mode);
    var t = document.startViewTransition(function () { apply(value); });
    var done = function () { root.classList.remove(mode); };
    t.finished.then(done, done);
    if (!still) {
      t.ready.then(function () {
        root.animate(
          { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'] },
          { duration: 600, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' }
        );
      }, function () {});
    }
  };

  button.addEventListener('click', function () { if (isOpen()) close(false); else open(); });
  button.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); open(0); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); open(items.length - 1); }
  });
  items.forEach(function (it) { it.addEventListener('click', function () { pick(it.getAttribute('data-theme-pick')); }); });
  menu.addEventListener('keydown', function (e) {
    var i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); focusItem(i + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); focusItem(i - 1); }
    else if (e.key === 'Home') { e.preventDefault(); focusItem(0); }
    else if (e.key === 'End') { e.preventDefault(); focusItem(items.length - 1); }
    else if (e.key === 'Tab') close(false);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) close(true); });
  document.addEventListener('click', function (e) { if (isOpen() && !wrap.contains(e.target)) close(false); });
})();
