# shruhridb.github.io

Personal portfolio for Shruhrid Banthia. Plain HTML, CSS and a little JavaScript, with no build step, so GitHub Pages can serve it as it is.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | All of the content: intro, work, research, projects, recognition, education, contact |
| `styles.css` | Colours, type and layout. The palette is at the top under `:root` |
| `main.js` | Draws the milestone chart in the header from the list in `index.html` |
| `favicon.svg` | Browser tab icon |
| `fonts/` | Schibsted Grotesk, self-hosted (SIL Open Font License, see `fonts/OFL.txt`) |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

## Preview locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Editing

- **Text**: edit `index.html` directly. Each job, paper and project is an `<article class="entry">` block; copy one to add another.
- **Milestone chart**: edit the `<ol class="milestones">` list near the top of `index.html`. Each `<li>` needs `data-date="YYYY-MM"` (or `"now"`). Add `data-kind="storm"` to draw a storm-shaped dip, and `data-pos="above"` or `"below"` to choose which side the label sits on. The chart extends itself to the current month.
- **Résumé download**: put the PDF in the repo (for example `Shruhrid_Banthia_Resume.pdf`) and add a link to it in the `.links` list in the header.

## Publishing with GitHub Pages

The repository is private for now, so nothing is published yet.

- **GitHub Free**: Pages only works for public repositories. When you're ready, make the repo public (Settings → General → Danger zone → Change visibility), then go to Settings → Pages, choose **Deploy from a branch**, and pick `main` and `/ (root)`.
- **GitHub Pro**: you can publish Pages from a private repository, but the site itself is still public to anyone with the URL. Only the source code stays private.

Because the repo is named `shruhridb.github.io`, the site will be served at https://shruhridb.github.io. A custom domain can be added later under Settings → Pages.
