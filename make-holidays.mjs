// Makes the public holidays for the year calendar: lab/year-calendar/holidays/<country>.json and countries.js.
// Run it again to move the years on: node make-holidays.mjs
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import Holidays from 'date-holidays';

const FIRST = 2027;
const LAST = 2036;
const left = new Set(['RU']);
// Days the data does not have. Belarus: 2 January is a day off too (https://www.kobrincity.by/aktualno/proizvodstvennyj-kalendar-na-2027-god-v-belarusi-kak-budem-rabotat-i-otdykhat.html).
const added = { BY: ['01-02'] };

const folder = join(import.meta.dirname, 'lab/year-calendar');
rmSync(join(folder, 'holidays'), { recursive: true, force: true });
mkdirSync(join(folder, 'holidays'), { recursive: true });

const DAY = 864e5;
const languages = ['be', 'pl', 'en', 'uk'];
const codes = Object.keys(new Holidays().getCountries()).filter((code) => !left.has(code));
for (const code of codes) {
  const source = new Holidays(code);
  const days = {};
  for (let year = FIRST; year <= LAST; year += 1) {
    const found = new Set(added[code]);
    for (const { type, date, start, end } of source.getHolidays(year)) {
      if (type !== 'public') continue;
      const first = Date.parse(`${date.slice(0, 10)}T12:00Z`);
      for (let day = 0; day < Math.max(1, Math.round((end - start) / DAY)); day += 1) {
        const iso = new Date(first + day * DAY).toISOString();
        if (iso.startsWith(String(year))) found.add(iso.slice(5, 10));
      }
    }
    if (!found.size) throw new Error(`${code} has no holidays in ${year}`);
    days[year] = [...found].sort();
  }
  writeFileSync(join(folder, 'holidays', `${code}.json`), `${JSON.stringify(days)}\n`);
}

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
${languages.map((lang) => `  ${lang}: [\n${text(lang)}\n  ],`).join('\n')}
};
export const zones = {
${zones.map(([code, its]) => `  ${code}: '${its.join(' ')}',`).join('\n')}
};
`);
console.log(`${codes.length} countries, ${FIRST}–${LAST}`);
