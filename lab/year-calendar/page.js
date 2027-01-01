import {
  BLACK, EVERY, GRADE, LANGUAGES, STYLES, WEEK, dayNumber, defaults, fromQuery, gray, homeCountry, ink, isoDate, layout, outline, pdf, setWeekday, styleOf, svg, toQuery, typeset, withYear, yearFor,
} from './calendar.js';
import { countries, firstYear, lastYear, zones } from './countries.js';

const TEXT = {
  be: {
    home: 'Алесь Кароза', title: (year) => `Каляндар на ${year} год`, page: 'Каляндар на год для друку', year: 'Год',
    format: 'Фармат', vertical: 'Вертыкальны', horizontal: 'Гарызантальны', quarters: 'Водступ паміж кварталамі',
    week: 'Дні тыдня', holidays: 'Святочныя дні', date: 'Дакладны дзень', every: 'Кожны … дзень',
    weekdays: ['панядзелак', 'аўторак', 'серада', 'чацвер', 'пятніца', 'субота', 'нядзеля'],
    style: 'Стыль', styles: ['тонкі', 'тлусты', 'тонкі паўпразрысты', 'тлусты паўпразрысты'], edit: 'Змяніць стыль', weight: 'Таўшчыня', clear: 'Празрыстасць', reset: 'Скінуць',
    country: 'Краіна', nth: 'Кожны', ordinal: (n) => `-${n % 10 === 2 || n % 10 === 3 ? (n % 100 === 12 || n % 100 === 13 ? 'ы' : 'і') : 'ы'} дзень`, from: 'Пачынаючы з',
    add: 'Дадаць', remove: 'Прыбраць', removed: 'Прыбрана', undo: 'Вярнуць',
    failed: 'Святы не загрузіліся.', again: 'Паспрабаваць яшчэ раз', check: 'Святы могуць змяніцца: перад друкам правер важныя для цябе. Дадзеныя:',
    download: 'Спампаваць PDF', downloading: 'PDF спампоўваецца',
  },
  pl: {
    home: 'Aleś Karoza', title: (year) => `Kalendarz na ${year} rok`, page: 'Kalendarz na rok do druku', year: 'Rok',
    format: 'Format', vertical: 'Pionowy', horizontal: 'Poziomy', quarters: 'Odstęp między kwartałami',
    week: 'Dni tygodnia', holidays: 'Święta', date: 'Konkretny dzień', every: 'Co … dni',
    weekdays: ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'],
    style: 'Styl', styles: ['cienki', 'gruby', 'cienki półprzezroczysty', 'gruby półprzezroczysty'], edit: 'Zmień styl', weight: 'Grubość', clear: 'Przezroczystość', reset: 'Przywróć',
    country: 'Kraj', nth: 'Co', ordinal: () => 'dni', from: 'Począwszy od',
    add: 'Dodaj', remove: 'Usuń', removed: 'Usunięto', undo: 'Cofnij',
    failed: 'Nie udało się wczytać świąt.', again: 'Spróbuj ponownie', check: 'Święta mogą się zmienić: przed drukiem sprawdź te, które są dla ciebie ważne. Dane:',
    download: 'Pobierz PDF', downloading: 'Pobieranie PDF',
  },
  en: {
    home: 'Aleś Karoza', title: (year) => `Calendar for ${year}`, page: 'Year calendar for print', year: 'Year',
    format: 'Format', vertical: 'Vertical', horizontal: 'Horizontal', quarters: 'Space between quarters',
    week: 'Days of the week', holidays: 'Holidays', date: 'Exact day', every: 'Every … day',
    weekdays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    style: 'Style', styles: ['thin', 'bold', 'thin, half-transparent', 'bold, half-transparent'], edit: 'Edit the style', weight: 'Weight', clear: 'Transparency', reset: 'Reset',
    country: 'Country', nth: 'Every', ordinal: (n) => `${({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? 'th'} day`, from: 'Starting from',
    add: 'Add', remove: 'Remove', removed: 'Removed', undo: 'Undo',
    failed: 'The holidays did not load.', again: 'Try again', check: 'Holidays can change: check the ones that matter to you before printing. Data:',
    download: 'Download PDF', downloading: 'Downloading the PDF',
  },
  uk: {
    home: 'Алесь Кароза', title: (year) => `Календар на ${year} рік`, page: 'Календар на рік для друку', year: 'Рік',
    format: 'Формат', vertical: 'Вертикальний', horizontal: 'Горизонтальний', quarters: 'Відступ між кварталами',
    week: 'Дні тижня', holidays: 'Свята', date: 'Конкретний день', every: 'Кожен … день',
    weekdays: ['понеділок', 'вівторок', 'середа', 'четвер', 'п’ятниця', 'субота', 'неділя'],
    style: 'Стиль', styles: ['тонкий', 'жирний', 'тонкий напівпрозорий', 'жирний напівпрозорий'], edit: 'Змінити стиль', weight: 'Товщина', clear: 'Прозорість', reset: 'Скинути',
    country: 'Країна', nth: 'Кожен', ordinal: () => '-й день', from: 'Починаючи з',
    add: 'Додати', remove: 'Прибрати', removed: 'Прибрано', undo: 'Повернути',
    failed: 'Свята не завантажилися.', again: 'Спробувати ще раз', check: 'Свята можуть змінитися: перед друком перевір важливі для тебе. Дані:',
    download: 'Завантажити PDF', downloading: 'PDF завантажується',
  },
};
const NAMES = { be: 'Беларуская', pl: 'Polski', en: 'English', uk: 'Українська' };
const $ = (id) => document.getElementById(id);
const wide = matchMedia('(min-width: 861px)');

const languages = navigator.languages ?? [navigator.language];
const language = languages.map((tag) => tag.toLowerCase().split('-')[0]).find((tag) => tag in TEXT) ?? 'en';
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
    const answer = await fetch(`/lab/year-calendar/holidays/${code}.json`);
    if (!answer.ok) throw new Error(answer.status);
    loaded[code] = await answer.json();
  } catch { loaded[code] = null; }
}

// Everything that changes the calendar goes through here: the address always says what is on the screen.
// A control that already shows its new value is left alone; render() is for a change in what controls there are.
function change(next) {
  state = { ...state, ...next };
  history.replaceState(null, '', toQuery(state));
  draw();
  const missing = abroad().filter((code) => !(code in loaded));
  if (missing.length) Promise.all(missing.map(load)).then(() => { draw(); if (missing.some((code) => !loaded[code])) render(); });
}

let timer;
function toast(message, undo) {
  clearTimeout(timer);
  $('toast').replaceChildren(message);
  if (undo) {
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: t().undo });
    button.onclick = () => { $('toast').replaceChildren(); undo(); };
    $('toast').append(button);
  }
  timer = setTimeout(() => $('toast').replaceChildren(), undo ? 10000 : 4000);
}

// Small pieces of the page.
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
      ${loaded[country] === null ? `<p class="error" role="alert">${s.failed} <button type="button" class="textual" data-again="${country}">${s.again}</button></p>` : ''}`
    : every ? `<label class="row"><span>${s.nth}</span><span class="nth"><input type="number" inputmode="numeric" data-every="${block}" data-key="first-${block}" aria-label="${s.every}" required min="${EVERY[0]}" max="${EVERY[1]}" value="${every}"><span data-ordinal="${block}">${s.ordinal(every)}</span></span></label><label class="row"><span>${s.from}</span>${date(s.from, '')}</label>`
      : date(s.date, ` min="${state.year}-01-01" max="${state.year}-12-31"`);
  return `<section class="block" aria-label="${title}"><h2>${title}<button type="button" class="quiet" data-remove="${block}" aria-label="${s.remove}: ${title}" title="${s.remove}">${icon(ICONS.remove)}</button></h2>${body}${styleRow(block, title)}</section>`;
}
function controls() {
  const s = t();
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => [firstYear + i, firstYear + i]);
  const year = `<label class="year">${state.year}${icon(ICONS.down)}<select data-year data-key="year" aria-label="${s.year}">${options(years, state.year)}</select></label>`;
  return `<h1>${s.title(year)}</h1>
  <section class="block" aria-label="${s.format}"><h2>${s.format}</h2>
    <div class="segments" role="radiogroup" aria-label="${s.format}">${['horizontal', 'vertical'].map((format) => `<label><input type="radio" name="format" value="${format}" data-key="${format}"${state.format === format ? ' checked' : ''}><span>${s[format]}</span></label>`).join('')}</div>
    <label class="row"><span>${s.quarters}</span><input type="checkbox" role="switch" class="switch" data-quarters data-key="quarters"${state.quarters ? ' checked' : ''}></label></section>
  ${state.blocks.map(blockOf).join('')}
  <div class="add"><button type="button" class="soft" data-menu data-key="add" aria-expanded="false" aria-controls="menu">${icon(ICONS.add)}${s.add}</button>
    <div id="menu" hidden>${['week', 'holidays', 'date', 'every'].map((kind) => `<button type="button" data-add="${kind}">${s[kind]}</button>`).join('')}</div></div>
  ${abroad().length ? `<p class="hint">${s.check} <a href="https://github.com/commenthol/date-holidays">date-holidays</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></p>` : ''}`;
}

// The sheet. While holidays are on their way it stays as it was.
function draw() {
  document.title = `${t().page}, ${state.year}`;
  $('sheet').setAttribute('aria-label', t().title(state.year));
  if (abroad().some((code) => !(code in loaded))) return;
  sheet = layout(state, loaded);
  $('sheet').setAttribute('viewBox', `0 0 ${sheet.width} ${sheet.height}`);
  $('sheet').innerHTML = `<rect width="${sheet.width}" height="${sheet.height}" fill="#fff"/>${svg(sheet, state.styles)}<circle class="ring" visibility="hidden"/>`;
}
function render(focus) {
  const s = t();
  document.documentElement.lang = state.lang;
  const key = focus ?? document.activeElement?.dataset?.key;
  const scroll = $('controls').scrollTop;
  $('top').innerHTML = `<a href="/">${s.home}</a><div>${LANGUAGES.map((lang) => `<button type="button" data-lang="${lang}" data-key="lang-${lang}" aria-pressed="${lang === state.lang}" lang="${lang}" aria-label="${NAMES[lang]}">${lang.toUpperCase()}</button>`).join('')}</div>`;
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
  const before = state.blocks;
  editing = '';
  change({ blocks: before.filter((_, at) => at !== i) });
  render('add');
  toast(t().removed, () => { change({ blocks: before }); render(`first-${i}`); });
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
  if (name === 'format') change({ format: value });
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
    else target.value = isoDate(state.blocks[block].from);
  } else if (dataset.every) target.value = state.blocks[dataset.every].every;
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
addEventListener('pointerdown', ({ target }) => { if (!target.closest('.add')) menu(false); });
$('top').addEventListener('click', ({ target }) => { if (target.dataset.lang) { change({ lang: target.dataset.lang }); render(); } });

// A day on the sheet can be pressed only where it is big enough for a pointer.
const under = ({ clientX, clientY }) => {
  if (!sheet || !wide.matches) return undefined;
  const { x, y } = new DOMPoint(clientX, clientY).matrixTransform($('sheet').getScreenCTM().inverse());
  return sheet.texts.find((item) => item.number && Math.abs(item.left + item.width / 2 - x) <= sheet.cell.width / 2 && Math.abs(item.y - sheet.cap / 2 - y) <= sheet.cell.height / 2);
};
const ring = () => $('sheet').querySelector('.ring');
$('sheet').addEventListener('pointermove', (event) => {
  const item = under(event);
  $('sheet').classList.toggle('over', Boolean(item));
  ring()?.setAttribute('visibility', item ? 'visible' : 'hidden');
  if (!item) return;
  const [left, bottom, right, top] = ink(item.text, state.styles[item.style].grade).map((value) => value * sheet.scale);
  for (const [name, value] of Object.entries({ cx: item.left + (left + right) / 2, cy: item.y - (bottom + top) / 2, r: sheet.size * 0.72 })) ring().setAttribute(name, value);
});
$('sheet').addEventListener('pointerleave', () => ring()?.setAttribute('visibility', 'hidden'));
$('sheet').addEventListener('click', (event) => {
  const item = under(event);
  if (!item) return;
  const own = state.blocks.findLastIndex(({ from, every }) => !every && from === item.number);
  if (own < 0) addDay(item.number); else removeBlock(own);
});

$('bar').addEventListener('click', async ({ target }) => {
  if (!target.closest('#download')) return;
  // The file never goes out with the holidays of another country, or without the ones that were asked for.
  await Promise.all(abroad().map(load));
  draw();
  if (abroad().some((code) => !loaded[code])) { render(); toast(t().failed); return; }
  const text = pdf(sheet, state.styles, t().title(state.year));
  const url = URL.createObjectURL(new Blob([Uint8Array.from(text, (character) => character.charCodeAt(0))], { type: 'application/pdf' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: `calendar-${state.year}-a2-${state.format}.pdf` });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  toast(t().downloading);
});
addEventListener('popstate', () => { state = fromAddress(); change({}); render(); });

render();
draw();
Promise.all(abroad().map(load)).then(() => { draw(); if (abroad().some((code) => !loaded[code])) render(); });
