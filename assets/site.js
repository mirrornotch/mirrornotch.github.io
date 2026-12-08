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
