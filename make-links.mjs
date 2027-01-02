// Makes the pages of every alias in LINKS.md and removes the pages of aliases that are gone.
// Two equal pages per alias: GitHub Pages opens /gr from gr.html without a redirect, and /gr/ from gr/index.html.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = import.meta.dirname;
const mark = '<!-- Made by make-links.mjs from LINKS.md. Do not edit. -->';

// The background of each site, light and dark, so that the way there does not flash. Any other site: white.
const backgrounds = {
  'github.com': ['#fff', '#0d1117'],
  't.me': ['#9bbd8d', '#000'],
  'karoza.me': ['#fff', '#141414'],
};

const fail = (message) => {
  console.error(`LINKS.md: ${message}. Nothing was changed.`);
  process.exit(1);
};

const rows = readFileSync(join(root, 'LINKS.md'), 'utf8')
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line.includes('|'))
  .slice(2) // the header and the line under it
  .map((line) => /^\|([^|]*)\|([^|]*)\|$/.exec(line)?.slice(1).map((cell) => cell.trim())
    ?? fail(`"${line}" is not a row like "| destination | aliases |"`));
if (!rows.length) fail('the table has no links');

const made = (path) => {
  const file = path.endsWith('.html') ? path : join(path, 'index.html');
  return existsSync(join(root, file)) && readFileSync(join(root, file), 'utf8').includes(mark);
};

const links = new Map();
for (const [destination, aliases] of rows) {
  if (!/^https:\/\/[^\s"<>]+$/.test(destination)) fail(`"${destination}" is not an https address`);
  for (const alias of aliases.split(',').map((name) => name.trim())) {
    if (!/^[a-z0-9+-]+$/.test(alias)) fail(`"${alias}" (${destination}) is not an alias: use a-z, 0-9, + and -`);
    if (links.has(alias)) fail(`the alias "${alias}" is used twice`);
    for (const path of [alias, `${alias}.html`]) {
      if (existsSync(join(root, path)) && !made(path)) fail(`"${path}" is already a file or folder of the site`);
    }
    links.set(alias, destination);
  }
}

const destinations = new Set(links.values());
for (const [, address] of readFileSync(join(root, 'index.html'), 'utf8').matchAll(/<a href="([^"]+)"/g)) {
  if (address.startsWith('https:') && !destinations.has(address)) fail(`index.html links to ${address}, which is not a destination in the table`);
}

const page = (destination) => {
  const url = destination.replaceAll('&', '&amp;');
  const [light, dark] = backgrounds[new URL(destination).hostname] ?? ['#fff'];
  // On a phone Telegram opens in its app, which t.me/s/… never does.
  const go = destination.startsWith('https://t.me/s/')
    ? `matchMedia('(pointer: coarse)').matches ? ${JSON.stringify(destination.replace('/s/', '/'))} : ${JSON.stringify(destination)}`
    : JSON.stringify(destination);
  const style = `html { background: ${light}; }`
    + (dark ? ` @media (prefers-color-scheme: dark) { html { color-scheme: dark; background: ${dark}; } }` : '');
  return `<!DOCTYPE html>
${mark}
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Karoza</title>
<link rel="canonical" href="${url}">
<style>${style}</style>
<script>location.replace(${go})</script>
<noscript><meta http-equiv="refresh" content="0; url=${url}"></noscript>
</head>
<body>
<noscript><p><a href="${url}">${url}</a></p></noscript>
</body>
</html>
`;
};

for (const entry of readdirSync(root, { withFileTypes: true })) {
  if (!entry.isDirectory() && !entry.name.endsWith('.html')) continue;
  if (!links.has(entry.name.replace(/\.html$/, '')) && made(entry.name)) {
    rmSync(join(root, entry.name), { recursive: true });
    console.log(`removed ${entry.name}`);
  }
}
for (const [alias, destination] of links) {
  mkdirSync(join(root, alias), { recursive: true });
  for (const file of [`${alias}.html`, join(alias, 'index.html')]) writeFileSync(join(root, file), page(destination));
}
console.log(`${links.size} addresses, ${rows.length} destinations`);
