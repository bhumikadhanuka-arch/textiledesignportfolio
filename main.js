// Wiring: tokens -> CSS variables, screens, routing, legend, session progress.
(function () {
  const F = window.FOLIO, T = F.tokens, C = T.color, S = window.Stitch, P = window.FOLIO_PROJECTS;
  const $ = id => document.getElementById(id);
  const root = document.documentElement;

  // ---- tokens -> CSS variables (names mirror the Figma variables) ----
  Object.entries(C).forEach(([k, v]) => root.style.setProperty('--color-' + k.replace(/[A-Z]/g, m => '-' + m.toLowerCase()), v));
  Object.entries(T.spacing).forEach(([k, v]) => root.style.setProperty('--space-' + k, v + 'px'));
  root.style.setProperty('--font-body', T.type.bodyFont); root.style.setProperty('--font-ui', T.type.uiFont);
  root.style.setProperty('--body-size', T.type.bodySize + 'px'); root.style.setProperty('--caption-size', T.type.captionSize + 'px');
  // fabric weave texture, generated from the palette
  const weave = '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><path d="M0 4H8M4 0V8" stroke="' + C.pathDots + '" stroke-opacity=".35" stroke-width="1"/><path d="M0 0L8 8M8 0L0 8" stroke="' + C.pathDots + '" stroke-opacity=".12" stroke-width=".6"/></svg>';
  root.style.setProperty('--fabric', 'url("data:image/svg+xml,' + encodeURIComponent(weave) + '")');

  // ---- session progress (memory first, localStorage optional) ----
  const KEY = 'folio-man-visited';
  try { JSON.parse(localStorage.getItem(KEY) || '[]').forEach(id => Game.visited.add(id)); } catch (e) { /* works without storage */ }
  const saveVisited = () => { try { localStorage.setItem(KEY, JSON.stringify([...Game.visited])); } catch (e) { /* ignore */ } };

  // ---- Home ----
  $('home-title').innerHTML = S.titleSvg(T.type.titleCell);
  $('home-hint').textContent = F.text.homeHint;
  const mc = T.type.menuCell, menuLines = [F.text.studentName, F.text.email, F.text.phone];
  const arrow = S.textSvg('>', mc, C.character, '', {});
  $('contact').innerHTML = menuLines.map(l => '<li class="menu-row"><span class="cursor">' + arrow + '</span>' + S.textSvg(l, mc, C.mazeOutline, l) + '</li>').join('');
  $('press-start').innerHTML = '<span class="cursor">' + arrow + '</span>' + S.textSvg(F.text.pressStart, mc, C.mazeOutline, F.text.pressStart);
  $('press-start').setAttribute('aria-label', F.text.pressStart);
  $('contact').style.setProperty('--line-gap', T.menu.lineGap * mc + 'px');
  $('skip-link').textContent = F.text.skipLink; $('game-skip').textContent = F.text.skipLink;

  $('hint').innerHTML = S.textSvg(F.text.clickHint, 3, C.target, F.text.clickHint);
  { const hs = $('hint').firstChild; hs.removeAttribute('style'); hs.setAttribute('height', '16'); }

  // ---- Legend + cherry ----
  $('howto-title').textContent = F.text.howToPlayHeading; $('start-game').innerHTML = '<span class="cursor">' + arrow + '</span>' + S.textSvg(F.text.startGame, mc, C.mazeOutline, F.text.startGame); $('start-game').setAttribute('aria-label', F.text.startGame);
  $('help').textContent = F.text.helpText; $('legend-title').textContent = F.text.legendHeading;
  const ring = z => S.svgFromCells(S.cellsFromRows(window.FOLIO_FONT.sprites.target[z], C.target, 0, 0), 5, 5, 5, '', 'class="legend-ring"');
  $('legend').innerHTML = F.zones.map(z => {
    const names = P.filter(p => p.category === z.id).map(p => p.title).join(', ');
    return '<li><span class="ring">' + ring(z.id) + '</span><span><strong>' + z.legend + '</strong><br><small>' + (z.id === 'resume' ? 'Start here' : names) + '</small></span></li>';
  }).join('');
  const cherry = window.FOLIO_FONT.sprites.cherry;
  $('cherry').innerHTML = S.svgFromCells(S.cellsFromRows(cherry, C.target, 0, 0).map(c => (c.y < 3 && c.x > 3 ? Object.assign(c, { color: C.mazeOutline }) : c)), 7, 7, 6, '');

  // ---- Plain project list ----
  function buildList() {
    $('list-title').textContent = F.text.skipHeading;
    $('list-body').innerHTML = F.zones.map(z => {
      const items = P.filter(p => p.category === z.id);
      return '<h3>' + z.legend + '</h3><ul>' + items.map(p => '<li><a href="#/project/' + p.id + '">' + p.title + '</a></li>').join('') + '</ul>';
    }).join('');
    $('list-home').textContent = 'Back to the start screen';
  }
  buildList();

  // ---- Screens / routing ----
  const screens = ['home', 'howto', 'game', 'deck', 'list'].reduce((o, k) => (o[k] = $('screen-' + k), o), {});
  let cameFrom = 'game', openedTarget = null;
  function show(name) {
    Object.entries(screens).forEach(([k, s]) => { s.hidden = k !== name; });
    $('skip-link').hidden = name === 'list';
    if (name !== 'game') Game.stop();
    document.body.dataset.screen = name;
  }
  function goHome() { show('home'); $('press-start').focus({ preventScroll: true }); }
  function goHowto() { show('howto'); $('start-game').focus({ preventScroll: true }); }
  function goGame() { show('game'); Game.show(); Game.start(); $('maze').focus && 0; }
  function goList() { show('list'); }
  function openProject(id, slide, from) {
    if (!Slides.open(id, slide)) return goHome();
    cameFrom = from || cameFrom; show('deck');
    Slides.focusStage();
  }

  function route() {
    const h = location.hash || '#/';
    let m;
    if ((m = h.match(/^#\/project\/([^/]+)(?:\/(\d+))?$/))) {
      if (Slides.current() === m[1] && !screens.deck.hidden) return;   // slide change only
      openProject(m[1], m[2] ? Number(m[2]) - 1 : 0, 'list');
    } else if (h === '#/howto') goHowto();
    else if (h === '#/game') goGame();
    else if (h === '#/list') goList();
    else goHome();
  }

  Game.init($('maze'), targetId => {
    const t = F.targets.find(x => x.id === targetId); openedTarget = targetId;
    Game.visited.add(targetId); saveVisited();
    openProject(t.project, 0, 'game');
  });
  Slides.init(() => {                       // "Back to maze": Folio Man returns to the exact spot he left
    if (openedTarget && cameFrom === 'game') { Game.markVisited(openedTarget); saveVisited(); }
    history.replaceState(null, '', '#/game'); goGame();
  });

  $('press-start').addEventListener('click', () => { history.replaceState(null, '', '#/howto'); goHowto(); });
  $('start-game').addEventListener('click', () => { history.replaceState(null, '', '#/game'); goGame(); });
  window.addEventListener('hashchange', route);
  route();
})();
