// Makes the blog from posts/: pages in blog/, smaller pictures in img/, the feed; the list of the lab from lab/experiments.json; the front page in one language; the sitemap.
// posts/<address>/post.json holds dates, tags and covers, <language>.md the text; a first line "# …" is the title.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Marked } from 'marked';
import sharp from 'sharp';

const root = import.meta.dirname;
const site = 'https://karoza.me';
const at = (...path) => join(root, ...path);
const read = (...path) => readFileSync(at(...path), 'utf8');
const write = (path, text) => { mkdirSync(dirname(at(path)), { recursive: true }); writeFileSync(at(path), text); };
const fail = (message) => { console.error(`${message}. Nothing was changed.`); process.exit(1); };
const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const css = read('blog.css').replace(/\/\*.*?\*\//g, '').replace(/\s+/g, ' ').replace(/ ?([{};,]) ?/g, '$1').trim();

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
const nice = (text) => text.replace(/ —/g, '\u00a0—').replace(/(^|[\s(«„“])([\p{L}]{1,2}) (?=\S)/gu, '$1$2\u00a0');

// Posts

const sizes = new Map();
const size = async (file) => {
  if (!sizes.has(file)) {
    const { width, height } = await sharp(at(file)).metadata();
    sizes.set(file, { width, height });
  }
  return sizes.get(file);
};

const tags = JSON.parse(read('posts/tags.json'));
for (const [tag, names] of Object.entries(tags)) for (const lang of ALL) if (!names[lang]) fail(`posts/tags.json: "${tag}" has no name in "${lang}"`);
const posts = [];
for (const { name: slug } of readdirSync(at('posts'), { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
  const post = { slug, ...JSON.parse(read('posts', slug, 'post.json')) };
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) fail(`posts/${slug}: an address is made of a-z, 0-9 and hyphens`);
  if (tags[slug] || LANGS[slug] || /^\d{4}$/.test(slug)) fail(`posts/${slug}: the address belongs to a tag, a language or a year`);
  for (const tag of post.tags) if (!tags[tag]) fail(`posts/${slug}: the tag "${tag}" is not in posts/tags.json`);
  post.texts = Object.entries(post.languages).map(([lang, about]) => {
    const source = read('posts', slug, `${lang}.md`);
    const [, title, body] = /^(?:# (.+)\n+)?([\s\S]*)$/.exec(source);
    const plain = body
      .replace(/<details>[\s\S]*?<\/details>/g, '').replace(/^#.*$/gm, '').replace(/^(---|<.*>)$/gm, '')
      .replace(/\[?!\[[^\]]*\]\([^)]*\)(\]\([^)]*\))?/g, '').replace(/\[((?:\\.|[^\]])*)\]\((?:<[^>]*>|[^)]*)\)/g, '$1')
      .replace(/^> ?/gm, '').replace(/(?<!\\)(\*\*|\*|~~|`)/g, '').replace(/\\(.)/g, '$1').trim();
    const paragraphs = plain.split(/\n{2,}/).map((text) => text.replace(/\s+/g, ' ').trim()).filter(Boolean);
    let lead = about.lead ?? paragraphs[0] ?? '';
    for (let i = 1; !about.lead && lead.length < 90 && paragraphs[i] && !/^https?:\S+$/.test(paragraphs[i]); i++) lead += ` ${paragraphs[i]}`;
    const limit = title ? 210 : 320;
    if (lead.length > limit) lead = `${lead.slice(0, limit).replace(/\s+\S*$/, '').replace(/[\s.,:;—–-]+$/, '')}…`;
    const words = (paragraphs[0]?.length > 15 ? paragraphs[0] : lead).replace(/https?:\/\/\S+/g, '').trim();
    const name = title ?? (words.length > 70 ? `${words.slice(0, 70).replace(/\s+\S*$/, '').replace(/[.,:;]$/, '')}…` : words.replace(/[.,:;]+$/, ''));
    return { lang, title, body, lead, name: name || slug, ...about };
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
  const others = posts.filter((other) => other !== post && has(other) && !story.some((one) => one.post === other))
    .map((other) => ({ post: other, score: closeness(post, other) })).sort((a, b) => b.score - a.score).slice(0, 5 - story.length);
  // Five cards, or three when the rest would be there by chance; a story never takes all the places from similar posts.
  if (others.at(-1)?.score < 0.06 && story.length < 3) others.splice(3 - story.length);
  // The first card is large: a story opens with its continuation, anything else with a picture if one of the nearest has it.
  if (!story.length && others.length) others.unshift(...others.splice(Math.max(0, others.slice(0, 3).findIndex((one) => one.post.first.cover && one.score > others[0].score / 2)), 1));
  return [...story, ...others];
};

// Pictures: a copy 800 wide for phones and a small one for the lists

const made = new Set();
/** A copy is made again when its picture has changed since. */
const fresh = (copy, source) => existsSync(at(copy)) && statSync(at(copy)).mtimeMs >= statSync(at(source)).mtimeMs;
const smaller = async (slug, name) => {
  const file = `posts/${slug}/${name}`;
  if (!existsSync(at(file))) fail(`${file} is missing`);
  const { width, height } = await size(file);
  const stem = `img/${slug}/${name.replace(/\.webp$/, '')}`;
  if (width > 1000) {
    const half = `${stem}-800.webp`;
    made.add(half);
    if (!fresh(half, file)) { mkdirSync(at('img', slug), { recursive: true }); await sharp(at(file)).resize(800).webp({ quality: 78 }).toFile(at(half)); }
    return { file, half, width, height };
  }
  return { file, width, height };
};
const thumb = async (slug, name) => {
  const file = `img/${slug}/${name.replace(/\.webp$/, '')}-264.webp`;
  made.add(file);
  // The whole picture 264 wide; a very tall or very flat one is cut.
  const { width, height } = await size(`posts/${slug}/${name}`);
  const tall = Math.round(Math.min(330, Math.max(130, (264 * height) / width)));
  if (!fresh(file, `posts/${slug}/${name}`)) {
    mkdirSync(at('img', slug), { recursive: true });
    await sharp(at('posts', slug, name)).flatten({ background: '#fff' }).resize(264, tall, { position: height > width ? 'top' : 'centre' }).webp({ quality: 76 }).toFile(at(file));
  }
  return { file, tall };
};
const card = async (slug, name) => {
  const { width, height } = await size(`posts/${slug}/${name}`);
  const file = `img/${slug}/${name.replace(/\.webp$/, '')}-480.webp`;
  const tall = Math.round(Math.min(600, Math.max(240, (480 * height) / width)));
  made.add(file);
  if (!fresh(file, `posts/${slug}/${name}`)) {
    mkdirSync(at('img', slug), { recursive: true });
    await sharp(at('posts', slug, name)).flatten({ background: '#fff' }).resize(480, tall, { position: height > width ? 'top' : 'centre' }).webp({ quality: 74 }).toFile(at(file));
  }
  return { file, tall };
};
const img = (p, { alt = '', sizes: s = '(max-width: 720px) calc(100vw - 40px), 680px', eager = false, style = '' } = {}) =>
  `<img src="/${p.file}"${p.half ? ` srcset="/${p.half} 800w, /${p.file} ${p.width}w" sizes="${s}"` : ''} width="${p.width}" height="${p.height}" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}${style ? ` style="${style}"` : ''}>`;

// Text

const pictures = new Map();
const wide = ({ width, height }) => width >= 1000 && width / height > 1.25;
const figure = (slug, { href, text, title }, url, eager) => {
  const caption = title ? `<figcaption>${inline.parseInline(title.replaceAll('&quot;', '"'))}</figcaption>` : '';
  if (href.endsWith('.m4a')) return `<figure><audio controls preload="none" src="/posts/${slug}/${href}"></audio>${caption}</figure>`;
  if (href.endsWith('.mp4')) {
    const poster = pictures.get(`${slug}/${href.replace('.mp4', '.webp')}`);
    return `<figure${wide(poster) ? ' class="wide"' : ''}><video controls playsinline preload="none" poster="/${poster.file}" width="${poster.width}" height="${poster.height}" src="/posts/${slug}/${href}"></video>${caption}</figure>`;
  }
  const p = pictures.get(`${slug}/${href}`);
  const big = wide(p);
  const picture = img(p, { alt: text, eager, sizes: big ? '(max-width: 1040px) calc(100vw - 40px), 1000px' : undefined });
  return `<figure${big ? ' class="wide"' : ''}>${url ? `<a class="play" href="${esc(url)}">${picture}</a>` : picture}${caption}</figure>`;
};
const inline = new Marked();
inline.use({ renderer: { text(token) { return token.tokens ? this.parser.parseInline(token.tokens) : nice(esc(token.text).replace(/&amp;(#?\w+;)/g, '&$1')); } } });
const html = (slug, body, eager) => {
  const marked = new Marked({ gfm: true, breaks: true });
  let first = eager;
  marked.use({
    renderer: {
      text(token) { return token.tokens ? this.parser.parseInline(token.tokens) : nice(token.escaped ? token.text : esc(token.text)); },
      paragraph({ tokens }) {
        const parts = tokens.filter((t) => t.type !== 'br' && !(t.type === 'text' && !t.text.trim()));
        const linked = (t) => (t.type === 'link' && t.tokens.length === 1 && t.tokens[0].type === 'image' ? t.tokens[0] : null);
        if (parts.length && parts.every((t) => t.type === 'image' || linked(t))) {
          const isFirst = first; first = false;
          if (parts.length === 1 || parts.some((t) => t.title || linked(t) || t.href.endsWith('.mp4'))) {
            return parts.map((t, i) => figure(slug, linked(t) ?? t, linked(t) && t.href, isFirst && !i)).join('\n');
          }
          // Rows of up to three or four; in a row every picture has the same height.
          const n = parts.length;
          const rows = Math.max(1, Math.round(n / (n === 4 ? 2 : 3)));
          let done = 0;
          return `<div class="gallery">${Array.from({ length: rows }, (_, r) => {
            const some = parts.slice(done, done += Math.round((n - done) / (rows - r)));
            return `<div>${some.map((t) => {
              const p = pictures.get(`${slug}/${t.href}`);
              const eagerly = isFirst && t === parts[0];
              return img(p, { alt: t.text, eager: eagerly, sizes: `(max-width: 640px) calc(100vw - 40px), ${Math.round(1000 / some.length)}px`, style: `flex:${(p.width / p.height).toFixed(3)} 1 0` });
            }).join('')}</div>`;
          }).join('')}</div>\n`;
        }
        first = false;
        return `<p>${this.parser.parseInline(tokens)}</p>\n`;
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
${image ? `<meta property="og:image" content="${site}/${image}">\n<meta name="twitter:card" content="summary_large_image">\n` : ''}<meta name="theme-color" content="#fff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#141414" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/rss+xml" title="Алесь Кароза" href="/blog/feed.xml">
<link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/literata.woff2" as="font" type="font/woff2" crossorigin>
${head}${say({ langs, fixed, own, titles })}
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
const translation = (from) => `<br>${words(`Напісана ${IN[from].be}, пазней перакладзена на беларускую`, `Written ${IN[from].en}, later translated into Belarusian`, `Napisano ${IN[from].pl}, później przetłumaczono na białoruski`)}`;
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
  return `<article class="post in-${text.lang}${short ? ' short' : ''}">${alone ? '' : only(post.texts.map((one) => one.lang))}<p class="when">${when(text)}${text.translated ? translation(text.translated) : ''}</p><div lang="${text.lang}">${title}
<div class="text">${html(slug, text.body, alone || !i).trim()}</div></div></article>`;
};

for (const post of posts) {
  const { slug, texts } = post;
  for (const text of texts) {
    const named = [...text.body.matchAll(/!\[(?:\\.|[^\]])*\]\(([^\s)]+)/g)].map((m) => m[1].replace('.mp4', '.webp')).filter((name) => !name.endsWith('.m4a'));
    for (const name of [...named, ...(text.cover ? [text.cover] : [])]) pictures.set(`${slug}/${name}`, await smaller(slug, name));
  }
  const langs = texts.map((text) => text.lang);
  const cards = async (lang) => (await Promise.all(nextTo(post, lang).map(async ({ post: other, part }, i) => {
    const text = other.texts.find((one) => one.lang === lang);
    let cover = '';
    if (text.cover && !i) {
      const p = await smaller(other.slug, text.cover);
      cover = img(p, { sizes: '(max-width: 720px) calc(100vw - 40px), 490px', style: `aspect-ratio:1/${Math.min(1.1, Math.max(0.5, p.height / p.width)).toFixed(3)}` });
    } else if (text.cover) {
      const small = await card(other.slug, text.cover);
      cover = `<img src="/${small.file}" width="480" height="${small.tall}" alt="" loading="lazy" decoding="async">`;
    }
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
    const data = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: main.name, inLanguage: main.lang, datePublished: main.published, ...(main.written && { dateCreated: main.written.at(-1).date }), author: { '@type': 'Person', name: 'Aleś Karoza', url: `${site}/` }, ...(main.cover && { image: `${site}/posts/${slug}/${main.cover}` }) };
    pages.set(path, page({
      path, langs, fixed, type: 'article', titles: texts.length > 1 && Object.fromEntries(texts.map((text) => [text.lang, text.name])), title: main.name, about: main.lead, image: main.cover && `posts/${slug}/${main.cover}`,
      head: `${alternates(`/blog/${slug}`, langs)}<meta property="article:published_time" content="${main.published}">\n<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>\n`,
      switcher: switcherFor(`/blog/${slug}`, langs, fixed), body: `<main>${shown.map((text, i) => article(post, text, i, Boolean(fixed))).join('\n')}\n${fixed ? afters[fixed] : Object.values(afters).join('\n')}</main>`, foot: blogFoot,
    }));
  };
  await make();
  if (langs.length > 1) for (const lang of langs) await make(lang);
}

const row = async (post, lang, i) => {
  const { slug } = post;
  const text = post.texts.find((one) => one.lang === lang);
  const big = post.tags.includes('articles') && text.cover;
  const small = text.cover && !big && await thumb(slug, text.cover);
  const cover = text.cover ? (big ? img(pictures.get(`${slug}/${text.cover}`), { eager: i === 0 }) : `<img src="/${small.file}" width="264" height="${small.tall}" alt=""${i < 3 ? '' : ' loading="lazy" decoding="async"'}>`) : '';
  const link = (label) => `<a href="/blog/${slug}">${nice(esc(label))}</a>`;
  const opening = text.title ? `<h3>${link(text.title)}</h3><p>${nice(esc(text.lead))}</p>` : `<p class="say">${link(text.lead || text.name)}</p>`;
  return `<article class="item${cover ? (big ? ' big' : ' thumb') : ''}">${big ? cover : ''}<div><div lang="${lang}">${opening}</div><footer>${time(text.published, false)}</footer></div>${big ? '' : cover}</article>`;
};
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
  const rowsIn = async (lang, eager, alone) => {
    let year = '';
    const rows = [];
    for (const [i, post] of shown[lang].entries()) {
      const y = published(post, lang).slice(0, 4);
      if (y !== year) { year = y; if (current !== `/${y}`) rows.push(`<h2 class="year">${y}</h2>`); }
      rows.push(await row(post, lang, eager ? i : Infinity));
    }
    const made = `<div class="in-${lang}">${alone ? '' : note(lang)}${rows.join('\n')}</div>`;
    // Where every language has posts, a list is seen only by its own readers.
    return langs.length === ALL.length ? just(lang, made) : made;
  };
  const note = (instead) => (langs.length < ALL.length ? `<p class="only">${words(...ALL.map((lang) => ({
    be: `Тут няма допісаў па-беларуску, таму яны ${IN[instead].be}.`,
    en: `There are no posts in English here, so these are ${IN[instead].en}.`,
    pl: `Nie ma tu wpisów po polsku, dlatego są ${IN[instead].pl}.`,
  })[lang]))}</p>` : '');
  const titles = current ? { be: `${names.be} · Алесь Кароза`, en: `${names.en} · Aleś Karoza`, pl: `${names.pl} · Aleś Karoza` } : { be: 'Блог Алеся Карозы', en: 'Aleś Karoza’s blog', pl: 'Blog Alesia Karozy' };
  for (const fixed of [undefined, ...langs]) {
    const lang = fixed ?? langs[0];
    const { slug, texts } = shown[lang].find((post) => post.texts.find((text) => text.lang === lang).cover) ?? {};
    pages.set(path + (fixed ? `/${fixed}` : ''), page({
      path: path + (fixed ? `/${fixed}` : ''), canonical: path + (fixed && langs.length > 1 ? `/${fixed}` : ''), langs, fixed, own: true, titles, title: titles[lang],
      image: slug && `posts/${slug}/${texts.find((text) => text.lang === lang).cover}`, head: alternates(path, langs), switcher: switcherFor(path, langs, fixed),
      body: `<main class="list"><h1>${words(...ALL.map((l) => esc(names[l])))}</h1>${(fixed ? [fixed] : ALL).map(nav).join('')}\n${fixed ? await rowsIn(fixed, true, true) : (await Promise.all(langs.map((l) => rowsIn(l, l === lang)))).join('\n')}</main>`, foot: blogFoot,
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
  return `<article class="item big">${img({ file, ...await size(file) }, { eager: !i })}<div>${ALL.map((lang) => shown(lang, about[lang])).join('')}<footer>${time(published)}</footer></div></article>`;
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
  const lang = /\/(\w\w)$/.exec(path)?.[1];
  if (!LANGS[lang]) continue;
  pages.set(path, just(lang, text).replace(/<a ([^>]*)href="(\/[^"#]*)(?=["#])/g, (all, before, href) => {
    const same = `${href === '/' ? '' : href}/${lang}`;
    return pages.has(same) ? `<a ${before}href="${same}` : all;
  }));
}

// Links from post to post have to lead somewhere

for (const [path, text] of pages) {
  for (const [, href] of text.matchAll(/href="(\/blog[^"#]*)"/g)) if (!pages.has(href) && href !== '/blog/feed.xml') fail(`${path} links to ${href}, which does not exist`);
}

// Writing

const absolute = (text) => text.replace(/(src|href|poster)="\//g, `$1="${site}/`).replace(/ (srcset|sizes|style|loading|decoding|fetchpriority)="[^"]*"/g, '');
const feed = posts.slice(0, 20).map((post) => {
  const { first, slug } = post;
  return `<item><title>${esc(first.name)}</title><link>${site}/blog/${slug}</link><guid>${site}/blog/${slug}</guid><pubDate>${new Date(first.published).toUTCString()}</pubDate><description>${esc(absolute(html(slug, first.body)))}</description></item>`;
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
for (const slug of existsSync(at('img')) ? readdirSync(at('img')) : []) {
  for (const name of readdirSync(at('img', slug))) if (!made.has(`img/${slug}/${name}`)) rmSync(at('img', slug, name));
  if (!readdirSync(at('img', slug)).length) rmSync(at('img', slug), { recursive: true });
}
console.log(`${posts.length} posts, ${pages.size} pages, ${made.size} smaller pictures`);
