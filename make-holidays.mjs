// Makes the public holidays for the year calendar: lab/year-calendar/holidays/<country>.json, countries.js and countries/<language>.json.
// The data is the Python package "holidays": pip install holidays==0.111 && node make-holidays.mjs
// Later years: change LAST. The time zones come from the system, /usr/share/zoneinfo.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LANGUAGES, TAGS } from './lab/year-calendar/calendar.js';

const FIRST = 2027;
const LAST = 2035;
// Not offered: Russia, by the author's choice; the places where nobody lives for good; Sri Lanka, whose data ends in 2027.
const LEFT_OUT = ['RU', 'AQ', 'BV', 'GS', 'HM', 'IO', 'TF', 'UM', 'LK'];

// Ukraine has its holidays under "workday" while martial law makes them working days.
// The days that the whole United Kingdom shares are fewer than any of its nations has: England's are taken.
const PYTHON = `
import holidays, json, sys
first, last, left_out = json.loads(sys.argv[1])
result = {}
for code in holidays.list_supported_countries(include_aliases=False):
    if code in left_out: continue
    more = {'UA': {'categories': ('public', 'workday')}, 'GB': {'subdiv': 'ENG'}}.get(code, {})
    result[code] = {year: sorted({day.strftime('%m-%d') for day in holidays.country_holidays(code, years=year, **more) if day.year == year}) for year in range(first, last + 1)}
print(json.dumps(result))
`;
const found = JSON.parse(execFileSync('python3', ['-c', PYTHON, JSON.stringify([FIRST, LAST, LEFT_OUT])], { maxBuffer: 1e8 }));
const codes = Object.keys(found).sort();
for (const code of codes) for (const [year, days] of Object.entries(found[code])) if (!days.length) throw new Error(`${code} has no holidays in ${year}`);

const folder = join(import.meta.dirname, 'lab/year-calendar');
rmSync(join(folder, 'holidays'), { recursive: true, force: true });
mkdirSync(join(folder, 'holidays'), { recursive: true });
for (const code of codes) writeFileSync(join(folder, 'holidays', `${code}.json`), `${JSON.stringify(found[code])}\n`);

// The country of a time zone, for the first choice of holidays: the system's list of zones, and the old names some browsers still give.
const zoneinfo = (file) => readFileSync(join('/usr/share/zoneinfo', file), 'utf8').split('\n');
const country = new Map(zoneinfo('zone.tab').filter((line) => /^[A-Z]{2}\t/.test(line)).map((line) => { const [code, , zone] = line.split('\t'); return [zone, code]; }));
for (const [, target, old] of zoneinfo('tzdata.zi').map((line) => /^L (\S+) (\S+\/\S+)$/.exec(line)).filter(Boolean)) if (!country.has(old) && country.has(target)) country.set(old, country.get(target));
const zones = codes.map((code) => [code, [...country].filter(([, of]) => of === code).map(([zone]) => zone)]).filter(([, its]) => its.length);

// The long names of these say who governs the place, and are looked for under the wrong letter.
const SHORT = ['HK', 'MO', 'MM', 'PS'];
// Belarus as the United Nations write it, not "White Russia"; the rest as people of the language say and write it.
const OWN = {
  es: { BY: 'Belarús', CI: 'Costa de Marfil' },
  fr: { BY: 'Bélarus', VC: 'Saint-Vincent-et-les-Grenadines' },
  hu: { SZ: 'Eswatini' },
  it: { BY: 'Belarus' },
  lt: { SZ: 'Esvatinis' },
  lv: { SH: 'Sv. Helēnas sala' },
  pl: { CI: 'Wybrzeże Kości Słoniowej' },
  pt: { BD: 'Bangladesh', BY: 'Belarus', CD: 'Congo (Kinshasa)', CG: 'Congo (Brazzaville)', CI: 'Costa do Marfim', KW: 'Kuwait', LI: 'Liechtenstein' },
  sr: { CI: 'Обала Слоноваче', NF: 'Острво Норфолк', SZ: 'Есватини', US: 'Сједињене Америчке Државе' },
  'sr-latn': { CI: 'Obala Slonovače', NF: 'Ostrvo Norfolk', SZ: 'Esvatini', US: 'Sjedinjene Američke Države' },
};
// Ukrainian writes the islands of a territory with a small letter, and with a capital only in the name of a state.
const TERRITORIES = ['AX', 'BM', 'KY', 'CC', 'FO', 'FK', 'MP', 'VI'];
const write = (name, lang, code) => {
  const plain = name.replaceAll('ʼ', '’').replace(/ [-–] (.+)$/, ' ($1)'); // Congo - Kinshasa
  return lang === 'uk' && TERRITORIES.includes(code) ? plain.replace('Острови', 'острови') : plain;
};
// Sorted here, because not every browser knows the Belarusian alphabet or the Belarusian names.
// Belarusian in Latin letters, Łacinka: softness is written (śviaty, naradžeńnia), ł and l are two letters, an iotated vowel is ie after a consonant and je elsewhere.
const LATIN = { а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', ж: 'ž', з: 'z', і: 'i', й: 'j', к: 'k', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ў: 'ŭ', ф: 'f', х: 'ch', ц: 'c', ч: 'č', ш: 'š', ы: 'y', э: 'e', е: 'e', ё: 'o', ю: 'u', я: 'a' };
const SOFT = { с: 'ś', з: 'ź', ц: 'ć', н: 'ń' };
const latin = (text) => text.replace(/[’ʼ'](?=[еёюя])/gi, '\u0001').replace(/[\u0001а-яёіўґ]/gi, (letter, at, all) => {
  const low = letter.toLowerCase(), before = (all[at - 1] ?? '').toLowerCase(), after = all.slice(at + 1).toLowerCase();
  let out = LATIN[low] ?? '';
  if (low === 'л') out = /^(л?[еёюяіь])/.test(after) ? 'l' : 'ł';
  else if ('еёюя'.includes(low)) out = (before === 'л' ? '' : /[бвгґджзйкмнпрстфхцчш]/.test(before) && before !== 'й' ? 'i' : 'j') + out;
  else if (SOFT[low] && (after[0] === 'ь' || (low === 'н' ? /^н[еёюяіь]/ : low === 'ц' || before === 'д' ? /^в[еёюяіь]/ : /^([бвмпфнлсзц]|дз)[еёюяіь]/).test(after))) out = SOFT[low];
  return letter === low ? out : out[0].toUpperCase() + out.slice(1);
});
const list = (lang) => {
  if (lang === 'be-latn') return list('be').map(([code, name]) => [code, latin(name)]).sort((a, b) => a[1].localeCompare(b[1], 'be-Latn'));
  const [names, short] = ['long', 'short'].map((style) => new Intl.DisplayNames(TAGS[lang] ?? lang, { type: 'region', style }));
  return codes.map((code) => [code, write(OWN[lang]?.[code] ?? (SHORT.includes(code) ? short : names).of(code), lang, code)]).sort((a, b) => a[1].localeCompare(b[1], TAGS[lang] ?? lang));
};
rmSync(join(folder, 'countries'), { recursive: true, force: true });
mkdirSync(join(folder, 'countries'));
for (const lang of LANGUAGES) if (lang !== 'en') writeFileSync(join(folder, 'countries', `${lang}.json`), `${JSON.stringify(list(lang))}\n`);
// Where a week starts on Sunday or Saturday (Unicode CLDR, as this Node has it); everywhere else on Monday. The Maldives start on Friday, Sunday is offered there.
const firstDay = (code) => {
  const locale = new Intl.Locale(`en-${code}`);
  const { firstDay: day } = locale.getWeekInfo?.() ?? locale.weekInfo; // the old name, up to Node 23
  return day === 5 ? 7 : day;
};
const starting = (day) => codes.filter((code) => firstDay(code) === day).join(' ');
if (codes.some((code) => ![1, 6, 7].includes(firstDay(code)))) throw new Error('A week starts on a day that the page does not offer');
writeFileSync(join(folder, 'countries.js'), `// Made by make-holidays.mjs. Do not edit.
export const firstYear = ${FIRST};
export const lastYear = ${LAST};
export const countries = [
${list('en').map(([code, name]) => `  [${JSON.stringify(code)}, ${JSON.stringify(name)}],`).join('\n')}
];
export const weekStarts = { sat: '${starting(6)}', sun: '${starting(7)}' };
export const zones = {
${zones.map(([code, its]) => `  ${code}: '${its.join(' ')}',`).join('\n')}
};
`);
console.log(`${codes.length} countries, ${FIRST}–${LAST}`);
