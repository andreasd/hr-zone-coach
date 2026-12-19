// Tests for the logic in index.html. All data here is made up.
const eq = (actual, expected, what = '') => {
  const a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${what ? what + ': ' : ''}expected ${e}, got ${a}`);
};
const ok = (cond, what) => { if (!cond) throw new Error(what); };

// a 40-year-old with no date of birth: max HR 220 − 40 = 180
const person = (over = {}) => ({ ...defaultProfile('Test'), ...over });
const usePlans = json => { const r = plansFromJson(json); eq(r.errors, [], 'plan errors'); return r.plans; };
const onePlan = segments => usePlans({ plans: [{ name: 'P', segments }] })[0];

// ---------- profiles and zones ----------
test('a new profile has every field', () => {
  eq(Object.keys(defaultProfile()).sort(), ['age', 'announceZones', 'cues', 'dob', 'id', 'kcalFactor', 'linkBands', 'lt2', 'max', 'maxAuto',
    'method', 'name', 'rampDown', 'rampUp', 'rest', 'sex', 'showNext', 'steadyWindow', 'tapeDir', 'weight', 'zones']);
  eq(defaultProfile().cues, { beep: true, voice: true, approach: true, periodic: 0, vol: 0.7 });
});

test('age from date of birth', () => {
  const at = new Date(2026, 5, 15);
  eq(ageOf(person({ dob: '1986-06-15' }), at), 40, 'birthday today');
  eq(ageOf(person({ dob: '1986-06-16' }), at), 39, 'birthday tomorrow');
  eq(ageOf(person({ dob: null, age: 40 }), at), 40, 'starter profile');
});

test('zones: % of max HR', () => {
  eq(zoneBounds(person()), [90, 108, 126, 144, 162, 180]);
  eq(zoneBounds(person({ maxAuto: false, max: 190 })), [95, 114, 133, 152, 171, 190]);
});

test('zones: % of HR reserve (Karvonen)', () => {
  eq(zoneBounds(person({ method: 'hrr', rest: 60 })), [120, 132, 144, 156, 168, 180]);
});

test('zones: % of LT2', () => {
  const p = person({ method: 'lt2', lt2: 160, zones: METHOD_PCTS.lt2.map((from, i) => ({ name: METHOD_NAMES.lt2[i], from })) });
  eq(zoneBounds(p), [104, 120, 138, 154, 163, 180]);
});

test('zone of a heart rate', () => {
  const b = zoneBounds(person());
  eq([89, 90, 107, 108, 161, 162, 200].map(hr => zoneOf(hr, b)), [0, 1, 1, 2, 4, 5, 5]);
});

test('calories scale with the calorie factor', () => {
  const p = person({ weight: 70 }), base = kcalPerMin(140, p);
  ok(base > 5 && base < 20, 'plausible kcal/min at 140 bpm: ' + base);
  eq(Math.round(kcalPerMin(140, { ...p, kcalFactor: 0.5 }) * 1000), Math.round(base * 500));
});

// ---------- plans.json ----------
test('durations and message times', () => {
  eq([parseDur('4:00'), parseDur('0:30'), parseDur('90'), parseDur(90), parseDur(' 2:05 ')], [240, 30, 90, 90, 125]);
  ok(Number.isNaN(parseDur('four')), 'bad duration is NaN');
  eq([parseAt('-0:30'), parseAt('1:00'), parseAt(-30), parseAt(0)], [-30, 60, -30, 0]);
  eq([fmtDur(125), fmtAt(-30)], ['2:05', '-0:30']);
});

test('targets: zones, part of a zone, % and fixed bpm', () => {
  const p = person(), pl = onePlan([
    { label: 'A', duration: '5:00', zones: 2 },
    { label: 'B', duration: '5:00', zones: [1, 2] },
    { label: 'C', duration: '5:00', zones: 2, within: [0, 50] },
    { label: 'D', duration: '5:00', pct: [80, 85] },
    { label: 'E', duration: '5:00', bpm: [112, 118] },
  ]);
  const t = pl.segs.map(s => segTarget(s, p));
  eq(t.map(x => [x.lo, x.hi]), [[108, 125], [90, 125], [108, 117], [144, 153], [112, 118]]);
  eq(t.map(x => x.narrowed), [false, false, true, true, true]);
  eq(t[3].label, 'Z4 · 80–85% max HR');
  eq(t[4].label, 'Z2 · fixed');
});

test('plan validation names the plan and segment', () => {
  const { plans, errors } = plansFromJson({ plans: [
    { name: 'Good', segments: [{ duration: 60, zones: 1 }] },
    { name: 'Two targets', segments: [{ duration: 60, zones: 1, bpm: [100, 110] }] },
    { name: 'No duration', segments: [{ zones: 1 }] },
    { name: 'Within on pct', segments: [{ duration: 60, pct: [80, 85], within: [0, 50] }] },
    { name: 'Zone 6', segments: [{ duration: 60, zones: 6 }] },
    { name: 'Empty message', segments: [{ duration: 60, zones: 1, messages: [{ at: 0, text: '' }] }] },
    { segments: [{ duration: 60, zones: 1 }] },
  ] });
  eq(plans.map(p => p.name), ['Good']);
  eq(errors.length, 6);
  ok(errors[0].startsWith('plan 2 “Two targets”, segment 1: needs exactly one target'), errors[0]);
  ok(errors.some(e => e.includes('"within" only works together with "zones"')), 'within error');
  ok(errors.some(e => e.includes('"zones" must be 1–5')), 'zone range error');
  ok(errors.some(e => e.startsWith('plan 7: needs name and segments')), 'missing name error');
});

test('duplicate plan ids are made unique', () => {
  const plans = usePlans({ plans: [{ id: 'x', name: 'A', segments: [{ duration: 60, zones: 1 }] },
                                   { id: 'x', name: 'B', segments: [{ duration: 60, zones: 1 }] }] });
  eq(plans.map(p => p.id), ['x', 'x_']);
});

test('built-in plans are valid and survive a save/load round trip', () => {
  const json = plansToJson(DEFAULT_PLANS), back = usePlans(json);
  eq(back.length, DEFAULT_PLANS.length);
  eq(plansToJson(back), json);
  eq(new Set(back.map(p => p.id)).size, back.length, 'unique ids');
  for (const lvl in LEVEL_PLAN) ok(back.some(p => p.id === LEVEL_PLAN[lvl]), 'level plan exists: ' + lvl);
});

test('messages are read and written back', () => {
  const pl = onePlan([{ duration: '3:00', zones: 2, messages: [{ at: '-0:30', text: 'Talk test\nsay it' }, { at: 10, duration: 20, text: 'Hi', speak: true }] }]);
  eq(pl.segs[0].messages, [{ at: -30, dur: null, text: 'Talk test\nsay it', speak: false }, { at: 10, dur: 20, text: 'Hi', speak: true }]);
  eq(plansToJson([pl]).plans[0].segments[0].messages,
    [{ at: '-0:30', text: 'Talk test\nsay it' }, { at: '0:10', duration: '0:20', text: 'Hi', speak: true }]);
});

// ---------- warm-up option ----------
test('warm-up option shortens or removes warm-up blocks', () => {
  const pl = onePlan([
    { label: 'Warm-up', duration: '5:00', zones: 1 },
    { label: 'Warm feeling', duration: '1:00', zones: 2, warmup: false },
    { label: 'Activation', duration: '3:00', zones: 2, warmup: true },
    { label: 'Main', duration: '10:00', zones: 3 },
  ]);
  const durs = mode => applyWarmup(pl, mode).segs.map(s => s.label + ' ' + s.dur);
  eq(durs('full'), ['Warm-up 300', 'Warm feeling 60', 'Activation 180', 'Main 600']);
  eq(durs('half'), ['Warm-up 150', 'Warm feeling 60', 'Activation 90', 'Main 600']);
  eq(durs('short'), ['Warm-up 120', 'Warm feeling 60', 'Activation 120', 'Main 600']);
  eq(durs('off'), ['Warm feeling 60', 'Main 600']);
  eq(applyWarmup(pl, 'off').name, 'P · no warm-up');
});

// ---------- plan position and linked bands ----------
test('position in a plan', () => {
  const pl = onePlan([{ duration: 60, zones: 1 }, { duration: 120, zones: 2 }]);
  eq([0, 59, 60, 179, 180].map(t => { const r = planPos(pl, t); return [r.i, r.left]; }), [[0, 60], [0, 1], [1, 120], [1, 1], [2, 0]]);
});

test('linked bands off: the target jumps at the block change', () => {
  const p = person(), pl = onePlan([{ duration: 120, zones: 2 }, { duration: 300, zones: 4 }]);
  const at = t => { const x = effTarget(pl, p, t); return [x.lo, x.hi]; };
  eq([at(119), at(120), at(200)], [[108, 125], [144, 161], [144, 161]]);
});

test('linked bands on: the edge that holds you back ramps, the other opens 4× faster', () => {
  const p = person({ linkBands: true, rampUp: 20, rampDown: 30 });
  const pl = onePlan([{ duration: 120, zones: 2 }, { duration: 300, zones: 4 }, { duration: 300, zones: 1 }]);
  const at = t => { const x = effTarget(pl, p, t); return [x.lo, x.hi]; };
  // going up Z2 → Z4 (108–125 → 144–161): bottom rises 36 bpm at 20/min = 108 s, top rises at 80/min = 27 s
  eq(at(120), [108, 125], 'block start');
  eq(at(120 + 27), [117, 161], 'top edge arrived');
  eq(at(120 + 54), [126, 161], 'bottom edge halfway');
  eq(at(120 + 108), [144, 161], 'bottom edge arrived');
  // going down Z4 → Z1 (144–161 → 90–107): bottom drops at 120/min = 27 s, top drops 54 bpm at 30/min = 108 s
  eq(at(420 + 27), [90, 148], 'bottom edge arrived');
  eq(at(420 + 108), [90, 107], 'top edge arrived');
  eq([effTarget(pl, p, 420).nomLo, effTarget(pl, p, 420).nomHi], [90, 107], 'nominal target is unchanged');
});

// ---------- steady window and zone announcements ----------
test('steady window: a zone counts only once the whole window is inside it', () => {
  state.profiles = [person({ steadyWindow: 15 })]; state.activeId = state.profiles[0].id;
  const b = zoneBounds(profile()), feed = hrs => hrs.forEach(hr => { clock.now += 1000; onHR(hr, 'Simulated'); });
  live.length = 0;
  feed([110, 112, 115]);
  eq(settledZone(b, clock.now), null, 'window not filled yet');
  feed(Array(13).fill(115));
  eq(settledZone(b, clock.now), 2, 'all 15 s in Z2');
  feed([127]);
  eq(settledZone(b, clock.now), null, 'riding the Z2/Z3 border');
  state.profiles[0].steadyWindow = 0;
  eq(settledZone(b, clock.now), 3, 'window off: the current zone at once');
});

// ---------- profile dialog and welcome ----------
test('profile dialog shows and saves a profile unchanged', () => {
  const p = person({ dob: '1980-03-04', kcalFactor: 0.8, steadyWindow: 10, tapeDir: 'v', linkBands: true, rampUp: 25,
    cues: { beep: false, voice: true, approach: false, periodic: 300, vol: 0.5 } });
  p.max = maxHR(p);          // with auto max HR on, the dialog stores the current 220 − age
  openProfile(p); readDraft();
  eq(draft, p);
});

test('welcome: age and threshold make a profile and pick a plan', () => {
  const radios = { wMethod: 'lt2', wLevel: 'athlete' }, saved = document.querySelector;
  document.querySelector = q => { const m = q.match(/name=(\w+)\]/); return m ? { value: radios[m[1]] } : null; };
  try {
    $('wName').value = 'New'; $('wDob').value = ''; $('wAge').value = '52'; $('wSex').value = 'f'; $('wWeight').value = '';
    $('wMax').value = ''; $('wLt2').value = '150';
    const p = wProfile();
    eq(ageOf(p), 52);
    eq([p.method, p.lt2, p.weight, p.sex], ['lt2', 150, 65, 'f']);
    eq(zoneBounds(p).slice(0, 5), [98, 113, 129, 144, 153]);
    eq(LEVEL_PLAN[radios.wLevel], 'athlete-threshold');
  } finally { document.querySelector = saved; }
});

// ---------- session files ----------
test('CSV values are quoted only when needed', () => {
  eq(csvRow([1, 'a', 'x,y', 'say "hi"', null, 'two\nlines']), '1,a,"x,y","say ""hi""",,"two\nlines"');
  eq(safeName(' Anna / Bike '), 'Anna_Bike');
});
