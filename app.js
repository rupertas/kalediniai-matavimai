'use strict';
const CONFIG = window.APP_CONFIG;
const FIELDS = ['weight', 'height', 'waist'];
const PHOTO_BATCH = 8;
const today = () => new Date().toLocaleDateString('sv'); // yyyy-mm-dd in local time

const state = {
  session: localStorage.getItem('session'), data: null, tab: 'charts', error: null,
  field: localStorage.getItem('field') || 'weight', period: 'all', fromStart: false, selected: null,
  editing: null, photoPerson: null, badgePerson: null,
  codeEmail: '', codeOpen: false, codeSent: false // sign-in with an emailed code
};

// ---------- Small helpers ----------

/** h('div', {class: 'x', onclick: fn}, 'text', node). Text is never parsed as HTML. */
function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v === null || v === undefined) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked') node[k] = v;
    else if (k === 'style') Object.assign(node.style, v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...children.flat().filter(c => c !== null && c !== undefined && c !== false));
  return node;
}
const field = (label, control) => h('label', { class: 'field' }, h('span', {}, label), control);
const card = (title, ...children) => h('section', { class: 'card' }, title && h('h2', {}, title), ...children);
const person = id => state.data.people.find(p => p.id === id);
const color = p => (p.slot < 8 ? `var(--s${p.slot})` : 'var(--s-other)');
const editable = () => state.data.people.filter(p => p.canEdit);
const entriesOf = id => state.data.measurements.filter(m => m.person === id).sort((a, b) => a.date.localeCompare(b.date));
const photosOf = id => state.data.photos.filter(p => p.person === id).sort((a, b) => a.date.localeCompare(b.date));
const isAdmin = () => state.data.me.role === 'admin';

function personSelect(people, value, onchange) {
  return h('select', { onchange: e => onchange?.(e.target.value) },
    people.map(p => h('option', { value: p.id, selected: p.id === value }, p.name)));
}
function segment(label, options, value, onpick) {
  return h('div', { class: 'segment', role: 'group', 'aria-label': label },
    options.map(([v, text]) => h('button', { type: 'button', 'aria-pressed': String(v === value), onclick: () => onpick(v) }, text)));
}
let toastTimer;
function toast(text) {
  const el = document.getElementById('toast');
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 4500);
}
function confetti() {
  for (let i = 0; i < 60; i++) {
    const bit = h('div', { class: 'confetti', 'aria-hidden': 'true', style: {
      left: Math.random() * 100 + 'vw', background: `var(--s${i % 8})`, animationDelay: Math.random() * .6 + 's' } });
    bit.style.setProperty('--dx', (Math.random() * 200 - 100) + 'px');
    document.body.append(bit);
    setTimeout(() => bit.remove(), 3500);
  }
}

// ---------- Server ----------

async function api(action, params = {}) {
  let reply;
  try {
    // Plain text avoids a CORS preflight, which Apps Script cannot answer.
    const res = await fetch(CONFIG.API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, session: state.session, ...params })
    });
    reply = await res.json();
  } catch { throw new Error('network'); }
  if (!reply.ok) throw new Error(reply.error);
  return reply.data;
}
function signOut(error = null) {
  localStorage.removeItem('session');
  Object.assign(state, { session: null, data: null, error, selected: null, editing: null, photoPerson: null, badgePerson: null, tab: 'charts', codeOpen: false, codeSent: false });
  images.clear();
  window.google?.accounts.id.disableAutoSelect();
  render();
}
function report(err) {
  if (err.message === 'auth') return signOut('auth');
  const key = 'e_' + err.message;
  if (!TEXTS.lt[key]) console.error(err);
  toast(t(TEXTS.lt[key] ? key : 'e_server'));
}
/** Runs a change with the pressed button disabled, then celebrates anything newly earned. */
async function change(button, action, params, message = t('saved')) {
  const label = button.textContent;
  button.disabled = true;
  button.textContent = t('saving');
  const before = trophies();
  try {
    state.data = await api(action, params);
  } catch (err) {
    button.disabled = false;
    button.textContent = label;
    report(err);
    return false;
  }
  const won = [...trophies()].filter(x => !before.has(x));
  if (won.length) {
    confetti();
    const badge = BADGES.find(b => won[0].endsWith(':' + b.id));
    message = badge ? `${badge.icon} ${t('newBadge')}: ${t('b_' + badge.id)}` : `🎉 ${won[0].split(':')[1]}`;
  }
  toast(message);
  return true;
}

const images = new Map(); // "id" or "id:full" -> data URL
async function loadImages(ids, full = false) {
  const key = id => (full ? id + ':full' : id);
  const missing = [...new Set(ids)].filter(id => !images.has(key(id)));
  const size = full ? 2 : PHOTO_BATCH;
  for (let i = 0; i < missing.length; i += size) {
    const got = await api('getPhotos', { ids: missing.slice(i, i + size), full });
    for (const [id, data] of Object.entries(got)) images.set(key(id), 'data:image/jpeg;base64,' + data);
  }
  return ids.map(id => images.get(key(id)));
}

// ---------- Sign-in ----------

async function enter(idToken) {
  state.error = null;
  render(true);
  try { signedIn(await api('login', { idToken })); } catch (err) { state.error = err.message; }
  render();
}
function signedIn({ session, overview }) {
  localStorage.setItem('session', session);
  Object.assign(state, { session, data: overview, error: null, codeOpen: false, codeSent: false });
}
/** For people without a Google account: ask for an email address, then for the code sent to it. */
function codeForm(error) {
  const showError = err => { error.textContent = t(TEXTS.lt['e_' + err.message] ? 'e_' + err.message : 'e_server'); };
  const run = work => async e => {
    e.preventDefault();
    const buttons = [...form.querySelectorAll('button')];
    buttons.forEach(b => { b.disabled = true; });
    error.textContent = '';
    try { await work(); } catch (err) { showError(err); } finally { buttons.forEach(b => { b.disabled = false; }); }
  };
  const again = (problem = null) => { state.error = problem; render(); document.querySelector('.code input')?.focus(); };
  let form;
  if (!state.codeOpen) return h('button', { type: 'button', onclick: () => { state.codeOpen = true; again(); } }, t('getCode'));
  if (!state.codeSent) {
    const email = h('input', { type: 'email', autocomplete: 'email', required: true, maxlength: 120, value: state.codeEmail });
    form = h('form', { class: 'code', onsubmit: run(async () => {
      state.codeEmail = email.value.trim();
      let problem = null;
      try { await api('requestCode', { email: state.codeEmail, lang }); } catch (err) {
        if (err.message !== 'code_wait') throw err;
        problem = err.message; // the code sent a moment ago still works
      }
      state.codeSent = true;
      again(problem);
    }) }, field(t('codeEmail'), email), h('button', {}, t('sendCode')));
    return h('div', {}, form, h('p', { class: 'hint' }, t('codeAdmins')));
  }
  const code = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code', required: true, maxlength: 7, pattern: '\\s*\\d{3}\\s?\\d{3}\\s*', title: t('codeTitle') });
  form = h('form', { class: 'code', onsubmit: run(async () => {
    signedIn(await api('verifyCode', { email: state.codeEmail, code: code.value }));
    render();
  }) }, h('p', {}, t('codeSent', { email: state.codeEmail })), field(t('codeTitle'), code), h('button', { class: 'primary' }, t('signIn')),
    h('button', { type: 'button', onclick: () => { state.codeSent = false; again(); } }, t('otherEmail')));
  return form;
}
let gsi;
function loadGoogle() {
  gsi ??= new Promise((resolve, reject) => {
    const script = h('script', { src: 'https://accounts.google.com/gsi/client', onload: resolve, onerror: () => { gsi = null; reject(new Error('network')); } });
    document.head.append(script);
  });
  return gsi;
}
function loginView() {
  const holder = h('div', { class: 'google' });
  const error = h('p', { class: 'error', role: 'alert' }, state.error ? t(TEXTS.lt['e_' + state.error] ? 'e_' + state.error : 'e_server') : '');
  if (CONFIG.DEV_USERS) {
    holder.append(h('div', { class: 'row' }, CONFIG.DEV_USERS.map(u => h('button', { onclick: () => enter(u.token) }, u.name))));
  } else if (!CONFIG.API_URL || !CONFIG.CLIENT_ID) {
    error.textContent = t('e_not_configured');
  } else if (!state.codeSent) {
    loadGoogle().then(() => {
      if (!holder.isConnected) return;
      google.accounts.id.initialize({ client_id: CONFIG.CLIENT_ID, callback: r => enter(r.credential) });
      google.accounts.id.renderButton(holder, { theme: 'outline', size: 'large', shape: 'pill', locale: lang, width: Math.min(400, holder.clientWidth) });
    }).catch(() => { error.textContent = t('e_network'); });
  }
  return loginPage(h('h1', {}, 'Kalėdiniai matavimai'), h('p', { class: 'countdown' }, countdown()),
    !state.codeSent && [holder, h('div', { class: 'or' }, t('or'))], codeForm(error), error,
    !state.codeOpen && h('p', { class: 'hint' }, t('signInHint')),
    h('div', { class: 'foot' }, languagePicker(), h('a', { class: 'hint', href: 'privacy.html' }, t('privacy'))));
}
let scene = null;
/** The panel in front of the Christmas scene. The same scene is reused, so it does not restart on every change. */
function loginPage(...children) {
  try { scene ??= createLoginScene(); requestAnimationFrame(() => scene?.start()); } catch (err) { console.warn(err); } // signing in works without it
  return h('div', { class: 'login' }, scene?.canvas, h('main', { class: 'panel' }, ...children));
}
function countdown() {
  const now = new Date(), day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const eve = year => Date.UTC(year, 11, 24);
  const days = ((day > eve(now.getFullYear()) ? eve(now.getFullYear() + 1) : eve(now.getFullYear())) - day) / 86400000;
  return days === 0 ? t('eveToday') : days === 1 ? t('eveTomorrow') : t('eveIn', { n: days });
}
function languagePicker() {
  return segment(t('language'), [['lt', 'Lietuvių'], ['en', 'English']], lang, v => {
    lang = v;
    localStorage.setItem('lang', v);
    render();
  });
}

// ---------- Graphs ----------

function chartSeries(ids, { fieldName, period = 'all', fromStart = false }) {
  const days = { m3: 92, y1: 366 }[period];
  const since = days ? new Date(Date.now() - days * DAY).toISOString().slice(0, 10) : '';
  return ids.map(person).filter(Boolean).map(p => {
    const all = entriesOf(p.id).filter(m => m[fieldName] !== null);
    const base = fromStart && all.length ? all[0][fieldName] : 0;
    return { name: p.name, color: color(p), points: all.filter(m => m.date >= since).map(m => ({ date: m.date, value: m[fieldName] - base })) };
  });
}
let redrawCharts = [];
function chartBox(draw) {
  const box = h('div', { class: 'chart-box' });
  redrawCharts.push(() => draw(box));
  return box;
}
function chartsView() {
  const people = state.data.people.filter(p => entriesOf(p.id).length);
  state.selected ??= new Set(entriesOf(state.data.me.id).length ? [state.data.me.id] : people.map(p => p.id));
  const visible = people.filter(p => state.selected.has(p.id));
  const set = (key, value) => { state[key] = value; if (key === 'field') localStorage.setItem('field', value); render(); };

  const box = chartBox(el => {
    const series = chartSeries(visible.map(p => p.id), { fieldName: state.field, period: state.period, fromStart: state.fromStart });
    if (!drawChart(el, series, { unit: t(state.field + 'Unit'), signed: state.fromStart })) el.append(h('p', { class: 'hint' }, t('noData')));
  });
  const rows = visible.flatMap(p => entriesOf(p.id)).sort((a, b) => b.date.localeCompare(a.date));
  const cell = v => h('td', {}, v === null ? '–' : fmt(v, 2));

  return [
    h('div', { class: 'row' },
      segment(t('period'), ['m3', 'y1', 'all'].map(p => [p, t(p)]), state.period, v => set('period', v)),
      segment(t('measure'), FIELDS.map(f => [f, t(f)]), state.field, v => set('field', v)),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: state.fromStart, onchange: e => set('fromStart', e.target.checked) }), t('fromStart'))),
    people.length > 0 && h('div', { class: 'row', role: 'group', 'aria-label': t('people') }, people.map(p =>
      h('button', { class: 'chip', 'aria-pressed': String(state.selected.has(p.id)), onclick: () => {
        state.selected.has(p.id) ? state.selected.delete(p.id) : state.selected.add(p.id);
        render();
      } }, h('i', { style: { background: color(p) } }), p.name))),
    card(`${t(state.field)}, ${t(state.field + 'Unit')}${state.fromStart ? ' · ' + t('fromStart') : ''}`, box),
    rows.length > 0 && card(t('history'), h('div', { class: 'scroll' }, h('table', {},
      h('thead', {}, h('tr', {}, [t('date'), t('person'), ...FIELDS.map(f => `${t(f)}, ${t(f + 'Unit')}`), t('actions')].map(x => h('th', { scope: 'col' }, x)))),
      h('tbody', {}, rows.map(m => h('tr', {}, h('td', {}, m.date), h('td', {}, person(m.person).name), FIELDS.map(f => cell(m[f])),
        h('td', {}, person(m.person).canEdit && m.id && [
          h('button', { onclick: () => { state.editing = m; go('add'); } }, t('edit')),
          h('button', { class: 'danger', onclick: async e => {
            if (confirm(t('confirmDelete')) && await change(e.target, 'deleteMeasurement', { id: m.id }, t('deleted'))) render();
          } }, t('del'))])))))))
  ];
}

// ---------- Add or edit a measurement ----------

function addView() {
  const people = editable(), editing = state.editing;
  if (!people.length) return [card(t('addTitle'), h('p', {}, t('viewerOnly')))];
  let who = editing?.person ?? people.find(p => p.id === state.data.me.id)?.id ?? people[0].id;
  const date = h('input', { type: 'date', required: true, max: today(), value: editing?.date ?? today() });
  const inputs = Object.fromEntries(FIELDS.map(f => [f, h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', value: editing?.[f] != null ? String(editing[f]).replace('.', lang === 'lt' ? ',' : '.') : '' })]));
  const hints = () => FIELDS.forEach(f => {
    const last = entriesOf(who).findLast(m => m[f] !== null);
    inputs[f].placeholder = last ? `${t('last')}: ${fmt(last[f], 2)}` : '';
  });
  hints();

  async function submit(e) {
    e.preventDefault();
    const params = { person: who, date: date.value, id: editing?.id };
    for (const f of FIELDS) {
      const text = inputs[f].value.trim().replace(',', '.');
      params[f] = text === '' ? null : Number(text);
      if (Number.isNaN(params[f])) { inputs[f].focus(); return toast(t('e_bad_' + f)); }
    }
    const message = params.height
      ? t('penguins', { name: person(who).name, n: fmt(params.height / 115) }) : t('saved');
    if (await change(e.submitter, 'saveMeasurement', params, message)) {
      (state.selected ??= new Set([state.data.me.id])).add(who);
      state.editing = null;
      go('charts');
    }
  }
  return [h('form', { class: 'card', onsubmit: submit },
    h('h2', {}, editing ? t('editTitle') : t('addTitle')),
    h('div', { class: 'fields' },
      editing ? h('p', {}, person(who).name) : people.length > 1 && field(t('person'), personSelect(people, who, v => { who = v; hints(); })),
      field(t('date'), date)),
    h('div', { class: 'fields' }, FIELDS.map(f => field(`${t(f)}, ${t(f + 'Unit')}`, inputs[f]))),
    h('p', { class: 'hint' }, t('addHint')),
    h('div', { class: 'row' }, h('button', { class: 'primary' }, t('save')),
      editing && h('button', { type: 'button', onclick: () => { state.editing = null; go('charts'); } }, t('cancel'))))];
}

// ---------- Photos ----------

/** Re-encodes the picture as a smaller JPEG, which also removes location data. */
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return [[1280, .82], [320, .75]].map(([max, quality]) => {
      const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = h('canvas', {});
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const g = canvas.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', quality).split(',')[1];
    });
  } catch { throw new Error('bad_photo'); } finally { URL.revokeObjectURL(url); }
}
function photoGrid(photos) {
  const thumbs = photos.map(p => h('img', { alt: '' }));
  loadImages(photos.map(p => p.id)).then(urls => urls.forEach((u, i) => { if (u) thumbs[i].src = u; })).catch(report);
  return h('div', { class: 'gallery' }, photos.map((p, i) =>
    h('button', { 'aria-label': `${t('open')}: ${p.name}, ${fmtDate(p.date)} ${p.caption}`, onclick: () => openPhoto(p) },
      thumbs[i], h('span', {}, p.shared && p.caption ? p.caption : fmtDate(p.date)))).reverse());
}
/** The same for everyone, whoever is chosen in the list of people. */
function albumCard() {
  const photos = state.data.photos.filter(p => p.shared).sort((a, b) => a.date.localeCompare(b.date));
  return card('🎄 ' + t('album'), photos.length ? photoGrid(photos) : h('p', { class: 'hint' }, t('albumEmpty')));
}
function photoForm(who) {
  const file = h('input', { type: 'file', accept: 'image/*', required: true });
  const date = h('input', { type: 'date', required: true, max: today(), value: today() });
  const caption = h('input', { type: 'text', maxlength: 120 });
  const shared = h('input', { type: 'checkbox' });
  return h('form', { class: 'card', onsubmit: async e => {
    e.preventDefault();
    const button = e.submitter;
    button.disabled = true;
    try {
      const [image, thumb] = await shrink(file.files[0]);
      if (await change(button, 'addPhoto', { person: who, date: date.value, caption: caption.value, shared: shared.checked, image, thumb })) render();
    } catch (err) { button.disabled = false; report(err); }
  } }, h('h2', {}, t('addPhoto')),
    h('div', { class: 'fields' }, field(t('chooseFile'), file), field(t('date'), date), field(t('caption'), caption)),
    h('label', { class: 'check' }, shared, t('toAlbum')),
    h('div', { class: 'row' }, h('button', { class: 'primary' }, t('save'))));
}
function photosView() {
  // Album photos are left out of a person's own gallery, comparison and time-lapse.
  const own = id => photosOf(id).filter(p => !p.shared);
  const people = state.data.people.filter(p => p.canEdit || own(p.id).length);
  if (!people.length) return [albumCard()];
  if (!people.some(p => p.id === state.photoPerson)) state.photoPerson = (people.find(p => p.id === state.data.me.id) ?? people[0]).id;
  const who = state.photoPerson, photos = own(who);
  return [
    albumCard(),
    people.length > 1 && field(t('person'), personSelect(people, who, v => { state.photoPerson = v; render(); })),
    photos.length > 1 && compareCard(photos),
    photos.length > 1 && timelapseCard(photos),
    card(t('allPhotos'), photos.length ? photoGrid(photos) : h('p', { class: 'hint' }, t('noPhotos'))),
    person(who).canEdit && photoForm(who)
  ];
}
async function openPhoto(photo) {
  const img = h('img', { alt: photo.caption || fmtDate(photo.date), src: images.get(photo.id) });
  const dialog = h('dialog', { onclose: () => dialog.remove() }, img,
    h('p', {}, `${photo.name}, ${fmtDate(photo.date)}${photo.caption ? ' – ' + photo.caption : ''}`),
    h('div', { class: 'row', style: { marginTop: '12px' } }, h('button', { onclick: () => dialog.close() }, t('close')),
      (photo.shared ? photo.canEdit : photo.canShare) && h('button', { onclick: async e => {
        if (await change(e.target, 'setPhotoShared', { id: photo.id, shared: !photo.shared })) { dialog.close(); render(); }
      } }, t(photo.shared ? 'fromAlbum' : 'toAlbumButton')),
      photo.canEdit && h('button', { class: 'danger', onclick: async e => {
        if (confirm(t('confirmDeletePhoto')) && await change(e.target, 'deletePhoto', { id: photo.id }, t('deleted'))) { dialog.close(); render(); }
      } }, t('del'))));
  document.body.append(dialog);
  dialog.showModal();
  try { const [url] = await loadImages([photo.id], true); if (url) img.src = url; } catch (err) { dialog.close(); report(err); }
}
function compareCard(photos) {
  let a = photos[0], b = photos.at(-1);
  const left = h('img', { alt: '' }), right = h('img', { alt: '' });
  const tagA = h('span', { class: 'tag', style: { left: '8px' } }), tagB = h('span', { class: 'tag', style: { right: '8px' } });
  const divider = h('div', { class: 'divider' });
  const range = h('input', { type: 'range', min: 0, max: 100, 'aria-label': t('slider'), oninput: place });
  function place() {
    left.style.clipPath = `inset(0 ${100 - range.value}% 0 0)`;
    divider.style.left = range.value + '%';
  }
  function load() {
    const pair = [a, b];
    [[left, a, tagA], [right, b, tagB]].forEach(([img, p, tag]) => { img.src = images.get(p.id + ':full') ?? images.get(p.id) ?? ''; tag.textContent = fmtDate(p.date); });
    loadImages(pair.map(p => p.id), true).then(([u, v]) => { if (pair[0] === a && pair[1] === b) { left.src = u; right.src = v; } }).catch(report);
  }
  const pick = (value, onpick) => h('select', { onchange: e => { onpick(photos[e.target.value]); load(); } },
    photos.map((p, i) => h('option', { value: i, selected: p === value }, fmtDate(p.date) + (p.caption ? ' – ' + p.caption : ''))));
  place();
  load();
  return card(t('compare'), h('div', { class: 'fields' }, field(t('before'), pick(a, p => { a = p; })), field(t('after'), pick(b, p => { b = p; }))),
    h('div', { class: 'stage' }, right, left, divider, tagA, tagB), range);
}
function timelapseCard(photos) {
  const who = photos[0].person;
  let index = 0, timer = null;
  const img = h('img', { alt: '' }), tag = h('span', { class: 'tag', style: { left: '8px' } });
  const range = h('input', { type: 'range', min: 0, max: photos.length - 1, value: 0, 'aria-label': t('frame'), oninput: () => { stop(); show(+range.value); } });
  const chart = chartBox(draw);
  const button = h('button', { onclick: async () => {
    if (timer) return stop();
    button.disabled = true;
    try { await loadImages(photos.map(p => p.id), true); } catch (err) { return report(err); } finally { button.disabled = false; }
    if (!button.isConnected) return;
    button.textContent = '⏸ ' + t('pause');
    if (index === photos.length - 1) show(0);
    timer = setInterval(() => {
      if (!button.isConnected) return clearInterval(timer);
      show(index + 1);
      if (index === photos.length - 1) stop();
    }, 1000);
  } }, '▶ ' + t('play'));
  function stop() { clearInterval(timer); timer = null; button.textContent = '▶ ' + t('play'); }
  function draw(el) {
    const series = chartSeries([who], { fieldName: state.field });
    const points = series[0].points;
    if (!points.length) return el.replaceChildren();
    // Keep the marker inside the graph when a photo is older or newer than the measurements.
    const date = photos[index].date < points[0].date ? points[0].date : photos[index].date > points.at(-1).date ? points.at(-1).date : photos[index].date;
    drawChart(el, series, { unit: t(state.field + 'Unit'), height: 170, marker: date });
  }
  function show(i) {
    index = i;
    range.value = i;
    const p = photos[i], src = images.get(p.id + ':full') ?? images.get(p.id);
    if (src) img.src = src;
    else loadImages([p.id]).then(([u]) => { if (index === i && u) img.src = u; }).catch(report);
    tag.textContent = fmtDate(p.date);
    if (chart.isConnected) draw(chart);
  }
  show(0);
  return card(t('timelapse'), h('div', { class: 'stage' }, img, tag), h('div', { class: 'row' }, button), range,
    h('p', { class: 'hint' }, `${t(state.field)}, ${t(state.field + 'Unit')}`), chart);
}

// ---------- Team, streaks and badges. Rewards are for regularity, never for losing weight. ----------

const STOPS = [['Vilnius', 0], ['Trakai', 30], ['Kaunas', 105], ['Kryžkalnis', 215], ['Klaipėda', 310], ['Juodkrantė', 330], ['Nida', 360]];
const weekOf = iso => Math.floor((dayNumber(iso) + 3) / 7); // same formula as the server

function streak(entries) {
  const weeks = [...new Set(entries.map(m => weekOf(m.date)))].sort((a, b) => a - b);
  let run = 0, best = 0, previous = null;
  for (const w of weeks) { run = w - 1 === previous ? run + 1 : 1; best = Math.max(best, run); previous = w; }
  // This week still counts as open, so a streak ends only after a whole missed week.
  return { now: previous !== null && previous >= weekOf(today()) - 1 ? run : 0, best };
}
const BADGES = [
  { id: 'first', icon: '👣', test: e => e.length >= 1 },
  { id: 'full', icon: '🧩', test: e => e.some(m => FIELDS.every(f => m[f] !== null)) },
  { id: 'ten', icon: '🔟', test: e => e.length >= 10 },
  { id: 'fifty', icon: '📚', test: e => e.length >= 50 },
  { id: 's4', icon: '🔥', test: e => streak(e).best >= 4 },
  { id: 's12', icon: '🏆', test: e => streak(e).best >= 12 },
  { id: 'photo', icon: '📸', test: (e, p) => p.length >= 1 },
  { id: 'photo10', icon: '🎞️', test: (e, p) => p.length >= 10 },
  { id: 'year', icon: '🎂', test: e => e.length > 1 && dayNumber(e.at(-1).date) - dayNumber(e[0].date) >= 365 }
];
const earned = id => { const e = entriesOf(id), p = photosOf(id); return BADGES.filter(b => b.test(e, p)); };
function journey() {
  const { checkins, km } = state.data.team, total = checkins * km, length = STOPS.at(-1)[1];
  const lap = total > 0 && total % length === 0 ? total / length - 1 : Math.floor(total / length); // stay in Nida until the next trip starts
  return { total, lap, at: total - lap * length, length };
}
/** Everything that deserves confetti, as strings that can be compared before and after a change. */
function trophies() {
  const { lap, at } = journey();
  return new Set([...editable().flatMap(p => earned(p.id).map(b => `${p.id}:${b.id}`)),
    ...STOPS.slice(1).filter(s => s[1] <= at).map(s => `${lap}:${s[0]}`)]);
}
function teamView() {
  const { total, lap, at, length } = journey();
  const next = STOPS.find(s => s[1] > at);
  const map = svg('svg', { viewBox: '0 0 360 170', class: 'journey', role: 'img', 'aria-label': t('teamDone', { km: fmt(total) }) });
  // Stops are drawn evenly spaced, with west on the left, so that their names fit on a phone.
  const along = km => {
    const i = Math.max(1, STOPS.findIndex(s => s[1] >= km)), [from, to] = [STOPS[i - 1][1], STOPS[i][1]];
    return (i - 1 + (km - from) / (to - from)) / (STOPS.length - 1);
  };
  const X = km => 328 - along(km) * 296;
  const Y = km => 88 + Math.sin(along(km) * Math.PI * 3) * 22;
  const road = (from, to) => { let d = ''; for (let i = 0; i <= 80; i++) { const km = from + (to - from) * i / 80; d += `${i ? 'L' : 'M'}${X(km).toFixed(1)} ${Y(km).toFixed(1)}`; } return d; };
  map.append(svg('path', { d: road(0, length), class: 'road' }));
  if (at > 0) map.append(svg('path', { d: road(0, at), class: 'done' }));
  STOPS.forEach(([name, km], i) => map.append(svg('circle', { cx: X(km), cy: Y(km), r: 7, class: 'stop' + (km <= at ? ' reached' : '') }),
    svg('text', { x: X(km), y: Y(km) + (i % 2 ? 26 : -32) }, name)));
  map.append(svg('text', { x: X(at), y: Y(at) - 7, class: 'car' }, '🚗'));

  const people = state.data.people.filter(p => entriesOf(p.id).length || p.id === state.data.me.id);
  if (!people.some(p => p.id === state.badgePerson)) state.badgePerson = (people.find(p => p.id === state.data.me.id) ?? people[0]).id;
  const has = new Set(earned(state.badgePerson).map(b => b.id));
  return [
    card(t('teamTitle'), map,
      h('p', {}, h('b', {}, t('teamDone', { km: fmt(total) })), next ? ` · ${t('teamNext', { stop: next[0], km: fmt(next[1] - at) })}` : ' · 🏖️', lap ? ` · ${t('teamLap', { n: lap + 1 })}` : ''),
      h('p', { class: 'hint' }, t('teamHint', { km: fmt(state.data.team.km) }))),
    card(t('streaks'), h('table', {}, h('tbody', {}, people.map(p => {
      const s = streak(entriesOf(p.id));
      return h('tr', {}, h('td', {}, p.name), h('td', {}, h('b', {}, `${s.now ? '🔥 ' : ''}${s.now}`)), h('td', { class: 'hint' }, `${t('best')}: ${s.best}`));
    })))),
    card(t('badges'), people.length > 1 && field(t('person'), personSelect(people, state.badgePerson, v => { state.badgePerson = v; render(); })),
      h('div', { class: 'badges' }, BADGES.map(b => h('div', { class: 'badge' + (has.has(b.id) ? '' : ' locked') },
        h('span', { 'aria-hidden': 'true' }, has.has(b.id) ? b.icon : '🔒'), h('b', {}, t('b_' + b.id)), h('small', { class: 'hint' }, t('b_' + b.id + '_d'))))))
  ];
}

// ---------- Settings ----------

function settingsView() {
  const me = person(state.data.me.id);
  const share = key => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: me[key], onchange: async e => {
    const box = e.target;
    box.disabled = true;
    try { state.data = await api('setSharing', { shareData: me.shareData, sharePhotos: me.sharePhotos, [key]: box.checked }); toast(t('saved')); } catch (err) { report(err); }
    if (state.data) render();
  } }), t(key));
  return [
    card(t('sharing'), h('div', {}, share('shareData'), share('sharePhotos')), h('p', { class: 'hint' }, t('adminSees'))),
    isAdmin() && peopleCard(),
    card(t('language'), h('div', {}, languagePicker())),
    card(null, h('div', { class: 'row between' }, h('span', {}, t('signedInAs', { name: state.data.me.name })), h('button', { onclick: () => signOut() }, t('signOut'))))
  ];
}
function peopleCard() {
  const roleSelect = (value, attrs = {}) => h('select', { 'aria-label': t('role'), ...attrs }, ['member', 'viewer', 'admin'].map(r => h('option', { value: r, selected: r === value }, t(r))));
  const name = h('input', { type: 'text', required: true, maxlength: 40 }), email = h('input', { type: 'text', required: true, maxlength: 120, autocapitalize: 'none' }), role = roleSelect('member');
  return h('section', { class: 'card' }, h('h2', {}, t('manage')),
    state.data.people.map(p => {
      const own = p.id === state.data.me.id;
      const nameInput = h('input', { type: 'text', value: p.name, maxlength: 40, 'aria-label': t('name'), style: { flex: '1 1 130px', width: 'auto' } });
      const roleInput = roleSelect(p.role, { disabled: own, style: { flex: '1 1 160px', width: 'auto' } });
      return h('div', {}, h('div', { class: 'hint' }, p.email), h('div', { class: 'row' }, nameInput, roleInput,
        h('button', { onclick: async e => { if (await change(e.target, 'saveUser', { id: p.id, name: nameInput.value, role: roleInput.value })) render(); } }, t('save')),
        !own && h('button', { class: 'danger', onclick: async e => {
          if (confirm(t('confirmRemove', { name: p.name })) && await change(e.target, 'removeUser', { id: p.id })) render();
        } }, t('remove'))));
    }),
    h('form', { class: 'card', onsubmit: async e => {
      e.preventDefault();
      if (await change(e.submitter, 'saveUser', { name: name.value, email: email.value, role: role.value })) render();
    } }, h('h2', {}, t('addPerson')), h('div', { class: 'fields' }, field(t('name'), name), field(t('email'), email), field(t('role'), role)),
      h('p', { class: 'hint' }, t('emailHint')), h('div', {}, h('button', { class: 'primary' }, t('addPerson')))));
}

// ---------- Page ----------

const VIEWS = {
  charts: ['📈', 'tabCharts', chartsView], add: ['➕', 'tabAdd', addView], photos: ['📷', 'tabPhotos', photosView],
  team: ['🚗', 'tabTeam', teamView], settings: ['⚙️', 'tabSettings', settingsView]
};
function go(tab) {
  if (tab !== 'add') state.editing = null;
  state.tab = tab;
  render();
  scrollTo(0, 0);
}
function render(loading = false) {
  const app = document.getElementById('app');
  document.documentElement.lang = lang;
  redrawCharts = [];
  if (loading) {
    const status = h('p', { role: 'status' }, t('loading'));
    return app.replaceChildren(scene ? loginPage(h('h1', {}, 'Kalėdiniai matavimai'), status) : h('div', { class: 'center' }, status));
  }
  if (!state.session) return app.replaceChildren(loginView());
  scene?.stop();
  scene = null;
  if (!state.data) return app.replaceChildren(h('div', { class: 'center' }, h('p', { class: 'error', role: 'alert' }, t('e_' + state.error)), h('button', { onclick: start }, t('retry'))));
  app.replaceChildren(
    h('main', {}, h('h1', {}, t(VIEWS[state.tab][1])), VIEWS[state.tab][2]().filter(Boolean)),
    h('nav', {}, Object.entries(VIEWS).map(([id, [icon, label]]) =>
      h('button', { 'aria-current': id === state.tab ? 'page' : null, onclick: () => go(id) }, h('span', { 'aria-hidden': 'true' }, icon), t(label)))));
  redrawCharts.forEach(draw => draw());
}
async function start() {
  if (!state.session) return render();
  render(true);
  try { state.data = await api('overview'); } catch (err) {
    if (err.message === 'auth') return signOut('auth');
    state.error = TEXTS.lt['e_' + err.message] ? err.message : 'server';
  }
  render();
}
let resizeTimer, lastWidth = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === lastWidth) return; // phones fire this when the keyboard opens
  lastWidth = innerWidth;
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => redrawCharts.forEach(draw => draw()), 120);
});
start();
