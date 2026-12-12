// Data-driven slide decks. Renders however many slides a project lists in projects.js.
(function () {
  const F = window.FOLIO, T = F.tokens, C = T.color, S = window.Stitch;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const paras = b => (Array.isArray(b) ? b : (b ? [b] : [])).map(p => '<p>' + esc(p) + '</p>').join('');
  const btnText = (str, cell) => S.textSvg(str, cell || 2.6, 'currentColor', str);

  const stitchedTitle = t => t ? '<h2 class="slide-title">' + S.textSvg(t, T.type.slideTitleCell, C.mazeOutline, t) + '</h2>' : '';

  // image or stitched placeholder
  function img(src, alt, cls) {
    if (src) return '<figure class="media ' + (cls || '') + '"><img src="' + esc(src) + '" alt="' + esc(alt || '') + '" loading="lazy"></figure>';
    return '<figure class="media ph ' + (cls || '') + '" role="img" aria-label="' + esc(alt || 'Image placeholder') + '">' + S.textSvg('IMAGE', 3, C.target, 'Image placeholder') + '</figure>';
  }

  // reusable layouts: add a new one here and use its name as `layout` in projects.js
  const LAYOUTS = {
    title: s => '<div class="lay lay-title">' + stitchedTitle(s.title) + (s.body ? '<div class="body">' + paras(s.body) + '</div>' : '') + '</div>',
    hero:  s => '<div class="lay lay-hero">' + img(s.image, s.alt, 'hero') + '<div class="copy">' + stitchedTitle(s.title) + '<div class="body">' + paras(s.body) + '</div>' + (s.caption ? '<p class="caption">' + esc(s.caption) + '</p>' : '') + '</div></div>',
    text:  s => '<div class="lay lay-text">' + stitchedTitle(s.title) + '<div class="body">' + paras(s.body) + '</div></div>',
    shot:  s => '<div class="lay lay-shot"><img src="' + esc(s.image) + '" alt="' + esc(s.alt || s.title || '') + '"></div>',
    full:  s => '<div class="lay lay-full">' + img(s.image, s.alt, 'full') + (s.caption ? '<p class="caption">' + esc(s.caption) + '</p>' : '') + '</div>',
    grid:  s => {
      const list = (s.images && s.images.length ? s.images : [null, null, null, null]);
      return '<div class="lay lay-grid">' + stitchedTitle(s.title) + '<div class="grid n' + Math.min(list.length, 6) + '">' + list.map((src, i) => img(src, (s.altList || [])[i] || (s.title || 'Image') + ' ' + (i + 1), 'cell')).join('') + '</div>' + (s.caption ? '<p class="caption">' + esc(s.caption) + '</p>' : '') + '</div>';
    },
  };

  let proj = null, idx = 0, onBack = () => {}, el = {}, lastIndex = {}, touchX = 0;

  function slideHtml(s) { return (LAYOUTS[s.layout] || LAYOUTS.text)(s); }

  function render() {
    const slides = proj.slides, n = slides.length, s = slides[idx];
    el.stage.innerHTML = slideHtml(s);
    el.stage.scrollTop = 0;
    if (idx === 0 && (lastIndex[proj.id] || 0) > 0) {
      const b = document.createElement('button');
      b.className = 'stitch-btn resume-btn'; b.type = 'button';
      b.setAttribute('aria-label', F.text.resumeWhereLeftOff + ' (slide ' + (lastIndex[proj.id] + 1) + ')');
      b.innerHTML = btnText(F.text.resumeWhereLeftOff.toUpperCase(), 2.2);
      b.onclick = () => go(lastIndex[proj.id]);
      el.stage.appendChild(b);
    }
    el.counter.textContent = (idx + 1) + ' / ' + n;
    el.counter.setAttribute('aria-label', 'Slide ' + (idx + 1) + ' of ' + n);
    el.bar.style.width = ((idx + 1) / n * 100) + '%';
    el.prev.disabled = idx === 0; el.next.disabled = idx === n - 1;
    el.dots.innerHTML = n <= 24 ? slides.map((_, i) => '<button type="button" class="dot' + (i === idx ? ' on' : '') + '" data-i="' + i + '" aria-label="Go to slide ' + (i + 1) + '"' + (i === idx ? ' aria-current="true"' : '') + '></button>').join('') : '';
    [...el.thumbs.children].forEach((t, i) => { t.classList.toggle('on', i === idx); if (i === idx) t.scrollIntoView({ block: 'nearest', inline: 'center' }); });
    if (idx > 0 || !lastIndex[proj.id]) lastIndex[proj.id] = Math.max(lastIndex[proj.id] || 0, idx);
    try { history.replaceState(null, '', '#/project/' + proj.id + '/' + (idx + 1)); } catch (e) { /* ignore */ }
  }

  function go(i) { if (!proj) return; idx = Math.max(0, Math.min(proj.slides.length - 1, i)); render(); }

  function buildThumbs() {
    el.thumbs.innerHTML = proj.slides.map((s, i) => '<button type="button" class="thumb" data-i="' + i + '" aria-label="Slide ' + (i + 1) + ': ' + esc(s.title || s.layout) + '"><span class="tn">' + (i + 1) + '</span><span class="tt">' + esc((s.title || s.layout || '').slice(0, 22)) + '</span></button>').join('');
    el.thumbs.hidden = proj.slides.length <= 8;
    el.menu.setAttribute('aria-expanded', String(!el.thumbs.hidden));
    el.menu.hidden = proj.slides.length < 2;
  }

  function onKey(e) {
    if (!proj || el.root.hidden) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(idx + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(idx - 1); }
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(proj.slides.length - 1);
    else if (e.key === 'Escape') onBack();
  }

  window.Slides = {
    init(backCb) {
      onBack = backCb;
      el = { root: document.getElementById('screen-deck'), stage: document.getElementById('slide-stage'), counter: document.getElementById('counter'), bar: document.getElementById('bar'),
        prev: document.getElementById('prev'), next: document.getElementById('next'), dots: document.getElementById('dots'), thumbs: document.getElementById('thumbs'),
        menu: document.getElementById('menu-toggle'), title: document.getElementById('deck-title'), back: document.getElementById('deck-back') };
      el.back.innerHTML = btnText(F.text.backToMaze.toUpperCase(), 2.6); el.back.setAttribute('aria-label', F.text.backToMaze);
      el.prev.innerHTML = btnText('< PREV', 2.4); el.prev.setAttribute('aria-label', 'Previous slide');
      el.next.innerHTML = btnText('NEXT >', 2.4); el.next.setAttribute('aria-label', 'Next slide');
      el.menu.innerHTML = btnText('SLIDES', 2.4); el.menu.setAttribute('aria-label', 'Toggle slide menu');
      el.back.onclick = () => onBack(); el.prev.onclick = () => go(idx - 1); el.next.onclick = () => go(idx + 1);
      el.menu.onclick = () => { el.thumbs.hidden = !el.thumbs.hidden; el.menu.setAttribute('aria-expanded', String(!el.thumbs.hidden)); };
      el.dots.onclick = e => { const b = e.target.closest('[data-i]'); if (b) go(Number(b.dataset.i)); };
      el.thumbs.onclick = e => { const b = e.target.closest('[data-i]'); if (b) go(Number(b.dataset.i)); };
      el.stage.addEventListener('touchstart', e => { touchX = e.changedTouches[0].clientX; }, { passive: true });
      el.stage.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - touchX; if (Math.abs(dx) > 60) go(idx + (dx < 0 ? 1 : -1)); }, { passive: true });
      window.addEventListener('keydown', onKey);
    },
    // Re-entering ALWAYS starts at slide 1 (unless an explicit start index is passed from the URL).
    open(id, start) {
      const p = window.FOLIO_PROJECTS.find(x => x.id === id); if (!p) return false;
      proj = p; el.title.innerHTML = S.textSvg(p.title.toUpperCase(), 2.6, C.mazeOutline, p.title);
      buildThumbs(); idx = Math.max(0, Math.min(p.slides.length - 1, start || 0)); render(); return true;
    },
    current: () => proj && proj.id,
    focusStage: () => el.stage.focus(),
  };
})();
