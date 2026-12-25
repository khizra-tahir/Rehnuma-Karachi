/* Rehnuma Karachi: app logic. Firebase work is in backend.js, words and sample data are in data.js. */
import * as backend from './backend.js?v=8';

const VERSION = '8'; // the same number is in index.html, backend.js and sw.js

const $ = id => document.getElementById(id);

// Turn typed text into safe text before it goes into the page.
const esc = text => String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Show a pair of texts: English on top, Urdu below it (right to left).
const both = ([en, ur]) => `<span class="en">${en}</span><span class="ur" lang="ur" dir="rtl">${ur}</span>`;
const say = (id, pair) => { $(id).innerHTML = pair ? both(pair) : ''; };
const icon = name => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const colors = c => `style="--c:${c.color};--k:${c.ink}"`;
const STATUSES = ['new', 'in_progress', 'completed'];
const STATUS_NAME = { new: ['New', 'نئی'], in_progress: ['In Progress', 'کام جاری ہے'], completed: ['Completed', 'مکمل ہو گیا'] };
const STATUS_TIME = { new: 'createdAt', in_progress: 'progressAt', completed: 'completedAt' };
// The public user gets these messages by themselves when a department changes the status.
const MESSAGES = {
  new: ['Your request was sent to the department.', 'آپ کی درخواست شعبے کو بھیج دی گئی ہے۔'],
  in_progress: ['Work on your problem has started.', 'آپ کے مسئلے پر کام شروع ہو گیا ہے۔'],
  completed: ['Your problem has been solved.', 'آپ کا مسئلہ حل ہو گیا ہے۔']
};

/* ---------- Saving ---------- */
function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem('rehnuma.' + key)) ?? fallback; } catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem('rehnuma.' + key, JSON.stringify(value)); return true; }
  catch { toast(['This browser cannot save. Your data will be lost when you close the app.', 'یہ براؤزر محفوظ نہیں کر سکتا۔ ایپ بند کرنے پر آپ کی معلومات مٹ جائیں گی۔']); return false; }
}

let toastTimer;
function toast(pair) {
  $('toast').innerHTML = `<div>${both(pair)}</div>`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 7000);
}

async function share(text) {
  try {
    if (navigator.share) await navigator.share({ title: 'Rehnuma Karachi', text });
    else { await navigator.clipboard.writeText(text); toast(['Copied. Paste it in WhatsApp or SMS.', 'کاپی ہو گیا۔ اب واٹس ایپ یا ایس ایم ایس میں پیسٹ کریں۔']); }
  } catch (e) {
    if (e.name !== 'AbortError') toast(['Sharing did not work in this browser.', 'اس براؤزر میں شیئر نہیں ہو سکا۔']);
  }
}

// Turn a Firebase problem into easy words.
function reason(e) {
  console.warn('Rehnuma:', e.code || e.message);
  const c = String(e.code || '');
  if (c === 'slow') return ['The internet is slow. Look in My Reports before you try again.', 'انٹرنیٹ سست ہے۔ دوبارہ کوشش سے پہلے میری رپورٹس دیکھیں۔'];
  if (!navigator.onLine || c.includes('network') || c.includes('unavailable')) return ['No internet. Please connect and try again.', 'انٹرنیٹ نہیں ہے۔ کنیکٹ کر کے دوبارہ کوشش کریں۔'];
  if (/invalid-credential|wrong-password|user-not-found/.test(c)) return ['Wrong access code for this department.', 'اس شعبے کا کوڈ غلط ہے۔'];
  if (c.includes('too-many-requests')) return ['Too many tries. Please wait a few minutes.', 'بہت زیادہ کوششیں ہو گئیں۔ چند منٹ انتظار کریں۔'];
  if (c === 'not-linked') return ['This account is not linked to this department yet. See README.md.', 'یہ اکاؤنٹ ابھی اس شعبے سے نہیں جڑا۔ README.md دیکھیں۔'];
  if (/operation-not-allowed|admin-restricted|configuration-not-found|api-key/.test(c)) return ['Firebase setup is not finished. See README.md.', 'فائر بیس کا سیٹ اپ مکمل نہیں۔ README.md دیکھیں۔'];
  if (c.includes('permission-denied')) return ['Not allowed. Check the Firestore rules in README.md.', 'اجازت نہیں ملی۔ README.md میں فائر اسٹور رولز دیکھیں۔'];
  return ['Something went wrong. Please try again.', 'کچھ غلط ہو گیا۔ دوبارہ کوشش کریں۔'];
}
// A problem with the live connection stays on the screen until the connection works again.
const liveErrors = {};
function liveError(side, e) {
  if (e) liveErrors[side] = reason(e); else delete liveErrors[side];
  const [pair] = Object.values(liveErrors);
  $('liveError').hidden = !pair;
  $('liveError').innerHTML = pair ? both(['Live updates stopped. Trying again...', 'لائیو اپڈیٹ رک گئی۔ دوبارہ کوشش ہو رہی ہے...']) + both(pair) : '';
}
// Run some work while its button is switched off, so nothing is sent twice.
async function busy(button, work) {
  button.disabled = true;
  try { return await work(); } finally { button.disabled = false; }
}

/* ---------- Screens ---------- */
const AREA = { start: 'open', login: 'open', desk: 'desk', case: 'desk' }; // every other screen is public
const BACK = { login: 'start', case: 'desk' };
let me = null;       // the public user's name
let myDesk = null;   // the signed-in department's category
let started = false;

function show() {
  const [, name, rest = ''] = location.hash.match(/^#([a-z]+)-?(.*)$/) || [];
  let id = $('screen-' + name) ? name : me ? 'home' : 'start';
  const needsName = !me && (name === 'join' || ($('screen-' + name) && !AREA[name]));
  const area = AREA[id] || 'public';
  if (area === 'public' && !me) id = 'start';
  if (area === 'desk' && !myDesk) id = 'login';
  if (id === 'login' && myDesk) id = 'desk';
  const inPublic = !AREA[id];
  document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== 'screen-' + id; });
  $('bar').hidden = id === 'home' || id === 'start';
  $('back').hash = id === 'desk' ? 'start' : BACK[id] || 'home';
  $('tabs').hidden = !inPublic;
  document.body.classList.toggle('notabs', !inPublic);
  const tab = ['report', 'map', 'mine'].includes(id) ? id : 'home';
  document.querySelectorAll('.tabs a').forEach(a => {
    if (a.hash === '#' + tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);
  if (id === 'report') {
    const [category, index] = rest.split('-');
    if (CATEGORIES[category]) chooseCategory(category, Number(index) || 0);
  }
  if (id === 'mine') { markRead(); drawReports(); }
  if (id === 'map') openMap(rest);
  if (id === 'desk') drawDesk();
  shownCase = id === 'case' ? rest : null;
  if (shownCase) drawCase();
  if (started) $('screen-' + id).querySelector('h1')?.focus({ preventScroll: true });
  started = true;
  if (needsName) openSignIn(); else if ($('signIn').open) $('signIn').close();
  nextPopup();
}
const go = hash => { if (location.hash === hash) show(); else location.hash = hash; };

/* ---------- Lists that never change ---------- */
$('cards').innerHTML = Object.entries(CATEGORIES).map(([key, c], i) =>
  `<a class="card${i === 0 ? ' main' : i === 5 ? ' wide' : ''}" href="#${key}" style="background:${c.color};color:${c.ink}">${icon(c.icon)}<div><b>${c.name[0]}</b><span class="ur" lang="ur" dir="rtl">${c.tagline[1]}</span></div></a>`).join('');

document.querySelectorAll('.feature[data-cat]').forEach(el => {
  const c = CATEGORIES[el.dataset.cat];
  el.style.cssText = `--c:${c.color};--k:${c.ink}`;
  el.innerHTML = `${icon(c.icon)}<div><h1 tabindex="-1">${both(c.name)}</h1><div>${both(c.tagline)}</div></div>`;
});
document.querySelectorAll('[data-quick]').forEach(el => {
  const key = el.dataset.quick;
  el.innerHTML = CATEGORIES[key].problems.map((p, i) => `<a href="#report-${key}-${i}"><div>${both(p)}</div></a>`).join('');
});
const calls = numbers => numbers.map(n => `<a href="tel:${n}"><div>${both(HELPLINES[n])}</div><b>${n}</b></a>`).join('');
document.querySelectorAll('[data-calls]').forEach(el => { el.innerHTML = calls(el.dataset.calls.split(' ')); });

/* ---------- Public sign-in ---------- */
let reports = null;  // null means "still loading"
let stopMine = () => {};

function enterPublic(name) {
  me = name;
  $('reportName').defaultValue = name;
  $('hello').innerHTML = both([`Hello, <bdi>${esc(name)}</bdi>`, `السلام علیکم، <bdi>${esc(name)}</bdi>`]);
  stopMine();
  stopMine = backend.watchMyReports((list, complete) => {
    liveError('public');
    const before = reports || [];
    reports = list;
    if (!$('screen-mine').hidden) { markRead(); drawReports(); }
    if (map && !$('screen-map').hidden) drawPins();
    if (complete) forgetRemoved(before);
    drawDot();
    nextPopup();
  }, e => liveError('public', e));
}
function openSignIn() {
  say('joinError');
  if (!$('signIn').open) $('signIn').showModal();
}
$('joinForm').addEventListener('submit', async e => {
  e.preventDefault();
  const name = $('joinName').value.trim();
  if (!name) { say('joinError', ['Please write your name.', 'اپنا نام لکھیں۔']); $('joinName').focus(); return; }
  if (!backend.ready) { say('joinError', reason({ code: 'api-key' })); return; }
  say('joinError');
  await busy($('joinForm').querySelector('.btn'), async () => {
    try { await backend.joinPublic(name); enterPublic(name); $('signIn').close(); go('#home'); }
    catch (err) { say('joinError', reason(err)); }
  });
});
// Closed without a name: stay on the first screen, so Public can be pressed again.
$('signIn').addEventListener('close', () => { if (!me) history.replaceState(null, '', '#start'); });
$('signIn').addEventListener('click', e => { if (e.target === $('signIn')) $('signIn').close(); });

// The red dot on My Reports: a status changed since this person last looked.
const readKey = r => `${r.code}:${r.status}`;
function drawDot() {
  const read = load('read', []).map(newKey);
  $('dot').hidden = !(reports || []).some(r => r.status !== 'new' && !read.includes(readKey(r)));
}
function markRead() {
  if (reports) save('read', reports.map(readKey));
  drawDot();
}

/* ---------- Popups for the public user ---------- */
// "Work started" and "solved" each open one small popup, once. If the app was closed, it opens the next time.
// The messages also stay in My Reports.
const POPUP_FOR = ['in_progress', 'completed'];
const newKey = key => key.replace(/:resolved$/, ':completed').replace(/:progress$/, ':in_progress'); // names used by older versions
const told = new Set(load('told', []).map(newKey));
let sentCode = null;
function nextPopup() {
  const inDepartment = ['login', 'desk', 'case'].some(id => !$('screen-' + id).hidden);
  if (!started || !me || inDepartment || document.hidden || document.querySelector('dialog[open]')) return;
  if (sentCode) {
    $('popupBody').innerHTML = `<h2>${both(['Report sent', 'رپورٹ بھیج دی گئی'])}</h2><div class="value">${both(['Your tracking code', 'آپ کا ٹریکنگ کوڈ'])}</div><div class="codebox"><b>${esc(sentCode)}</b></div>`;
    popupCode = sentCode;
    sentCode = null;
  } else {
    const [next] = (reports || []).flatMap(r => POPUP_FOR.filter(s => r[STATUS_TIME[s]] && !told.has(`${r.code}:${s}`)).map(s => ({ r, s })))
      .sort((a, b) => a.r[STATUS_TIME[a.s]] - b.r[STATUS_TIME[b.s]]);
    if (!next) return;
    popupCode = next.r.code;
    told.add(`${next.r.code}:${next.s}`);
    save('told', [...told]);
    $('popupBody').innerHTML = `<h2>${both(MESSAGES[next.s])}</h2><div class="codebox"><b>${esc(next.r.code)}</b></div><div class="value">${both(problemPair(next.r))}</div>`;
  }
  $('popup').showModal();
}
document.querySelectorAll('dialog').forEach(d => d.addEventListener('close', nextPopup));
// When reports are deleted (for example by Reset Demo), close their popup and forget which messages were shown.
let popupCode = null;
function forgetRemoved(before) {
  const gone = code => !reports.some(r => r.code === code);
  if ($('popup').open && gone(popupCode) && before.some(r => r.code === popupCode)) $('popup').close();
  if (before.length && !reports.length) $('toast').textContent = '';
  const old = [...told].filter(key => gone(key.split(':')[0]));
  if (old.length) { old.forEach(key => told.delete(key)); save('told', [...told]); }
}
document.addEventListener('visibilitychange', nextPopup);

/* ---------- Report form ---------- */
let gpsSpot = null;

$('chips').innerHTML = Object.entries(CATEGORIES).map(([key, c]) =>
  `<label><input type="radio" name="category" value="${key}"><span ${colors(c)}>${icon(c.icon)}<div>${both(c.name)}</div></span></label>`).join('');
// A drop-down row can only hold one line, so here Urdu follows English on the same line.
$('area').innerHTML = '<option value="">Choose - منتخب کریں</option>'
  + Object.entries(AREAS).map(([name, a]) => `<option value="${name}">${name} - ${a.ur}</option>`).join('')
  + '<option value="other">Other area - کوئی اور علاقہ</option>';

const GPS_HINT = ['Or type the address below.', 'یا نیچے پتہ لکھیں۔'];
say('gpsStatus', GPS_HINT);

function chooseCategory(key, problemIndex = 0) {
  document.querySelector(`[name=category][value=${key}]`).checked = true;
  $('problems').innerHTML = [...CATEGORIES[key].problems, OTHER].map((p, i) =>
    `<label><input type="radio" name="problem" value="${p[0]}"${i === problemIndex ? ' checked' : ''}><span>${both(p)}</span></label>`).join('');
  showOthers();
}
// "Something else" and "Other area" open a box to write in.
function showOthers() {
  $('otherProblemBox').hidden = document.querySelector('[name=problem]:checked').value !== OTHER[0];
  $('otherAreaBox').hidden = $('area').value !== 'other';
}
$('problems').addEventListener('change', showOthers);
$('area').addEventListener('change', showOthers);
chooseCategory('saaf');
$('chips').addEventListener('change', e => chooseCategory(e.target.value));

$('gps').addEventListener('click', () => {
  if (!navigator.geolocation) { say('gpsStatus', ['GPS is not available. Please type the address.', 'جی پی ایس دستیاب نہیں۔ پتہ لکھ دیں۔']); return; }
  say('gpsStatus', ['Finding your location...', 'آپ کی جگہ معلوم کی جا رہی ہے...']);
  $('gps').disabled = true;
  navigator.geolocation.getCurrentPosition(pos => {
    gpsSpot = [+pos.coords.latitude.toFixed(5), +pos.coords.longitude.toFixed(5)];
    const m = Math.round(pos.coords.accuracy);
    say('gpsStatus', [`Location found, within about ${m} metres. Add a landmark if you can.`, `جگہ مل گئی، تقریباً ${m} میٹر کے اندر۔ ہو سکے تو قریب کی مشہور جگہ بھی لکھیں۔`]);
    $('gps').disabled = false;
  }, err => {
    gpsSpot = null;
    say('gpsStatus', err.code === 1
      ? ['Location permission is off. Please type the address below.', 'لوکیشن کی اجازت بند ہے۔ نیچے پتہ لکھ دیں۔']
      : ['Could not find your location. Please type the address below.', 'آپ کی جگہ نہیں ملی۔ نیچے پتہ لکھ دیں۔']);
    $('gps').disabled = false;
  }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
});

async function send(report, errorId, button) {
  if (!navigator.onLine) { say(errorId, reason({})); return null; }
  say(errorId);
  return busy(button, async () => {
    toast(['Sending...', 'بھیجا جا رہا ہے...']);
    try {
      const code = await backend.sendReport({ name: me, details: '', address: '', area: '', at: null, approx: true, demo: false, ...report });
      $('toast').textContent = '';
      sentCode = code;
      return code;
    } catch (e) {
      $('toast').textContent = '';
      say(errorId, reason(e));
      return null;
    }
  });
}

$('reportForm').addEventListener('submit', async e => {
  e.preventDefault();
  const address = $('address').value.trim();
  const name = $('reportName').value.trim();
  const otherArea = $('area').value === 'other';
  const area = otherArea ? $('otherArea').value.trim() : $('area').value;
  const choice = document.querySelector('[name=problem]:checked').value;
  const problem = choice === OTHER[0] ? $('otherProblem').value.trim() : choice;
  const details = $('details').value.trim();
  const missing = !name ? ['reportName', ['Please write your name.', 'اپنا نام لکھیں۔']]
    : !area ? [otherArea ? 'otherArea' : 'area', ['Please choose or write the area name.', 'علاقے کا نام چنیں یا لکھیں۔']]
    : !gpsSpot && !address ? ['address', ['Please use GPS or type the full address.', 'جی پی ایس استعمال کریں یا پورا پتہ لکھیں۔']]
    : !problem ? ['otherProblem', ['Please write the problem title.', 'مسئلے کا عنوان لکھیں۔']] : null;
  if (missing) { say('reportError', missing[1]); $(missing[0]).focus(); return; }
  const code = await send({
    category: document.querySelector('[name=category]:checked').value, name, problem, details, address, area,
    at: gpsSpot || AREAS[area]?.at || null, approx: !gpsSpot
  }, 'reportError', $('sendReport'));
  if (!code) return;
  $('reportForm').reset();
  chooseCategory('saaf');
  gpsSpot = null;
  say('gpsStatus', GPS_HINT);
  go('#mine');
});
$('reportForm').addEventListener('input', () => say('reportError'));

/* ---------- Showing a report ---------- */
const MONTHS_UR = ['جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون', 'جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر'];
const niceDate = t => {
  const d = new Date(t);
  return [d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }), `${d.getDate()} ${MONTHS_UR[d.getMonth()]} ${d.getFullYear()}`];
};
const niceTime = t => {
  const clock = new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const [en, ur] = niceDate(t);
  return [`${en}, ${clock}`, `${ur}، ${clock}`];
};
// Reports keep the English problem text. This finds its Urdu partner.
const listedProblem = r => [...CATEGORIES[r.category].problems, OTHER].find(p => p[0] === r.problem);
const problemPair = r => listedProblem(r) || [`<bdi>${esc(r.problem)}</bdi>`, OTHER[1]];

const typed = text => `<span class="typed" dir="auto">${esc(text)}</span>`;
// Where a report is, as safe HTML. A person's own words are shown once, exactly as typed.
function addressHtml(r) {
  const demo = r.demo && DEMOS.find(d => d.address === r.address);
  if (demo) return both([demo.address, demo.ur]);
  return r.address ? typed(r.address) : both(['GPS location', 'جی پی ایس سے لی گئی جگہ']);
}
const areaHtml = r => (AREAS[r.area] ? both([r.area, AREAS[r.area].ur]) : r.area ? typed(r.area) : '');
const placeHtml = r => addressHtml(r) + areaHtml(r);

const track = r => `<ol class="track" aria-label="Status, صورتحال">${STATUSES.map((s, i) => {
  const now = STATUSES.indexOf(r.status);
  return `<li class="${i <= now ? 'done' : ''}${i === now ? ' now' : ''}"${i === now ? ' aria-current="step"' : ''}>${both(STATUS_NAME[s])}</li>`;
}).join('')}</ol>`;
const demoTag = r => (r.demo ? `<div class="tag">${both(['DEMO', 'ڈیمو'])}</div>` : '');
const codeBox = r => `<div class="codebox"><div>${both(['Tracking code', 'ٹریکنگ کوڈ'])}</div><b>${esc(r.code)}</b></div>`;
const heading = r => {
  const c = CATEGORIES[r.category], date = niceDate(r.createdAt);
  return `<header ${colors(c)}>${icon(c.icon)}<div><h3>${both(problemPair(r))}</h3><div class="sub">${both([`${c.name[0]}, ${date[0]}`, `${c.name[1]}، ${date[1]}`])}</div></div></header>`;
};
const facts = r => `${r.area ? `<h3>${both(['Area', 'علاقہ'])}</h3><div class="value">${areaHtml(r)}</div>` : ''}
  <h3>${both(['Full address', 'پورا پتہ'])}</h3><div class="value">${addressHtml(r)}</div>
  ${r.details ? `<h3>${both(['Details', 'تفصیل'])}</h3><div class="value typed" dir="auto">${esc(r.details)}</div>` : ''}`;
const osmLink = r => `https://www.openstreetmap.org/?mlat=${Number(r.at[0])}&mlon=${Number(r.at[1])}#map=17/${Number(r.at[0])}/${Number(r.at[1])}`;

/* ---------- My Reports ---------- */
const LOADING = ['Loading... This needs internet.', 'کھل رہا ہے... انٹرنیٹ ضروری ہے۔'];
function drawReports() {
  if (!reports) { $('reportList').innerHTML = `<div class="empty">${both(LOADING)}</div>`; return; }
  if (!reports.length) {
    $('reportList').innerHTML = `<div class="empty"><h3>${both(['No reports yet', 'ابھی کوئی رپورٹ نہیں'])}</h3><div>${both(['When you report a problem, you can follow it here.', 'جب آپ مسئلہ بتائیں گے تو وہ یہاں نظر آئے گا۔'])}</div><a class="btn primary" href="#report">${both(['Report a problem', 'مسئلے کی رپورٹ کریں'])}</a></div>`;
    return;
  }
  const open = new Set([...document.querySelectorAll('#reportList details[open]')].map(d => d.closest('.report').dataset.code));
  $('reportList').innerHTML = reports.map(r => {
    const c = CATEGORIES[r.category];
    const reached = STATUSES.slice(0, STATUSES.indexOf(r.status) + 1).reverse();
    return `<article class="report" data-code="${esc(r.code)}">${heading(r)}
      <div class="body">
        ${demoTag(r)}${codeBox(r)}${track(r)}
        <h3>${both(['Messages', 'پیغامات'])}</h3>
        <div class="messages">${reached.map(s => `<div class="message"><div>${both(MESSAGES[s])}</div><div class="when">${both(niceTime(r[STATUS_TIME[s]]))}</div></div>`).join('')}</div>
        ${facts(r)}
        <details${open.has(r.code) ? ' open' : ''}><summary><div>${both(['3 easy steps you can take', 'آپ یہ 3 آسان قدم اٹھائیں'])}</div></summary>
          <ol class="steps">${c.steps.map(s => `<li><div>${both(s)}</div></li>`).join('')}</ol>
          ${r.demo ? `<div class="note">${both(['This is a demo. Please do not call about it.', 'یہ صرف ڈیمو ہے۔ اس کے لیے کال نہ کریں۔'])}</div>` : `<div class="calls">${calls(c.help)}</div>`}
        </details>
        <div class="row">
          ${r.at ? `<a class="btn small plain" href="#map-${esc(r.code)}">${both(['See on map', 'نقشے پر دیکھیں'])}</a>` : ''}
          ${r.demo ? '' : `<button class="btn small plain" data-do="share" type="button">${both(['Share', 'شیئر کریں'])}</button>`}
          ${r.demo || r.status === 'new' ? `<button class="btn small danger" data-do="delete" type="button">${both(['Delete', 'مٹائیں'])}</button>` : ''}
        </div>
      </div></article>`;
  }).join('');
}

// Some buttons ask for a second press, because their action cannot be taken back.
function sure(button) {
  if (button.dataset.sure) return true;
  const old = button.innerHTML;
  button.dataset.sure = '1';
  button.innerHTML = both(['Sure? Press again', 'پکا؟ دوبارہ دبائیں']);
  setTimeout(() => { delete button.dataset.sure; button.innerHTML = old; }, 5000);
  return false;
}

$('reportList').addEventListener('click', async e => {
  const button = e.target.closest('[data-do]');
  if (!button) return;
  const r = reports.find(x => x.code === button.closest('.report').dataset.code);
  if (button.dataset.do === 'share') {
    const p = r.problem === OTHER[0] ? [r.details, r.details] : listedProblem(r) || [r.problem, r.problem];
    const where = [r.address || 'GPS location', r.area].filter(Boolean).join(', ');
    const whereUr = [r.address || 'جی پی ایس سے لی گئی جگہ', AREAS[r.area]?.ur || r.area].filter(Boolean).join('، ');
    const pin = r.at ? `\n\nMap / نقشہ${r.approx ? ' (approximate / تقریباً)' : ''}:\n${osmLink(r)}` : '';
    share(`Problem in Karachi: ${p[0]}\nWhere: ${where}\n\nکراچی میں مسئلہ: ${p[1]}\nجگہ: ${whereUr}${r.details ? `\n\nDetails / تفصیل: ${r.details}` : ''}${pin}`);
  }
  if (button.dataset.do === 'delete' && sure(button)) {
    try { await backend.removeReport(r.code); toast(['Report deleted.', 'رپورٹ مٹا دی گئی۔']); } catch (err) { toast(reason(err)); }
  }
});

/* ---------- Map ---------- */
let map, pins;
let mapOffline = false;
let openPin = null;

function newMap(id, onOffline) {
  const m = L.map(id).setView([24.895, 67.06], 11);
  m.zoomControl.setPosition('bottomleft');
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).on('tileerror', () => onOffline?.(true)).on('tileload', () => onOffline?.(false)).addTo(m);
  return m;
}
const pinFor = r => {
  const c = CATEGORIES[r.category];
  return L.marker(r.at, {
    title: r.code, alt: `${r.demo ? 'Demo: ' : ''}${r.code}`,
    icon: L.divIcon({ className: '', iconSize: [40, 40], iconAnchor: [20, 48], popupAnchor: [0, -46],
      html: `<div class="pin" ${colors(c)}>${icon(c.icon)}${r.demo ? '<i>DEMO <u lang="ur">ڈیمو</u></i>' : ''}</div>` })
  });
};

// Give the map all the space left between the top of the screen and the bottom menu.
function fitMap() {
  if ($('screen-map').hidden) return;
  const used = [$('bar'), document.querySelector('.strip'), $('tabs')].reduce((n, el) => n + el.offsetHeight, 0);
  $('screen-map').style.minHeight = `${window.innerHeight - used}px`;
  map?.invalidateSize();
}
window.addEventListener('resize', fitMap);
document.fonts?.ready.then(fitMap);

function openMap(focusCode) {
  if (!map) {
    map = newMap('leaflet', offline => { if (offline !== mapOffline) { mapOffline = offline; mapSummary(); } });
    pins = L.layerGroup().addTo(map);
  }
  openPin = null;
  drawPins();
  fitMap();
  if (focusCode) showPin(focusCode);
}
// On a small phone, scroll down so the whole pin message is on the screen.
function showPin(code) {
  drawPins(code);
  window.scrollTo(0, document.body.scrollHeight);
}
function mapSummary() {
  const n = (reports || []).filter(r => r.at).length;
  say('mapStatus', mapOffline ? ['The map picture needs internet.', 'نقشے کے لیے انٹرنیٹ چاہیے۔']
    : n ? [`Your pins on the map: ${n}. Press a pin to see more.`, `نقشے پر آپ کے نشان: ${n}۔ مزید دیکھنے کے لیے نشان دبائیں۔`]
    : ['No pins yet. Try a demo problem.', 'ابھی کوئی نشان نہیں۔ ڈیمو مسئلہ دیکھیں۔']);
}
function drawPins(focusCode) {
  const keep = focusCode || openPin;
  pins.clearLayers();
  (reports || []).filter(r => r.at).forEach(r => {
    const marker = pinFor(r).bindPopup(`${demoTag(r)}<b>${both(problemPair(r))}</b><div class="value">${placeHtml(r)}</div><div class="value">${both([`${esc(r.code)}: ${STATUS_NAME[r.status][0]}`, `<bdi>${esc(r.code)}</bdi>: ${STATUS_NAME[r.status][1]}`])}</div>${r.approx && !r.demo ? `<div class="value">${both(['The pin is near, not exact.', 'نشان قریب کی جگہ پر ہے، بالکل صحیح نہیں۔'])}</div>` : ''}<a class="btn small teal" href="#mine">${both(['Open My Reports', 'میری رپورٹس کھولیں'])}</a>`, { minWidth: 210, maxWidth: 250 }).addTo(pins);
    marker.on('popupopen', () => { openPin = r.code; });
    if (r.code === focusCode) map.setView(r.at, 14, { animate: false });
    if (r.code === keep) marker.openPopup();
  });
  $('clearDemo').hidden = !(reports || []).some(r => r.demo);
  mapSummary();
}

// A demo problem is saved in the database and marked DEMO, so the department can practise with it.
let lastDemo = null;
$('demo').addEventListener('click', e => {
  if (!reports) { toast(LOADING); return; }
  const saved = d => reports.find(r => r.demo && r.address === d.address);
  const fresh = DEMOS.filter(d => !saved(d));
  const choices = fresh.length ? fresh : DEMOS.filter(d => d !== lastDemo);
  const pick = choices[Math.floor(Math.random() * choices.length)];
  lastDemo = pick;
  if (saved(pick)) { showPin(saved(pick).code); return; }
  const { ur, ...sample } = pick;
  busy(e.currentTarget, async () => {
    try {
      const code = await backend.sendReport({ name: me, details: '', area: '', approx: true, ...sample, demo: true });
      for (let i = 0; i < 30 && !reports.some(r => r.code === code); i += 1) await new Promise(ok => { setTimeout(ok, 100); });
      if (!$('screen-map').hidden) showPin(code);
    } catch (err) { toast(reason(err)); }
  });
});
$('clearDemo').addEventListener('click', e => busy(e.currentTarget, async () => {
  try {
    openPin = null;
    await Promise.all(reports.filter(r => r.demo).map(r => backend.removeReport(r.code)));
    toast(['Demo problems removed.', 'ڈیمو مسئلے ہٹا دیے گئے۔']);
  } catch (err) { toast(reason(err)); }
}));

/* ---------- Department ---------- */
let complaints = null;
let stopDesk = () => {};
let filter = 'new';
let shownCase = null;
let caseMap, casePin;

$('deptChips').innerHTML = Object.entries(CATEGORIES).map(([key, c], i) =>
  `<label><input type="radio" name="dept" value="${key}"${i ? '' : ' checked'}><span ${colors(c)}>${icon(c.icon)}<div>${both(c.name)}</div></span></label>`).join('');
$('deskFilter').innerHTML = STATUSES.map(key =>
  `<label><input type="radio" name="filter" value="${key}"${key === filter ? ' checked' : ''}><span>${both(STATUS_NAME[key])}</span></label>`).join('');
$('deskFilter').addEventListener('change', e => { filter = e.target.value; drawDesk(); });

function enterDesk(category) {
  myDesk = category;
  complaints = null;
  const c = CATEGORIES[category];
  $('deskHead').style.cssText = `--c:${c.color};--k:${c.ink}`;
  $('deskHead').innerHTML = `${icon(c.icon)}<div><h1 tabindex="-1">${both(c.name)}</h1><div>${both(['Department screen', 'شعبے کی اسکرین'])}</div></div>`;
  stopDesk();
  stopDesk = backend.watchDepartment(category, list => {
    liveError('department');
    const before = complaints;
    complaints = list;
    if (before?.length && !list.length) $('toast').textContent = '';
    const atDesk = !$('screen-desk').hidden || !$('screen-case').hidden;
    if (atDesk && before && list.some(r => !before.some(b => b.code === r.code))) toast(['New complaint received.', 'نئی شکایت آئی ہے۔']);
    if (!$('screen-desk').hidden) drawDesk();
    if (shownCase) {
      // Redraw an open complaint only when it really changed.
      const same = JSON.stringify(before?.find(r => r.code === shownCase)) === JSON.stringify(list.find(r => r.code === shownCase));
      if (!before || !same) drawCase();
    }
  }, e => liveError('department', e));
}

$('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const accessCode = $('accessCode').value;
  if (!accessCode) { say('loginError', ['Please type the access code.', 'کوڈ لکھیں۔']); $('accessCode').focus(); return; }
  if (!backend.ready) { say('loginError', reason({ code: 'api-key' })); return; }
  const category = document.querySelector('[name=dept]:checked').value;
  say('loginError');
  await busy($('loginForm').querySelector('.btn'), async () => {
    try {
      await backend.signInDepartment(category, accessCode);
      enterDesk(category);
      go('#desk');
    } catch (err) { say('loginError', reason(err)); }
    $('accessCode').value = '';
  });
});
async function leaveDesk() {
  stopDesk();
  liveError('department');
  await backend.signOutDepartment();
  myDesk = null;
  complaints = null;
  $('deskList').innerHTML = '';
  $('caseBody').innerHTML = '';
}
$('signOut').addEventListener('click', async () => { await leaveDesk(); go('#start'); });

function drawDesk() {
  if (!complaints) { $('deskList').innerHTML = `<div class="empty">${both(LOADING)}</div>`; return; }
  const list = complaints.filter(r => r.status === filter);
  const info = (pair, html) => (html ? `<div class="info"><div>${both(pair)}</div><div>${html}</div></div>` : '');
  $('deskList').innerHTML = list.map(r => `<a class="ticket ${r.status}" href="#case-${esc(r.code)}">
    <div class="top"><b>${esc(r.code)}</b><div class="badge ${r.status}">${both(STATUS_NAME[r.status])}</div></div>
    ${demoTag(r)}<h3>${both(problemPair(r))}</h3><div class="sub">${both(niceTime(r.createdAt))}</div>
    ${info(['Name', 'نام'], typed(r.name))}${info(['Area', 'علاقہ'], areaHtml(r))}${info(['Address', 'پتہ'], addressHtml(r))}
    ${info(['Details', 'تفصیل'], r.details && `<div class="long">${typed(r.details)}</div>`)}</a>`).join('')
    || `<div class="empty">${both(['No complaints here.', 'یہاں کوئی شکایت نہیں۔'])}</div>`;
}

// The two buttons move a complaint forward, one step at a time.
const ACTIONS = ['in_progress', 'completed'];
const nextAction = r => ({ new: 'in_progress', in_progress: 'completed' })[r.status];
// If an update fails, the reason stays on the complaint until the next try.
let updateError = null;
function whyNotSaved(e) {
  const c = String(e.code || e.message);
  if (c === 'slow') return ['Not saved yet. The internet is slow. Keep the app open.', 'ابھی محفوظ نہیں ہوا۔ انٹرنیٹ سست ہے۔ ایپ کھلی رکھیں۔'];
  if (c.includes('permission-denied')) return ['Not saved. Firebase refused the change. Publish the newest firestore.rules in Firebase, then try again.', 'محفوظ نہیں ہوا۔ فائر بیس نے تبدیلی قبول نہیں کی۔ فائر بیس میں نئے firestore.rules پبلش کریں، پھر دوبارہ کوشش کریں۔'];
  const [en, ur] = reason(e);
  return [`Not saved. ${en}`, `محفوظ نہیں ہوا۔ ${ur}`];
}
function drawCase() {
  const r = complaints?.find(x => x.code === shownCase);
  $('caseMap').hidden = !r?.at;
  if (!r) {
    $('caseBody').innerHTML = `<div class="empty">${both(complaints ? ['This complaint was removed.', 'یہ شکایت ہٹا دی گئی ہے۔'] : LOADING)}</div>`;
    return;
  }
  const next = nextAction(r);
  $('caseBody').innerHTML = `<article class="report">${heading(r)}<div class="body">
    ${demoTag(r)}${codeBox(r)}${track(r)}
    ${updateError?.code === r.code ? `<div class="note warn" id="updateError" role="alert">${both(updateError.why)}</div>` : ''}
    ${next ? `<div class="actions">${ACTIONS.map(status => `<button class="btn ${status === 'in_progress' ? 'teal' : 'primary'}" data-status="${status}" type="button"${status === next ? '' : ' disabled'}>${both(STATUS_NAME[status])}</button>`).join('')}</div>
      <div class="note">${both(['The person will get this message:', 'اس شخص کو یہ پیغام ملے گا:'])}<div class="preview">${both(MESSAGES[next])}</div></div>`
    : `<div class="note">${both(['This complaint is finished.', 'یہ شکایت مکمل ہو گئی ہے۔'])}</div>`}
    <h3>${both(['Name', 'نام'])}</h3><div class="value">${typed(r.name)}</div>
    <h3>${both(['Date and time', 'تاریخ اور وقت'])}</h3><div class="value">${both(niceTime(r.createdAt))}</div>
    ${facts(r)}
    ${r.at ? `<a class="btn small plain" href="${osmLink(r)}" target="_blank" rel="noopener">${both(['Open big map', 'بڑا نقشہ کھولیں'])}</a>${r.approx ? `<div class="hint">${both(['The pin is near, not exact.', 'نشان قریب کی جگہ پر ہے، بالکل صحیح نہیں۔'])}</div>` : ''}`
    : `<div class="hint">${both(['No map pin. Use the address.', 'نقشے پر نشان نہیں ہے۔ پتہ دیکھیں۔'])}</div>`}
  </div></article>`;
  if (next) $('caseBody').querySelector(`[data-status=${next}]`).addEventListener('click', e => {
    const button = e.currentTarget;
    if (next === 'completed' && !sure(button)) return;
    updateError = null;
    $('updateError')?.remove();
    busy(button, async () => {
      try {
        await backend.setStatus(r.code, next);
        toast(['Saved. The person got a message.', 'محفوظ ہو گیا۔ اس شخص کو پیغام مل گیا۔']);
      } catch (err) {
        console.warn('Rehnuma:', err.code || err.message);
        await new Promise(done => { setTimeout(done, 300); }); // let the list go back to what Firebase has
        const latest = complaints?.find(x => x.code === r.code);
        if (!latest || STATUSES.indexOf(latest.status) >= STATUSES.indexOf(next)) return; // removed, or another phone did it first
        updateError = { code: r.code, why: whyNotSaved(err) };
        $('toast').textContent = '';
        if (shownCase === r.code) drawCase();
      }
    });
  });
  if (r.at) {
    caseMap ||= newMap('caseMap');
    caseMap.invalidateSize();
    casePin?.remove();
    casePin = pinFor(r).addTo(caseMap);
    caseMap.setView(r.at, 15, { animate: false });
  }
}

/* ---------- Safar Saathi ---------- */
function drawRoutes() {
  const q = $('routeSearch').value.trim().toLowerCase();
  const found = ROUTES.filter(r => Object.values(r).flat().join(' ').toLowerCase().includes(q));
  $('routeList').innerHTML = found.map(r =>
    `<div class="route"><h3>${both(r.name)}</h3><div class="sub">${both(r.type)}</div><b>${both(r.path)}</b>${r.via ? `<div>${both(r.via)}</div>` : ''}<div>${both(r.fare)}</div></div>`).join('')
    || `<div class="empty">${both(['No route found. Try a big place, like Tower.', 'کوئی روٹ نہیں ملا۔ کوئی بڑی جگہ لکھیں، جیسے ٹاور۔'])}</div>`;
}
$('routeSearch').addEventListener('input', drawRoutes);
drawRoutes();

/* ---------- Mehfooz: demo SOS. It never contacts anyone. ---------- */
let sosTimer;
const SOS_CANCELLED = ['Demo stopped. Nobody was contacted.', 'ڈیمو روک دیا گیا۔ کسی سے رابطہ نہیں ہوا۔'];
const sosFace = (big, pair) => { $('sos').innerHTML = `<strong>${big}</strong>${both(pair)}`; };
function stopSos(pair) {
  clearInterval(sosTimer);
  sosTimer = null;
  sosFace('SOS', ['Demo', 'ڈیمو']);
  if (pair) say('sosStatus', pair);
}
stopSos();
$('sos').addEventListener('click', () => {
  if (sosTimer) { stopSos(SOS_CANCELLED); return; }
  let left = 5;
  const tick = () => {
    if (!left) { stopSos(['Demo finished. Nobody was contacted. In a real emergency, call 15 or 1122.', 'ڈیمو ختم ہوا۔ کسی سے رابطہ نہیں ہوا۔ اصلی ایمرجنسی میں 15 یا 1122 پر کال کریں۔']); return; }
    sosFace(left, ['Press to stop', 'روکنے کے لیے دبائیں']);
    left -= 1;
  };
  say('sosStatus', ['Practice countdown is running. No call will be made.', 'مشق کی گنتی چل رہی ہے۔ کوئی کال نہیں ہوگی۔']);
  sosTimer = setInterval(tick, 1000);
  tick();
});
window.addEventListener('hashchange', () => { if (sosTimer) stopSos(SOS_CANCELLED); });

/* ---------- Bijli Buddy ---------- */
const SAMPLE_BILL = { units: '', rate: 35, fixed: 0, tax: 20 };
const bill = { ...SAMPLE_BILL, ...load('bill', {}) };
const money = n => Math.round(n).toLocaleString('en-PK');
Object.keys(bill).forEach(k => { if ($(k)) $(k).value = bill[k]; });
function drawBill() {
  const n = k => Math.max(0, Number($(k).value) || 0);
  const energy = n('units') * n('rate');
  const tax = (energy + n('fixed')) * n('tax') / 100;
  const line = (pair, amount) => `<div class="line"><div>${both(pair)}</div><b>${money(amount)}</b></div>`;
  $('billOut').innerHTML = n('units')
    ? `${both(['Estimated bill', 'بل کا اندازہ'])}<strong>${both([`Rs ${money(energy + n('fixed') + tax)}`, `${money(energy + n('fixed') + tax)} روپے`])}</strong>`
      + line(['Electricity', 'بجلی'], energy) + line(['Fixed charges', 'مقررہ رقم'], n('fixed')) + line(['Taxes', 'ٹیکس'], tax)
      + line(['You save if you use 10% less', '10 فیصد کم بجلی پر بچت'], energy * 0.1 * (1 + n('tax') / 100))
    : both(['Type your units to see the bill.', 'بل دیکھنے کے لیے یونٹ لکھیں۔']);
}
$('billForm').addEventListener('input', () => {
  drawBill();
  save('bill', Object.fromEntries(['units', 'rate', 'fixed', 'tax'].map(k => [k, $(k).value])));
});
$('billForm').addEventListener('submit', e => e.preventDefault());
drawBill();

/* ---------- Khidmat: a food donation is a report to the Khidmat department ---------- */
$('foodForm').addEventListener('submit', async e => {
  e.preventDefault();
  const food = $('fFood').value.trim(), serves = Math.floor(Number($('fServes').value)), place = $('fPlace').value.trim(), before = $('fBefore').value;
  const missing = !food ? ['fFood', ['Please write what food you have.', 'لکھیں کہ کون سا کھانا ہے۔']]
    : !(serves >= 1 && serves <= 100000) ? ['fServes', ['Please write for how many people.', 'لکھیں کہ کتنے لوگوں کے لیے ہے۔']]
    : !place ? ['fPlace', ['Please write the pickup place.', 'لکھیں کہ کھانا کہاں سے لینا ہے۔']] : null;
  say('foodError', missing && missing[1]);
  if (missing) { $(missing[0]).focus(); return; }
  const details = `Food / کھانا: ${food}\nPeople / لوگ: ${serves}${before ? `\nUse before / اس سے پہلے کھا لیں: ${before}` : ''}`;
  if (await send({ category: 'khidmat', problem: 'Extra food to collect', details, address: place }, 'foodError', $('sendFood'))) {
    $('foodForm').reset();
    go('#mine');
  }
});

/* ---------- Reset Demo ---------- */
$('resetOpen').addEventListener('click', () => { say('resetError'); $('resetCode').value = ''; $('resetBox').showModal(); });
$('resetCancel').addEventListener('click', () => $('resetBox').close());
$('resetForm').addEventListener('submit', async e => {
  e.preventDefault();
  const code = $('resetCode').value;
  if (!code) { say('resetError', ['Please type the reset code.', 'ری سیٹ کوڈ لکھیں۔']); $('resetCode').focus(); return; }
  if (!backend.ready) { say('resetError', reason({ code: 'api-key' })); return; }
  say('resetError');
  await busy($('resetForm').querySelector('.btn'), async () => {
    try {
      await backend.resetAll(code);
      await forgetThisPhone();
      $('resetBox').close();
      go('#start');
      toast(['Demo reset. Everything was deleted.', 'ڈیمو دوبارہ شروع ہو گیا۔ سب کچھ مٹا دیا گیا۔']);
    } catch (err) {
      say('resetError', /invalid-credential|wrong-password|user-not-found/.test(err.code) ? ['Wrong reset code.', 'ری سیٹ کوڈ غلط ہے۔']
        : err.code === 'not-linked' ? ['The admin account is not linked yet. See README.md.', 'ایڈمن اکاؤنٹ ابھی نہیں جڑا۔ README.md دیکھیں۔'] : reason(err));
    }
    $('resetCode').value = '';
  });
});
// Sign out both sides and clear everything this app saved on this phone.
async function forgetThisPhone() {
  stopMine();
  liveError('public');
  await backend.signOutPublic();
  await leaveDesk();
  me = null;
  reports = null;
  sentCode = null;
  gpsSpot = null;
  told.clear();
  Object.keys(localStorage).filter(key => key.startsWith('rehnuma.')).forEach(key => localStorage.removeItem(key));
  $('reportName').defaultValue = '';
  ['joinForm', 'reportForm', 'foodForm'].forEach(id => $(id).reset());
  chooseCategory('saaf');
  say('gpsStatus', GPS_HINT);
  Object.entries(SAMPLE_BILL).forEach(([key, value]) => { $(key).value = value; });
  drawBill();
  $('reportList').innerHTML = '';
  drawDot();
}

/* ---------- Install and offline ---------- */
let installPrompt;
const installButton = document.querySelector('[data-install]');
installButton.hidden = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });
window.addEventListener('appinstalled', () => { installButton.hidden = true; toast(['App installed.', 'ایپ انسٹال ہو گئی۔']); });
installButton.addEventListener('click', () => {
  if (installPrompt) { installPrompt.prompt(); installPrompt = null; }
  else $('installHelp').showModal();
});
if ('serviceWorker' in navigator) keepAppNew();
// An app left open on a phone would keep running old files. Look for new ones when it is opened again, and reload once.
function keepAppNew() {
  const sw = navigator.serviceWorker;
  let isUpdate = Boolean(sw.controller), waiting = false;
  const reload = () => {
    const writing = ['report', 'khidmat', 'login'].some(id => !$('screen-' + id).hidden) || document.querySelector('dialog[open]') || sentCode;
    if (waiting && !writing) location.reload();
  };
  sw.addEventListener('controllerchange', () => { if (isUpdate) { waiting = true; reload(); } isUpdate = true; });
  window.addEventListener('hashchange', () => setTimeout(reload, 300));
  sw.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
}

/* ---------- Start ---------- */
const sameVersion = backend.VERSION === VERSION && document.documentElement.dataset.version === VERSION;
$('version').innerHTML = sameVersion ? both([`Version ${VERSION}`, `ورژن ${VERSION}`])
  : both(['Some app files are old. Upload index.html, app.js, backend.js and sw.js again.', 'ایپ کی کچھ فائلیں پرانی ہیں۔ index.html، app.js، backend.js اور sw.js دوبارہ اپ لوڈ کریں۔']);
$('version').classList.toggle('error', !sameVersion);
$('setupNote').hidden = backend.ready;
const savedName = await backend.publicName();
if (savedName) enterPublic(savedName);
const link = desk => { if (CATEGORIES[desk] && !myDesk) enterDesk(desk); };
if (/^#(desk|case|login)/.test(location.hash) || !savedName) {
  link(await Promise.race([backend.departmentCategory().catch(() => null), new Promise(done => { setTimeout(done, 6000, null); })]));
} else backend.departmentCategory().then(link, () => {});
if (!location.hash && !savedName && myDesk) history.replaceState(null, '', '#desk');
window.addEventListener('hashchange', show);
$('loading').remove();
show();
