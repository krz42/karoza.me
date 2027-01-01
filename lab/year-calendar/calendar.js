// The year calendar without a page: what the address says, which day looks how, where everything stands on the sheet, and the PDF.
import { glyphs, unitsPerEm, words } from './glyphs.js';

// Days are whole numbers since 1970, so "every 2nd day" is one remainder.
export const dayNumber = (year, month, day) => Date.UTC(year, month, day) / 864e5;
export const isoDate = (number) => new Date(number * 864e5).toISOString().slice(0, 10);
const fromIso = (text) => {
  const number = Date.parse(`${text}T00:00Z`) / 864e5;
  return Number.isInteger(number) && isoDate(number) === text ? number : null;
};
const monthLength = (year, month) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
export const weekday = (number) => (number + 3) % 7; // 0 is Monday
// From October on, people plan the next year.
export const yearFor = (date) => date.getFullYear() + (date.getMonth() >= 9 ? 1 : 0);

// A style is a grade of the type and a share of black. 54% of black on white has the contrast 4.6 : 1, the least that WCAG AA takes.
export const GRADE = [-200, 150];
export const BLACK = [54, 100];
export const MAX_STYLES = 4;
const LIGHT = { grade: -188, black: 100 };
const HEAVY = { grade: 150, black: 100 };
// The next styles a visitor adds start from these.
export const nextStyles = [{ grade: -200, black: 54 }, { grade: 150, black: 54 }];

export const defaults = (year, lang) => ({
  format: 'horizontal', lang, year, styles: [LIGHT, HEAVY], weekdays: 0, weekends: 1, holidays: 1, country: 'PL', days: [],
});
const ROWS = ['weekdays', 'weekends', 'holidays'];

// The address. Every value is readable: ?format=vertical&country=PL&days=2027-02-14.1_2027-01-08.1.14
export function toQuery(state) {
  const query = new URLSearchParams({ format: state.format, lang: state.lang, year: state.year });
  for (const row of ROWS) query.set(row, state[row] + 1);
  query.set('country', state.country || 'none');
  if (state.styles.length > 2) query.set('styles', state.styles.slice(2).map(({ grade, black }) => `${grade}.${black}`).join('_'));
  if (state.days.length) query.set('days', state.days.map(({ from, every, style }) => `${isoDate(from)}.${style + 1}${every ? `.${every}` : ''}`).join('_'));
  return `?${query}`;
}

// An address comes from anywhere: what is not understood stays as it is by default.
export function fromQuery(text, base, known) {
  const query = new URLSearchParams(text);
  const state = { ...base };
  const pick = (name, allowed) => { if (allowed.includes(query.get(name))) state[name] = query.get(name); };
  pick('format', ['horizontal', 'vertical']);
  pick('lang', ['be', 'en']);
  const year = Number(query.get('year'));
  if (Number.isInteger(year) && year >= known.firstYear && year <= known.lastYear) state.year = year;
  const country = query.get('country');
  if (country === 'none') state.country = '';
  else if (known.codes.includes(country)) state.country = country;
  const within = (value, [low, high]) => Math.min(high, Math.max(low, Number(value)));
  const added = [...(query.get('styles') ?? '').matchAll(/(?:^|_)(-?\d{1,3})\.(\d{1,3})(?=_|$)/g)].slice(0, MAX_STYLES - 2)
    .map(([, grade, black]) => ({ grade: within(grade, GRADE), black: within(black, BLACK) }));
  state.styles = [LIGHT, HEAVY, ...added];
  const style = (value) => (/^[1-4]$/.test(value ?? '') && value <= state.styles.length ? value - 1 : null);
  for (const row of ROWS) state[row] = style(query.get(row)) ?? state[row];
  state.days = (query.get('days') ?? '').split('_').slice(0, 366).flatMap((item) => {
    const [, date, look, every] = /^(\d{4}-\d\d-\d\d)\.([1-4])(?:\.(\d{1,3}))?$/.exec(item) ?? [];
    const from = date && fromIso(date);
    if (!from || style(look) === null || (every && (every < 2 || every > 366))) return [];
    return [{ from, every: Number(every ?? 0), style: style(look) }];
  });
  return state;
}

// A day of one's own wins over a holiday, a holiday over the weekend; of two such days the later in the list wins.
export function ordinaryStyle(state, holidays, number) {
  if (holidays?.[state.year]?.includes(isoDate(number).slice(5))) return state.holidays;
  return weekday(number) > 4 ? state.weekends : state.weekdays;
}
export function styleOf(state, holidays, number) {
  const own = state.days.findLast(({ from, every }) => (every ? number >= from && (number - from) % every === 0 : number === from));
  return own ? own.style : ordinaryStyle(state, holidays, number);
}
export function deleteStyle(state, index) {
  const other = (style, instead) => (style === index ? instead : style - (style > index));
  return {
    ...state,
    styles: state.styles.filter((_, i) => i !== index),
    weekdays: other(state.weekdays, 0), weekends: other(state.weekends, 1), holidays: other(state.holidays, 1),
    days: state.days.map((day) => ({ ...day, style: other(day.style, 1) })),
  };
}

const MONTHS = { be: 'Сту Лют Сак Кра Тра Чэр Ліп Жні Вер Кас Ліс Сне', en: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec' };
const WEEK = { be: 'Пн Аў Ср Чц Пт Сб Нд', en: 'Mo Tu We Th Fr Sa Su' };
const PT = 25.4 / 72;
const CAP = 0.711; // the height of a digit, in the size of the type
const DIGIT = words[0][0] / unitsPerEm;

// Where everything stands on A2, in millimetres; y is the foot of the text. Margins are measured to the ink.
// The year is as far from January as one quarter from the next.
export function layout(state, holidays) {
  const { year, lang } = state;
  const wide = state.format === 'horizontal';
  const [width, height] = wide ? [594, 420] : [420, 594];
  const points = wide ? 29 : 24;
  const size = points * PT;
  const cap = CAP * size;
  const digit = DIGIT * size;
  const quarter = 8; // what stands between quarters besides the step
  const months = MONTHS[lang].split(' ');
  const texts = [];
  const put = (text, x, y, style, more) => texts.push({ text: String(text), x, y, style, ...more });
  const days = (month, place) => {
    for (let day = 1; day <= monthLength(year, month); day += 1) {
      const number = dayNumber(year, month, day);
      put(day, ...place(day, number), styleOf(state, holidays, number), { number });
    }
  };
  let cell;
  if (wide) {
    const [side, top, names] = [28, 34, 42];
    const step = (height - 2 * top - cap - 4 * quarter) / 12;
    // An equal gap between the numbers, so the columns of 1–9 are narrower.
    const gap = (width - 2 * side - names - 53 * digit) / 30.5;
    const left = (day) => side + names + gap / 2 + (day - 1) * (digit + gap) + Math.max(0, day - 10) * digit;
    const foot = (month) => top + cap + (month + 1) * step + (Math.floor(month / 3) + 1) * quarter;
    put(year, side, top + cap, state.weekdays);
    months.forEach((name, month) => {
      put(name, side, foot(month), state.weekdays);
      days(month, (day) => [left(day), foot(month)]);
    });
    cell = { width: 2 * digit + gap, height: step };
  } else {
    const [side, top, under] = [22, 42, 9];
    const first = months.map((_, month) => weekday(dayNumber(year, month, 1)));
    const rows = Math.max(...first.map((skip, month) => skip + monthLength(year, month)));
    const step = (height - 2 * top - 2 * cap - under) / (rows - 1);
    const column = (width - 2 * side - 4 * digit - 4 * quarter) / 12;
    const right = (month) => side + 4 * digit + (month + 1) * column + (Math.floor(month / 3) + 1) * quarter;
    const foot = (row) => top + 2 * cap + under + row * step;
    const end = { end: true };
    put(year, side + 4 * digit, top + cap, state.weekdays, end);
    for (let row = 0; row < rows; row += 1) put(WEEK[lang].split(' ')[row % 7], side + 4 * digit, foot(row), row % 7 > 4 ? state.weekends : state.weekdays, end);
    months.forEach((name, month) => {
      put(name, right(month), top + cap, state.weekdays, end);
      days(month, (day) => [right(month), foot(first[month] + day - 1)]);
    });
    cell = { width: column, height: step };
  }
  // Text becomes glyphs, each with its left edge.
  const scale = size / unitsPerEm;
  for (const item of texts) {
    const parts = words[item.text] ? [words[item.text]] : [...item.text].map((character) => words[character]);
    const total = parts.reduce((sum, [advance]) => sum + advance, 0) * scale;
    let x = item.x - (item.end || (!wide && item.number) ? total : 0);
    item.left = x;
    item.width = total;
    item.glyphs = parts.flatMap(([advance, ...pairs]) => {
      const at = [];
      for (let i = 0; i < pairs.length; i += 2) at.push([pairs[i], x + pairs[i + 1] * scale]);
      x += advance * scale;
      return at;
    });
  }
  return { width, height, size, cap, scale, cell, texts };
}

// The outline of a glyph at any grade: between the three drawn ones it changes evenly.
export function outline(glyph, grade) {
  const [commands, light, normal, heavy] = glyphs[glyph];
  const [from, to, share] = grade < 0 ? [light, normal, (grade + 200) / 200] : [normal, heavy, grade / 150];
  let i = 0;
  const point = () => { const value = Math.round((from[i] + (to[i] - from[i]) * share) * 10) / 10; i += 1; return value; };
  return [...commands].map((command) => [command, ...Array.from({ length: { M: 2, L: 2, Q: 4, Z: 0 }[command] }, point)]);
}
export const gray = ({ black }) => Math.round((1 - black / 100) * 1000) / 1000;

export function svg(sheet, styles, prefix = 's') {
  const used = new Set();
  const body = sheet.texts.map((item) => `<g fill="rgb(${Array(3).fill(Math.round(gray(styles[item.style]) * 255))})">${item.glyphs.map(([glyph, x]) => {
    const id = `${prefix}${item.style}-${glyph}`;
    used.add(id);
    return `<use href="#${id}" transform="translate(${x.toFixed(3)} ${item.y.toFixed(3)}) scale(${sheet.scale.toFixed(7)} ${(-sheet.scale).toFixed(7)})"/>`;
  }).join('')}</g>`).join('');
  const shapes = [...used].map((id) => {
    const [style, glyph] = id.slice(prefix.length).split('-');
    return `<path id="${id}" d="${outline(glyph, styles[style].grade).map(([command, ...points]) => command + points.join(' ')).join('')}"/>`;
  }).join('');
  return `<defs>${shapes}</defs>${body}`;
}

// One page of exactly A2, black and grey outlines, no fonts: what a print shop takes.
export function pdf(sheet, styles, title) {
  const unit = 72 / 25.4;
  const round = (value) => Number(value.toFixed(4));
  const box = `[0 0 ${round(sheet.width * unit)} ${round(sheet.height * unit)}]`;
  const names = new Map();
  let page = `${round(unit)} 0 0 ${round(unit)} 0 0 cm\n`;
  for (const item of sheet.texts) {
    for (const [glyph, x] of item.glyphs) {
      const name = `G${item.style}x${glyph}`;
      names.set(name, [glyph, styles[item.style]]);
      page += `q ${sheet.scale.toFixed(7)} 0 0 ${sheet.scale.toFixed(7)} ${round(x)} ${round(sheet.height - item.y)} cm /${name} Do Q\n`;
    }
  }
  const objects = [];
  const add = (body) => objects.push(body);
  const stream = (more, body) => add(`<< ${more} /Length ${body.length} >>\nstream\n${body}\nendstream`);
  const forms = [...names].map(([name, [glyph, style]], i) => `/${name} ${i + 6} 0 R`);
  const utf16 = [...`\uFEFF${title}`].map((character) => character.charCodeAt(0).toString(16).padStart(4, '0')).join('');
  add('<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None /DisplayDocTitle true >> >>');
  add('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  add(`<< /Type /Page /Parent 2 0 R /MediaBox ${box} /TrimBox ${box} /Contents 4 0 R /Resources << /XObject << ${forms.join(' ')} >> >> >>`);
  stream('', page);
  add(`<< /Title <${utf16}> /Producer (karoza.me/lab/year-calendar) >>`);
  for (const [glyph, style] of names.values()) {
    let x = 0;
    let y = 0;
    const path = outline(glyph, style.grade).map(([command, ...p]) => {
      if (command === 'Z') return 'h';
      const end = p.slice(-2);
      // PDF has only cubic curves.
      const cubic = command === 'Q' && [x + 2 * (p[0] - x) / 3, y + 2 * (p[1] - y) / 3, p[2] + 2 * (p[0] - p[2]) / 3, p[3] + 2 * (p[1] - p[3]) / 3].map((v) => Number(v.toFixed(1)));
      [x, y] = end;
      return command === 'M' ? `${end.join(' ')} m` : command === 'L' ? `${end.join(' ')} l` : `${cubic.join(' ')} ${end.join(' ')} c`;
    }).join('\n');
    stream('/Type /XObject /Subtype /Form /BBox [-500 -1000 4000 3000]', `${gray(style)} g\n${path}\nf`);
  }
  let file = '%PDF-1.4\n';
  const places = objects.map((body, i) => { const at = file.length; file += `${i + 1} 0 obj\n${body}\nendobj\n`; return at; });
  const start = file.length;
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${places.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('')}`;
  return `${file}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${start}\n%%EOF\n`;
}
