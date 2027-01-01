import {
  BLACK, GRADE, MAX_STYLES, dayNumber, defaults, deleteStyle, fromQuery, gray, isoDate, layout, nextStyles, ordinaryStyle, outline, pdf, svg, toQuery, yearFor,
} from './calendar.js';
import { countries, firstYear, lastYear } from './countries.js';
import { unitsPerEm, words } from './glyphs.js';

const TEXT = {
  be: {
    home: 'Алесь Кароза', title: (year) => `Каляндар на ${year}`, page: 'Каляндар на год для друку',
    old: (year) => `Гэта каляндар на ${year}.`, renew: (year) => `Зрабіць такі ж на ${year}`, renewed: (year) => `Цяпер каляндар на ${year}`,
    format: 'Фармат', vertical: 'Вертыкальны', horizontal: 'Гарызантальны',
    looks: 'Выгляд дзён', weekdays: 'Пн–Пт', weekends: 'Сб–Нд', holidays: 'Святы',
    style: (n) => `стыль ${n}`, addStyle: 'Дадаць стыль', thin: 'Тонкі', bold: 'Тоўсты', gray: 'Шэры', black: 'Чорны',
    weight: 'Таўшчыня', shade: 'Чарната', deleteStyle: 'Выдаліць стыль', styleDeleted: 'Стыль выдалены',
    country: 'Каляндар святаў', none: 'Без святаў', failed: 'Святы не загрузіліся.', again: 'Паспрабаваць яшчэ раз',
    check: 'Святы могуць змяніцца: перад друкам правер важныя для цябе.', source: 'Крыніца',
    days: 'Іншыя дні', click: 'Дзень можна адзначыць і націскам на аркушы.', addDay: 'Дадаць дзень', date: 'Дата', repeat: 'Паўтор', remove: 'Прыбраць дзень', removed: 'Дзень прыбраны',
    once: 'Адзін раз', every: (n) => ({ 7: 'Раз на тыдзень', 14: 'Раз на 2 тыдні', 21: 'Раз на 3 тыдні', 28: 'Раз на 4 тыдні' })[n] ?? `Кожны ${n}-${n % 10 === 2 || n % 10 === 3 ? (n % 100 === 12 || n % 100 === 13 ? 'ы' : 'і') : 'ы'} дзень`,
    download: 'Спампаваць PDF', size: (w, h) => `A2, ${w} × ${h} мм`, downloading: (file) => `Спампоўваецца ${file}`,
    share: 'Скапіяваць спасылку', copied: 'Спасылка скапіяваная', copy: 'Скапіюй спасылку', undo: 'Вярнуць',
  },
  en: {
    home: 'Aleś Karoza', title: (year) => `Calendar for ${year}`, page: 'Year calendar for print',
    old: (year) => `This calendar is for ${year}.`, renew: (year) => `Make the same for ${year}`, renewed: (year) => `The calendar is for ${year} now`,
    format: 'Format', vertical: 'Vertical', horizontal: 'Horizontal',
    looks: 'Look of the days', weekdays: 'Mon–Fri', weekends: 'Sat–Sun', holidays: 'Holidays',
    style: (n) => `style ${n}`, addStyle: 'Add a style', thin: 'Thin', bold: 'Bold', gray: 'Gray', black: 'Black',
    weight: 'Weight', shade: 'Blackness', deleteStyle: 'Delete style', styleDeleted: 'Style deleted',
    country: 'Holiday calendar', none: 'No holidays', failed: 'The holidays did not load.', again: 'Try again',
    check: 'Holidays can change: check the ones that matter to you before printing.', source: 'Source',
    days: 'Other days', click: 'You can also click a day on the sheet.', addDay: 'Add a day', date: 'Date', repeat: 'Repeat', remove: 'Remove the day', removed: 'Day removed',
    once: 'Once', every: (n) => ({ 7: 'Every week', 14: 'Every 2 weeks', 21: 'Every 3 weeks', 28: 'Every 4 weeks' })[n] ?? `Every ${n}${({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? 'th'} day`,
    download: 'Download PDF', size: (w, h) => `A2, ${w} × ${h} mm`, downloading: (file) => `Downloading ${file}`,
    share: 'Copy link', copied: 'Link copied', copy: 'Copy the link', undo: 'Undo',
  },
};
const REPEATS = [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14, 21, 28];
const $ = (id) => document.getElementById(id);

const language = (navigator.languages ?? [navigator.language]).map((tag) => tag.toLowerCase().split('-')[0]).find((tag) => tag in TEXT) ?? 'en';
const thisYear = () => Math.min(lastYear, Math.max(firstYear, yearFor(new Date())));
const known = { firstYear, lastYear, codes: countries.en.map(([code]) => code) };

let state = fromQuery(location.search, defaults(thisYear(), language), known);
let open = ''; // the row whose added style is being tuned
let sheet;
const loaded = {}; // country: its holidays, or null when they did not load
const t = () => TEXT[state.lang];
const holidays = () => loaded[state.country];

async function load(code) {
  if (!code || loaded[code]) return;
  try {
    const answer = await fetch(`/lab/year-calendar/holidays/${code}.json`);
    if (!answer.ok) throw new Error(answer.status);
    loaded[code] = await answer.json();
  } catch { loaded[code] = null; }
}

// Everything that changes the calendar goes through here: the address always says what is on the screen.
function change(next, focus) {
  state = { ...state, ...next };
  history.replaceState(null, '', toQuery(state));
  show(focus);
  if (state.country && !(state.country in loaded)) load(state.country).then(() => show());
}
function changeWithUndo(next, message, focus) {
  const before = state;
  change(next, focus);
  toast(message, () => { open = ''; change(before); });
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
const sample = (style) => {
  const [advance, glyph] = words[1];
  const path = (index, x) => `<path transform="translate(${x})" d="${outline(index, style.grade).map(([command, ...p]) => command + p.join(' ')).join('')}"/>`;
  return `<svg viewBox="0 0 ${2 * advance} ${unitsPerEm * 0.75}" aria-hidden="true"><g fill="#000" fill-opacity="${1 - gray(style)}" transform="translate(0 ${unitsPerEm * 0.73}) scale(1 -1)">${path(glyph, 0)}${path(words[2][1], advance)}</g></svg>`;
};
const slider = (index, name, [low, high], from, to, label) => `<label><span aria-hidden="true">${from}</span><input type="range" data-key="${name}-${open}" data-tune="${name}" data-style="${index}" aria-label="${label}" min="${low}" max="${high}" value="${state.styles[index][name]}"><span aria-hidden="true">${to}</span></label>`;
function looks(row, name, chosen, disabled, end = '') {
  const s = t();
  const circles = state.styles.map((style, i) => `<label class="pick"><input type="radio" name="${row}" value="${i}" data-key="${row}-${i}" aria-label="${name}, ${s.style(i + 1)}"${i === chosen ? ' checked' : ''}><span>${sample(style)}</span></label>`).join('');
  const plus = state.styles.length < MAX_STYLES ? `<button type="button" class="plus" data-plus="${row}" data-key="plus-${row}" aria-label="${s.addStyle}" title="${s.addStyle}">+</button>` : '';
  const tune = open === row && chosen > 1 && !disabled ? `<div class="tune">${slider(chosen, 'grade', GRADE, s.thin, s.bold, s.weight)}${slider(chosen, 'black', BLACK, s.gray, s.black, s.shade)}<button type="button" class="textual" data-delete="${chosen}" data-key="delete-style">${s.deleteStyle}</button></div>` : '';
  return `<fieldset class="looks"${disabled ? ' disabled' : ''}>${end ? '' : `<span class="name" aria-hidden="true">${name}</span>`}${circles}${plus}${end}</fieldset>${tune}`;
}

function controls() {
  const s = t();
  const current = thisYear();
  const day = ({ from, every, style }, i) => `<div class="day" data-day="${i}"><div class="when">
      <input type="date" data-date="${i}" data-key="date-${i}" aria-label="${s.date}" required value="${isoDate(from)}" min="${state.year}-01-01" max="${state.year}-12-31">
      <select data-repeat="${i}" data-key="repeat-${i}" aria-label="${s.repeat}">${[...new Set([...REPEATS, every])].sort((a, b) => a - b).map((n) => `<option value="${n}"${n === every ? ' selected' : ''}>${n ? s.every(n) : s.once}</option>`).join('')}</select>
    </div>${looks(`day-${i}`, `${s.date} ${isoDate(from)}`, style, false, `<button type="button" class="remove" data-remove="${i}" aria-label="${s.remove}" title="${s.remove}">×</button>`)}</div>`;
  return `<h1>${s.title(state.year)}</h1>
  ${state.year === current ? '' : `<p class="note">${s.old(state.year)} <button type="button" class="textual" data-renew>${s.renew(current)}</button></p>`}
  <section class="group" aria-label="${s.format}"><h2>${s.format}</h2><div class="formats" role="radiogroup" aria-label="${s.format}">${['vertical', 'horizontal'].map((format) => `<label class="pick"><input type="radio" name="format" value="${format}" data-key="${format}"${state.format === format ? ' checked' : ''}><span><i class="${format}"></i>${s[format]}</span></label>`).join('')}</div></section>
  <section class="group" aria-label="${s.looks}"><h2>${s.looks}</h2>${['weekdays', 'weekends', 'holidays'].map((row) => looks(row, s[row], state[row], row === 'holidays' && !state.country)).join('')}</section>
  <section class="group"><h2><label for="country">${s.country}</label></h2>
    <select id="country" data-key="country"><option value="">${s.none}</option>${countries[state.lang].map(([code, name]) => `<option value="${code}"${code === state.country ? ' selected' : ''}>${name}</option>`).join('')}</select>
    ${state.country && loaded[state.country] === null ? `<p class="error" role="alert">${s.failed} <button type="button" class="textual" data-again>${s.again}</button></p>` : ''}
    ${state.country ? `<p class="hint">${s.check} ${s.source}: <a href="https://github.com/commenthol/date-holidays">date-holidays</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></p>` : ''}</section>
  <section class="group" aria-label="${s.days}"><h2>${s.days}</h2>${state.days.map(day).join('')}
    <button type="button" class="add" data-add data-key="add">${s.addDay}</button>${clickable() ? `<p class="hint">${s.click}</p>` : ''}</section>`;
}

// A day on the sheet can be pressed only where it is big enough for a finger or a pointer.
const clickable = () => Boolean(sheet) && matchMedia('(min-width: 861px)').matches;

function show(focus) {
  const s = t();
  document.documentElement.lang = state.lang;
  document.title = `${s.page}, ${state.year}`;
  // While the holidays are on their way the sheet stays as it was.
  if (!state.country || state.country in loaded) {
    sheet = layout(state, holidays());
    $('sheet').setAttribute('viewBox', `0 0 ${sheet.width} ${sheet.height}`);
    $('sheet').innerHTML = `<rect width="${sheet.width}" height="${sheet.height}" fill="#fff"/>${svg(sheet, state.styles)}<rect class="ring" visibility="hidden" rx="3"/>`;
    $('sheet').classList.toggle('days', clickable());
  }
  $('sheet').setAttribute('aria-label', s.title(state.year));
  const key = focus ?? document.activeElement?.dataset?.key;
  const scroll = $('controls').scrollTop;
  $('top').innerHTML = `<a href="/">${s.home}</a><div>${Object.keys(TEXT).map((lang) => `<button type="button" data-lang="${lang}" data-key="lang-${lang}" aria-pressed="${lang === state.lang}" lang="${lang}" aria-label="${{ be: 'Беларуская', en: 'English' }[lang]}">${lang.toUpperCase()}</button>`).join('')}</div>`;
  $('controls').innerHTML = controls();
  const [w, h] = state.format === 'horizontal' ? [594, 420] : [420, 594];
  $('bar').innerHTML = `<button type="button" id="download" data-key="download">${s.download}<small>${s.size(w, h)}</small></button><button type="button" id="share" data-key="share">${s.share}</button>`;
  $('controls').scrollTop = scroll;
  if (key) document.querySelector(`[data-key="${key}"]`)?.focus({ preventScroll: focus === undefined });
}

const daysWith = (i, next) => state.days.map((day, at) => (at === i ? { ...day, ...next } : day));
// A new day gets a look that differs from the one it has, so it is seen at once.
function addDay(number) {
  const style = ordinaryStyle(state, holidays(), number) === 1 ? 0 : 1;
  change({ days: [...state.days, { from: number, every: 0, style }] }, `date-${state.days.length}`);
}

$('controls').addEventListener('change', ({ target }) => {
  const { name, value, dataset } = target;
  if (name === 'format') change({ format: value });
  else if (target.id === 'country') change({ country: value });
  else if (dataset.date) {
    const number = Date.parse(value) / 864e5;
    if (target.checkValidity()) change({ days: daysWith(Number(dataset.date), { from: number }) });
    else target.value = isoDate(state.days[dataset.date].from);
  } else if (dataset.repeat) change({ days: daysWith(Number(dataset.repeat), { every: Number(value) }) });
  else if (dataset.tune) change({});
  else if (name) {
    open = name;
    const style = Number(value);
    change(name.startsWith('day-') ? { days: daysWith(Number(name.slice(4)), { style }) } : { [name]: style });
  }
});
$('controls').addEventListener('input', ({ target }) => {
  const { tune, style } = target.dataset;
  if (!tune) return;
  // The slider itself is left alone while it is being dragged.
  state = { ...state, styles: state.styles.map((old, i) => (i === Number(style) ? { ...old, [tune]: Number(target.value) } : old)) };
  for (const circle of document.querySelectorAll(`.looks input[value="${style}"] + span`)) circle.innerHTML = sample(state.styles[style]);
  if (sheet) $('sheet').innerHTML = `<rect width="${sheet.width}" height="${sheet.height}" fill="#fff"/>${svg(sheet, state.styles)}<rect class="ring" visibility="hidden" rx="3"/>`;
});
$('controls').addEventListener('click', ({ target }) => {
  // A press on the chosen added style opens its settings again.
  if (target.matches('.looks input') && Number(target.value) > 1 && open !== target.name) { open = target.name; show(); return; }
  const button = target.closest('button');
  if (!button) return;
  const { plus, remove } = button.dataset;
  if (plus) {
    const style = state.styles.length;
    open = plus;
    change({ styles: [...state.styles, nextStyles[style - 2]], ...(plus.startsWith('day-') ? { days: daysWith(Number(plus.slice(4)), { style }) } : { [plus]: style }) }, `${plus}-${style}`);
  } else if (button.dataset.delete) {
    const row = open;
    open = '';
    changeWithUndo(deleteStyle(state, Number(button.dataset.delete)), t().styleDeleted, `plus-${row}`);
  } else if (remove) {
    open = '';
    changeWithUndo({ days: state.days.filter((_, i) => i !== Number(remove)) }, t().removed, 'add');
  } else if ('add' in button.dataset) {
    const now = new Date();
    const taken = new Set(state.days.map(({ from }) => from));
    let number = now.getFullYear() === state.year ? dayNumber(state.year, now.getMonth(), now.getDate()) : dayNumber(state.year, 0, 1);
    while (taken.has(number) && isoDate(number + 1).startsWith(String(state.year))) number += 1;
    addDay(number);
  } else if ('again' in button.dataset) { delete loaded[state.country]; change({}); }
  else if ('renew' in button.dataset) {
    // A birthday stays on its date; a pattern goes on by itself.
    const year = thisYear();
    const moved = ({ from, every, style }) => {
      const [, month, day] = isoDate(from).split('-').map(Number);
      return { from: every ? from : Math.min(dayNumber(year, month - 1, day), dayNumber(year, month, 0)), every, style };
    };
    changeWithUndo({ year, days: state.days.map(moved) }, t().renewed(year));
  }
});
$('controls').addEventListener('submit', (event) => event.preventDefault());
$('top').addEventListener('click', ({ target }) => { if (target.dataset.lang) change({ lang: target.dataset.lang }); });

const under = ({ clientX, clientY }) => {
  if (!clickable()) return undefined;
  const { x, y } = new DOMPoint(clientX, clientY).matrixTransform($('sheet').getScreenCTM().inverse());
  return sheet.texts.find((item) => item.number && Math.abs(item.left + item.width / 2 - x) <= sheet.cell.width / 2 && Math.abs(item.y - sheet.cap / 2 - y) <= sheet.cell.height / 2);
};
$('sheet').addEventListener('pointermove', (event) => {
  const item = under(event);
  const ring = $('sheet').querySelector('.ring');
  ring?.setAttribute('visibility', item ? 'visible' : 'hidden');
  if (!item) return;
  const pad = 2.5;
  for (const [name, value] of Object.entries({ x: item.left - pad, y: item.y - sheet.cap - pad, width: item.width + 2 * pad, height: sheet.cap + 2 * pad })) ring.setAttribute(name, value);
});
$('sheet').addEventListener('pointerleave', () => $('sheet').querySelector('.ring')?.setAttribute('visibility', 'hidden'));
$('sheet').addEventListener('click', (event) => {
  const item = under(event);
  if (!item) return;
  const own = state.days.findIndex(({ from, every }) => !every && from === item.number);
  open = '';
  if (own < 0) addDay(item.number);
  else changeWithUndo({ days: state.days.filter((_, i) => i !== own) }, t().removed);
});

$('bar').addEventListener('click', async ({ target }) => {
  const button = target.closest('button');
  if (button?.id === 'download') {
    // The file never goes out with the holidays of another country, or without the ones that were asked for.
    await load(state.country);
    show();
    if (state.country && !holidays()) { toast(t().failed); return; }
    const text = pdf(sheet, state.styles, t().title(state.year));
    const url = URL.createObjectURL(new Blob([Uint8Array.from(text, (character) => character.charCodeAt(0))], { type: 'application/pdf' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: `calendar-${state.year}-a2-${state.format}.pdf` });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast(t().downloading(link.download));
  } else if (button?.id === 'share') {
    const url = location.origin + location.pathname + toQuery(state);
    try { await navigator.clipboard.writeText(url); toast(t().copied); } catch {
      const field = Object.assign(document.createElement('input'), { readOnly: true, value: url });
      field.setAttribute('aria-label', t().copy);
      toast('');
      clearTimeout(timer);
      $('toast').replaceChildren(field);
      field.select();
    }
  }
});
matchMedia('(min-width: 861px)').addEventListener('change', () => show());
addEventListener('popstate', () => { state = fromQuery(location.search, defaults(thisYear(), language), known); change({}); });

show();
load(state.country).then(() => show());
