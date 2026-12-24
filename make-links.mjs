// Makes <alias>/index.html for every alias in LINKS.md and removes the pages of aliases that are gone.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = import.meta.dirname;
const mark = '<!-- Made by make-links.mjs from LINKS.md. Do not edit. -->';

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

const made = (name) => {
  const file = join(root, name, 'index.html');
  return existsSync(file) && readFileSync(file, 'utf8').includes(mark);
};

const links = new Map();
for (const [destination, aliases] of rows) {
  if (!/^https:\/\/[^\s"<>]+$/.test(destination)) fail(`"${destination}" is not an https address`);
  for (const alias of aliases.split(',').map((name) => name.trim())) {
    if (!/^[a-z0-9+-]+$/.test(alias)) fail(`"${alias}" (${destination}) is not an alias: use a-z, 0-9, + and -`);
    if (links.has(alias)) fail(`the alias "${alias}" is used twice`);
    if (existsSync(join(root, alias)) && !made(alias)) fail(`"${alias}" is already a file or folder of the site`);
    links.set(alias, destination);
  }
}

const destinations = new Set(links.values());
for (const [, address] of readFileSync(join(root, 'index.html'), 'utf8').matchAll(/<a href="([^"]+)"/g)) {
  if (!destinations.has(address)) fail(`index.html links to ${address}, which is not a destination in the table`);
}

const page = (destination) => {
  const url = destination.replaceAll('&', '&amp;');
  return `<!DOCTYPE html>
${mark}
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>Karoza</title>
<link rel="canonical" href="${url}">
<meta http-equiv="refresh" content="0; url=${url}">
</head>
<body>
<p><a href="${url}">${url}</a></p>
</body>
</html>
`;
};

for (const entry of readdirSync(root, { withFileTypes: true })) {
  if (entry.isDirectory() && !links.has(entry.name) && made(entry.name)) {
    rmSync(join(root, entry.name), { recursive: true });
    console.log(`removed ${entry.name}`);
  }
}
for (const [alias, destination] of links) {
  mkdirSync(join(root, alias), { recursive: true });
  writeFileSync(join(root, alias, 'index.html'), page(destination));
}
console.log(`${links.size} addresses, ${rows.length} destinations`);
