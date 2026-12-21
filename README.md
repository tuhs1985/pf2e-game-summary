# Game Summary V2

[Open Game Summary](https://summary.tuhsrpg.com/) to compose tabletop recaps for Discord or plain text. Fill in a **Session** after a game or use **Designer** to build a reusable form. Start with Simple Recap, a blank form or an imported template.

V2 is an installable progressive web app (PWA). Open it online once so the browser can cache it for offline use. Templates and drafts stay on your device. Use **Share template** for a reusable design or **Export session** for a private backup, including player IDs and private notes.

In a browser, hover over or focus the three dots beside the title to reveal **← Return** to the [PF2e Suite Portal](https://tools.tuhsrpg.com/). On a phone, tap once to reveal the link and again to follow it. The link is hidden in the installed app and fullscreen mode.

- [Read the guide](docs/v2-guide.md) for player IDs, rewards, calculations, layout, backups and phone instructions.
- Choose **Files → Browse curated templates** to preview a [curated template](templates/) from GitHub. Select **Import copy** to use it locally. Browsing requires a connection.
- [GGS](docs/examples/GGS.template.json), [Covalon](docs/examples/Covalon.template.json), [Friday Mystery](docs/examples/Friday-Mystery.template.json) and [Salvage](docs/examples/Salvage.template.json) are empty templates. Open **Files → Import template or session** in V2 to try them.
- [Verification notes](docs/v2-verification.md) list test coverage and confirmed physical phone walkthroughs.

## Build a standalone HTML app

You can build Game Summary as a single file that opens offline in a desktop browser. Only the person building it needs Node.js and npm.

1. Install [Node.js 24](https://nodejs.org/en/download) with npm.
2. On GitHub, choose **Code → Download ZIP** and extract the ZIP, or clone this repository.
3. Open PowerShell or a terminal in the folder containing `package.json`. While online, run these commands.

   ```powershell
   npm ci
   npm run build:single
   ```

4. Open the `dist-single` folder and double-click **Game-Summary.html**. You can copy or share just that file. It runs without a web server.

The HTML file contains the app only. Use **Files → Share template** or **Files → Export session** to move your work separately. Export a backup before moving or replacing the HTML file, since browsers can limit storage for local files.

To get updates, repeat the build with the latest source or use the [hosted app](https://summary.tuhsrpg.com/). Starting at 2.5.0, [milestone releases](https://github.com/tuhs1985/pf2e-game-summary/releases) include a tested HTML download at each X.5.0 and X.0.0. See the [changelog](CHANGELOG.md) for intermediate website updates.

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

To update the app icon, replace `public/icon-192.png` and `public/icon-512.png` at their existing sizes. The production build gives each icon a new filename when its contents change and updates both manifests and the browser links. Keep the source filenames unchanged. The browser controls when an installed app refreshes its icon.

Follow the [versioning workflow](docs/WORKFLOW.md#versioned-releases) before shipping a website update. Publishing a GitHub release is separate.

Push source changes to `main`. To update the live site from the reviewed checkout, run the following separately.

```powershell
npm run deploy
```

The predeploy step runs the production build. The `gh-pages` package publishes only `dist/` to the root of the `gh-pages` branch. Keep `public/CNAME` set to `summary.tuhsrpg.com` and HTTPS enforcement enabled in Pages. Check the new site in a fresh browser profile, then reload offline after the service worker activates.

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
