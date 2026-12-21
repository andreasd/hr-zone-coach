# Contributing

Thanks for helping. HR Zone Coach is deliberately simple: one `index.html` file with its CSS, markup and JavaScript, no build step and no dependencies. Please keep it that way.

## Getting started

```sh
git clone https://github.com/ysoldak/hr-zone-coach.git
cd hr-zone-coach
python3 -m http.server        # then open http://localhost:8000 in Chrome or Edge
```

Opening `index.html` directly as a file also works for most things, but Chrome may refuse Bluetooth or folder access there, so serving it on `localhost` is the reliable way.

No heart-rate strap? Click **▾** next to **Connect** and choose **Connect simulated HR monitor**. It simulates a realistic athlete who follows the selected plan, overshoots, drifts and recovers, which is enough to exercise almost every feature. Press **▶ Start** to run a session.

Use a scratch data folder (📁) while developing, so your real profiles and sessions stay untouched. A folder named `data/` inside the repository is ignored by git.

## Tests

```sh
node tests/run.js
```

Node 18 or newer, no `npm install`. On a Mac without Node, the built-in JavaScript shell works too:

```sh
/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc tests/run.js
```

Run it from the repository root. It prints `ok` or `FAIL` per test and exits non-zero on failure. GitHub Actions runs the same command on every push and pull request.

How it works: `tests/run.js` takes the `<script>` out of `index.html` and runs it with `tests/browser-stub.js`, a tiny stand-in for the browser (elements, `localStorage`, a controllable clock; no drawing, Bluetooth, audio or folders). `tests/app.test.js` then checks the logic: zones, plan parsing and validation, scheduled and per-profile plans (and the plan dropdown), targets, the warm-up option, linked bands, the steady window, the profile dialog, the plan editor's grouping, choosing a folder that already has data, CSV output and reading session CSVs back for History.

When you change behaviour, add or update a test. Use made-up data only, never real people's profiles or sessions. Visual changes (canvas drawing, layout) aren't covered: check them in the browser with the simulated monitor, including a narrow window.

## Where things are in `index.html`

The file is split into sections marked with comment headers:

| Section | What it holds |
|---|---|
| `<style>` | All CSS. Layout is a CSS grid in `main`; the HR block is `#hero`. |
| Markup | Header bar, plan bar, HR block, zone ladder, graph, then the dialogs (profile, finish, plan editor, data folder, folder-has-data, about, history). |
| `constants`, `state` | Zone colours and defaults, `localStorage` keys, `defaultProfile()` (the full profile shape), zone maths (`zoneBounds`, `zoneOf`). |
| `plans` | Built-in plans, the warm-up option, `plans.json` reading/writing and validation (`plansFromJson`, `plansToJson`), scheduling and profile links (`planActive`, `planForProfile`), targets (`segTarget`), the plan dropdown (`fillPlanSel`), plan bar and strip. |
| `live HR`, `Bluetooth` | Heart-rate input (`onHR`), the Bluetooth connection and the simulated monitor. |
| `audio & voice`, `cue logic` | Beeps, speech, zone announcements and the steady window (`settledZone`). |
| `session` | Start, pause, finish, per-second recording, calories. |
| `rolling HR tape` | Canvas drawing of the horizontal and vertical tapes. |
| `plan messages`, `rendering` | Message banner, main render loop, graph (`drawChart`), linked bands (`planBand`, `effTarget`). |
| `profile dialog`, `history dialog` | Those dialogs. History merges browser sessions with session CSVs read from the data folder (`sessionFromCsv`, `loadDiskSessions`). |
| `CSV files in a local folder` | Data folder (File System Access API): choosing one (`pickDir`, `adoptFolder`, the folder-has-data dialog `askMerge`), `profiles.json`, `plans.json` and session CSVs (`<profile id>/<date_time>.csv`). |
| `plan editor` | The plan editor dialog. |
| `wiring` | Button handlers, keyboard shortcuts, the 1-second timer. |

## Guidelines

- **No build, no dependencies, no network.** The app must keep working as a single file opened from disk or any static host. Nothing the user enters or records may leave their computer.
- **Profiles carry every field.** A new profile setting goes into `defaultProfile()` with its default, and the code reads it directly. There is no migration code for old saved data.
- **Documentation:** user-facing behaviour is described in `README.md` (and briefly in the in-app About dialog). Update them together with the code. `plans.json` format changes need the README's plan sections updated too.
- **Plain, short UI text.** Hints explain what a setting does, in one sentence where possible.
- Keep pull requests focused: one fix or feature each, with a short description of what changed and how you checked it.

## Reporting bugs

[Open an issue](https://github.com/ysoldak/hr-zone-coach/issues) with the browser and OS, the heart-rate monitor model (or "simulated"), what you did and what happened. A screenshot helps for display problems.
If a problem shows up in a session file, please don't attach your real data. Describe it, or share a trimmed copy you're comfortable making public.

## Screenshot

`docs/screenshot.jpg` (shown in the README) is made with `./docs/make-screenshot.sh`. It needs python3 and Google Chrome.

The script loads the app in headless Chrome with a made-up profile, starts the simulated HR monitor on the Athlete threshold plan and fast-forwards about 37 minutes, so no real session or personal data is involved. The simulated athlete is random, so run it a few times and keep a picture that's on target. To capture a different moment, pass the number of seconds into the session: `./docs/make-screenshot.sh 900`. The harness itself is `docs/screenshot-harness.js`.

## Publishing

The `master` branch is served by GitHub Pages at <https://ysoldak.com/hr-zone-coach/>. Anything merged there is live within a minute or two.
