# Durham International School teacher application

A responsive, eight-step teacher application form built with semantic HTML, compiled
Tailwind CSS, and dependency-free JavaScript. Fonts are self-hosted and the page does not
rely on a CDN.

## Run it

Open `index.html` directly in a browser, or use **Live Server** in VS Code.

For the most reliable **Save draft** behaviour, serve the folder over HTTP. Some browsers
restrict `localStorage` for `file://` pages. Any static server works, for example:

```bash
npx http-server .
```

## Structure

```
index.html                  Markup, templates, print sheet
src/input.css               Tailwind source, components, fonts, print styles
assets/css/styles.css       Compiled stylesheet loaded by index.html
assets/js/app.js            Form behaviour, grouped into ten documented modules
assets/fonts/*.woff2        Self-hosted DM Sans and Fraunces
assets/favicon.svg          Monogram favicon
tailwind.config.js          Colours, fonts, shadows and breakpoints
package.json                Build scripts and Tailwind version
```

Do not edit `assets/css/styles.css` by hand — it is generated. Edit `src/input.css` or the
markup, then rebuild.

## Develop

```bash
npm install
npm run build     # one-off, minified
npm run dev       # watch while editing
```

The compiled stylesheet is included, so the form works without running npm.

## What the form does

- Eight sections with per-step validation, a visible progress bar, and a clickable history
  in the desktop sidebar.
- Conditional questions reveal details only when needed and disable hidden fields.
- Repeatable teaching qualifications, professional qualifications, training courses, and
  previous employment.
- Three referee cards, a seven-statement declaration, and inline, accessible error text.
- **Save draft** stores answers in this browser only. The draft restores automatically on
  the next visit, including repeatable rows and the current step.
- On submission, the form downloads a JSON file, keeps a completed copy in local storage,
  and renders an A4 print view for **Print / Save as PDF**.
- No application data is sent to a server. Applicants email the downloaded file and a
  covering letter to `hr@durhamkenya.com` as instructed on the form.

## Responsive behaviour

- Phones: single-column fields, compact progress card, fixed action bar above the safe
  area, one-handed **Back / Save / Next** controls.
- Tablets: two-column fields where space allows, wider cards, same fixed action bar.
- Desktop (`lg`, 1024px+): sticky progress rail and help card, in-card action bar, and a
  fixed comfortable measure for the form.

## Accessibility

Every control has a visible label, focus rings, and `aria-describedby` error text. Validation
focuses the first invalid field and shows a counted alert summary. Step changes move focus to
the section heading. Motion respects `prefers-reduced-motion`.
