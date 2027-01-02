# karoza.me

The page at [karoza.me](https://karoza.me): a name and links, in Belarusian, English or Polish by the browser's language. The blog is at [karoza.me/blog](https://karoza.me/blog), experiments at [karoza.me/lab](https://karoza.me/lab). Other addresses, such as `karoza.me/gh`, redirect.

- [`LINKS.md`](LINKS.md): every redirect, destination and aliases
- `make-links.mjs`: makes two equal pages for each alias in `LINKS.md`, `gr.html` for `/gr` and `gr/index.html` for `/gr/`; it also holds the background color of each site, shown on the way there
- `index.html`: the page; `make-links.mjs` stops if it links to an address that `LINKS.md` does not have
- `be.html`, `en.html`, `pl.html`: the same page in one language, made from `index.html` by `make-blog.mjs`
- `404.html`: repairs an address with a slash, capitals or an unknown language at the end; any other gets "No such page"
- `CNAME`: the domain for GitHub Pages

To change a redirect, edit `LINKS.md`, run `node make-links.mjs` (Node 22 or later) and commit everything. GitHub Pages serves the files as they are.

On a phone `t.me/s/…` on the front page and in short links becomes `t.me/…`, which opens the app (from the front page on Android at once, by an `intent:` link); posts keep their links.

## Languages

- An address with a language at the end (`/en`, `/blog/en`, `/blog/articles/en`, `/blog/30-things/pl`) shows that language, and the choice stays until the tab is closed. Without one the browser's list decides: the first language the page has; Russian and Ukrainian count as Belarusian where the page does not have them; when nothing matches, English
- Lists and "Read next" hold only posts in the reader's language. A post in another one opens by its address and says which languages it has; a tag or a year without posts in the reader's language shows those in another one at once, with a note
- The rule is written once, `reader` in `make-blog.mjs`; the build puts it into every page, also into `<script id="reader">` of the pages made by hand

## Lab

- `lab/experiments.json`: what [karoza.me/lab](https://karoza.me/lab) lists, newest first. An experiment is `lab/<address>.html`, its files are in `lab/<address>/`, with the picture for the list and for previews in `cover.webp`. `make-blog.mjs` makes `lab.html` from it
- `lab/year-calendar.html`: [a year on one A2 sheet](https://karoza.me/lab/year-calendar), made in the browser and downloaded as a PDF for a print shop. In its folder `calendar.js` is the calendar itself (the address, the days, the places on the sheet, the PDF), `page.js` and `page.css` the page around it, `README.md` how to write the address of a calendar, for programs, `download.html` the address that downloads at once, `glyphs.js` the outlines of the letters on the sheet, `type-*.woff2` Roboto Flex for the page with one axis, Grad; both are cut with fontTools from `@fontsource-variable/roboto-flex` 6.0.2 and hold only the letters in use
- `make-holidays.mjs`: makes `holidays/` and `countries.js` there for 2027–2035 from the Python package [holidays](https://github.com/vacanza/holidays) (MIT); how to run it is at its top

## Blog

`posts/` is a folder of ordinary Markdown notes: it opens in Obsidian as a vault, and can be taken to any other place where Markdown is read.

- `posts/<address>/`: one post with its pictures, at `karoza.me/blog/<address>`. `<address>.md` is the text, a first line `# …` the title, if there is one; `<address>.en.md` or `<address>.pl.md` a translation
- The properties at the top of a note:
  - `date`: when it was published, by the clock in Warsaw. A note without it is a draft and is not on the site
  - `tags`: their addresses from `posts/tags.json`, where each has its name in Belarusian, English and Polish
  - `cover`: the picture for the lists and for previews of links; on the page itself only if the text has it
  - `lang`: the language of the main text, if it is not Belarusian
  - `written`: when and where it was written, if that differs: `2026-02-22, Варшава-Урсус`, or a list of such
  - `translated: ru`: the text was written in Russian and translated later; readers see a note beside the date
  - `lead`: the words for the lists, if the beginning of the text does not suit
  - `timely: true`: the worth of the post passed with its moment (news, a greeting, an event). It is offered under another post only when one continues the other; the rest are offered always
  - `continues: "[[address]]"`: the earlier post whose story this one goes on with; readers see "What came next" under one and "Earlier" under the other
  - `related: ["[[address]]"]`: posts close to it, for both sides; the rest of "Read next" is found by rare words and tags
  - a translation has its own `date`, `written`, `cover` and `lead`; the rest is said once, in the main note
- In the text:
  - a picture is `![what it shows](1.webp)` or `![[1.webp]]`, also `.jpg` or `.png`; a line in italics right under it is its caption; several in a row make a gallery
  - a video is `video.mp4` with its first picture `video.webp`, a sound is `.m4a`; both are put in like a picture
  - `> [!info]` is set apart, `> [!question]- Title` opens under its title
  - a link to another post is `[words](../address/address.md)` or `[[address|words]]`; a link is words of the text that name what opens, or a short address like `windows93.net`, without `https://`, `www.`, parameters or a slash at the end
- `make-blog.mjs`: makes `blog.html`, `blog/`, `img/`, the feed and `sitemap.xml` from `posts/`, and `lab.html`. It stops at a missing picture, an unknown tag or property, a link that shows a raw address, a link to a post that does not exist, or a photograph that says where it was taken
  - A short post (up to 1000 characters and 4 pictures, no headings) is whole in the lists; of a longer one there is the beginning, always to the end of a sentence
  - A list is given by 20 posts, the next ones are at `/blog/be/2` and so on
  - `img/` holds lighter copies of pictures in AVIF and the small ones for the lists; `img/made.json` remembers what they were made from, so that only a changed picture is made again
- `pictures.mjs`: sees whether the corners of a picture may be rounded: not with a thin frame, see-through corners or a drawing that reaches the edge, such as a flag
- `blog.js`: pictures over the page, lists that go on by themselves, a link fetched before the click. Everything can be read without it
- `blog.css`: the look, put inside every page
- `fonts/`: Inter and Literata, only the letters used here, under the [SIL Open Font License](fonts/LICENSE.txt)

To add a post, make its folder in `posts/` with a note of the same name, then run (Node 22 or later):

```bash
npm install
npm run build
```

Commit everything, the made files too: nothing is built on the server.
