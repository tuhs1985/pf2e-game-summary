# Game Summary V2

[Open Game Summary](https://summary.tuhsrpg.com/) to compose tabletop recaps for Discord or plain text. Fill in a **Session** after a game or use **Designer** to build a reusable form. Start with Simple Recap, a blank form or an imported template.

V2 is an installable progressive web app (PWA). Open it online once so the browser can cache it for offline use. Templates and drafts stay on your device. Use **Share template** for a reusable design or **Export session** for a private backup, including player IDs and private notes.

In a browser, hover over or focus the three dots beside the title to reveal **← Return** to the [PF2e Suite Portal](https://tools.tuhsrpg.com/). On a phone, tap once to reveal the link and again to follow it. The link is hidden in the installed app and fullscreen mode.

- [Read the guide](docs/v2-guide.md) for player IDs, rewards, calculations, layout, backups and phone instructions.
- [GGS](docs/examples/GGS.template.json), [Friday Mystery](docs/examples/Friday-Mystery.template.json) and [Salvage](docs/examples/Salvage.template.json) are empty templates. Open **Files → Import template or session** in V2 to try them.
- [Verification notes](docs/v2-verification.md) list test coverage and confirmed physical phone walkthroughs.

## Run locally or build the web app

Use Node.js 24 and npm in this repository.

```powershell
npm ci
npm run dev
```

Open the local URL printed by Vite. The production build includes an installable web app and service worker. To test it on localhost, run the following commands and allow the first load to finish caching before going offline.

```powershell
npm run build
npm run preview
```

## Publish to GitHub Pages

Push source changes to `main`. To update the live site from the reviewed checkout, run the following separately.

```powershell
npm run deploy
```

The predeploy step runs the production build. The `gh-pages` package publishes only `dist/` to the root of the `gh-pages` branch. Keep `public/CNAME` set to `summary.tuhsrpg.com` and HTTPS enforcement enabled in Pages. Check the new site in a fresh browser profile, then reload offline after the service worker activates.

The single-file build is a local compatibility test fixture. V2 distribution uses the hosted PWA. No HTML release attachment is published.

## Check a change

```powershell
npm run typecheck
npm test
npm run test:browser
npm run build
npm run build:single
npm run test:dist
```

Browser tests run in isolated headless profiles with an isolated clipboard stub. The default browser is installed Microsoft Edge. For a second engine in PowerShell, run the following in the project directory.

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $PWD 'node_modules\.cache\pw-browsers'
npx playwright install webkit
$env:BROWSER_CHANNEL = 'webkit'
npm run test:browser
npm run test:dist
Remove-Item Env:BROWSER_CHANNEL
Remove-Item Env:PLAYWRIGHT_BROWSERS_PATH
```

Run `npm run test:dist` after both builds. It opens the HTML directly, checks offline web reloads and transfers a private session between isolated desktop and mobile profiles. See the [archived V2 proposal](openspec/changes/archive/2026-12-20-customizable-session-summary/proposal.md) and [current specifications](openspec/specs/) for the acceptance criteria.
