// Makes the blog from posts/: pages in blog/, smaller pictures in img/, the feed; the list of the lab from lab/experiments.json; the front page in one language; the sitemap.
// posts/<address>/<address>.md is the text with its properties on top, <address>.<language>.md a translation; a first line "# …" is the title.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Marked } from 'marked';
import sharp from 'sharp';
import { parse } from 'yaml';
import { canRound, filmSaysWhere, saysWhere } from './pictures.mjs';

const root = import.meta.dirname;
const site = 'https://karoza.me';
const at = (...path) => join(root, ...path);
const read = (...path) => readFileSync(at(...path), 'utf8');
const write = (path, text) => { mkdirSync(dirname(at(path)), { recursive: true }); writeFileSync(at(path), text); };
const fail = (message) => { console.error(`${message}. The pages were not changed.`); process.exit(1); };
const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const css = read('blog.css').replace(/\/\*.*?\*\//g, '').replace(/\s+/g, ' ').replace(/ ?([{};,]) ?/g, '$1').trim();

/** With its own mark in the address a changed script never meets an old page. */
const script = `/blog.js?${createHash('sha256').update(read('blog.js')).digest('hex').slice(0, 8)}`;

const LANGS = { be: 'Бел', en: 'Eng', pl: 'Pol' };
const NAMES = { be: 'Беларуская', en: 'English', pl: 'Polski' };
const ALL = Object.keys(LANGS);
const IN = {
  be: { be: 'па-беларуску', en: 'in Belarusian', pl: 'po białorusku' },
  en: { be: 'па-англійску', en: 'in English', pl: 'po angielsku' },
  pl: { be: 'па-польску', en: 'in Polish', pl: 'po polsku' },
  ru: { be: 'па-руску', en: 'in Russian', pl: 'po rosyjsku' },
};
const MONTHS = {
  be: 'студзеня лютага сакавіка красавіка траўня чэрвеня ліпеня жніўня верасня кастрычніка лістапада снежня'.split(' '),
  en: 'January February March April May June July August September October November December'.split(' '),
  pl: 'stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia'.split(' '),
};
const MAIN_TAGS = ['articles', 'thoughts', 'observations', 'tips', 'design'];

/** The same words in every language of the interface; the page shows one of them. */
const words = (be, en, pl) => (be === en && en === pl ? be : Object.entries({ be, en, pl }).map(([lang, text]) => `<span class="${lang}" lang="${lang}">${text}</span>`).join(''));
/** What only readers of one language see keeps the words in it alone. */
const just = (lang, made) => made.replace(/<span class="(be|en|pl)" lang="\1">(.*?)<\/span>/g, (_, one, text) => (one === lang ? text : ''));
const day = (iso, lang, year = true) => `${+iso.slice(8, 10)} ${MONTHS[lang][iso.slice(5, 7) - 1]}${year ? ` ${iso.slice(0, 4)}` : ''}`;
/** Short words and dashes do not hang at the end or the start of a line. */
const nice = (text) => text.replace(/ —/g, '\u00a0—').replace(/(?<=^|[\s(«„“])(\p{L}{1,2}) (?=\S)/gu, '$1\u00a0');

// Posts

/** What Obsidian has of its own, [[a link]], ![[a picture|its caption|300]] and %%a comment%%, in ordinary Markdown; code stays as it is. */
const ordinary = (text) => text.split(/(```[\s\S]*?```|`[^`\n]*`)/).map((part, i) => (i % 2 ? part : part
  .replace(/%%[\s\S]*?%%/g, '')
  .replace(/(!\[[^\]]*)\|\d+(?:x\d+)?(?=\])/g, '$1')
  .replace(/!\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]*))?\]\]/g, (_, name, said) => `![](<${name.split('/').at(-1)}>)${said ? `\n*${said}*` : ''}`)
  .replace(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]*))?\]\]/g, (_, name, said) => `[${said ?? name}](${name.split('/').at(-1)}.md)`))).join('');
const noteName = (link) => String(link).replace(/^\[\[(?:[^\]]*\/)?([^\]|#/]+)[^\]]*\]\]$/, '$1');
const listOf = (value) => (value == null ? [] : [value].flat());

const plain = new Marked({ gfm: true, breaks: true });
const posterOf = (name) => name.replace(/\.mp4$/, '.webp');
const nameIn = (href) => { try { return decodeURIComponent(href); } catch { return href; } };
/** The pictures a text shows, the first pictures of its videos too. */
const picturesIn = (body) => {
  const names = [];
  plain.walkTokens(plain.lexer(body), (token) => { if (token.type === 'image' && !token.href.endsWith('.m4a')) names.push(posterOf(nameIn(token.href))); });
  return names;
};
/** The words of a piece of a text, without its marks and pictures. */
const wordsOf = ({ type, text, tokens, items }) => (type === 'image' ? '' : type === 'br' ? ' ' : items ? items.map(wordsOf).join(' ') : tokens ? tokens.map(wordsOf).join('') : type === 'html' ? '' : text ?? '');
const shows = (token) => token.type === 'image' || (token.type === 'link' && token.tokens.length === 1 && token.tokens[0].type === 'image');
/** A paragraph as its lines; a line of pictures, and one in italics under it, is a caption, is left out by the plain text. */
const linesOf = (tokens) => {
  const lines = [[]];
  for (const token of tokens) if (token.type === 'br') lines.push([]); else lines.at(-1).push(token);
  // The spaces between pictures and around a caption are nothing; between words they are needed.
  return lines.map((line) => {
    const solid = line.filter((token) => token.type !== 'text' || token.text.trim());
    return solid.every(shows) || solid.length === 1 ? solid : line;
  }).filter((line) => line.length);
};
const isCaption = (line) => line.length === 1 && line[0].type === 'em';
/** The text as plain paragraphs: without headings, pictures and their captions, callouts and code. */
const paragraphsOf = (body) => plain.lexer(body)
  .filter(({ type, text }) => type === 'paragraph' || type === 'list' || (type === 'blockquote' && !text.startsWith('[!')))
  .map((token) => {
    let under = false;
    const lines = token.type !== 'paragraph' ? [[token]] : linesOf(token.tokens).filter((line) => {
      const left = line.every(shows) || (under && isCaption(line));
      under = line.every(shows);
      return !left;
    });
    return { list: token.type === 'list', text: lines.map((line) => line.map(wordsOf).join('')).join(' ').replace(/\s+/g, ' ').trim() };
  }).filter(({ text }) => text && !/^https?:\S+$/.test(text));
/** Sentences; a short word with a dot, like "г.", does not end one. */
const sentencesOf = (text, lang) => {
  const made = [];
  for (const { segment } of new Intl.Segmenter(lang, { granularity: 'sentence' }).segment(text)) {
    if (made.length && /(^|[\s(.])\p{L}{1,2}\.\s*$/u.test(made.at(-1))) made[made.length - 1] += segment;
    else made.push(segment);
  }
  return made.map((one) => one.trim()).filter(Boolean);
};
/**
 * The beginning of a text for the lists: whole paragraphs until the sense is clear, or whole sentences of a long one.
 * It never stops inside a sentence, nor at a colon that promises more.
 */
const ENOUGH = 120, MOST = 420;
const opening = (paragraphs, lang) => {
  let lead = '';
  for (const { text, list } of paragraphs) {
    // A line that ends without a sign, like a signature, does not run on into the next paragraph.
    if (lead && (list || (lead.length >= (/[.!?…»”]$/.test(lead) ? ENOUGH : 40) && !lead.endsWith(':')))) break;
    if (lead.length + text.length <= MOST) { lead += `${lead && ' '}${text}`; continue; }
    for (const sentence of sentencesOf(text, lang)) {
      if (lead && lead.length + sentence.length > MOST) break;
      lead += `${lead && ' '}${sentence}`;
    }
    break;
  }
  if (!lead.endsWith(':')) return lead;
  const sentences = sentencesOf(lead, lang);
  return sentences.length > 1 ? sentences.slice(0, -1).join(' ') : lead.slice(0, -1);
};
/** What a post without a title is called: its first sentence, or more when it says little. */
const firstWords = (paragraphs, lang) => {
  let name = '';
  for (const sentence of paragraphs.flatMap(({ text }) => sentencesOf(text, lang))) {
    if (name.length >= 20 && !name.endsWith(':')) break;
    name += `${name && ' '}${sentence}`;
  }
  return name.replace(/https?:\/\/\S+/g, '').trim().replace(/(?<!\.)[.,:;]$/, '');
};
/** A short post is shown whole in the lists: a screen or two of text, not an album. */
const isShort = (body) => {
  const tokens = plain.lexer(body);
  return tokens.map(wordsOf).join('').length <= 1000 && picturesIn(body).length <= 4 && !tokens.some(({ type }) => type === 'heading');
};

/** A date in a post is the time in Warsaw. */
const inWarsaw = (date) => {
  const offset = (time) => new Intl.DateTimeFormat('en', { timeZone: 'Europe/Warsaw', timeZoneName: 'longOffset' }).formatToParts(time).find(({ type }) => type === 'timeZoneName').value.slice(3);
  return date + offset(new Date(date + offset(new Date(`${date}Z`))));
};
// What a file says of its own text, and of the post as a whole, which only the main file does; FREE are Obsidian's own.
const OF_TEXT = ['date', 'written', 'translated', 'cover', 'lead'];
const OF_POST = ['lang', 'timely', 'tags', 'continues', 'related'];
const FREE = ['aliases', 'cssclasses'];
/** `known`: the properties this file may have. */
const readText = (slug, file, known) => {
  const where = `posts/${slug}/${file}`;
  const [, head, text] = /^(?:---\n([\s\S]*?)\n---(?:\n+|$))?([\s\S]*)$/.exec(read(where).replace(/^\ufeff/, '').replaceAll('\r\n', '\n'));
  let about;
  try { about = parse(head ?? '') ?? {}; } catch (error) { fail(`${where}: its properties cannot be read: ${error.message}`); }
  for (const key of Object.keys(about)) if (![...known, ...FREE].includes(key)) fail(`${where}: the property "${key}" ${OF_POST.includes(key) ? `is said once, in ${slug}.md` : 'is not known'}`);
  const { date, written, cover, lead, translated } = about;
  if (!date) { console.log(`${where} has no date: a draft, not on the site`); return { about }; }
  if (!/^\d{4}-\d\d-\d\d(T\d\d:\d\d(:\d\d)?)?$/.test(date)) fail(`${where}: a date is written like 2027-01-02T18:30:00`);
  for (const one of listOf(written)) if (!/^\d{4}-\d\d-\d\d(, .+)?$/.test(one)) fail(`${where}: "written" is like 2026-02-22, Варшава-Урсус`);
  if (translated && !IN[translated]) fail(`${where}: "translated" is a language: ${Object.keys(IN).join(', ')}`);
  const [, title, body] = /^(?:# (.+)\n*)?([\s\S]*)$/.exec(ordinary(text));
  return {
    about, title, body, translated, cover: cover && noteName(cover),
    published: inWarsaw(date.length === 10 ? `${date}T12:00` : date.slice(0, 16)),
    ...(written && { written: listOf(written).map((one) => { const [, day, place] = /^(\S+?)(?:, (.+))?$/.exec(one); return { date: day, place }; }) }),
    said: lead,
  };
};

const tags = JSON.parse(read('posts/tags.json'));
for (const [tag, names] of Object.entries(tags)) for (const lang of ALL) if (!names[lang]) fail(`posts/tags.json: "${tag}" has no name in "${lang}"`);
const posts = [];
for (const { name: slug } of readdirSync(at('posts'), { withFileTypes: true }).filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) fail(`posts/${slug}: an address is made of a-z, 0-9 and hyphens`);
  if (tags[slug] || LANGS[slug] || /^\d{4}$/.test(slug)) fail(`posts/${slug}: the address belongs to a tag, a language or a year`);
  const files = readdirSync(at('posts', slug)).filter((name) => name.endsWith('.md'));
  const names = [`${slug}.md`, ...ALL.map((lang) => `${slug}.${lang}.md`)];
  for (const name of files) if (!names.includes(name)) fail(`posts/${slug}/${name}: a text is called ${names[0]}, a translation like ${names[2]}`);
  if (!files.includes(names[0])) fail(`posts/${slug}: ${names[0]} is missing`);
  const main = readText(slug, names[0], [...OF_TEXT, ...OF_POST]);
  if (!main.published) continue;
  const { lang, timely = false, tags: tagged, continues, related } = main.about;
  const mother = lang ?? 'be';
  const post = { slug, timely, tags: listOf(tagged), continues: continues && noteName(continues), related: listOf(related).map(noteName) };
  for (const tag of post.tags) if (!tags[tag]) fail(`posts/${slug}: the tag "${tag}" is not in posts/tags.json`);
  if (!LANGS[mother]) fail(`posts/${slug}: "${mother}" is not a language of the site`);
  if (files.includes(`${slug}.${mother}.md`)) fail(`posts/${slug}: two texts are in the language "${mother}"`);
  const translations = ALL.filter((lang) => files.includes(`${slug}.${lang}.md`)).map((lang) => ({ lang, ...readText(slug, `${slug}.${lang}.md`, OF_TEXT) }));
  post.texts = [{ lang: mother, ...main }, ...translations.filter((text) => text.published)].map((text) => {
    const paragraphs = paragraphsOf(text.body);
    return { ...text, lead: text.said ?? opening(paragraphs.filter((one) => one.text !== text.title), text.lang), name: text.title ?? (firstWords(paragraphs, text.lang) || slug) };
  });
  post.first = post.texts[0];
  post.published = post.first.published;
  posts.push(post);
}
posts.sort((a, b) => b.published.localeCompare(a.published) || a.slug.localeCompare(b.slug));

// What to read next: the story a post belongs to, then the posts named close to it, then the nearest by rare words and tags

const bySlug = new Map(posts.map((post) => [post.slug, post]));
for (const post of posts) {
  for (const slug of [post.continues, ...(post.related ?? [])]) if (slug && (!bySlug.has(slug) || slug === post.slug)) fail(`posts/${post.slug}: there is no other post "${slug}"`);
  if (!post.continues) continue;
  const earlier = bySlug.get(post.continues);
  if (earlier.published >= post.published) fail(`posts/${post.slug}: it continues ${earlier.slug}, which is newer`);
  if (earlier.next) fail(`posts/${post.slug}: ${earlier.slug} is already continued by ${earlier.next.slug}`);
  earlier.next = post;
  post.before = earlier;
}
const spread = new Map();
const written = {};
for (const post of posts) {
  // The first letters stand for the word: endings differ, the sense does not. How rare a word is, is counted in its own language.
  post.words = new Map();
  for (const { lang, title, body } of post.texts) {
    const text = `${title ?? ''} ${title ?? ''} ${body.replace(/\]\([^)]*\)|https?:\S+|<[^>]*>/g, ' ')}`.toLowerCase();
    for (const [word] of text.matchAll(/\p{L}[\p{L}’']{3,}/gu)) { const key = `${lang} ${word.slice(0, 6)}`; post.words.set(key, (post.words.get(key) ?? 0) + 1); }
    written[lang] = (written[lang] ?? 0) + 1;
  }
  for (const word of post.words.keys()) spread.set(word, (spread.get(word) ?? 0) + 1);
}
for (const post of posts) {
  let sum = 0;
  for (const [word, n] of post.words) { const weight = (1 + Math.log(n)) * Math.max(0, Math.log(written[word.slice(0, 2)] / spread.get(word) / 5)); post.words.set(word, weight); sum += weight ** 2; }
  post.length = Math.sqrt(sum) || 1;
}
const using = (tag) => posts.filter((post) => post.tags.includes(tag)).length;
const rare = Object.fromEntries(Object.keys(tags).map((tag) => [tag, Math.log(posts.length / (using(tag) || 1)) / Math.log(posts.length)]));
const closeness = (a, b) => {
  let sum = 0;
  for (const [word, weight] of a.words) sum += weight * (b.words.get(word) ?? 0);
  const shared = a.tags.filter((tag) => b.tags.includes(tag)).reduce((total, tag) => total + rare[tag] ** 2, 0);
  return sum / a.length / b.length + shared * 0.3 + (a.related?.includes(b.slug) || b.related?.includes(a.slug) ? 10 : 0);
};
/** Only posts that can be read in this language. */
const nextTo = (post, lang) => {
  const has = (other) => other.texts.some((text) => text.lang === lang);
  const story = [];
  for (let later = post.next, earlier = post.before; story.length < 3 && (later || earlier);) {
    if (later) { if (has(later)) story.push({ post: later, part: 'later' }); later = later.next; }
    if (earlier && story.length < 3) { if (has(earlier)) story.push({ post: earlier, part: 'earlier' }); earlier = earlier.before; }
  }
  // A post whose worth passed with its moment is offered only as a part of the story.
  const others = posts.filter((other) => other !== post && !other.timely && has(other) && !story.some((one) => one.post === other))
    .map((other) => ({ post: other, score: closeness(post, other) })).sort((a, b) => b.score - a.score).slice(0, 5 - story.length);
  // Five cards, or three when the rest would be there by chance; a story never takes all the places from similar posts.
  if (others.at(-1)?.score < 0.06 && story.length < 3) others.splice(3 - story.length);
  // In a language with few posts a timely one is better than nothing to read.
  if (!story.length && !others.length) others.push(...posts.filter((other) => other !== post && has(other)).slice(0, 3).map((other) => ({ post: other, score: 0 })));
  // The first card is large: a story opens with its continuation, anything else with a picture if one of the nearest has it.
  if (!story.length && others.length) others.unshift(...others.splice(Math.max(0, others.slice(0, 3).findIndex((one) => one.post.first.cover && one.score > others[0].score / 2)), 1));
  return [...story, ...others];
};

// Pictures: AVIF copies for each width of a screen and a small one for the lists

/** What was seen in every picture and made of it, so that only a changed one is looked at again. RECIPE changes with the way copies are made. */
const RECIPE = '1';
const KEPT = 'img/made.json';
const before = existsSync(at(KEPT)) ? JSON.parse(read(KEPT)) : {};
const kept = {};
const made = new Set([KEPT]);
const pictures = new Map();
const stems = new Map();
for (const { slug } of posts) for (const name of readdirSync(at('posts', slug))) if (/\.(mp4|m4a)$/i.test(name) && filmSaysWhere(readFileSync(at('posts', slug, name)))) fail(`posts/${slug}/${name} says where it was taken, and everybody can download it; save it without that`);
const MADE_OF = /\.(webp|jpe?g|png|avif|tiff?|gif)$/i;
/** One file made from a picture; not made again while the picture is the same. */
const copy = async (p, file, make) => {
  made.add(file);
  if (p.changed || !existsSync(at(file))) { mkdirSync(dirname(at(file)), { recursive: true }); await make(sharp(at(p.source), { autoOrient: true })).toFile(at(file)); }
};
const prepare = async (slug, name) => {
  const source = `posts/${slug}/${name}`;
  if (!MADE_OF.test(name)) fail(`${source}: a picture is a WebP, JPEG, PNG, AVIF, TIFF or GIF`);
  if (!existsSync(at(source))) fail(`${source} is missing`);
  const bytes = readFileSync(at(source));
  const hash = createHash('sha256').update(RECIPE).update(bytes).digest('hex').slice(0, 16);
  const stem = `img/${slug}/${name.replace(MADE_OF, '')}`;
  if (stems.has(stem) && stems.get(stem) !== source) fail(`${source} and ${stems.get(stem)} differ only in the ending; give one of them another name`);
  stems.set(stem, source);
  const p = { source, stem, changed: before[source]?.hash !== hash };
  let seen = before[source];
  if (p.changed) {
    // If the build stops later, the copies made from now on have to be made again.
    if (seen) { delete before[source]; write(KEPT, JSON.stringify(before)); }
    const { autoOrient: { width, height }, exif, xmp, pages: frames } = await sharp(bytes).metadata();
    if (saysWhere(exif, xmp)) fail(`${source} says where it was taken, and everybody can download it; save it without that`);
    // A file from a camera is too heavy to be shown as it is; a moving picture is left alone.
    const moves = frames > 1;
    const ready = moves || name.endsWith('.webp');
    const shown = ready ? width : Math.min(width, 2000);
    seen = { hash, file: ready ? source : `${stem}.webp`, width: shown, height: Math.round((height * shown) / width), round: await canRound(at(source)), ...(moves && { copies: [] }) };
  }
  if (seen.file !== source) await copy(p, seen.file, (one) => one.resize(seen.width).webp({ quality: 84 }));
  const widths = seen.copies ?? [...[800, 1200].filter((one) => one * 1.2 < seen.width), seen.width];
  for (const width of widths) await copy(p, `${stem}-${width}.avif`, (one) => one.resize(width).avif({ quality: 60, effort: 4 }));
  // The copies are worth it only when they are lighter than the picture itself.
  seen.copies ??= statSync(at(`${stem}-${seen.width}.avif`)).size < statSync(at(seen.file)).size ? widths : [];
  for (const width of widths) if (!seen.copies.includes(width)) made.delete(`${stem}-${width}.avif`);
  kept[source] = seen;
  pictures.set(`${slug}/${name}`, { ...p, ...seen });
};
/** A small picture for a list: whole, only a very tall or a very flat one is cut. */
const small = async (p, width, least, most, quality) => {
  const file = `${p.stem}-${width}.webp`;
  const height = Math.round(Math.min(most, Math.max(least, (width * p.height) / p.width)));
  await copy(p, file, (one) => one.flatten({ background: '#fff' }).resize(width, height, { position: p.height > p.width ? 'top' : 'centre' }).webp({ quality }));
  return { file, width, height, round: p.round, copies: [] };
};
const thumb = (p) => small(p, 264, 130, 330, 76);
const card = (p) => small(p, 480, 240, 600, 74);
const url = (file) => `/${encodeURI(file).replaceAll(',', '%2C')}`;
const COLUMN = '(max-width: 720px) calc(100vw - 40px), 680px';
const img = (p, { alt = '', sizes = COLUMN, eager = false, lazy = !eager, style = '', round = p.round } = {}) => {
  const own = `<img src="${url(p.file)}" width="${p.width}" height="${p.height}" alt="${esc(alt)}"${round ? ' class="round"' : ''}${eager ? ' fetchpriority="high"' : ''}${lazy ? ' loading="lazy" decoding="async"' : ''}${style ? ` style="${style}"` : ''}>`;
  return p.copies.length ? `<picture><source type="image/avif" srcset="${p.copies.map((width) => `${url(`${p.stem}-${width}.avif`)} ${width}w`).join(', ')}" sizes="${sizes}">${own}</picture>` : own;
};

// Text

/** A picture is a link to its file; blog.js opens it over the page. */
const see = (p, lang, options) => `<a class="see" href="${url(p.file)}"${options.alt ? '' : ` aria-label="${{ be: 'Павялічыць карцінку', en: 'Enlarge the picture', pl: 'Powiększ obrazek' }[lang]}"`} style="${sizeOf(p)}${options.flex ? `;flex:${options.flex} 1 0` : ''}">${img(p, options)}</a>`;
const sizeOf = ({ width, height }) => `--w:${width};--h:${height}`;
const wide = ({ width, height }) => width >= 1000 && width / height > 1.25;
/** A link to another note is a link to its post, one to a file is to that file, and one to this site has no need of its name. */
const address = (slug, href) => {
  const note = /^(?:[\w./-]*\/)?([a-z0-9-]+)(?:\.(?:be|en|pl))?\.md(#.*)?$/.exec(href);
  if (note) return `/blog/${note[1]}${note[2] ?? ''}`;
  if (href.startsWith(`${site}/`)) return href.slice(site.length);
  if (/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(href)) return href;
  if (!existsSync(at('posts', slug, nameIn(href)))) fail(`posts/${slug}: a link leads to ${href}, which is not there`);
  return url(`posts/${slug}/${nameIn(href)}`);
};
/**
 * `narrow`: in a list, where a picture is not wider than the text.
 * `hidden`: perhaps not seen, being in another language; a browser loads the first picture of a hidden video too, so blog.js gives it only to a seen one.
 */
const html = (slug, body, { lang, eager = false, narrow = false, hidden = false }) => {
  const marked = new Marked({ gfm: true, breaks: true });
  let first = eager;
  const pictureOf = (token) => pictures.get(`${slug}/${nameIn(token.href)}`);
  const figure = ({ token, link, caption }, eagerly) => {
    const said = caption ? `<figcaption>${caption}</figcaption>` : '';
    const file = url(`posts/${slug}/${nameIn(token.href)}`);
    if (token.href.endsWith('.m4a')) return `<figure><audio controls preload="none" src="${file}"></audio>${said}</figure>`;
    const video = token.href.endsWith('.mp4');
    const p = pictures.get(`${slug}/${posterOf(nameIn(token.href))}`);
    const big = !narrow && wide(p);
    const options = { alt: token.text, eager: eagerly, sizes: big ? '(max-width: 1040px) calc(100vw - 40px), 1000px' : COLUMN };
    const shown = video ? `<video controls playsinline preload="none" ${hidden ? 'data-' : ''}poster="${url(p.file)}" style="${sizeOf(p)}"${p.round ? ' class="round"' : ''} src="${file}"></video>`
      : link ? `<a class="play" href="${esc(link)}" style="${sizeOf(p)}">${img(p, options)}</a>` : see(p, lang, options);
    return `<figure${big ? ' class="wide"' : ''}>${shown}${said}</figure>`;
  };
  // Rows of up to three or four; in a row every picture has the same height.
  const gallery = (parts, eagerly) => {
    const n = parts.length;
    const rows = Math.max(1, Math.round(n / (n === 4 ? 2 : 3)));
    const round = parts.every(({ token }) => pictureOf(token).round);
    let done = 0;
    return `<div class="gallery">${Array.from({ length: rows }, (_, r) => {
      const some = parts.slice(done, done += Math.round((n - done) / (rows - r)));
      return `<div>${some.map(({ token }) => {
        const p = pictureOf(token);
        return see(p, lang, { alt: token.text, eager: eagerly && token === parts[0].token, round, sizes: `(max-width: 640px) calc(100vw - 40px), ${Math.round((narrow ? 680 : 1000) / some.length)}px`, flex: (p.width / p.height).toFixed(3) });
      }).join('')}</div>`;
    }).join('')}</div>`;
  };
  marked.use({
    walkTokens(token) { if (token.type === 'link') token.href = address(slug, token.href); },
    renderer: {
      text(token) { return token.tokens ? this.parser.parseInline(token.tokens) : nice(token.escaped ? token.text : esc(token.text)); },
      // A picture inside a line of text
      image(token) { return pictureOf(token) ? img(pictureOf(token), { alt: token.text }) : fail(`posts/${slug}: ${token.href} has to be on a line of its own, outside a list`); },
      // > [!info] is set apart, > [!question]- opens under its title.
      blockquote({ text, tokens }) {
        const [, folds, title] = /^\[!\w+\]([-+]?)[ \t]*(.*)/.exec(text) ?? [];
        if (folds === undefined) return `<blockquote>\n${this.parser.parse(tokens)}</blockquote>\n`;
        const inside = marked.parse(text.replace(/^.*\n?/, ''));
        return folds ? `<details${folds === '+' ? ' open' : ''}><summary>${nice(esc(title))}</summary>\n${inside}</details>\n` : `<aside>\n${title ? `<h4>${nice(esc(title))}</h4>\n` : ''}${inside}</aside>\n`;
      },
      // A line of pictures stands between the lines of text; a line in italics right under a picture is its caption.
      paragraph({ tokens }) {
        const shown = (token) => (token.type === 'image' ? { token } : { token: token.tokens[0], link: token.href });
        const blocks = [];
        for (const line of linesOf(tokens)) {
          const last = blocks.at(-1);
          if (line.every(shows)) { if (last?.parts) last.parts.push(...line.map(shown)); else blocks.push({ parts: line.map(shown) }); }
          else if (last?.parts && isCaption(line) && !last.parts.at(-1).caption) last.parts.at(-1).caption = this.parser.parseInline(line[0].tokens);
          else if (last?.text) last.text.push(line);
          else blocks.push({ text: [line] });
        }
        return blocks.map(({ parts, text }) => {
          const eagerly = first; first = false;
          if (text) return `<p>${text.map((line) => this.parser.parseInline(line)).join('<br>')}</p>\n`;
          const alone = parts.length === 1 || parts.some(({ token, link, caption }) => caption || link || /\.(mp4|m4a)$/.test(token.href));
          return `${alone ? parts.map((part, i) => figure(part, eagerly && !i)).join('\n') : gallery(parts, eagerly)}\n`;
        }).join('');
      },
    },
  });
  const made = marked.parse(body);
  // A link is words of the text or a short address: no protocol, www., parameters or slash at the end.
  for (const [, inside] of made.matchAll(/<a [^>]*>([\s\S]*?)<\/a>/g)) {
    const shown = inside.replace(/<[^>]*>/g, '').trim();
    if (/^(https?:|www\.)/i.test(shown) || /^[\w-]+(\.[\w-]+)+\/\S*([?=#]|\/$)/.test(shown)) fail(`posts/${slug}: the link "${shown}" shows a raw address; give it words or a short address`);
  }
  return made;
};

// Pages

/**
 * The one rule of choosing a language, for every page of the site: the language of the last address with a language in this tab,
 * then the browser's list; who reads Russian or Ukrainian gets Belarusian where a page does not have their language; when nothing matches, English.
 */
const reader = `const reader=(()=>{let last;try{last=sessionStorage.lang}catch{}return[last,...(navigator.languages||[navigator.language])].filter(Boolean).map(l=>l.toLowerCase().split('-')[0]).flatMap(l=>l=='ru'||l=='uk'?[l,'be']:l)})(),speak=(...known)=>reader.find(l=>known.includes(l))||'en';`;
/** An address with a language is remembered until the tab is closed; a page drawn in advance waits until it is opened. */
const keep = (lang) => `{const keep=()=>{try{sessionStorage.lang='${lang}'}catch{}};document.prerendering?document.addEventListener('prerenderingchange',keep,{once:true}):keep()}`;
const quoted = (list) => list.map((one) => `'${one}'`).join();
/**
 * data-ui: the reader's language, also of the interface; data-text: the text that is shown; data-missing: the text is not in the reader's language.
 * The title is in the language of the text on a post, of the interface on a list (own).
 */
const say = ({ langs, fixed, own, titles }) => {
  if (fixed) return `<script>${keep(fixed)}</script>`;
  const text = !langs.length ? '' : `d.text=reader.find(l=>[${quoted(langs)}].includes(l))||'${langs.includes('en') ? 'en' : langs[0]}';if(d.text!=d.ui)d.missing='';`;
  const title = titles ? `document.title=${JSON.stringify(titles).replaceAll('<', '\\u003c')}[d.${own || !langs.length ? 'ui' : 'text'}];` : '';
  return `<script>${reader}{const h=document.documentElement,d=h.dataset;d.ui=h.lang=speak(${quoted(ALL)});${text}${title}}</script>`;
};
const alternates = (path, langs) => (langs.length > 1 ? `${langs.map((l) => `<link rel="alternate" hreflang="${l}" href="${site}${path}/${l}">`).join('\n')}\n<link rel="alternate" hreflang="x-default" href="${site}${path || '/'}">\n` : '');
/** The languages a page is in; without a fixed one the page itself marks the current. Links on a wide screen, a list to choose from on a phone. */
const switcherFor = (path, langs, fixed) => {
  if (langs.length < 2) return '';
  const link = (l, kind = '') => `<a${kind} href="${path}/${l}" lang="${l}" hreflang="${l}">${LANGS[l]}</a>`;
  const now = (l, kind = '') => `<span${kind} lang="${l}" aria-current="true">${LANGS[l]}</span>`;
  const links = langs.map((l) => (fixed ? (l === fixed ? now(l) : link(l)) : now(l, ` class="in-${l}"`) + link(l, ` class="not-${l}"`))).join('');
  const name = fixed ? LANGS[fixed] : langs.map((l) => `<span class="in-${l}">${LANGS[l]}</span>`).join('');
  // After a step back the list shows the language of the page again, not the one that was chosen.
  return `<div class="langs">${links}</div><label class="lang">${name}<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m6 8 4 4 4-4"/></svg><select aria-label="Мова · Language · Język" autocomplete="off">${langs.map((l) => `<option value="${l}" lang="${l}"${l === fixed ? ' selected' : ''}>${NAMES[l]}</option>`).join('')}</select></label>
<script>{const s=document.querySelector('.lang select'),now=()=>s.value=document.documentElement.dataset.text;now();addEventListener('pageshow',now);s.onchange=()=>location.href='${path}/'+s.value}</script><noscript><style>.langs{display:flex!important}.lang{display:none!important}</style></noscript>`;
};
const page = ({ path, title, about, image, langs = [], fixed, own, titles, head = '', switcher = '', body, foot = '', type = 'website', canonical = path }) => `<!DOCTYPE html>
<html lang="${fixed ?? 'be'}" data-ui="${fixed ?? 'be'}"${langs.length ? ` data-text="${fixed ?? langs[0]}"` : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${about ? `<meta name="description" content="${esc(about)}">\n` : ''}<link rel="canonical" href="${site}${canonical}">
<meta property="og:title" content="${esc(title)}">
${about ? `<meta property="og:description" content="${esc(about)}">\n` : ''}<meta property="og:type" content="${type}">
<meta property="og:url" content="${site}${canonical}">
${image ? `<meta property="og:image" content="${site}${url(image)}">\n<meta name="twitter:card" content="summary_large_image">\n` : ''}<meta name="theme-color" content="#fff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#141414" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/rss+xml" title="Алесь Кароза" href="/blog/feed.xml">
<link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/literata.woff2" as="font" type="font/woff2" crossorigin>
${path.startsWith('/blog') ? `<script defer src="${script}"></script>\n` : ''}${head}${say({ langs, fixed, own, titles })}
<style>${css}${langs.length && !fixed ? ALL.map((l) => `html:not([data-text=${l}]) .in-${l},[data-text=${l}] .not-${l}{display:none!important}`).join('') : ''}</style>
<script type="speculationrules">{"prerender":[{"where":{"href_matches":"/blog*"},"eagerness":"moderate"}]}</script>
</head>
<body>
<header class="top"><nav><a href="/">${words('Алесь Кароза', 'Aleś Karoza', 'Aleś Karoza')}</a><a href="/blog">${words('Блог', 'Blog', 'Blog')}</a><a href="/lab">${words('Лабараторыя', 'Lab', 'Laboratorium')}</a></nav>${switcher}</header>
${body}
${foot && `<footer class="foot">${foot}</footer>\n`}</body>
</html>
`;

const blogFoot = `<a href="/blog">${words('Усе допісы', 'All posts', 'Wszystkie wpisy')}</a><a href="/blog/feed.xml">RSS</a>`;

const time = (iso, year) => `<time datetime="${iso}">${words(...ALL.map((lang) => day(iso, lang, year)))}</time>`;
/** A translated text says so. */
const INTO = { be: ['на беларускую', 'into Belarusian', 'na białoruski'], en: ['на англійскую', 'into English', 'na angielski'], pl: ['на польскую', 'into Polish', 'na polski'] };
const translation = (from, into) => `<br>${words(`Напісана ${IN[from].be}, пазней перакладзена ${INTO[into][0]}`, `Written ${IN[from].en}, later translated ${INTO[into][1]}`, `Napisano ${IN[from].pl}, później przetłumaczono ${INTO[into][2]}`)}`;
const when = ({ published, written }) => {
  const place = (w) => (w.place ? `, ${esc(w.place)}` : '');
  const sameDay = !written || (written.length === 1 && written[0].date === published.slice(0, 10));
  if (sameDay) return `<span>${time(published)}${written ? place(written[0]) : ''}</span>`;
  return `<span>${words('Напісана', 'Written', 'Napisano')} ${written.map((w) => time(w.date) + place(w)).join(` ${words('і', 'and', 'i')} `)}</span><br><span>${words('Апублікавана', 'Published', 'Opublikowano')} ${time(published)}</span>`;
};
const inLang = (lang) => posts.filter((post) => post.texts.some((text) => text.lang === lang));
const count = (tag, lang) => inLang(lang).filter((post) => post.tags.includes(tag)).length;
const tagName = (tag) => words(...ALL.map((lang) => esc(tags[tag][lang])));
const tagLinks = (list, lang) => list.filter((tag) => count(tag, lang)).map((tag) => `<li><a href="/blog/${tag}">${tagName(tag)}</a></li>`).join('');

const pages = new Map();
/** Said only to a reader of another language. */
const only = (langs) => `<p class="only">${words(`Гэты допіс ёсць толькі ${langs.map((l) => IN[l].be).join(' і ')}.`, `This post is only available ${langs.map((l) => IN[l].en).join(' and ').replaceAll(' and in ', ' and ')}.`, `Ten wpis jest dostępny tylko ${langs.map((l) => IN[l].pl).join(' i ')}.`)}</p>`;
const article = (post, text, i, alone) => {
  const { slug } = post;
  const short = !text.title && text.body.replace(/!\[.*/g, '').length < 500;
  const title = text.title
    ? `<h1${text.title.length > 48 ? ' class="long"' : ''}>${nice(esc(text.title))}</h1>`
    : `<h1 style="position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden">${esc(text.name)}</h1>`;
  return `<article class="post in-${text.lang}${short ? ' short' : ''}">${alone ? '' : only(post.texts.map((one) => one.lang))}<div lang="${text.lang}">${title}
<div class="text">${html(slug, text.body, { lang: text.lang, eager: alone || !i, hidden: !alone && i > 0 }).trim()}</div></div>
<p class="when">${when(text)}${text.translated ? translation(text.translated, text.lang) : ''}</p></article>`;
};

const named = [...new Set(posts.flatMap(({ slug, texts }) => texts.flatMap(({ body, cover }) => [...picturesIn(body), ...(cover ? [cover] : [])].map((name) => `${slug}/${name}`))))];
await Promise.all(Array.from({ length: 4 }, async () => { while (named.length) { const [slug, name] = named.pop().split('/'); await prepare(slug, name); } }));
// Pictures of one size in one post are a series and have the same corners.
for (const { slug } of posts) {
  const series = Map.groupBy([...pictures].filter(([name]) => name.startsWith(`${slug}/`)).map(([, p]) => p), ({ width, height }) => `${width}×${height}`);
  for (const some of series.values()) if (some.some(({ round }) => !round)) for (const p of some) p.round = false;
}
const coverOf = (post, text) => text.cover && pictures.get(`${post.slug}/${text.cover}`);

for (const post of posts) {
  const { slug, texts } = post;
  const langs = texts.map((text) => text.lang);
  const cards = async (lang) => (await Promise.all(nextTo(post, lang).map(async ({ post: other, part }, i) => {
    const text = other.texts.find((one) => one.lang === lang);
    const p = coverOf(other, text);
    const cover = !p ? '' : i ? img(await card(p)) : img(p, { sizes: '(max-width: 720px) calc(100vw - 40px), 490px', style: `aspect-ratio:1/${Math.min(1.1, Math.max(0.5, p.height / p.width)).toFixed(3)}` });
    const label = part ? `<b>${part === 'later' ? words('Працяг', 'What came next', 'Ciąg dalszy') : words('Раней', 'Earlier', 'Wcześniej')}</b> ` : '';
    return `<article class="card">${cover}<div lang="${lang}"><h3><a href="/blog/${other.slug}">${nice(esc(text.name))}</a></h3>${!i && text.title && text.lead ? `<p>${nice(esc(text.lead))}</p>` : ''}</div><footer>${label}${time(text.published)}</footer></article>`;
  }))).join('');
  const after = async (lang) => just(lang, `<div class="${lang}"><ul class="tags">${tagLinks(post.tags, lang)}</ul>
<aside class="next"><h2>${words('Далей', 'Read next', 'Czytaj też')}</h2><div class="cards">${await cards(lang)}</div></aside></div>`);
  const afters = Object.fromEntries(await Promise.all(ALL.map(async (lang) => [lang, await after(lang)])));
  const make = async (fixed) => {
    const shown = fixed ? texts.filter((text) => text.lang === fixed) : texts;
    const main = shown[0];
    const path = `/blog/${slug}${fixed ? `/${fixed}` : ''}`;
    const data = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: main.name, inLanguage: main.lang, datePublished: main.published, ...(main.written && { dateCreated: main.written.at(-1).date }), author: { '@type': 'Person', name: 'Aleś Karoza', url: `${site}/` }, ...(main.cover && { image: site + url(coverOf(post, main).file) }) };
    pages.set(path, page({
      path, langs, fixed, type: 'article', titles: texts.length > 1 && Object.fromEntries(texts.map((text) => [text.lang, text.name])), title: main.name, about: main.lead, image: coverOf(post, main)?.file,
      head: `${alternates(`/blog/${slug}`, langs)}<meta property="article:published_time" content="${main.published}">\n<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>\n`,
      switcher: switcherFor(`/blog/${slug}`, langs, fixed), body: `<main>${shown.map((text, i) => article(post, text, i, Boolean(fixed))).join('\n')}\n${fixed ? afters[fixed] : Object.values(afters).join('\n')}</main>`, foot: blogFoot,
    }));
  };
  await make();
  if (langs.length > 1) for (const lang of langs) await make(lang);
}

/** A short post is whole in the list and its date leads to its page; of a longer one there is the beginning, and all of it is a link. */
const row = async (post, lang, i) => {
  const { slug } = post;
  const text = post.texts.find((one) => one.lang === lang);
  const link = (label) => `<a href="/blog/${slug}">${label}</a>`;
  const p = coverOf(post, text);
  if (isShort(text.body)) {
    // The cover of a text without pictures stands beside it.
    const aside = p && !picturesIn(text.body).length;
    return `<article class="item whole${aside ? ' thumb' : ''}">${aside ? `<a href="/blog/${slug}" tabindex="-1" aria-hidden="true">${img(await thumb(p), { lazy: !(i < 3) })}</a>` : ''}<div><div lang="${lang}">${text.title ? `<h3>${link(nice(esc(text.title)))}</h3>` : ''}<div class="text${text.title ? '' : ' say'}">${html(slug, text.body, { lang, eager: i === 0, narrow: true, hidden: i === Infinity }).trim()}</div></div><footer>${link(time(text.published, false))}</footer></div></article>`;
  }
  const big = p && post.tags.includes('articles');
  const cover = !p ? '' : big ? img(p, { eager: i === 0 }) : img(await thumb(p), { lazy: !(i < 3) });
  const beginning = text.title ? `<h3>${link(nice(esc(text.title)))}</h3><p>${nice(esc(text.lead))}</p>` : `<p class="say">${link(nice(esc(text.lead || text.name)))}</p>`;
  return `<article class="item${cover ? (big ? ' big' : ' thumb') : ''}">${big ? cover : ''}<div><div lang="${lang}">${beginning}</div><footer>${time(text.published, false)}<span class="on" aria-hidden="true">${words('Чытаць далей', 'Read on', 'Czytaj dalej')}</span></footer></div>${big ? '' : cover}</article>`;
};
/** A list is given in parts, so that the first one comes at once; the next one is a page of its own, /blog/be/2, which blog.js adds to the end. */
const PART = 20;
/** A list for each language holds only the posts in it: the plain address has all the lists and shows the reader's, or another one with a note when there is none. */
const list = async (path, names, fits) => {
  const current = path.slice('/blog'.length);
  const published = (post, lang) => post.texts.find((text) => text.lang === lang).published;
  const shown = Object.fromEntries(ALL.map((lang) => [lang, inLang(lang).filter((post) => fits(post, published(post, lang))).sort((a, b) => published(b, lang).localeCompare(published(a, lang)))]));
  const langs = ALL.filter((lang) => shown[lang].length);
  const link = (address, label) => `<li><a href="/blog${address}"${address === current ? ' aria-current="page"' : ''}>${label}</a></li>`;
  const nav = (lang) => {
    const used = Object.keys(tags).filter((tag) => count(tag, lang));
    const rest = used.filter((tag) => !MAIN_TAGS.includes(tag)).sort((a, b) => count(b, lang) - count(a, lang) || a.localeCompare(b));
    const years = [...new Set(inLang(lang).map((post) => published(post, lang).slice(0, 4)))].sort().reverse();
    return just(lang, `<div class="${lang}"><ul class="tags">${link('', words('Усё', 'All', 'Wszystko'))}${MAIN_TAGS.filter((tag) => used.includes(tag)).map((tag) => link(`/${tag}`, tagName(tag))).join('')}</ul>
<details><summary>${words('Іншыя тэмы і гады', 'More topics and years', 'Inne tematy i lata')}</summary><ul class="tags">${rest.map((tag) => link(`/${tag}`, tagName(tag))).join('')}</ul><ul class="tags">${years.map((year) => link(`/${year}`, year)).join('')}</ul></details></div>`);
  };
  const rowsIn = async (lang, eager, alone, part = 1) => {
    let year = '';
    const rows = [];
    for (const [i, post] of shown[lang].slice((part - 1) * PART, part * PART).entries()) {
      const y = published(post, lang).slice(0, 4);
      if (y !== year) { year = y; if (current !== `/${y}`) rows.push(`<h2 class="year">${y}</h2>`); }
      rows.push(await row(post, lang, eager ? i : Infinity));
    }
    const more = shown[lang].length > part * PART ? `<p class="more"><a href="${path}/${lang}/${part + 1}" rel="next">${words('Ранейшыя допісы', 'Older posts', 'Starsze wpisy')}</a></p>` : '';
    const made = `<div class="in-${lang}">${alone ? '' : note(lang)}<div class="rows">${rows.join('\n')}</div>${more}</div>`;
    // Where every language has posts, a list is seen only by its own readers.
    return langs.length === ALL.length ? just(lang, made) : made;
  };
  const note = (instead) => (langs.length < ALL.length ? `<p class="only">${words(...ALL.map((lang) => ({
    be: `Тут няма допісаў па-беларуску, таму яны ${IN[instead].be}.`,
    en: `There are no posts in English here, so these are ${IN[instead].en}.`,
    pl: `Nie ma tu wpisów po polsku, dlatego są ${IN[instead].pl}.`,
  })[lang]))}</p>` : '');
  const titles = current ? { be: `${names.be} · Алесь Кароза`, en: `${names.en} · Aleś Karoza`, pl: `${names.pl} · Aleś Karoza` } : { be: 'Блог Алеся Карозы', en: 'Aleś Karoza’s blog', pl: 'Blog Alesia Karozy' };
  const parts = [[undefined, 1], ...langs.flatMap((lang) => Array.from({ length: Math.ceil(shown[lang].length / PART) }, (_, i) => [lang, i + 1]))];
  for (const [fixed, part] of parts) {
    const lang = fixed ?? langs[0];
    const first = shown[lang].slice((part - 1) * PART).find((post) => post.texts.find((text) => text.lang === lang).cover);
    const own = path + (fixed ? `/${fixed}` : '') + (part > 1 ? `/${part}` : '');
    pages.set(own, page({
      path: own, canonical: part > 1 || (fixed && langs.length > 1) ? own : path, langs, fixed, own: true, titles, title: titles[lang] + (part > 1 ? ` · ${part}` : ''),
      image: first && coverOf(first, first.texts.find((text) => text.lang === lang)).file, head: part > 1 ? '' : alternates(path, langs), switcher: switcherFor(path, langs, fixed),
      body: `<main class="list"><h1>${words(...ALL.map((l) => esc(names[l])))}</h1>${(fixed ? [fixed] : ALL).map(nav).join('')}\n${fixed ? await rowsIn(fixed, true, true, part) : (await Promise.all(langs.map((l) => rowsIn(l, l === lang)))).join('\n')}</main>`, foot: blogFoot,
    }));
  }
};
await list('/blog', { be: 'Блог', en: 'Blog', pl: 'Blog' }, () => true);
for (const [tag, names] of Object.entries(tags)) if (using(tag)) await list(`/blog/${tag}`, names, (post) => post.tags.includes(tag));
for (const year of new Set(posts.flatMap((post) => post.texts.map((text) => text.published.slice(0, 4))))) await list(`/blog/${year}`, { be: year, en: year, pl: year }, (post, published) => published.startsWith(year));

// The lab: every experiment is a page of its own, lab/<address>.html, with its picture in lab/<address>/cover.webp

const experiments = JSON.parse(read('lab/experiments.json'));
const experiment = async ({ address, published, ...about }, i) => {
  if (LANGS[address]) fail(`lab/experiments.json: the address "${address}" belongs to a language`);
  const file = `lab/${address}/cover.webp`;
  for (const need of [`lab/${address}.html`, file]) if (!existsSync(at(need))) fail(`lab/experiments.json: ${need} is missing`);
  const shown = (lang, { title, lead }) => `<div class="${lang}" lang="${lang}"><h3><a href="/lab/${address}">${nice(esc(title))}</a></h3><p>${nice(esc(lead))}</p></div>`;
  const { width, height } = await sharp(at(file)).metadata();
  return `<article class="item big">${img({ file, width, height, round: await canRound(at(file)), copies: [] }, { eager: !i })}<div>${ALL.map((lang) => shown(lang, about[lang])).join('')}<footer>${time(published)}</footer></div></article>`;
};
const labTitles = { be: 'Лабараторыя · Алесь Кароза', en: 'Lab · Aleś Karoza', pl: 'Laboratorium · Aleś Karoza' };
const labBody = `<main class="list"><h1>${words('Лабараторыя', 'Lab', 'Laboratorium')}</h1>\n${(await Promise.all(experiments.map(experiment))).join('\n')}</main>`;
for (const fixed of [undefined, ...ALL]) {
  const path = `/lab${fixed ? `/${fixed}` : ''}`;
  pages.set(path, page({ path, fixed, titles: labTitles, title: labTitles[fixed ?? 'be'], image: `lab/${experiments[0].address}/cover.webp`, head: alternates('/lab', ALL), body: labBody }));
}

// Pages made by hand get the rule of choosing a language; the front page is also made in each language

const byHand = new Map(['index.html', '404.html', 'lab/year-calendar.html'].map((file) => {
  const text = read(file);
  if (!/<script id="reader">.*?<\/script>/s.test(text)) fail(`${file}: <script id="reader"> is missing`);
  return [file, text.replace(/<script id="reader">.*?<\/script>/s, () => `<script id="reader">${reader}</script>`)];
}));
for (const lang of ALL) {
  pages.set(`/${lang}`, byHand.get('index.html')
    .replace(/<html lang="\w+">/, `<html lang="${lang}">`)
    .replace(/<script id="reader">[\s\S]*?<\/script>\n<script>[\s\S]*?<\/script>/, () => `<script>${keep(lang)}</script>`)
    .replace(/<main lang="(\w+)">[\s\S]*?<\/main>\n/g, (main, one) => (one === lang ? main : ''))
    .replace(/(<title>|"og:title" content=")[^<"]*/g, `$1${lang === 'be' ? 'Алесь Кароза' : 'Aleś Karoza'}`)
    .replace(/("og:url" content="|"canonical" href=")[^"]*/g, `$1${site}/${lang}`));
}

// On a page in one language links go to pages in the same language, where there are such

for (const [path, text] of pages) {
  const lang = /\/([a-z]{2})(?:\/\d+)?$/.exec(path)?.[1];
  if (!LANGS[lang]) continue;
  // The next parts of a list are also shown to readers of another language, so they keep the words in all of them.
  pages.set(path, (/\d$/.test(path) ? text : just(lang, text)).replace(/<a ([^>]*)href="(\/[^"#]*)(?=["#])/g, (all, before, href) => {
    const same = `${href === '/' ? '' : href}/${lang}`;
    return pages.has(same) ? `<a ${before}href="${same}` : all;
  }));
}

// Links from post to post have to lead somewhere

for (const [path, text] of pages) {
  for (const [, href] of text.matchAll(/href="(\/blog[^"#]*)"/g)) if (!pages.has(href) && href !== '/blog/feed.xml') fail(`${path} links to ${href}, which does not exist`);
}

// Writing

const absolute = (text) => text.replace(/<source [^>]*>|<\/?picture>/g, '').replace(/(src|href|poster)="\//g, `$1="${site}/`).replace(/ (sizes|style|class|loading|decoding|fetchpriority)="[^"]*"/g, '');
const feed = posts.slice(0, 20).map((post) => {
  const { first, slug } = post;
  return `<item><title>${esc(first.name)}</title><link>${site}/blog/${slug}</link><guid>${site}/blog/${slug}</guid><pubDate>${new Date(first.published).toUTCString()}</pubDate><description>${esc(absolute(html(slug, first.body, { lang: first.lang })))}</description></item>`;
});
rmSync(at('blog'), { recursive: true, force: true });
for (const [path, text] of pages) write(`${path.slice(1)}.html`, text);
for (const [file, text] of byHand) if (text !== read(file)) write(file, text);
write('blog/feed.xml', `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Алесь Кароза</title><link>${site}/blog</link><description>Блог Алеся Карозы</description><language>be</language><atom:link href="${site}/blog/feed.xml" rel="self" type="application/rss+xml"/>
${feed.join('\n')}
</channel></rss>
`);
write('sitemap.xml', `<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', ...[...pages].filter(([path, text]) => text.includes(`<link rel="canonical" href="${site}${path}"`)).map(([path]) => path), ...experiments.map(({ address }) => `/lab/${address}`)].map((path) => `<url><loc>${site}${path}</loc></url>`).join('\n')}
</urlset>
`);
write(KEPT, `${JSON.stringify(Object.fromEntries(Object.entries(kept).sort(([a], [b]) => (a < b ? -1 : 1))), null, 0).replaceAll('},"', '},\n"')}\n`);
for (const { name: slug } of readdirSync(at('img'), { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
  for (const name of readdirSync(at('img', slug))) if (!made.has(`img/${slug}/${name}`)) rmSync(at('img', slug, name));
  if (!readdirSync(at('img', slug)).length) rmSync(at('img', slug), { recursive: true });
}
console.log(`${posts.length} posts, ${pages.size} pages, ${made.size} smaller pictures`);
