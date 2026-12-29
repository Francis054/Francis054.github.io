# Francis Dey: portfolio

My personal portfolio site: https://francis054.github.io/

Plain HTML, CSS and JavaScript. No framework, no build step, no trackers.

## Files

| Path | What it is |
|---|---|
| `index.html` | The whole site, one page |
| `404.html` | Page shown for a missing address |
| `css/site.css` | All styles. Colours are tokens at the top, with light and dark values |
| `js/theme.js` | Sets light or dark mode before the page paints |
| `js/site.js` | Theme toggle, copy-email button, navigation highlight |
| `assets/img/` | Portrait, project screenshots, link preview image |
| `favicon.svg`, `favicon.ico`, `apple-touch-icon.png` | Logo for browser tabs and home screens |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

## View it locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000/.

## Notes

- The page has a strict Content-Security-Policy, so there are no inline styles
  or scripts. Put new styles in `css/site.css` and new scripts in `js/`.
- All content is in `index.html` and is readable with JavaScript turned off.
- Icons are outline shapes from [Tabler Icons](https://github.com/tabler/tabler-icons) (MIT licence).
