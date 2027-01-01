// Makes the public holidays for the year calendar: lab/year-calendar/holidays/<country>.json and countries.js.
// The data is the Python package "holidays": pip install holidays==0.111 && node make-holidays.mjs
// Later years: change LAST. The time zones come from the system, /usr/share/zoneinfo.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LANGUAGES } from './lab/year-calendar/calendar.js';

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

// Sorted here, because not every browser knows the Belarusian alphabet or the Belarusian names.
const list = (lang) => {
  const names = new Intl.DisplayNames(lang, { type: 'region' });
  return codes.map((code) => [code, names.of(code).replaceAll('ʼ', '’')]).sort((a, b) => a[1].localeCompare(b[1], lang));
};
const text = (lang) => list(lang).map(([code, name]) => `    [${JSON.stringify(code)}, ${JSON.stringify(name)}],`).join('\n');
writeFileSync(join(folder, 'countries.js'), `// Made by make-holidays.mjs. Do not edit.
export const firstYear = ${FIRST};
export const lastYear = ${LAST};
export const countries = {
${LANGUAGES.map((lang) => `  ${lang}: [\n${text(lang)}\n  ],`).join('\n')}
};
export const zones = {
${zones.map(([code, its]) => `  ${code}: '${its.join(' ')}',`).join('\n')}
};
`);
console.log(`${codes.length} countries, ${FIRST}–${LAST}`);
