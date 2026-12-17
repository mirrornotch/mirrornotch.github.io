// Labels the scripts write, in the page's language: Russian on the /ru/ pages, English elsewhere.
var MN_TEXT = document.documentElement.lang === 'ru'
  ? { play: 'Воспроизвести: ', pause: 'Пауза: ', copied: 'Скопировано', failed: 'Не удалось скопировать', toLight: 'Включить светлую тему', toDark: 'Включить тёмную тему' }
  : { play: 'Play: ', pause: 'Pause: ', copied: 'Copied', failed: 'Copy failed', toLight: 'Switch to light theme', toDark: 'Switch to dark theme' };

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
      play.setAttribute('aria-label', (playing ? MN_TEXT.pause : MN_TEXT.play) + play.getAttribute('data-name'));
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

  // Support questions: a link to a question opens it (on phones the answers start closed).
  var questions = Array.prototype.slice.call(document.querySelectorAll('details.q'));
  if (questions.length) {
    var openLinked = function () {
      var d = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (d && d.tagName === 'DETAILS' && !d.open) { d.open = true; d.scrollIntoView(); }
    };
    openLinked();
    window.addEventListener('hashchange', openLinked);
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
        navigator.clipboard.writeText(text).then(function () { say(MN_TEXT.copied); }, function () { say(MN_TEXT.failed); });
      } else { say(MN_TEXT.failed); }
    });
  });
})();

// The theme button: one click switches to the other theme, dark or light. The page starts on the system's (dark when it
// has none); nothing is stored, so every visit starts there again. The colours fade over 0.25 s: every frame sets the
// theme's variables on <html> between the old and the new values, so the page is painted live (a View Transition
// snapshot looked soft in Safari). The Web Animation `clock` only keeps the time. With Reduce Motion it switches at once.
(function () {
  var button = document.querySelector('.theme-btn');
  if (!button) return;
  var root = document.documentElement;
  var light = window.matchMedia('(prefers-color-scheme: light)');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var metas = Array.prototype.slice.call(document.querySelectorAll('meta[name="theme-color"]'));
  var bars = { dark: '#131311', light: '#f4f2ec' };
  var VARS = ['--bg', '--cell', '--raise', '--frame', '--line', '--phone', '--text', '--muted', '--btn', '--btntext', '--amber', '--amtext'];
  var clock = null;
  var looks = function () { return root.getAttribute('data-theme') || (light.matches ? 'light' : 'dark'); };
  var label = function () { button.setAttribute('aria-label', looks() === 'dark' ? MN_TEXT.toLight : MN_TEXT.toDark); };
  var read = function () {
    var cs = getComputedStyle(root);
    return VARS.map(function (v) {
      var m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(cs.getPropertyValue(v).trim()) ||
              /^rgb\((\d+), *(\d+), *(\d+)\)$/.exec(cs.getPropertyValue(v).trim());
      if (!m) return null;
      return m[0].charAt(0) === '#' ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [+m[1], +m[2], +m[3]];
    });
  };
  var clear = function () {
    VARS.forEach(function (v) { root.style.removeProperty(v); });
    if (!root.getAttribute('style')) root.removeAttribute('style');
    root.classList.remove('theme-fade');
    clock = null;
  };
  var paint = function (from, to, k) {
    VARS.forEach(function (v, i) {
      var c = from[i].map(function (x, j) { return Math.round(x + (to[i][j] - x) * k); });
      root.style.setProperty(v, 'rgb(' + c.join(', ') + ')');
    });
  };

  button.addEventListener('click', function () {
    var next = looks() === 'dark' ? 'light' : 'dark';
    var from = read();
    if (clock) clock.cancel();
    clear();
    root.setAttribute('data-theme', next);
    metas.forEach(function (m) { m.setAttribute('content', bars[next]); });
    label();
    var to = read();
    if (still.matches || !root.animate || from.concat(to).indexOf(null) !== -1) return;
    root.classList.add('theme-fade');
    paint(from, to, 0);
    var mine = clock = root.animate([{ '--theme-clock': '0' }, { '--theme-clock': '1' }], { duration: 250, easing: 'ease' });
    var tick = function () {
      if (clock !== mine) return;
      var k = mine.effect.getComputedTiming().progress;
      if (mine.playState === 'finished' || k === null) { clear(); return; }
      paint(from, to, k);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  if (light.addEventListener) light.addEventListener('change', label);
  label();
})();

// Phones: the hero's App Store button docks at the bottom of the screen once it has scrolled away, and leaves again
// where the page's other App Store buttons, the card of the other app or the footer come into view. The dock is a copy
// of the hero's link, so its words and language follow the page; it is inert while hidden.
(function () {
  var hero = document.querySelector('.hero .btn.p');
  if (!hero || !('IntersectionObserver' in window)) return;
  var dock = document.createElement('div');
  dock.className = 'dock';
  dock.setAttribute('inert', '');
  dock.appendChild(hero.cloneNode(true));
  document.body.appendChild(dock);
  var heroGone = false, ends = [];
  var update = function () {
    var on = heroGone && ends.length === 0;
    dock.classList.toggle('on', on);
    if (on) dock.removeAttribute('inert'); else dock.setAttribute('inert', '');
  };
  new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { heroGone = !e.isIntersecting && e.boundingClientRect.top < 0; });
    update();
  }).observe(hero);
  var watch = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var i = ends.indexOf(e.target);
      if (e.isIntersecting && i < 0) ends.push(e.target);
      if (!e.isIntersecting && i >= 0) ends.splice(i, 1);
    });
    update();
  });
  [].slice.call(document.querySelectorAll('main .btn.p, .sibling, footer.site')).forEach(function (el) {
    if (el !== hero) watch.observe(el);
  });
})();
