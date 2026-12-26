# Saurav Pratihasta

A single-page portfolio built with HTML, CSS and JavaScript. Vite bundles the local fonts, the scripts and the stylesheet.

## Local preview

Use Node.js 22.12 or later with npm. From the folder that contains this file, run

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Run `npm run build` to create the production site under `dist/` and `npm run preview` to view that build.

## Publishing

The site is a static build for a domain root. Render can use the included `render.yaml` or an existing static site with build command `npm ci && npm run build` and publish directory `dist`. The social preview URL in `index.html` uses [the original portfolio domain](https://portfolio-62s2.onrender.com/). Update the Open Graph and Twitter URLs if the domain changes.

## Editing

- Update the bio, work, personal links and experience in `index.html`. Keep the downloadable version in `public/profile.md` in sync.
- The hero uses [Saurav’s supplied illustration and matching helmet artwork](PORTRAIT.md). The head follows the pointer as helmet fragments appear and fade. The Spacesuit button toggles the full helmet. The About section uses the avatar from [the original site](https://portfolio-62s2.onrender.com/).
- The three illustrations in `public/work/` are conceptual project covers. The link preview, `public/preview.jpg`, is a browser capture of the hero with the name and role arranged beside the portrait and the controls hidden.
- `src/style.css` holds typography, layout, themes and motion. `src/main.js` handles navigation, local time, dialogs and clipboard actions. The QR code is generated locally for the current site address.
- Opening GitHub activity requests public contributions for `saurav220` from the API used on the original site. If it is unavailable, the profile link remains available.
- The Aswin, igloo, Lando Norris and Saailab folders in the development workspace are design references. Neither the source archive nor the build needs these folders.

## Résumé and visits

Replace `public/resume.pdf` on main to update both résumé links. Keep the same lowercase filename. After the tests pass, GitHub Actions copies the PDF into the tracked dist folder and commits it if needed. The printable HTML and Markdown profile are maintained separately.

Resume opens the PDF in a new tab. Download Resume under Experience saves the same file. The print layout reuses the timeline. Keep contact and skills in sync with profile.md.

The production header estimates visits using [CountAPI](https://countapi.mileshilliard.com/). Requests go directly to the provider, which sees the visitor's IP address. Each browser stores a timestamp locally for deduplication. Reloads within 30 minutes read the total. Blocked storage, failed requests and invalid results leave a dash. The key is public, so the total can be inflated. Local builds skip counting unless VITE_VISIT_KEY is set to a separate test key.

Run `npm test` with Chrome installed. GitHub Actions checks API behavior, browser behavior and the production build on pull requests and main. Render handles deployment. The Blueprint uses After CI Checks Pass. For a manually configured Render site, select that option in the site's Auto-Deploy settings to enforce the same gate.
