# HR Zone Coach

A heart-rate zone trainer that runs as a single page in the browser, for indoor rowing, cycling, elliptical, treadmill or any other cardio.
It connects to a Bluetooth HR strap, shows your current HR and zone in large digits, coaches you through workout plans with on-screen and voice cues, and saves every session as a CSV file.
There's nothing to install, no account and no server. It's one `index.html` file.

**▶ Open the app: <https://ysoldak.com/hr-zone-coach/>** (desktop Chrome or Edge)

![HR Zone Coach mid-way through a threshold workout: heart rate 151 on target in zone 4, the rolling HR tape with the target band, the plan bar and strip, the zone ladder and the session graph](docs/screenshot.jpg)

**Features**

- Large live HR display with the current zone, the zones above and below, and the time to the next zone
- Rolling HR tape (like an altimeter) showing your target band, the next block's band and your recent min/max
- Profiles with zones from % of max HR, % of HR reserve (Karvonen) or % of LT2
- Workout plans with per-block targets (whole zones, part of a zone, % or fixed BPM), a countdown, and what's next
- Plans can be scheduled for a day or a span of days, and linked to one profile, so a coach can prepare each athlete's sessions
- **EASE OFF / WORK HARDER** warnings, beeps and voice cues, and a live graph of the whole session showing the target band
- Built-in plan editor, warm-up length option, and a simulated HR monitor (realistic athlete) for trying it without a strap
- Profiles, plans and per-second session logs stored in a local folder you choose; History shows every session in that folder

## Running it

1. Open <https://ysoldak.com/hr-zone-coach/>, or a local copy of `index.html`, in **Chrome** or **Edge** on a computer. Web Bluetooth doesn't work in Safari or on iPhone/iPad.
   If Chrome refuses Bluetooth or folder access for a page opened as a file, serve it locally instead:
   `python3 -m http.server` in this folder, then open <http://localhost:8000>.
2. The app opens ready to use, with a starter profile (male, 40 years old, zones from % of max HR). Set your own date of birth, sex, weight and zones any time with **✎** next to the profile. To keep profiles, plans and sessions as files, click **📁** and choose a data folder; if you've used the app before, choose your existing folder to load your profiles and plans. Folder storage needs Chrome or Edge on a computer. On tablets, phones, Safari and Firefox, settings stay in the browser and sessions are downloaded as CSV files.
3. **Connect** pairs the strap. Some straps accept only one Bluetooth connection, so disconnect them from other apps first. Others accept more: the Polar H10 takes two (per Polar's manual), Wahoo's current TICKR up to three ([source](https://beatcast.app/guides/heart-rate-strap-two-devices.html)).
   No strap? Click **▾** next to Connect and choose **Connect simulated HR monitor**: a pretend monitor with a realistic simulated athlete. It only supplies the heart rate, so you still press **▶ Start**.
4. Choose a **profile** and a **plan**, then press **▶ Start** (or Space).
   Keys: **Space** starts, pauses or resumes. **Enter** advances to the next plan block. Press it several times to jump ahead, e.g. straight to the cool-down. The ⏭ button next to the block countdown does the same.
   **F** toggles fullscreen.
5. **■** (Finish) shows a summary and asks whether to **Save** the session (to History and a CSV in the data folder), **Discard** it, or **Keep going**. Sessions under 30 s can only be discarded. **🕘** opens History.

## What's on screen

- **Plan bar** (when a plan is selected): the current block with its target, a countdown, the next block, and the **plan strip**. The strip shows every block in its zone colour, striped when a block spans zones. A small marker shows a narrowed target: ↑ the top part of its zone, ↓ the bottom part, • the middle. No marker means the whole zone. The current block is outlined.
- **Big number**: your heart rate, on a background in the current zone's colour. The session time (and the plan's total) is in the top-right corner.
- **HR tape** under the number (or beside it, see *Visual cues*): a scale that rolls with your heart rate, with the zone colours along its edge.
  - White brackets mark the current block's target band. When the band is off the tape, an arrow and its range (e.g. `◀ 140–150`) show at the edge.
  - Dashed brackets fade in during the last 30 s of a block, showing the next block's band.
  - The yellow strip marks the lowest and highest heart rate of the last few seconds (the *steady window*, 15 s by default).
- **Hint and clues**: ✓ ON TARGET, ▼ EASE OFF or ▲ WORK HARDER, where the zones above and below start and how far away they are (e.g. `▲ Z3 at 143 (+5)`), and the estimated time to reach the next zone.
- **Zone ladder** on the right: Z1–Z5 with their ranges. The current zone is highlighted and the target zones are outlined.
- **Graph and stats** at the bottom: the whole session with the target band, plus average and max HR, calories and time in each zone. Plan messages appear over this area.

## Using it for different sports

The app only uses heart rate, so it works for any steady cardio. The only sport-specific field is the optional **cadence** hint in each plan block (`spm` in `plans.json`):

| Sport | Example cadence value | Shown as |
|---|---|---|
| Rowing | `"20–22"` | `20–22 spm` (a bare number is shown as strokes per minute) |
| Cycling | `"85–95 rpm"` | `85–95 rpm` |
| Elliptical | `"60–70 rpm"` | `60–70 rpm` |
| Running / treadmill | `"165–175 spm"` or leave it empty | as written |

If the value includes a unit, it's shown and spoken as written. If it doesn't, "spm" is added.
Coaching notes are free text, so put sport-specific tips there.
The built-in plans are sport-neutral. There are two for each fitness level:

| Level | Plans |
|---|---|
| Beginner | Easy intervals · 25 min (3 × 4 min Z2), Steady · 30 min (lower Z2, with a talk-check message) |
| Average | Endurance · 45 min (32 min Z2), Tempo 3 × 8 min (Z3) |
| Athlete | Threshold 4 × 8 min (Z4), VO2max 5 × 3 min (Z5) |

New users only see these if their data folder has no `plans.json` yet. An existing `plans.json` always wins.

## Data folder

Click **📁** and choose a folder. The app keeps everything there:

```
<data folder>/
  profiles.json              profiles: written whenever you save, switch or delete a profile
  plans.json                 workout plans: edit by hand, then 📁 → Reload from folder
  <profile id>/
    2026-12-19_09-00-00.csv  one file per finished session, one row per second
```

Session folders are named after the profile's `id` (from `profiles.json`), not its name, so you can rename a profile freely. History reads session CSVs from every subfolder, including ones named after a profile from older versions of the app.

The folder's files win over the browser. When you choose a folder that already has `profiles.json` or `plans.json`, they replace the profiles and plans in this browser. If the browser has profiles or plans the folder doesn't (other than the untouched starter profile and unchanged built-in plans), the app warns you first and offers to **add them to the folder**, use **the folder only**, or **cancel**. Profiles and plans are matched by `id`. An added profile whose name is already taken in the folder gets a number, e.g. `Anna #2`. Sessions saved in the browser stay in History either way. An empty folder simply gets the browser's profiles and plans, and any missing file is created from what the browser has. **Reload** reads the files again.

**🕘 History** lists the sessions saved in this browser together with every session CSV in the data folder, so sessions recorded on another computer show up too when the folder is shared (e.g. through iCloud Drive or Dropbox). Zones for a session read from a file come from its profile as it is now. Calories are shown only when that profile is on this computer. **Delete selected** also deletes the session's CSV from the data folder.

The data folder holds personal health data. If you keep it inside this repository, `.gitignore` already excludes `data/`.

Session CSV columns: `timestamp, elapsed_s, session_id, profile_id, profile_name, age, max_hr_setting, zone_method, lt2_hr, plan, block, target_lo, target_hi, hr, zone, source`. `source` is where that second's heart rate came from: `Simulated` (the simulated HR monitor) or `BT: <monitor name>`, and it is empty when there was no signal.
`timestamp` is local time with the timezone offset. `elapsed_s` counts only seconds when the session wasn't paused.

## Profiles and zones

Each profile has a date of birth (the app calculates the age), sex, weight, an optional resting HR, an optional LT2 HR, and a **zone method**:

| Method | Zones are a % of | Default zone starts (Z1…Z5) |
|---|---|---|
| % of max HR | max HR (220 − age, or your own value) | 50 / 60 / 70 / 80 / 90 |
| % of HR reserve (Karvonen) | resting + %·(max − resting) | 50 / 60 / 70 / 80 / 90 |
| % of LT2 | your LT2 (threshold) HR | 65 / 75 / 86 / 96 / 102 |

Each zone runs from its own start up to 1 bpm below the next zone's start. Z5 runs up to max HR.

---

**Calories** are estimated from heart rate, weight, age and sex (Keytel formula). This formula often overestimates for fit people, so each profile has an optional **calorie factor**. To set it, divide a reading you trust from the same session (e.g. a sports watch) by the app's figure. For example, 356 ÷ 466 gives 0.76.

**Cues** are set per profile.

*Audio cues* tab:
- **Beeps**, **Voice** and **Volume**. Use **Test cues** to hear them before saving.
- **Approach alert**: a short tick when you're about to reach the next zone.
- **Periodic update**: the voice reads time, heart rate and zone every 1–10 min.
- **Announce zones** (on by default): beep and voice when you enter a new zone.

*Visual cues* tab:
- **Linked bands** (off by default): at a block change the band quickly opens toward the new block (4× the ramp rate), and its far edge slides after you: going up, the bottom edge rises at **up** 20 bpm/min; going down, the top edge falls at **down** 30 bpm/min (both adjustable). A heart rate that gets there faster than that is never flagged. The graph's dashed lines become one continuous line. The tape markers, the EASE OFF / WORK HARDER hint, the voice nudges and the session CSV's `target_lo`/`target_hi` all follow the sliding band, so a big drop into a cool-down doesn't show you as "too high" while your heart rate is still coming down.
- **HR tape** (horizontal by default): the rolling tape sits under the big number, or vertically to its left. The horizontal tape is wider, so it shows more detail per bpm.
- **Next block** (on by default): during the last 30 s of a block, the next block's band fades in on the HR tape as dashed brackets.
- **Steady window** (15 s by default): the yellow min/max markers on the HR tape show the lowest and highest heart rate in this window. A zone change is announced only when the whole window sits inside the new zone, so riding a zone border doesn't trigger constant announcements. Shorter windows announce sooner. `0` turns the markers off and announces every zone change at once.

## Plan editor

Click **✎** next to the plan selector. You can't open it during a session.

- **First row:** choose a plan in the dropdown, which groups the plans by profile with the shared plans first, or use **+ New**, **⧉ Duplicate** and **Delete**.
- **Second row:** the plan's name, then **For**, which shares the plan with all profiles or links it to one profile (see [Plans for one profile](#plans-for-one-profile)),
  then **Active**, the dates the plan is offered on (see [Scheduled plans](#scheduled-plans)). Leave both dates empty to offer it every day.
- **Segments** are one row each: label, duration (`m:ss` or seconds), target type and target, cadence, note and warm-up flag.
  Use ↑ ↓ to reorder, ⧉ to duplicate and ✕ to delete. **+ Add segment** copies the last row.
- **Target types** are the same as in the file format below: *Zones*, *Part of zone* (`within`), *% of max HR / HRR / LT2* (`pct`) and *Fixed bpm*.
- The **BPM** column and the **preview graph** show the resolved targets for the currently selected profile. Rows with a problem turn red, and the message is shown under the table.
- Nothing changes until you click **Save all plans**. Save checks every plan, updates the app, and writes `plans.json` to the data folder. It asks for folder permission if needed, or offers to choose a folder if none is set.
  **Cancel** discards all edits.

You can still edit `plans.json` by hand. Both use the format below.

## Writing plans (`plans.json`)

```json
{
  "version": 1,
  "plans": [
    {
      "id": "my-steady-25",
      "name": "Steady 25",
      "segments": [
        { "label": "Warm-up",  "duration": "5:00", "zones": [1, 2], "spm": "80 rpm", "note": "easy spin" },
        { "label": "Steady",   "duration": "15:00", "zones": 2, "within": [30, 80], "spm": "85–90 rpm" },
        { "label": "Cool-down", "duration": "5:00", "zones": 1 }
      ]
    }
  ]
}
```

### Plan fields

| Field | Required | Meaning |
|---|---|---|
| `id` | no | Stable identifier. Defaults to the name. Must be unique. |
| `name` | yes | What the Plan dropdown shows. |
| `from` | no | First day the plan is offered, `"YYYY-MM-DD"`. Missing or `null`: no start date. |
| `to` | no | Last day the plan is offered, `"YYYY-MM-DD"` (included). Missing or `null`: no end date. |
| `profile` | no | `id` of the profile the plan is for, as in `profiles.json`. Missing or `null`: shared with all profiles. |
| `segments` | yes | Blocks in order. The plan ends when the last block ends, and the session keeps recording until you press Finish. |

### Scheduled plans

A coach can write a plan for an exact day or a span of days with `from` and `to`. Both days are included, and dates are local to the computer running the app. A plan with neither is offered every day, like the built-in plans.

```json
{ "id": "mon-intervals", "name": "Monday intervals", "from": "2026-12-28", "to": "2026-12-28", "segments": [ … ] },
{ "id": "holiday-base", "name": "Holiday base week", "from": "2026-12-24", "to": "2027-01-01", "segments": [ … ] }
```

The plan dropdown lists today's scheduled plans first (under **Today**), then the plans for any day. Plans for other dates are hidden. Choose **Show all plans…** at the bottom of the list to see them too (under **Other dates**), and **Show only today's plans** to hide them again. Scheduled plans show their day and date before the name, e.g. `Mon 28 Dec · Monday intervals (40 min)`.
If the selected plan isn't for today, the app switches to today's first scheduled plan, or to a free session.

### Plans for one profile

Set `"profile"` to a profile's `id` and the plan is offered only when that profile is selected. Other profiles don't see it, even with **Show all plans**. Plans without `profile` are shared. This combines with `from` / `to`, so a coach can write a dated plan for each athlete in one `plans.json`.

The link is the profile's `id`, so renaming a profile keeps its plans. Find the id in `profiles.json`, or pick the profile under **For** in the plan editor, which writes the id for you. The plan editor lists every plan, grouped by profile, with the shared plans first. A plan linked to a profile that isn't on this computer is kept and listed under its id.

### Segment fields

| Field | Required | Meaning |
|---|---|---|
| `label` | no | Shown in the plan bar and spoken at the start of the block. |
| `duration` | yes | `"m:ss"` (e.g. `"4:00"`, `"0:30"`) or a number of seconds (`240`). |
| **target** | yes | **Exactly one** of `zones`, `pct` or `bpm`. See below. |
| `within` | no | Only together with `zones`. Narrows the target to part of the zone range. |
| `spm` | no | Cadence hint, shown and spoken. A bare value such as `"20–22"` is shown as strokes per minute. Include a unit for other sports, e.g. `"85–95 rpm"`. |
| `note` | no | Short coaching tip, shown in the plan bar. |
| `messages` | no | On-screen messages during the block, e.g. a reminder to do the talk test. See *Messages* below. |
| `warmup` | no | `true` marks the segment as a warm-up and `false` means it's never one. If it's left out, a segment whose label starts with "Warm" counts as a warm-up. See *Warm-up option* below. |

### Setting the target

There are four ways, from broadest to most precise:

**1. Whole zone(s):** `"zones"`
```json
{ "label": "Steady", "duration": "6:00", "zones": 2 }
{ "label": "Warm-up", "duration": "5:00", "zones": [1, 2] }
```
The target is the full BPM range of that zone, or of that span of zones, for the selected profile.

**2. Part of a zone:** `"zones"` + `"within": [from, to]`
`within` gives percentages of the zone range, from 0 = the bottom of the range to 100 = the top.
```json
{ "label": "Low Z2",  "duration": "6:00", "zones": 2, "within": [0, 50] }
{ "label": "High Z2", "duration": "6:00", "zones": 2, "within": [50, 100] }
{ "label": "Mid Z2",  "duration": "6:00", "zones": 2, "within": [25, 75] }
{ "label": "Top of Z2 into Z3", "duration": "3:00", "zones": [2, 3], "within": [40, 60] }
```
For example, Z2 = 107–124 bpm gives `[0, 50]` → 107–116 and `[50, 100]` → 116–124.
This is the recommended way to narrow targets, because it follows each profile's zones, whatever its zone method.

**3. Percentage of the profile's basis:** `"pct": [lo, hi]`
```json
{ "label": "Threshold band", "duration": "8:00", "pct": [95, 100] }
```
The percentages use the same basis as the profile's zone method: max HR, HR reserve or LT2.
For example, `[95, 100]` means 95–100% of LT2 on an LT2 profile, but 95–100% of max HR on a max-HR profile, which is very hard.
Use this when you think in % of threshold and every profile using the plan is on the same method.

**4. Fixed heart rate:** `"bpm": [lo, hi]`
```json
{ "label": "Easy at 115", "duration": "10:00", "bpm": [112, 118] }
```
This is an absolute target and ignores the profile. Use it for plans written for one specific person.

### What the app does with the target

- The plan bar shows the target as e.g. `Z2 · 107–116 bpm`. Percentage targets add the basis (`Z4 · 95–100% LT2`), and BPM targets say `fixed`.
- The big HR panel shows **✓ ON TARGET**, **▼ EASE OFF** or **▲ WORK HARDER** against the narrowed range, and its border pulses when you're off target.
- The voice speaks the BPM range when a narrowed block starts ("Low Z2. Zone 2, 107 to 116 beats, 6 minutes").
  After 15 s off target it nudges "Too high. Ease off" or "Too low. Work harder". It doesn't nudge in the first 20 s of a block, and not more than once every 45 s.
- The zone ladder outlines the zones the target overlaps. The plan strip colours each block by its target zones, with ↑ / ↓ / • marking a target in the top, bottom or middle part of a zone.
- Session CSVs record `target_lo` and `target_hi` for every second, so you can check time on target later.

### Tips

- Keep a narrowed range at least **6–8 bpm** wide. HR changes slowly and moves ±2 bpm between beats, so a tighter band shows WORK HARDER and EASE OFF almost constantly.
- After a change in effort, HR takes 30–60 s to settle. Very short blocks (under 1 minute) with narrow targets usually can't be hit, so use whole zones for those.

### Messages

A segment can show messages on the HR panel at set times. Each message appears with a short chime as a banner with a yellow border, with a countdown in its corner.

```json
{ "label": "Step 135 bpm", "duration": "3:00", "bpm": [132, 138],
  "messages": [
    { "at": "-0:30",
      "text": "Talk test: say this out loud. Easy, normal or hard?\n«Сегодня я спокойно гребу дома и проверяю, как мне говорить на этом пульсе.»" }
  ] }
```

| Field | Required | Meaning |
|---|---|---|
| `text` | yes | The message. Use `\n` for a line break (in the plan editor, just press Enter). |
| `at` | no | When it appears. `"m:ss"` or seconds from the **start** of the block (default `0`), or `"-m:ss"` / negative seconds from the **end**. For example, `"-0:30"` means the last 30 s. |
| `duration` | no | How long it stays. If left out, it stays until the block ends (for `-` times) or for 15 s. |
| `speak` | no | `true` makes the voice read the text aloud. Text in Cyrillic is read with a Russian voice. Leave this off for talk tests, because you're the one who should be speaking. |

Messages only appear while a session is running or paused, not in the preview. In the plan editor, click **💬** on a segment row to add, edit or delete its messages.

### Warm-up option

The **Warm-up** dropdown next to the plan selector changes every plan's warm-up segments for the next session:

| Option | Effect on a 5:00 warm-up |
|---|---|
| Full warm-up | unchanged |
| Half warm-up | 2:30 (half, rounded to 30 s, never under 30 s) |
| 2 min warm-up | 2:00 (or the original length if shorter) |
| No warm-up | segment removed, so the plan starts with the next block |

The dropdown is hidden for plans with no warm-up segment, and it can't be changed during a session.
Saved sessions record the changed plan name, e.g. `Steady 25 · no warm-up`.
To keep a segment like "Warm feeling" from counting as a warm-up, add `"warmup": false`. To mark a segment with a different name, such as "Activation", add `"warmup": true`.

### Checking your edits

After editing, open 📁 → **Reload from folder**. If a plan has a problem, an alert names the plan and segment, e.g.
`plan 2 "Steady 25", segment 3: needs exactly one target: "zones", "pct" or "bpm"`. That plan is skipped, and the other plans still load.

The built-in plans include **"Example · narrowed Z2 targets"**, which uses low, high and middle parts of Z2.
If your folder already has a `plans.json` from before, it won't contain this example. Copy it in from the snippets above.

---

## Contributing

Fixes and ideas are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to run the app locally with the simulated HR monitor, how to run the tests (`node tests/run.js`, no dependencies) and where things are in `index.html`.

## Feedback

Found a bug or have an idea? [Open an issue](https://github.com/ysoldak/hr-zone-coach/issues).
Questions, thoughts, or just want to say how it went? Email [ysoldak@gmail.com](mailto:ysoldak@gmail.com?subject=HR%20Zone%20Coach).

## Privacy

Your heart rate, profiles, plans and sessions stay in your browser and the data folder you choose; they are never uploaded.
The hosted page counts visits with [GoatCounter](https://www.goatcounter.com), an open-source, privacy-friendly counter: no cookies, no personal data, IP addresses are not stored. It records only the page, referring site, browser, screen size and country. Ad and tracker blockers stop it, and the app works the same without it. Running `index.html` locally isn't counted.

## Disclaimer

HR Zone Coach is **not a medical device**. Zones, plans, calorie estimates and coaching cues are general estimates and not medical advice.
Talk to a doctor before starting a new training programme, especially if you have a heart condition, high blood pressure or another health concern.
Stop exercising and get help if you feel chest pain, dizziness, unusual shortness of breath or feel unwell.

## License

[MIT](LICENSE) © 2026 Yurii Soldak
