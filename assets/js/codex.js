// Doet na wat de app doet: een codex kiezen, zoeken en het scherm aan laten bij een lied.
// Zorgt er ook voor dat de site zonder internet werkt (zie sw.js).
const $ = id => document.getElementById(id);
const ROOT = document.body.dataset.root;
const remember = (key, value) => { try { sessionStorage.setItem(key, value); } catch {} };
const recall = key => { try { return sessionStorage.getItem(key); } catch { return null; } };

// ---------- lijst met liederen ----------
if ($('songs')) {
  const rows = [...document.querySelectorAll('#songs li')].map(row => {
    const link = row.querySelector('a');
    return {row, book: row.dataset.book, path: new URL(link.href).pathname, text: link.textContent.toLowerCase()};
  });
  const books = [...document.querySelectorAll('#menu [data-book]')];
  const menu = $('menu'), input = $('search');
  let book = 'all_codices', loading = null;

  function show() {
    const wanted = input.value.trim().toLowerCase();
    let found = 0;
    for (const {row, book: of, text} of rows) {
      const visible = (book === 'all_codices' || of === book) && text.includes(wanted);
      row.hidden = !visible;
      found += visible;
    }
    $('clear').hidden = !input.value;
    $('nothing').hidden = found > 0;
    remember('book', book);
    remember('search', input.value);
  }

  // Zoeken gaat ook in de tekst van de liederen. Die wordt pas opgehaald als iemand begint te zoeken.
  function loadTexts() {
    loading ??= fetch(`${ROOT}codices.json`).then(answer => answer.json()).then(codices => {
      const texts = new Map(Object.values(codices).flat().map(song => [new URL(song.url).pathname, song.content]));
      const plain = document.createElement('template');
      for (const item of rows) {
        plain.innerHTML = texts.get(`/${item.path.slice(ROOT.length)}`) ?? '';
        item.text += ` ${plain.content.textContent.toLowerCase().replace(/\s+/g, ' ')}`;
      }
      show();
    }).catch(() => { loading = null; });
  }

  function choose(id) {
    book = id;
    for (const button of books) {
      button.toggleAttribute('aria-current', button.dataset.book === id);
      if (button.dataset.book === id) {
        button.setAttribute('aria-current', 'true');
        $('book-title').textContent = button.textContent;
      }
    }
    show();
  }

  $('menu-button').addEventListener('click', () => menu.showModal());
  menu.addEventListener('click', event => { if (event.target === menu) menu.close(); });
  for (const button of books) {
    button.addEventListener('click', () => {
      menu.close();
      if (button.dataset.book === book) return;
      choose(button.dataset.book);
      scrollTo(0, 0);
    });
  }
  input.addEventListener('focus', loadTexts);
  input.addEventListener('input', () => { loadTexts(); show(); scrollTo(0, 0); });
  input.addEventListener('keydown', event => { if (event.key === 'Enter') input.blur(); });
  $('clear').addEventListener('click', () => { input.value = ''; show(); input.focus(); });

  input.value = recall('search') ?? '';
  if (input.value) loadTexts();
  choose(books.some(button => button.dataset.book === recall('book')) ? recall('book') : book);
}

// Terug naar de lijst, op de plaats waar je was
$('back')?.addEventListener('click', event => {
  if (!document.referrer.startsWith(location.origin + ROOT) || history.length < 2) return;
  event.preventDefault();
  history.back();
});

// Bij een lied blijft het scherm aan, zoals in de app
if ($('song') && navigator.wakeLock) {
  const keepOn = () => { if (document.visibilityState === 'visible') navigator.wakeLock.request('screen').catch(() => {}); };
  document.addEventListener('visibilitychange', keepOn);
  keepOn();
}

// ---------- zonder internet ----------
if ('serviceWorker' in navigator) {
  const workers = navigator.serviceWorker;
  // Staat er een nieuwere versie op het toestel dan deze pagina, toon die dan. Een lied dat iemand aan het
  // zingen is of een zoekopdracht blijft staan; dan komt de nieuwe versie bij de volgende pagina.
  const refresh = async () => {
    if (!workers.controller || !$('songs') || $('search').value || $('menu').open) return;
    const version = await fetch(`${ROOT}version`).then(answer => answer.ok ? answer.text() : '').catch(() => '');
    if (!version || version === document.body.dataset.version || recall('refreshed') === version) return;
    remember('refreshed', version);          // hoogstens één keer per versie
    location.reload();
  };
  workers.addEventListener('controllerchange', refresh);
  addEventListener('pageshow', refresh);
  workers.register(`${ROOT}sw.js`).then(registration => {
    // Een app op het beginscherm blijft soms dagen open staan: kijk ook na updates als hij weer in beeld komt
    const check = () => {
      if (document.visibilityState !== 'visible') return;
      registration.update().catch(() => {});
      refresh();
    };
    document.addEventListener('visibilitychange', check);
    addEventListener('online', check);
  }).catch(() => {});
  workers.ready.then(() => { if ($('saved')) $('saved').hidden = false; });
}

// ---------- bezoeken tellen, zonder cookies ----------
// Robots bewegen, tikken of typen niet; zo tellen ze niet als mensen mee.
if (location.hostname === 'arnodeceuninck.github.io') {
  const send = message => fetch('https://status.arnodece.com/visit', {method: 'POST', mode: 'no-cors', credentials: 'omit', keepalive: true,
    body: JSON.stringify({...message, driven: navigator.webdriver})}).catch(() => {});
  const signs = ['pointermove', 'touchstart', 'keydown', 'wheel'];
  const alive = event => {
    if (!event.isTrusted) return;
    signs.forEach(name => removeEventListener(name, alive));
    send({active: true});
  };
  send({page: `/${location.pathname.slice(ROOT.length).replace(/^\/+|\.html$/g, '')}`, from: document.referrer});
  signs.forEach(name => addEventListener(name, alive, {passive: true}));
}
