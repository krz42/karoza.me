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

export const FORMATS = ['horizontal', 'vertical']; // the first is the default

// The calendar is blocks of "these days look so", in any number and order, and every one can go: days of the week { days },
// the holidays of a country { country }, one day { from, every: 0 }, or every Nth day { from, every }.
// A day that is in no block has the first style, as the year and the months do.
export const defaults = (year, lang, country, first = 0) => ({
  format: FORMATS[0], lang, year, first, quarters: true, styles: STYLES, blocks: [{ days: [0, 1, 2, 3, 4], style: 0 }, { days: [5, 6], style: 1 }, ...(country ? [{ country, style: 1 }] : [])],
});
// Whose holidays to show first: the country where the clock is set, else the one in the language (en-GB), else none.
export const homeCountry = (zone, languages, zones, codes) => [
  Object.keys(zones).find((code) => zones[code].split(' ').includes(zone)), ...languages.map((tag) => /-([A-Z]{2})$/.exec(tag)?.[1]),
].find((code) => codes.includes(code));
// A week starts on Monday, Sunday or Saturday; 0 is Monday. This is the order of its days.
export const FIRSTS = [0, 6, 5];
export const weekFrom = (first) => [0, 1, 2, 3, 4, 5, 6].map((day) => (day + first) % 7);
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

// The address reads like a sentence: a style, and what has it. ?year=2027&lang=be&thin=mon-fri&bold=sat-sun,PL,02-14&pale=every-14-from-01-08
// The blocks stand in their order, as a lower one wins; a style may come twice. What is as by default is left out,
// but not the year, the language, the days and the holidays: for another visitor they would be others.
const LOOKS = ['thin', 'bold', 'pale', 'bold-pale']; // the styles
const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const MOST = 366; // blocks an address may bring
const NO_DAY = 'no-day'; // a block of days of the week where none is chosen
const same = (a, b) => a.grade === b.grade && a.black === b.black;

// [0, 1, 2, 4] is mon-wed.fri
const writeDays = (days) => days.filter((day) => !days.includes(day - 1)).map((first) => {
  let last = first;
  while (days.includes(last + 1)) last += 1;
  return first === last ? DAYS[first] : `${DAYS[first]}-${DAYS[last]}`;
}).join('.') || NO_DAY;
function readDays(text) {
  if (text === NO_DAY) return [];
  const days = text.split('.').flatMap((part) => {
    const [first, last = first, more] = part.split('-').map((name) => DAYS.indexOf(name));
    return first < 0 || last < first || more !== undefined ? [NaN] : DAYS.map((_, day) => day).slice(first, last + 1);
  });
  return days.some(Number.isNaN) ? null : [...new Set(days)].sort();
}

export function toQuery(state) {
  const date = (number) => isoDate(number).replace(`${state.year}-`, '');
  const block = ({ days, country, from, every }) => (days ? writeDays(days) : country ?? `${every ? `every-${every}-from-` : ''}${date(from)}`);
  const parts = [`year=${state.year}`];
  if (state.format !== FORMATS[0]) parts.push(`format=${state.format}`);
  if (!state.quarters) parts.push('quarters=off');
  if (state.first) parts.push(`week=${DAYS[state.first]}`);
  parts.push(`lang=${state.lang}`);
  state.blocks.forEach((item, i) => {
    if (i && state.blocks[i - 1].style === item.style) parts.push(`${parts.pop()},${block(item)}`);
    else parts.push(`${LOOKS[item.style]}=${block(item)}`);
  });
  if (!state.blocks.length) parts.push('days=none');
  state.styles.forEach(({ grade, black }, i) => {
    if (grade !== STYLES[i].grade) parts.push(`${LOOKS[i]}-grade=${grade}`);
    if (black !== STYLES[i].black) parts.push(`${LOOKS[i]}-black=${black}`);
  });
  return `?${parts.join('&')}`;
}

// An address comes from anywhere: what is not understood stays as it is by default.
export function fromQuery(text, base, known) {
  const query = new URLSearchParams(text);
  const get = (name) => query.get(name) ?? '';
  const state = { ...base };
  for (const [name, allowed] of [['format', FORMATS], ['lang', LANGUAGES]]) if (allowed.includes(get(name))) state[name] = get(name);
  const year = Number(get('year'));
  if (Number.isInteger(year) && year >= known.firstYear && year <= known.lastYear) state.year = year;
  if (get('quarters') === 'off') state.quarters = false;
  // An address of a whole calendar has its year; if it says nothing of the week, that starts on Monday for everyone.
  const first = DAYS.indexOf(get('week'));
  if (FIRSTS.includes(first)) state.first = first;
  else if (query.has('year')) state.first = 0;
  const number = (name, [low, high], otherwise) => (/^-?\d{1,3}$/.test(get(name)) ? Math.min(high, Math.max(low, Number(get(name)))) : otherwise);
  const styles = base.styles.map(({ grade, black }, i) => ({ grade: number(`${LOOKS[i]}-grade`, GRADE, grade), black: number(`${LOOKS[i]}-black`, BLACK, black) }));
  if (!styles.every((style, i) => same(style, base.styles[i]))) state.styles = styles;
  const taken = new Set();
  const items = [...query].filter(([name]) => LOOKS.includes(name)).flatMap(([name, value]) => value.split(',').map((item) => [item, LOOKS.indexOf(name)]));
  const blocks = items.slice(0, MOST).flatMap(([item, style]) => {
    if (known.codes.includes(item)) return [{ country: item, style }];
    const [, every = 0, own = `${state.year}-`, rest] = /^(?:every-(\d{1,3})-from-)?(\d{4}-)?(\d\d-\d\d)$/.exec(item) ?? [];
    if (rest) {
      const from = fromIso(own + rest);
      return from === null || (every && (every < EVERY[0] || every > EVERY[1])) ? [] : [{ from, every: Number(every), style }];
    }
    const days = readDays(item)?.filter((day) => !taken.has(day));
    for (const day of days ?? []) taken.add(day);
    return days ? [{ days, style }] : [];
  });
  if (blocks.length || get('days') === 'none') state.blocks = blocks;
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
  be: 'Сту Лют Сак Кра Май Чэр Ліп Жні Вер Кас Ліс Сне',
  'be-latn': 'Stu Lut Sak Kra Tra Čer Lip Žni Vier Kas Lis Śnie',
  cs: 'Led Úno Bře Dub Kvě Čvn Čvc Srp Zář Říj Lis Pro',
  de: 'Jan Feb Mär Apr Mai Jun Jul Aug Sep Okt Nov Dez',
  et: 'Jaan Veebr Märts Apr Mai Juuni Juuli Aug Sept Okt Nov Dets',
  en: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec',
  es: 'Ene Feb Mar Abr May Jun Jul Ago Sep Oct Nov Dic',
  fr: 'Janv Févr Mars Avr Mai Juin Juil Août Sept Oct Nov Déc',
  it: 'Gen Feb Mar Apr Mag Giu Lug Ago Set Ott Nov Dic',
  lv: 'Jan Feb Mar Apr Mai Jūn Jūl Aug Sep Okt Nov Dec',
  lt: 'Sau Vas Kov Bal Geg Bir Lie Rgp Rgs Spa Lap Gru',
  hu: 'Jan Feb Már Ápr Máj Jún Júl Aug Szept Okt Nov Dec',
  nl: 'Jan Feb Mrt Apr Mei Jun Jul Aug Sep Okt Nov Dec',
  pl: 'Sty Lut Mar Kwi Maj Cze Lip Sie Wrz Paź Lis Gru',
  pt: 'Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez',
  ro: 'Ian Feb Mar Apr Mai Iun Iul Aug Sep Oct Nov Dec',
  sr: 'Јан Феб Мар Апр Мај Јун Јул Авг Сеп Окт Нов Дец',
  'sr-latn': 'Jan Feb Mar Apr Maj Jun Jul Avg Sep Okt Nov Dec',
  sv: 'Jan Feb Mar Apr Maj Jun Jul Aug Sep Okt Nov Dec',
  uk: 'Січ Лют Бер Кві Тра Чер Лип Сер Вер Жов Лис Гру',
};
export const WEEK = {
  be: 'Пн Аў Ср Чц Пт Сб Нд',
  'be-latn': 'Pn Aŭ Sr Čc Pt Sb Nd',
  cs: 'Po Út St Čt Pá So Ne',
  de: 'Mo Di Mi Do Fr Sa So',
  et: 'E T K N R L P',
  en: 'Mo Tu We Th Fr Sa Su',
  es: 'Lu Ma Mi Ju Vi Sa Do',
  fr: 'Lu Ma Me Je Ve Sa Di',
  it: 'Lu Ma Me Gi Ve Sa Do',
  lv: 'Pr Ot Tr Ce Pk Se Sv',
  lt: 'Pr An Tr Kt Pn Št Sk',
  hu: 'H K Sze Cs P Szo V',
  nl: 'Ma Di Wo Do Vr Za Zo',
  pl: 'Pn Wt Śr Cz Pt So Nd',
  pt: 'Seg Ter Qua Qui Sex Sáb Dom',
  ro: 'Lu Ma Mi Jo Vi Sâ Du',
  sr: 'По Ут Ср Че Пе Су Не',
  'sr-latn': 'Po Ut Sr Če Pe Su Ne',
  sv: 'Må Ti On To Fr Lö Sö',
  uk: 'Пн Вт Ср Чт Пт Сб Нд',
};
export const LANGUAGES = Object.keys(WEEK);
export const TAGS = { 'be-latn': 'be-Latn', pt: 'pt-PT', 'sr-latn': 'sr-Latn' }; // what a browser calls them: two languages in Latin letters, Portuguese of Portugal

// A language with two scripts: a browser names the Latin one (sr-Latn-RS); without a name it is Cyrillic, and in Montenegro Latin.
export const script = (lang, tags) => {
  const tag = tags.find((one) => one?.toLowerCase().split('-')[0] === lang) ?? '';
  return LANGUAGES.includes(`${lang}-latn`) && /-latn|^sr-me/i.test(tag) ? `${lang}-latn` : lang;
};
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

// Where everything stands on A2, in millimetres; y is the foot of the text. Margins are measured to the edge of a character, not to its ink.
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
    const first = months.map((_, month) => (weekday(dayNumber(year, month, 1)) - state.first + 7) % 7);
    const rows = Math.max(...first.map((skip, month) => skip + monthLength(year, month)));
    const step = (height - 2 * top - 2 * cap - under) / (rows - 1);
    const column = (width - 2 * side - 4 * digit - 4 * quarter) / 12;
    const right = (month) => side + 4 * digit + (month + 1) * column + (Math.floor(month / 3) + 1) * quarter;
    const foot = (row) => top + 2 * cap + under + row * step;
    const end = { end: true };
    put(year, side + 4 * digit, top + cap, 0, end);
    for (let row = 0; row < rows; row += 1) {
      const day = weekFrom(state.first)[row % 7];
      put(WEEK[lang].split(' ')[day], side + 4 * digit, foot(row), state.blocks.find(({ days }) => days?.includes(day))?.style ?? 0, end);
    }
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
  const [from, to, share] = grade < 0 ? [light, normal, 1 - grade / GRADE[0]] : [normal, heavy, grade / GRADE[1]];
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

export function svg(sheet, styles) {
  const used = new Set();
  const body = sheet.texts.map((item) => `<g fill="rgb(${Array(3).fill(Math.round(gray(styles[item.style]) * 255))})">${item.glyphs.map(([glyph, x]) => {
    const id = `s${item.style}-${glyph}`;
    used.add(id);
    return `<use href="#${id}" transform="translate(${x.toFixed(3)} ${item.y.toFixed(3)}) scale(${sheet.scale.toFixed(7)} ${(-sheet.scale).toFixed(7)})"/>`;
  }).join('')}</g>`).join('');
  const shapes = [...used].map((id) => {
    const [style, glyph] = id.slice(1).split('-');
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

// What the file is called: calendar-A2-2027-horizontal-be-poland-holidays.pdf, or -international.pdf without holidays.
// `names` are the countries in English: [code, name].
export function fileName({ year, format, lang, blocks }, names) {
  const plain = (name) => name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
  const codes = [...new Set(blocks.flatMap(({ country }) => country ?? []))];
  const whose = codes.length > 3 ? [`${codes.length}-countries`] : codes.map((code) => plain(names.find(([known]) => known === code)[1]));
  return `calendar-A2-${year}-${format}-${lang}-${whose.length ? `${whose.join('-')}-holidays` : 'international'}.pdf`;
}
