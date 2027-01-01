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
export const EVERY = [2, 366]; // every Nth day
// Four styles: thin, bold, and the same two lighter. Each can be changed, and then it changes wherever it is used.
export const STYLES = [{ grade: -188, black: 100 }, { grade: 150, black: 100 }, { grade: -200, black: 54 }, { grade: 150, black: 54 }];

// The calendar is blocks of "these days look so", in any number and order, and every one can go: days of the week { days },
// the holidays of a country { country }, one day { from, every: 0 }, or every Nth day { from, every }.
// A day that is in no block has the first style, as the year and the months do.
export const defaults = (year, lang, country) => ({
  format: 'horizontal', lang, year, quarters: true, styles: STYLES, blocks: [{ days: [0, 1, 2, 3, 4], style: 0 }, { days: [5, 6], style: 1 }, ...(country ? [{ country, style: 1 }] : [])],
});
// Whose holidays to show first: the country where the clock is set, else the one in the language (en-GB), else none.
export const homeCountry = (zone, languages, zones, codes) => [
  Object.keys(zones).find((code) => zones[code].split(' ').includes(zone)), ...languages.map((tag) => /-([A-Z]{2})$/.exec(tag)?.[1]),
].find((code) => codes.includes(code));
// A day of the week is in one block at most: taken into one, it leaves the other.
export const setWeekday = (state, at, day, on) => ({
  ...state,
  blocks: state.blocks.map((block, i) => {
    if (!block.days) return block;
    const rest = block.days.filter((other) => other !== day);
    return { ...block, days: i === at && on ? [...rest, day].sort() : i === at || on ? rest : block.days };
  }),
});
// A birthday stays on its date; a pattern goes on by itself.
export const withYear = (state, year) => ({
  ...state, year,
  blocks: state.blocks.map((block) => {
    if (!block.from || block.every) return block;
    const [, month, day] = isoDate(block.from).split('-').map(Number);
    return { ...block, from: Math.min(dayNumber(year, month - 1, day), dayNumber(year, month, 0)) };
  }),
});

// The address. Every value is readable: ?format=vertical&blocks=12345.1_67.2_PL.2_2027-02-14.1_2027-01-08.1.14
export function toQuery(state) {
  const block = ({ days, country, from, every, style }) => `${days ? days.map((day) => day + 1).join('') || 0 : country ?? isoDate(from)}.${style + 1}${every ? `.${every}` : ''}`;
  return `?${new URLSearchParams({
    format: state.format, lang: state.lang, year: state.year, quarters: Number(state.quarters),
    blocks: state.blocks.map(block).join('_') || 'none', styles: state.styles.map(({ grade, black }) => `${grade}.${black}`).join('_'),
  })}`;
}

// An address comes from anywhere: what is not understood stays as it is by default.
export function fromQuery(text, base, known) {
  const query = new URLSearchParams(text);
  const get = (name) => query.get(name) ?? '';
  const state = { ...base };
  for (const [name, allowed] of [['format', ['horizontal', 'vertical']], ['lang', LANGUAGES]]) if (allowed.includes(get(name))) state[name] = get(name);
  const year = Number(get('year'));
  if (Number.isInteger(year) && year >= known.firstYear && year <= known.lastYear) state.year = year;
  if (/^[01]$/.test(get('quarters'))) state.quarters = get('quarters') === '1';
  const within = (value, [low, high]) => Math.min(high, Math.max(low, Number(value)));
  const styles = get('styles').split('_').map((item) => /^(-?\d{1,3})\.(\d{1,3})$/.exec(item));
  if (styles.length === STYLES.length && styles.every(Boolean)) state.styles = styles.map(([, grade, black]) => ({ grade: within(grade, GRADE), black: within(black, BLACK) }));
  const taken = new Set();
  const blocks = get('blocks').split('_').slice(0, 366).flatMap((item) => {
    const [, what, look, every = 0] = /^([A-Z]{2}|0|[1-7]{1,7}|\d{4}-\d\d-\d\d)\.([1-4])(?:\.(\d{1,3}))?$/.exec(item) ?? [];
    const style = look - 1;
    if (/^\d{1,7}$/.test(what)) {
      const days = [...new Set(what)].map((digit) => digit - 1).filter((day) => day >= 0 && !taken.has(day)).sort();
      for (const day of days) taken.add(day);
      return [{ days, style }];
    }
    if (known.codes.includes(what)) return [{ country: what, style }];
    const from = what && fromIso(what);
    return !from || (every && (every < EVERY[0] || every > EVERY[1])) ? [] : [{ from, every: Number(every), style }];
  });
  if (blocks.length || get('blocks') === 'none') state.blocks = blocks;
  return state;
}

// Of two blocks with the same day the lower one wins. holidays: { country: { year: ['01-06', …] } }
export function styleOf(state, holidays, number) {
  const date = isoDate(number).slice(5);
  const block = state.blocks.findLast(({ days, country, from, every }) => (days ? days.includes(weekday(number)) : country
    ? holidays[country]?.[state.year]?.includes(date)
    : every ? number >= from && (number - from) % every === 0 : number === from));
  return block?.style ?? 0;
}

const MONTHS = {
  be: 'Сту Лют Сак Кра Тра Чэр Ліп Жні Вер Кас Ліс Сне',
  pl: 'Sty Lut Mar Kwi Maj Cze Lip Sie Wrz Paź Lis Gru',
  en: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec',
  uk: 'Січ Лют Бер Кві Тра Чер Лип Сер Вер Жов Лис Гру',
};
export const WEEK = {
  be: 'Пн Аў Ср Чц Пт Сб Нд',
  pl: 'Pn Wt Śr Cz Pt So Nd',
  en: 'Mo Tu We Th Fr Sa Su',
  uk: 'Пн Вт Ср Чт Пт Сб Нд',
};
export const LANGUAGES = Object.keys(WEEK);
const PT = 25.4 / 72;
const CAP = 0.711; // the height of a digit, in the size of the type
const DIGIT = words[0][0] / unitsPerEm;

// A month or a day of the week is set whole, with its kerning; a number digit by digit. In units of the type.
export function typeset(text) {
  let advance = 0;
  const places = (words[text] ? [words[text]] : [...text].map((character) => words[character])).flatMap(([width, ...pairs]) => {
    const at = pairs.flatMap((glyph, i) => (i % 2 ? [] : [[glyph, advance + pairs[i + 1]]]));
    advance += width;
    return at;
  });
  return { advance, places };
}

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
  const quarter = state.quarters ? 8 : 0; // what stands between quarters besides the step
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
    put(year, side, top + cap, 0);
    months.forEach((name, month) => {
      put(name, side, foot(month), 0);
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
    put(year, side + 4 * digit, top + cap, 0, end);
    for (let row = 0; row < rows; row += 1) put(WEEK[lang].split(' ')[row % 7], side + 4 * digit, foot(row), state.blocks.find(({ days }) => days?.includes(row % 7))?.style ?? 0, end);
    months.forEach((name, month) => {
      put(name, right(month), top + cap, 0, end);
      days(month, (day) => [right(month), foot(first[month] + day - 1)]);
    });
    cell = { width: column, height: step };
  }
  // Text becomes glyphs, each with its left edge.
  const scale = size / unitsPerEm;
  for (const item of texts) {
    const { advance, places } = typeset(item.text);
    item.width = advance * scale;
    item.left = item.x - (item.end || (!wide && item.number) ? item.width : 0);
    item.glyphs = places.map(([glyph, x]) => [glyph, item.left + x * scale]);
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
// What is really drawn of a number, [left, bottom, right, top]: a digit does not stand in the middle of its own width.
export function ink(text, grade) {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [glyph, shift] of typeset(text).places) {
    let last;
    for (const [, ...p] of outline(glyph, grade)) {
      const at = p.length === 4 ? [0.25, 0.5, 0.75, 1].map((k) => [0, 1].map((i) => (1 - k) ** 2 * last[i] + 2 * k * (1 - k) * p[i] + k * k * p[i + 2])) : p.length ? [p] : [];
      for (const [x, y] of at) { box[0] = Math.min(box[0], shift + x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], shift + x); box[3] = Math.max(box[3], y); }
      if (p.length) last = p.slice(-2);
    }
  }
  return box;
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
