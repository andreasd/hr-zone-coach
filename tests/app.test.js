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

// ---------- profile dialog ----------
test('profile dialog shows and saves a profile unchanged', () => {
  const p = person({ dob: '1980-03-04', kcalFactor: 0.8, steadyWindow: 10, tapeDir: 'v', linkBands: true, rampUp: 25,
    cues: { beep: false, voice: true, approach: false, periodic: 300, vol: 0.5 } });
  p.max = maxHR(p);          // with auto max HR on, the dialog stores the current 220 − age
  openProfile(p); readDraft();
  eq(draft, p);
});

// ---------- session files ----------
test('CSV values are quoted only when needed', () => {
  eq(csvRow([1, 'a', 'x,y', 'say "hi"', null, 'two\nlines']), '1,a,"x,y","say ""hi""",,"two\nlines"');
  eq(safeName(' Anna / Bike '), 'Anna_Bike');
});

// ---------- scheduled plans ----------
test('plans can be scheduled with from / to dates', () => {
  const seg = [{ duration: 60, zones: 1 }];
  const plans = usePlans({ plans: [
    { id: 'always', name: 'Always', segments: seg },
    { id: 'nulls', name: 'Nulls', from: null, to: null, segments: seg },
    { id: 'day', name: 'Day', from: '2026-12-24', to: '2026-12-24', segments: seg },
    { id: 'span', name: 'Span', from: '2026-12-20', to: '2027-01-02', segments: seg },
    { id: 'after', name: 'After', from: '2027-01-03', segments: seg },
  ] });
  const active = day => plans.filter(p => planActive(p, day)).map(p => p.id);
  eq(active('2026-12-19'), ['always', 'nulls']);
  eq(active('2026-12-24'), ['always', 'nulls', 'day', 'span']);
  eq(active('2027-01-02'), ['always', 'nulls', 'span']);
  eq(active('2027-01-03'), ['always', 'nulls', 'after']);
  eq(plans.map(isScheduled), [false, false, true, true, true]);
  eq(plansToJson(plans).plans.map(p => [p.from, p.to]), [[undefined, undefined], [undefined, undefined],
    ['2026-12-24', '2026-12-24'], ['2026-12-20', '2027-01-02'], ['2027-01-03', undefined]]);
  eq(usePlans(plansToJson(plans)), plans, 'round trip');
  ok(DEFAULT_PLANS.every(p => !isScheduled(p)), 'built-in plans are always offered');
});

test('bad schedule dates are reported', () => {
  const seg = [{ duration: 60, zones: 1 }];
  const { plans, errors } = plansFromJson({ plans: [
    { name: 'Bad day', from: '2026-02-30', segments: seg },
    { name: 'Wrong format', to: '24.12.2026', segments: seg },
    { name: 'Backwards', from: '2026-12-24', to: '2026-12-23', segments: seg },
  ] });
  eq(plans.length, 0);
  eq(errors, ['plan 1 “Bad day”: "from" and "to" must be dates like "2026-12-24"',
    'plan 2 “Wrong format”: "from" and "to" must be dates like "2026-12-24"', 'plan 3 “Backwards”: "to" is before "from"']);
});

test('plan selector hides plans for other dates unless all are shown', () => {
  const seg = [{ duration: 60, zones: 1 }], day = dayStr();
  PLANS = [FREE_PLAN, ...usePlans({ plans: [
    { id: 'always', name: 'Always', segments: seg },
    { id: 'today', name: 'Today', from: day, to: day, segments: seg },
    { id: 'past', name: 'Past', from: '2000-01-01', to: '2000-01-02', segments: seg },
  ] })];
  state.settings.showAllPlans = false; state.planId = 'past';
  fillPlanSel();
  const html = $('planSel').innerHTML;
  eq(state.planId, 'today', 'a hidden selection switches to today’s plan');
  ok(html.includes('value="always"') && html.includes('value="today"') && !html.includes('value="past"'), html);
  ok(html.includes('Show all plans (1 for other dates)'), 'toggle offered');
  state.settings.showAllPlans = true; state.planId = 'past';
  fillPlanSel();
  ok($('planSel').innerHTML.includes('value="past"'), 'shown with all plans');
  eq(state.planId, 'past', 'selection kept');
  state.settings.showAllPlans = false; PLANS = [FREE_PLAN, ...DEFAULT_PLANS]; state.planId = 'free';
});

// ---------- plans for one profile ----------
test('a plan linked to a profile is offered to that profile only', () => {
  const seg = [{ duration: 60, zones: 1 }], anna = person({ name: 'Anna' }), ben = person({ name: 'Ben' });
  const plans = usePlans({ plans: [
    { id: 'shared', name: 'Shared', segments: seg },
    { id: 'anna', name: 'For Anna', profile: anna.id, segments: seg },
    { id: 'ben', name: 'For Ben', profile: ben.id, segments: seg },
    { id: 'byname', name: 'By name', profile: 'Anna', segments: seg },
  ] });
  eq(plans.map(p => p.profile), [undefined, anna.id, ben.id, 'Anna']);
  eq(plans.filter(p => planForProfile(p, anna)).map(p => p.id), ['shared', 'anna'], 'a name is not a link');
  eq(plans.filter(p => planForProfile(p, { ...anna, name: 'Anna K' })).map(p => p.id), ['shared', 'anna'], 'renaming keeps the link');
  eq(plans.filter(p => planForProfile(p, ben)).map(p => p.id), ['shared', 'ben']);
  eq(usePlans(plansToJson(plans)), plans, 'round trip');
  ok(plansFromJson({ plans: [{ name: 'X', profile: 7, segments: seg }] }).errors[0].endsWith('"profile" must be a profile id'), 'bad profile');

  const saved = { profiles: state.profiles, activeId: state.activeId };
  state.profiles = [anna, ben]; state.activeId = anna.id; state.settings.showAllPlans = true;
  PLANS = [FREE_PLAN, ...plans]; state.planId = 'ben';
  fillPlanSel();
  const html = $('planSel').innerHTML;
  ok(html.includes('value="anna"') && html.includes('value="shared"') && !html.includes('value="ben"'), html);
  eq(state.planId, 'free', 'another profile’s plan is never selected, even with all plans shown');
  Object.assign(state, saved); state.settings.showAllPlans = false; PLANS = [FREE_PLAN, ...DEFAULT_PLANS]; state.planId = 'free';
});

test('plan editor groups plans by profile, shared first', () => {
  const saved = { profiles: state.profiles, activeId: state.activeId }, ben = person({ name: 'Ben' });
  state.profiles = [person({ name: 'Anna' }), ben]; state.activeId = state.profiles[0].id;
  ed.plans = [{ name: 'B1', profile: ben.id }, { name: 'S1' }, { name: 'A1', profile: state.profiles[0].id }, { name: 'Z1', profile: 'p-zoe' }]
    .map(p => ({ id: p.name, from: '', to: '', profile: '', rows: [], ...p }));
  ed.cur = 0; fillPeSel();
  const groups = [...$('peSel').innerHTML.matchAll(/<optgroup label="([^"]*)">(.*?)<\/optgroup>/g)].map(m => [m[1], [...m[2].matchAll(/>([^<]+)<\/option>/g)].map(x => x[1])]);
  eq(groups, [['Shared', ['S1']], ['Anna', ['A1']], ['Ben', ['B1']], ['Profile p-zoe (not on this computer)', ['Z1']]]);
  Object.assign(state, saved); ed.plans = [];
});

// ---------- History from session CSVs ----------
test('CSV parser handles quotes, commas and line breaks', () => {
  eq(parseCsv('a,"b,c","say ""hi"""\r\n1,"two\nlines",\n'), [['a', 'b,c', 'say "hi"'], ['1', 'two\nlines', '']]);
});

test('a session CSV becomes a History record', () => {
  const head = ['timestamp', 'elapsed_s', 'session_id', 'profile_id', 'profile_name', 'age', 'max_hr_setting', 'zone_method', 'lt2_hr', 'plan', 'block',
    'target_lo', 'target_hi', 'hr', 'zone', 'source'];
  const row = (sec, block, lo, hi, hr, zone) => csvRow([`2026-12-19T09:00:${String(sec).padStart(2, '0')}+01:00`, sec, 's-1', 'p-zoe', 'Zoe', 40, 180,
    'max', '', 'Steady, easy', block, lo, hi, hr, zone, hr ? 'Simulated' : '']);
  const text = [csvRow(head), row(1, 'Warm-up', 90, 125, 100, 1), row(2, 'Warm-up', 90, 125, '', ''), row(3, 'Main', 108, 125, 120, 2),
    row(4, 'Main', 108, 125, 130, 3)].join('\n') + '\n';
  const s = sessionFromCsv(text);
  eq([s.id, s.profile, s.plan, s.duration, s.source], ['s-1', 'Zoe', 'Steady, easy', 4, 'Simulated']);
  eq(s.start, Date.parse('2026-12-19T09:00:00+01:00'), 'start is one second before the first row');
  eq(s.hr, [100, null, 120, 130]);
  eq(s.zoneSecs, [0, 1, 1, 1, 0, 0]);
  eq([s.avg, s.max, s.kcal], [117, 130, null], 'no calories for a profile that is not here');
  eq(s.bounds, zoneBounds(person()), 'zones from the file’s max HR');
  eq(s.band.map(r => [r.s, r.e, r.label, r.lo, r.hi]), [[0, 2, 'Warm-up', 90, 125], [2, 4, 'Main', 108, 125]]);
  eq(sessionFromCsv('not,a,session\n1,2,3\n'), null, 'other CSVs are ignored');
});

// ---------- choosing a data folder that already has data ----------
test('folder with data: only this browser’s own profiles and plans are offered for adding', () => {
  const saved = { profiles: state.profiles, activeId: state.activeId }, seg = [{ duration: 60, zones: 1 }];
  const starter = defaultProfile(), mine = person({ name: 'Anna' }), shared = person({ name: 'Ben' });
  state.profiles = [starter, mine, shared];
  PLANS = [FREE_PLAN, ...DEFAULT_PLANS, ...usePlans({ plans: [{ id: 'mine', name: 'Mine', segments: seg }, { id: 'both', name: 'Both', segments: seg }] })];
  const pj = { profiles: [{ ...shared }, person({ name: 'anna' })] }, lj = { plans: [{ id: 'both', name: 'Both', segments: seg }] };
  const x = localExtras(pj, lj);
  eq(x.profiles.map(p => p.id), [mine.id], 'not the untouched starter, not a profile the folder has (same id)');
  eq(x.plans.map(p => p.id), ['mine'], 'not unchanged built-in plans, not plans the folder has');
  eq(localExtras(null, null), { profiles: [], plans: [] }, 'missing files are written from the browser instead');
  const merged = mergeProfiles(pj.profiles, [mine, person({ name: 'Anna' })]);
  eq(merged.map(p => p.name), ['Ben', 'anna', 'Anna #2', 'Anna #3'], 'clashing names get a number');
  eq(merged[2].id, mine.id, 'ids are kept');
  ok(isStarter(defaultProfile()) && !isStarter({ ...defaultProfile(), weight: 70 }), 'starter profile');
  Object.assign(state, saved); PLANS = [FREE_PLAN, ...DEFAULT_PLANS];
});
