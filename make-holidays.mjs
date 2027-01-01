// Makes the public holidays for the year calendar: lab/year-calendar/holidays/<country>.json and countries.js.
// Run it again to move the years on: node make-holidays.mjs
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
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
const names = { be: new Intl.DisplayNames('be', { type: 'region' }), en: new Intl.DisplayNames('en', { type: 'region' }) };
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

// Sorted here, because not every browser knows the Belarusian alphabet or the Belarusian names.
const list = (lang) => codes.map((code) => [code, names[lang].of(code)]).sort((a, b) => a[1].localeCompare(b[1], lang));
const text = (lang) => list(lang).map(([code, name]) => `    [${JSON.stringify(code)}, ${JSON.stringify(name)}],`).join('\n');
writeFileSync(join(folder, 'countries.js'), `// Made by make-holidays.mjs. Do not edit.
export const firstYear = ${FIRST};
export const lastYear = ${LAST};
export const countries = {
  be: [
${text('be')}
  ],
  en: [
${text('en')}
  ],
};
`);
console.log(`${codes.length} countries, ${FIRST}–${LAST}`);
