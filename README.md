# karoza.me

The page at [karoza.me](https://karoza.me): a name and links, in Belarusian or English by the browser's language. Other addresses, such as `karoza.me/gh`, redirect.

- [`LINKS.md`](LINKS.md): every redirect, destination and aliases
- `make-links.mjs`: makes two equal pages for each alias in `LINKS.md`, `gr.html` for `/gr` and `gr/index.html` for `/gr/`; it also holds the background color of each site, shown on the way there
- `index.html`: the page; `make-links.mjs` stops if it links to an address that `LINKS.md` does not have
- `404.html`: sends any other address to the page
- `CNAME`: the domain for GitHub Pages

To change a redirect, edit `LINKS.md`, run `node make-links.mjs` (Node 22 or later) and commit everything. GitHub Pages serves the files as they are.
