# Year calendar

A whole year on one A2 sheet (594 × 420 mm, or 420 × 594 upright), as a PDF for a print shop: [karoza.me/lab/year-calendar](https://karoza.me/lab/year-calendar). Everything about a calendar is in its address, so a calendar can be made by writing a link.

- `https://karoza.me/lab/year-calendar?…` opens the calendar, where it can be changed and downloaded.
- `https://karoza.me/lab/year-calendar/download?…` downloads the PDF at once, then shows the same calendar.

Both take the same parameters. The PDF is made in the browser, by JavaScript: `curl` gets a page, not a file.

## For an agent asked to make a calendar

1. Find out the year, the country whose holidays are wanted, the language and the days to mark. Take from the request what is there; ask only for what you cannot guess.
2. Write the address by the tables below. Always give `year` and `lang`: without them every visitor gets their own.
3. Check every date, and every code against the lists. What is not understood is left out without a message, so look at the result if you can.
4. Give the person both links, and say in words what is marked and how. With a browser of your own, open the second link and save the file.

## Parameters

| Parameter | Values | If absent |
| --- | --- | --- |
| `year` | 2027 to 2035 | this year, from October the next one |
| `lang` | see Languages | the language of the visitor |
| `format` | `horizontal`: a row for each month; `vertical`: a column for each month, days of the week in line | `horizontal` |
| `week` | `sun`, `sat`: the day a week starts on, seen in the vertical format | Monday |
| `quarters` | `off`: no space between the quarters | with a space |
| `thin`, `bold`, `pale`, `bold-pale` | the days that look so, separated by commas | weekdays thin, weekends and the holidays of the visitor's country bold |
| `days` | `none`: nothing is marked, the whole year is thin | |

The four styles are black thin, black bold, gray thin and gray bold. There are no colours.

### Days

| Days | How to write | Example |
| --- | --- | --- |
| Days of the week | `mon` `tue` `wed` `thu` `fri` `sat` `sun`, a range with `-`, several with `.` | `mon-fri`, `mon.wed.fri` |
| Public holidays of a country | its code, two capital letters | `PL` |
| One date | `MM-DD` | `02-14` |
| Every Nth day, 2 to 366 | `every-N-from-MM-DD`; a start in another year is `YYYY-MM-DD` | `every-14-from-01-08` |

- **The order matters: where two meet on one day, the later one wins.** Write the days of the week first, then the holidays, then single dates. A style may come twice.
- As soon as one style is given, the usual look is gone: write the days of the week and the holidays too.
- A calendar without a country has no holidays: an international one. Its file is then named so.
- The holidays of a country are in `https://karoza.me/lab/year-calendar/holidays/PL.json`, by years. Use it to see whether a date is a day off, for example to keep it bold: `bold-pale` for a date on a weekend or a holiday, `pale` on a working day.
- In some countries a working Saturday pays for an extra day off (Belarus, for example). The extra day is in the data where it is known, the Saturday is not: write it as a single `thin` date.
- The sheet has no legend and no names of days. Tell the person what each marked date is.

### Fine tuning, rarely needed

`thin-grade`, `bold-grade`, `pale-grade`, `bold-pale-grade`: how thick, from -200 to 150. `thin-black`, `bold-black`, `pale-black`, `bold-pale-black`: how dark, from 54 to 100.

### Languages

`be` Belarusian, `be-latn` Belarusian in Latin letters, `cs` Czech, `de` German, `et` Estonian, `en` English, `es` Spanish, `fr` French, `it` Italian, `lv` Latvian, `lt` Lithuanian, `hu` Hungarian, `nl` Dutch, `pl` Polish, `pt` Portuguese, `ro` Romanian, `sr` Serbian, `sr-latn` Serbian in Latin letters, `sv` Swedish, `uk` Ukrainian.

### Countries

ISO 3166 codes, 241 of them, with names in [countries.js](https://karoza.me/lab/year-calendar/countries.js). Great Britain is `GB`, with the holidays of England; Kosovo is `XK`. Not there: Russia, Sri Lanka and places where nobody lives for good.

## Examples

| Asked for | Parameters |
| --- | --- |
| "A plain calendar for 2027 in English, no holidays" | `?year=2027&lang=en&thin=mon-fri&bold=sat-sun` |
| "Ich wohne in Wien" | `?year=2027&lang=de&thin=mon-fri&bold=sat-sun,AT` |
| "I live in Tallinn, my birthday is 14 February, make it vertical" | `?year=2027&format=vertical&lang=et&thin=mon-fri&bold=sat-sun,EE,02-14` |
| "Our office is in the US, the team in Poland: theirs in gray" | `?year=2027&format=vertical&week=sun&lang=en&thin=mon-fri&bold=sat-sun&bold-pale=PL&bold=US` |
| "Payday every second Friday from 8 January, in gray" | `?year=2027&lang=en&thin=mon-fri&bold=sat-sun,GB&pale=every-14-from-01-08` |

## Printing

Ask a print shop for A2, one side, black and white, at 100% and not "fit to page", on matte uncoated paper: a marker dries on it.

## Sources

The holidays are from [vacanza/holidays](https://github.com/vacanza/holidays) (MIT), the letters are outlines of [Roboto Flex](https://github.com/googlefonts/roboto-flex) (SIL Open Font License 1.1). Check the dates that matter: governments move holidays. The code in this folder is under the [MIT License](LICENSE).
