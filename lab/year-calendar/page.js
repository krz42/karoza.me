import {
  BLACK, EVERY, FORMATS, GRADE, LANGUAGES, STYLES, WEEK, dayNumber, defaults, fileName, fromQuery, gray, homeCountry, ink, isoDate, layout, outline, pdf, setWeekday, styleOf, svg, toQuery, typeset, weekday, withYear, yearFor,
} from './calendar.js';
import { countries, firstYear, lastYear, zones } from './countries.js';

const TEXT = {
  be: {
    name: 'Беларуская', home: 'Алесь Кароза', title: (year) => `Каляндар на ${year} год`, page: 'Каляндар на год для друку', year: 'Год',
    why: 'Надрукуй каляндар у бліжэйшай друкарні і адзначай на ім маркерам дні нараджэння, водпускі і памятныя даты, запісвай усё важнае. Калі год скончыцца, застанецца ўспамін, не горшы за фотаальбом.',
    format: 'Фармат', vertical: 'Вертыкальны', horizontal: 'Гарызантальны', quarters: 'Водступ паміж кварталамі',
    week: 'Дні тыдня', holidays: 'Святочныя дні', date: 'Дакладны дзень', every: 'Кожны … дзень',
    months: 'студзеня лютага сакавіка красавіка траўня чэрвеня ліпеня жніўня верасня кастрычніка лістапада снежня',
    weekdays: ['панядзелак', 'аўторак', 'серада', 'чацвер', 'пятніца', 'субота', 'нядзеля'],
    style: 'Стыль', styles: ['тонкі', 'тлусты', 'тонкі паўпразрысты', 'тлусты паўпразрысты'], edit: 'Змяніць стыль', weight: 'Таўшчыня', clear: 'Празрыстасць', reset: 'Скінуць',
    country: 'Краіна', nth: 'Кожны', ordinal: (n) => `-${n % 10 === 2 || n % 10 === 3 ? (n % 100 === 12 || n % 100 === 13 ? 'ы' : 'і') : 'ы'} дзень`, from: 'Пачынаючы з',
    add: 'Дадаць', remove: 'Прыбраць', removed: 'Прыбрана', undo: 'Вярнуць',
    failed: 'Святы не загрузіліся.', again: 'Паспрабаваць яшчэ раз', check: 'Правер даты. Крыніца:',
    download: 'Спампаваць PDF, A2', downloading: 'PDF спампоўваецца',
    keys: 'Стрэлкі выбіраюць дзень, Enter вылучае яго, плюс і мінус мяняюць маштаб, 0 паказвае ўвесь аркуш',
  },
  pl: {
    name: 'Polski', home: 'Aleś Karoza', title: (year) => `Kalendarz na ${year} rok`, page: 'Kalendarz roczny do druku', year: 'Rok',
    why: 'Wydrukuj kalendarz w najbliższej drukarni i zaznaczaj na nim markerem urodziny, urlopy i pamiętne daty, zapisuj wszystko, co ważne. Gdy rok się skończy, zostanie pamiątka nie gorsza niż album ze zdjęciami.',
    format: 'Format', vertical: 'Pionowy', horizontal: 'Poziomy', quarters: 'Odstęp między kwartałami',
    week: 'Dni tygodnia', holidays: 'Święta', date: 'Konkretny dzień', every: 'Co … dni',
    months: 'stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia',
    weekdays: ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'],
    style: 'Styl', styles: ['cienki', 'gruby', 'cienki półprzezroczysty', 'gruby półprzezroczysty'], edit: 'Zmień styl', weight: 'Grubość', clear: 'Przezroczystość', reset: 'Przywróć',
    country: 'Kraj', nth: 'Co', ordinal: () => 'dni', from: 'Począwszy od',
    add: 'Dodaj', remove: 'Usuń', removed: 'Usunięto', undo: 'Cofnij',
    failed: 'Nie udało się wczytać świąt.', again: 'Spróbuj ponownie', check: 'Sprawdź daty. Źródło:',
    download: 'Pobierz PDF, A2', downloading: 'Pobieranie PDF',
    keys: 'Strzałki wybierają dzień, Enter go wyróżnia, plus i minus zmieniają powiększenie, 0 pokazuje cały arkusz',
  },
  en: {
    name: 'English', home: 'Aleś Karoza', title: (year) => `Calendar for ${year}`, page: 'Year calendar for print', year: 'Year',
    why: 'Print the calendar at the nearest print shop, mark birthdays, vacations and memorable dates on it with a marker, and write down what matters. When the year is over, you have a keepsake as good as a photo album.',
    format: 'Format', vertical: 'Vertical', horizontal: 'Horizontal', quarters: 'Space between quarters',
    week: 'Days of the week', holidays: 'Holidays', date: 'Exact day', every: 'Every … day',
    months: 'January February March April May June July August September October November December',
    weekdays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    style: 'Style', styles: ['thin', 'bold', 'thin, half-transparent', 'bold, half-transparent'], edit: 'Edit the style', weight: 'Weight', clear: 'Transparency', reset: 'Reset',
    country: 'Country', nth: 'Every', ordinal: (n) => `${({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? 'th'} day`, from: 'Starting from',
    add: 'Add', remove: 'Remove', removed: 'Removed', undo: 'Undo',
    failed: 'The holidays did not load.', again: 'Try again', check: 'Check dates. Data:',
    download: 'Download PDF, A2', downloading: 'Downloading the PDF',
    keys: 'Arrows choose a day, Enter marks it, plus and minus zoom, 0 shows the whole sheet',
  },
  uk: {
    name: 'Українська', home: 'Алесь Кароза', title: (year) => `Календар на ${year} рік`, page: 'Календар на рік для друку', year: 'Рік',
    why: 'Надрукуй календар у найближчій друкарні й позначай на ньому маркером дні народження, відпустки й пам’ятні дати, записуй усе важливе. Коли рік скінчиться, залишиться спогад, не гірший за фотоальбом.',
    format: 'Формат', vertical: 'Вертикальний', horizontal: 'Горизонтальний', quarters: 'Відступ між кварталами',
    week: 'Дні тижня', holidays: 'Свята', date: 'Конкретний день', every: 'Кожен … день',
    months: 'січня лютого березня квітня травня червня липня серпня вересня жовтня листопада грудня',
    weekdays: ['понеділок', 'вівторок', 'середа', 'четвер', 'п’ятниця', 'субота', 'неділя'],
    style: 'Стиль', styles: ['тонкий', 'жирний', 'тонкий напівпрозорий', 'жирний напівпрозорий'], edit: 'Змінити стиль', weight: 'Товщина', clear: 'Прозорість', reset: 'Скинути',
    country: 'Країна', nth: 'Кожен', ordinal: () => '-й день', from: 'Починаючи з',
    add: 'Додати', remove: 'Прибрати', removed: 'Прибрано', undo: 'Повернути',
    failed: 'Свята не завантажилися.', again: 'Спробувати ще раз', check: 'Перевір дати. Дані:',
    download: 'Завантажити PDF, A2', downloading: 'PDF завантажується',
    keys: 'Стрілки вибирають день, Enter виділяє його, плюс і мінус змінюють масштаб, 0 показує весь аркуш',
  },
};
const $ = (id) => document.getElementById(id);
const phone = matchMedia('(max-width: 600px), (max-width: 860px) and (orientation: portrait), (pointer: coarse) and (max-height: 480px)'); // upright or on its side

const languages = navigator.languages ?? [navigator.language];
const language = speak(...Object.keys(TEXT)); // the rule of the whole site, <script id="reader"> in the page
const thisYear = () => Math.min(lastYear, Math.max(firstYear, yearFor(new Date())));
const known = { firstYear, lastYear, codes: countries.en.map(([code]) => code) };
const home = homeCountry(Intl.DateTimeFormat().resolvedOptions().timeZone, languages, zones, known.codes);
const fromAddress = () => fromQuery(location.search, defaults(thisYear(), language, home), known);

let state = fromAddress();
let editing = ''; // the block whose style is being edited
let sheet;
const loaded = {}; // country: its holidays, or null when they did not load
const t = () => TEXT[state.lang];
const abroad = () => state.blocks.flatMap(({ country }) => country ?? []);

async function load(code) {
  if (loaded[code]) return;
  try {
    const answer = await fetch(`/lab/year-calendar/holidays/${code}.json`, { signal: AbortSignal.timeout(10000) });
    if (!answer.ok) throw new Error(answer.status);
    loaded[code] = await answer.json();
  } catch { loaded[code] = null; }
}

// Safari takes about a hundred new addresses in half a minute, and a slider gives more: the last one is written then later.
let writing;
function write() {
  clearTimeout(writing);
  try { history.replaceState(null, '', toQuery(state)); } catch { writing = setTimeout(write, 2000); }
}

// Everything that changes the calendar goes through here, and the address then says what is on the screen.
// Until the first change it stays plain: it always opens the visitor's own calendar of the coming year.
// A control that already shows its new value is left alone; render() is for a change in what controls there are.
function change(next) {
  state = { ...state, ...next };
  draw();
  write();
  const missing = abroad().filter((code) => !(code in loaded));
  if (missing.length) Promise.all(missing.map(load)).then(() => { draw(); if (missing.some((code) => !loaded[code])) render(); });
}

const byKeys = () => !document.documentElement.classList.contains('pointer');
let timer;
function toast(message, undo) {
  clearTimeout(timer);
  $('toast').replaceChildren(message);
  if (undo) {
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: t().undo });
    button.onclick = () => { $('toast').replaceChildren(); undo(); };
    $('toast').append(button);
  }
  const hide = () => { if (!$('toast').contains(document.activeElement)) $('toast').replaceChildren(); };
  $('toast').onfocusout = () => { clearTimeout(timer); timer = setTimeout(hide, 4000); };
  timer = setTimeout(hide, undo ? 10000 : 4000);
}

// Small pieces of the page.
// A text in lines: a short word goes with the next one, and the last line is never one word.
const lines = (text) => text.split(' ').map((word, i, all) => word + (i === all.length - 1 ? '' : word.length < 3 || i === all.length - 2 ? '\u00a0' : ' ')).join('');
const icon = (path) => `<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="${path}"/></svg>`;
const ICONS = { edit: 'M4 16v-3.2L13 3.8 16.2 7l-9 9zM11 5.8 14.2 9', remove: 'm5 5 10 10M15 5 5 15', add: 'M10 4v12M4 10h12', down: 'm6 8 4 4 4-4' };
// A day in this style, drawn as on the sheet and centred by its ink.
function sample({ grade, black }) {
  const [left, bottom, right, top] = ink('12', grade);
  const shapes = typeset('12').places.map(([glyph, x]) => `<path transform="translate(${x})" d="${outline(glyph, grade).map(([command, ...p]) => command + p.join(' ')).join('')}"/>`).join('');
  return `<svg viewBox="-2048 -2048 4096 4096" aria-hidden="true"><g fill="currentColor" fill-opacity="${1 - gray({ black })}" transform="scale(1 -1) translate(${-(left + right) / 2} ${-(bottom + top) / 2})">${shapes}</g></svg>`;
}
const styleAt = (at) => state.blocks[at].style;
const blockAt = (at, next) => ({ blocks: state.blocks.map((block, i) => (i === at ? { ...block, ...next } : block)) });
const options = (items, chosen) => items.map(([value, name]) => `<option value="${value}"${value === chosen ? ' selected' : ''}>${name}</option>`).join('');

const touched = (i) => state.styles[i].grade !== STYLES[i].grade || state.styles[i].black !== STYLES[i].black;

function slider(name, [low, high], value, label) {
  return `<label class="row"><span>${label}</span><input type="range" data-tune="${name}" data-key="${name}" min="${low}" max="${high}" value="${value}"></label>`;
}
function styleRow(block, title) {
  const s = t();
  const chosen = styleAt(block);
  const style = state.styles[chosen];
  const open = editing === String(block);
  return `<div class="row"><span aria-hidden="true">${s.style}</span><div class="looks" role="radiogroup" aria-label="${title}: ${s.style}">${state.styles.map((look, i) => `<label class="look"><input type="radio" name="look-${block}" value="${i}" data-key="look-${block}-${i}" aria-label="${s.styles[i]}"${i === chosen ? ' checked' : ''}><span data-sample="${i}">${sample(look)}</span></label>`).join('')}
    <button type="button" class="quiet" data-edit="${block}" data-key="edit-${block}" aria-expanded="${open}" aria-label="${s.edit}" title="${s.edit}">${icon(ICONS.edit)}</button></div></div>
    ${open ? `<div class="tune" role="group" aria-label="${s.edit}">${slider('grade', GRADE, style.grade, s.weight)}${slider('clear', [100 - BLACK[1], 100 - BLACK[0]], 100 - style.black, s.clear)}<button type="button" class="textual" data-reset data-key="reset"${touched(chosen) ? '' : ' hidden'}>${s.reset}</button></div>` : ''}`;
}
function blockOf({ days, country, from, every }, block) {
  const s = t();
  const title = days ? s.week : country ? s.holidays : every ? s.every : s.date;
  const date = (label, limits) => `<input type="date" aria-label="${label}" data-date="${block}" data-key="first-${every ? 'from-' : ''}${block}" required value="${isoDate(from)}"${limits}>`;
  const body = days ? `<div class="week">${WEEK[state.lang].split(' ').map((name, day) => `<label><input type="checkbox" data-weekday="${day}" data-block="${block}" data-key="${day ? `day-${day}` : 'first'}-${block}" aria-label="${s.weekdays[day]}"${days.includes(day) ? ' checked' : ''}><span>${name}</span></label>`).join('')}</div>`
    : country ? `<label class="select"><select data-country="${block}" data-key="first-${block}" aria-label="${s.country}">${options(countries[state.lang], country)}</select>${icon(ICONS.down)}</label>
      ${loaded[country] === null ? `<p class="error" role="alert">${s.failed} <button type="button" class="textual" data-again="${country}">${s.again}</button></p>`
      : block === state.blocks.findIndex((other) => other.country) ? `<p class="hint">${s.check} <a href="https://github.com/vacanza/holidays">vacanza/holidays</a></p>` : ''}`
    : every ? `<label class="row"><span>${s.nth}</span><span class="nth"><input type="number" inputmode="numeric" data-every="${block}" data-key="first-${block}" aria-label="${s.every}" required min="${EVERY[0]}" max="${EVERY[1]}" value="${every}"><span data-ordinal="${block}">${s.ordinal(every)}</span></span></label><label class="row"><span>${s.from}</span>${date(s.from, ` min="2000-01-01" max="${lastYear}-12-31"`)}</label>`
      : date(s.date, ` min="${state.year}-01-01" max="${state.year}-12-31"`);
  return `<section class="block" aria-label="${title}"><h2>${title}<button type="button" class="quiet" data-remove="${block}" aria-label="${s.remove}: ${title}" title="${s.remove}">${icon(ICONS.remove)}</button></h2>${body}${styleRow(block, title)}</section>`;
}
function controls() {
  const s = t();
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => [firstYear + i, firstYear + i]);
  const year = `<label class="year">${state.year}${icon(ICONS.down)}<select data-year data-key="year" aria-label="${s.year}">${options(years, state.year)}</select></label>`;
  return `<h1>${s.title(year)}</h1>
  <p class="why">${lines(s.why)}</p>
  <section class="block" aria-label="${s.format}"><h2>${s.format}</h2>
    <div class="segments" role="radiogroup" aria-label="${s.format}">${FORMATS.map((format) => `<label><input type="radio" name="format" value="${format}" data-key="${format}"${state.format === format ? ' checked' : ''}><span>${s[format]}</span></label>`).join('')}</div>
    <label class="row"><span>${s.quarters}</span><input type="checkbox" role="switch" class="switch" data-quarters data-key="quarters"${state.quarters ? ' checked' : ''}></label></section>
  ${state.blocks.map(blockOf).join('')}
  <div class="add"><button type="button" class="soft" data-menu data-key="add" aria-expanded="false" aria-controls="menu">${icon(ICONS.add)}${s.add}</button>
    <div id="menu" hidden>${['week', 'holidays', 'date', 'every'].map((kind) => `<button type="button" data-add="${kind}">${s[kind]}</button>`).join('')}</div></div>`;
}

// The sheet. While holidays are on their way it stays as it was.
function draw() {
  document.title = `${t().page}, ${state.year}`;
  $('sheet').setAttribute('aria-label', `${t().title(state.year)}. ${t().keys}`);
  if (abroad().some((code) => !(code in loaded))) return;
  sheet = layout(state, loaded);
  look();
  $('sheet').innerHTML = `<rect width="${sheet.width}" height="${sheet.height}" fill="#fff"/>${svg(sheet, state.styles)}<circle class="ring" visibility="hidden"/>`;
  arrive();
}
function render(focus) {
  const s = t();
  document.documentElement.lang = state.lang;
  const key = focus ?? document.activeElement?.dataset?.key;
  const scroll = $('controls').scrollTop;
  $('top').innerHTML = `<a href="/">${s.home}</a><div>${LANGUAGES.map((lang) => `<button type="button" data-lang="${lang}" data-key="lang-${lang}" aria-pressed="${lang === state.lang}" lang="${lang}" aria-label="${TEXT[lang].name}">${lang.toUpperCase()}</button>`).join('')}</div>`;
  $('controls').innerHTML = controls();
  $('bar').innerHTML = `<button type="button" id="download" data-key="download">${s.download}</button>`;
  $('controls').scrollTop = scroll;
  const target = key && document.querySelector(`[data-key="${key}"]`);
  target?.focus({ preventScroll: true });
  if (focus) (target?.closest('.block') ?? target)?.scrollIntoView({ block: 'nearest' });
}

function addBlock(block) {
  editing = '';
  change({ blocks: [...state.blocks, block] });
  render(`first-${state.blocks.length - 1}`);
}
function removeBlock(i) {
  const gone = state.blocks[i];
  editing = '';
  change({ blocks: state.blocks.filter((_, at) => at !== i) });
  render();
  // It comes back into the calendar as it is by then: the year may be another, and its days of the week taken.
  toast(t().removed, () => {
    const [block] = withYear({ blocks: [gone] }, state.year).blocks;
    const taken = state.blocks.flatMap(({ days }) => days ?? []);
    const back = block.days ? { ...block, days: block.days.filter((day) => !taken.includes(day)) } : block;
    change({ blocks: [...state.blocks.slice(0, i), back, ...state.blocks.slice(i)] });
    render(`first-${Math.min(i, state.blocks.length - 1)}`);
  });
  if (byKeys()) $('toast').querySelector('button').focus();
}
// A new day gets a look that differs from the one it has, so it is seen at once.
const addDay = (from) => addBlock({ from, every: 0, style: styleOf(state, loaded, from) === 1 ? 0 : 1 });
const add = {
  // The days that are in no block, in the first style that no other days of the week have.
  week() {
    const others = state.blocks.filter(({ days }) => days);
    addBlock({ days: [0, 1, 2, 3, 4, 5, 6].filter((day) => !others.some(({ days }) => days.includes(day))), style: Math.max(0, STYLES.findIndex((_, i) => others.every(({ style }) => style !== i))) });
  },
  holidays: () => addBlock({ country: [home, ...known.codes].find((code) => code && !abroad().includes(code)) ?? known.codes[0], style: 1 }),
  date() {
    const now = new Date();
    const taken = new Set(state.blocks.map(({ from }) => from));
    let number = now.getFullYear() === state.year ? dayNumber(state.year, now.getMonth(), now.getDate()) : dayNumber(state.year, 0, 1);
    while (taken.has(number) && isoDate(number + 1).startsWith(String(state.year))) number += 1;
    addDay(number);
  },
  every: () => addBlock({ from: dayNumber(state.year, 0, 1), every: 2, style: 2 }),
};
function menu(open) {
  const button = document.querySelector('[data-menu]');
  if (!button || $('menu').hidden === !open) return;
  $('menu').hidden = !open;
  button.setAttribute('aria-expanded', open);
  if (open) $('menu').firstElementChild.focus(); else if ($('menu').contains(document.activeElement)) button.focus();
}

$('controls').addEventListener('change', ({ target }) => {
  const { name, value, checked, dataset } = target;
  if (name === 'format') { view = whole; change({ format: value }); }
  else if ('quarters' in dataset) change({ quarters: checked });
  else if (dataset.weekday) {
    const day = Number(dataset.weekday);
    change(setWeekday(state, Number(dataset.block), day, checked));
    for (const box of document.querySelectorAll(`[data-weekday="${day}"]`)) box.checked = state.blocks[box.dataset.block].days.includes(day);
  } else if (name.startsWith('look-')) {
    const block = Number(name.slice(5));
    change(blockAt(block, { style: Number(value) }));
    if (editing === String(block)) render();
  } else if ('year' in dataset) { change(withYear(state, Number(value))); render(); }
  else if (dataset.country) { change(blockAt(Number(dataset.country), { country: value })); render(); }
  else if (dataset.date) {
    const block = Number(dataset.date);
    if (target.checkValidity()) change(blockAt(block, { from: Date.parse(value) / 864e5 }));
  } else if (dataset.every) target.value = state.blocks[dataset.every].every;
});
// A date is checked when it is left: on the way from 31 January to 14 February it is 31 February for a moment.
$('controls').addEventListener('focusout', ({ target }) => {
  const block = state.blocks[target.dataset.date];
  if (block && !target.checkValidity()) target.value = isoDate(block.from);
});
$('controls').addEventListener('input', ({ target }) => {
  const { tune, every } = target.dataset;
  if (every && target.checkValidity()) {
    change(blockAt(Number(every), { every: Number(target.value) }));
    document.querySelector(`[data-ordinal="${every}"]`).textContent = t().ordinal(Number(target.value));
  }
  if (tune) restyle(tune === 'grade' ? { grade: Number(target.value) } : { black: 100 - target.value });
});
// A style changes everywhere at once: on the sheet and in every block.
function restyle(next) {
  const chosen = styleAt(Number(editing));
  change({ styles: state.styles.map((style, i) => (i === chosen ? { ...style, ...next } : style)) });
  for (const place of document.querySelectorAll(`[data-sample="${chosen}"]`)) place.innerHTML = sample(state.styles[chosen]);
  document.querySelector('[data-reset]').hidden = !touched(chosen);
}
$('controls').addEventListener('click', ({ target }) => {
  const button = target.closest('button');
  if (!button) return;
  const { dataset } = button;
  if ('menu' in dataset) menu($('menu').hidden);
  else if (dataset.add) add[dataset.add]();
  else if (dataset.edit) { editing = editing === dataset.edit ? '' : dataset.edit; render(); if (editing) document.querySelector('.tune').scrollIntoView({ block: 'nearest' }); }
  else if ('reset' in dataset) { restyle(STYLES[styleAt(Number(editing))]); render('grade'); }
  else if (dataset.remove) removeBlock(Number(dataset.remove));
  else if (dataset.again) { delete loaded[dataset.again]; change({}); load(dataset.again).then(() => render()); }
});
$('controls').addEventListener('submit', (event) => event.preventDefault());
addEventListener('keydown', ({ key }) => { if (key === 'Escape') menu(false); });
$('controls').addEventListener('keydown', (event) => {
  const items = [...(event.target.closest('#menu')?.children ?? [])];
  const now = items.indexOf(event.target);
  const next = { ArrowDown: now + 1, ArrowUp: now - 1, Home: 0, End: -1 }[event.key];
  if (!items.length || next === undefined) return;
  event.preventDefault();
  items.at(next % items.length).focus();
});
$('controls').addEventListener('focusout', ({ target, relatedTarget }) => { if (target.closest('.add') && relatedTarget && !relatedTarget.closest('.add')) menu(false); });
for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => document.documentElement.classList.toggle('pointer', type === 'pointerdown'), true);
addEventListener('pointerdown', ({ target }) => { if (!target.closest('.add')) menu(false); });
$('top').addEventListener('click', ({ target }) => { if (target.dataset.lang) { change({ lang: target.dataset.lang }); render(); } });

// How the sheet is looked at: `zoom` times closer, with its point x, y in the corner. Neither the file nor the link knows of it.
const CLOSEST = 8;
const whole = { zoom: 1, x: 0, y: 0 };
let view = whole;
function look(next = view) {
  const zoom = Math.min(CLOSEST, Math.max(1, next.zoom));
  const inside = (value, size) => Math.min(size - size / zoom, Math.max(0, value));
  view = { zoom, x: inside(next.x, sheet.width), y: inside(next.y, sheet.height) };
  $('sheet').setAttribute('viewBox', `${view.x} ${view.y} ${sheet.width / zoom} ${sheet.height / zoom}`);
  $('stage').classList.toggle('near', zoom > 1);
}
const pointAt = (x, y) => new DOMPoint(x, y).matrixTransform($('sheet').getScreenCTM().inverse());
// The point of the sheet that was under `from` comes under `to`, `times` closer: a wheel, a drag and two fingers are all this.
function move(from, to, times = 1) {
  if (!sheet) return;
  const held = pointAt(...from);
  look({ ...view, zoom: view.zoom * times });
  const now = pointAt(...to);
  look({ ...view, x: view.x + held.x - now.x, y: view.y + held.y - now.y });
}
$('stage').addEventListener('wheel', (event) => {
  event.preventDefault();
  const step = event.deltaY * (event.deltaMode ? 33 : 1) * (event.ctrlKey ? 5 : 1); // ctrl: two fingers on a touchpad, in small steps
  const at = [event.clientX, event.clientY];
  move(at, at, Math.exp(-Math.min(150, Math.max(-150, step)) / 500));
  hover(event);
}, { passive: false });
let drag; // the mouse button is down: where the mouse was, and whether it has moved the sheet
$('stage').addEventListener('pointerdown', ({ pointerType, button, clientX, clientY }) => {
  drag = pointerType !== 'touch' && button === 0 && view.zoom > 1 ? { at: [clientX, clientY], moved: false } : undefined;
});
$('stage').addEventListener('pointermove', ({ pointerId, clientX, clientY }) => {
  if (!drag || (!drag.moved && Math.hypot(clientX - drag.at[0], clientY - drag.at[1]) < 4)) return;
  if (!drag.moved) { drag.moved = true; $('stage').setPointerCapture(pointerId); $('stage').classList.add('held'); }
  move(drag.at, [clientX, clientY]);
  drag.at = [clientX, clientY];
});
for (const end of ['pointerup', 'pointercancel']) $('stage').addEventListener(end, () => { drag = undefined; $('stage').classList.remove('held'); });
// Fingers: two bring the sheet closer, one moves it when it is close; else one scrolls the page as everywhere.
let fingers = [];
const middle = (points) => [0, 1].map((i) => points.reduce((sum, point) => sum + point[i], 0) / points.length);
const apart = ([a, b]) => (b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 1);
function touch(event) {
  const now = [...event.touches].filter(({ target }) => $('stage').contains(target)).slice(0, 2).map(({ clientX, clientY }) => [clientX, clientY]);
  if (event.type === 'touchmove' && event.cancelable && (now.length > 1 || view.zoom > 1)) {
    event.preventDefault();
    move(middle(fingers), middle(now), apart(now) / apart(fingers));
  }
  fingers = now;
}
for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) $('stage').addEventListener(type, touch, { passive: false });

// A day on the sheet can be pressed only where it is big enough for a pointer.
const under = ({ clientX, clientY }) => {
  if (!sheet || phone.matches) return undefined;
  const { x, y } = pointAt(clientX, clientY);
  return sheet.texts.find((item) => item.number && Math.abs(item.left + item.width / 2 - x) <= sheet.cell.width / 2 && Math.abs(item.y - sheet.cap / 2 - y) <= sheet.cell.height / 2);
};
const ring = () => $('sheet').querySelector('.ring');
function encircle(item) {
  ring()?.setAttribute('visibility', item ? 'visible' : 'hidden');
  if (!item) return;
  const [left, bottom, right, top] = ink(item.text, state.styles[item.style].grade).map((value) => value * sheet.scale);
  for (const [name, value] of Object.entries({ cx: item.left + (left + right) / 2, cy: item.y - (bottom + top) / 2, r: sheet.size * 0.72 })) ring().setAttribute(name, value);
}
function hover(event) {
  const item = drag?.moved ? undefined : under(event);
  $('sheet').classList.toggle('over', Boolean(item));
  encircle(item);
}
// A press on a day gives it a look of its own, one more takes the look away.
function press(number) {
  const own = state.blocks.findLastIndex(({ from, every }) => !every && from === number);
  if (own < 0) addDay(number); else removeBlock(own);
}
$('sheet').addEventListener('pointermove', hover);
$('sheet').addEventListener('pointerleave', () => encircle());
$('sheet').addEventListener('click', (event) => {
  const item = under(event);
  if (item) press(item.number);
});

// The same by the keyboard: the sheet is one stop of Tab, the arrows go from day to day as they stand on it.
let current; // the number of the day the keyboard is on
const standing = () => sheet?.texts.find(({ number }) => number && number === current);
function stand(item, say = true) {
  current = item.number;
  // A day that is out of sight, when the sheet is close, comes to the middle.
  const [width, height] = [sheet.width / view.zoom, sheet.height / view.zoom];
  const [x, y] = [item.left + item.width / 2, item.y - sheet.cap / 2];
  if (Math.abs(x - view.x - width / 2) > width / 2 - sheet.cell.width || Math.abs(y - view.y - height / 2) > height / 2 - sheet.cell.height) look({ ...view, x: x - width / 2, y: y - height / 2 });
  encircle(item);
  if (!say) return;
  const date = new Date(current * 864e5); // in our own words: Chrome knows no Belarusian dates
  $('said').textContent = [`${date.getUTCDate()} ${t().months.split(' ')[date.getUTCMonth()]}`, t().weekdays[weekday(current)], t().styles[item.style]].join(', ');
}
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
function beside(item, [right, down]) {
  let best;
  for (const other of sheet.texts) {
    if (!other.number) continue;
    const [x, y] = [other.left + other.width / 2 - item.left - item.width / 2, other.y - item.y];
    const [along, aside] = right ? [x * right, Math.abs(y) / sheet.cell.height] : [y * down, Math.abs(x) / sheet.cell.width];
    if (along > 0.01 && aside < 0.5 && (!best || along < best.along)) best = { along, other };
  }
  return best?.other ?? item;
}
// The sheet has the focus and is drawn: the ring stands on the last day, else on today, else on the first of the year.
function arrive() {
  if (!sheet || !byKeys() || document.activeElement !== $('sheet')) return;
  const now = new Date();
  const days = sheet.texts.filter(({ number }) => number);
  stand(standing() ?? days.find(({ number }) => number === dayNumber(now.getFullYear(), now.getMonth(), now.getDate())) ?? days.reduce((a, b) => (b.number < a.number ? b : a)), false);
}
$('sheet').addEventListener('focus', arrive);
$('sheet').addEventListener('blur', () => encircle());
$('sheet').addEventListener('keydown', (event) => {
  const { key } = event;
  if (!standing()) arrive();
  const item = standing();
  if (!item || event.ctrlKey || event.metaKey || event.altKey) return;
  const closer = { '+': 1.5, '=': 1.5, '-': 1 / 1.5, 0: 1 / CLOSEST }[key];
  if (key in ARROWS) stand(beside(item, ARROWS[key]));
  else if (key === 'Home' || key === 'End') stand(sheet.texts.filter(({ number }) => number).reduce((a, b) => ((b.number < a.number) === (key === 'Home') ? b : a)));
  else if (closer) {
    const zoom = Math.min(CLOSEST, Math.max(1, view.zoom * closer));
    look({ zoom, x: item.left - sheet.width / zoom / 2, y: item.y - sheet.height / zoom / 2 });
  } else if (key === 'Enter' || key === ' ') {
    press(item.number);
    $('sheet').focus({ preventScroll: true });
    stand(standing());
  } else return;
  event.preventDefault();
});

$('bar').addEventListener('click', async ({ target }) => {
  if (!target.closest('#download')) return;
  // The file never goes out with the holidays of another country, or without the ones that were asked for.
  do await Promise.all(abroad().map(load)); while (abroad().some((code) => !(code in loaded)));
  draw();
  if (abroad().some((code) => !loaded[code])) { render(); toast(t().failed); return; }
  const text = pdf(sheet, state.styles, t().title(state.year));
  const url = URL.createObjectURL(new Blob([Uint8Array.from(text, (character) => character.charCodeAt(0))], { type: 'application/pdf' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: fileName(state, countries.en) });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  toast(t().downloading);
});

render();
draw();
Promise.all(abroad().map(load)).then(() => { draw(); if (abroad().some((code) => !loaded[code])) render(); });
