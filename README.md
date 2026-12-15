# shruhridb.github.io

Personal site for Shruhrid Banthia, live at https://shruhridb.github.io. Plain HTML, CSS and a little JavaScript, with no build step, so GitHub Pages serves it as it is.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | All of the text: hero, what I work on, research, path, side projects, contact |
| `styles.css` | Colours, type and layout. The palette is at the top under `:root`, with dark-mode values below it |
| `main.js` | Draws the two diagrams: the checkout flow in the hero and the storm-forecast chart in the research section |
| `favicon.svg` | Browser tab icon |
| `fonts/` | Funnel Display and Funnel Sans, self-hosted (SIL Open Font License, see `fonts/OFL.txt`) |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

## Preview locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Editing

- **Text**: edit `index.html` directly. Each impact item under "What I work on" is an `<article>` with a figure and one paragraph; each step under "Path" is an `<li>`.
- **Hero diagram**: the lanes, labels and the share of dots going to each lane (`pickLane`) are in the first half of `main.js`. The proportions are illustrative.
- **Storm chart**: the curves are generated in the second half of `main.js` and are illustrative, not data from the paper.
- **Résumé download**: put the PDF in the repo and add a link to it in the `.hero-links` list.

## Publishing

GitHub Pages deploys from `main` at `/ (root)`. Every push to `main` updates the site within a minute or so.
