# Story Template Generator — Myo Family Health

A lightweight, no-build web app for creating branded social-media **story
graphics** (Instagram & Facebook stories, 1080 × 1920) for Myo Family Health.
Pick a template, type your copy, choose a color theme, optionally drop in a
background photo, and download a ready-to-post PNG — no design software needed.

## Features

- **6 templates** — Tip, Quote, Did You Know, FAQ, Offer, and Checklist.
- **6 brand color themes** — Brand Teal, Soft Mint, Warm Sand, Sage, Deep
  Night, and Calm Blush, all drawn from the Myo Family Health palette.
- **Live canvas preview** rendered at full story resolution and scaled to fit.
- **Background photos** with an adjustable darkening overlay so text stays
  readable.
- **Brand mark + handle** footer you can toggle on or off.
- **One-click PNG export** at 1080 × 1920.
- **"Surprise me"** button to shuffle the theme and reset to sample copy.

Everything runs client-side in vanilla HTML/CSS/JS — no dependencies, no build
step, and nothing is uploaded anywhere. Images you add never leave the browser.

## Run it locally

Just open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Deploy (GitHub Pages)

The app is fully static, so GitHub Pages works out of the box:

1. Push this branch and merge to your default branch.
2. In the repo, go to **Settings → Pages**.
3. Set the source to your default branch, root (`/`).
4. Your generator will be live at the Pages URL.

## How it works

| File | Purpose |
| --- | --- |
| `index.html` | Editor layout — controls panel + preview stage. |
| `styles.css` | Brand-styled UI (mirrors the main site's design tokens). |
| `app.js` | Theme/template definitions and the `<canvas>` rendering engine. |

### Adding a template

Templates are plain objects in `app.js`. Add an entry to the `TEMPLATES`
array with an `id`, `name`, the `fields` it uses, `sample` copy, and a
`render(content, theme)` function that draws to the shared canvas context.
Helper functions (`drawWrapped`, `fitFont`, `drawEyebrow`, `drawCTA`,
`drawFooter`, `roundRect`) are available for layout.

### Adding a theme

Add an object to the `THEMES` array with the color roles (`bg`, `bg2`,
`text`, `soft`, `accent`, `chipText`) and a `swatch` gradient for the picker.
