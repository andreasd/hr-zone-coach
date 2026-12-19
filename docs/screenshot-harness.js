// Screenshot harness: a made-up rower, Athlete threshold plan, simulated monitor, fast-forwarded to mid-session
setTimeout(() => {
  $('welcomeDlg').close(); $('btNotice').style.display = 'none';
  updateDirBtn = () => {}; $('dirBtn').classList.remove('warn');   // no "choose a data folder" dot in the picture
  const p = { ...defaultProfile('Alex'), dob: '1984-05-12', sex: 'm', weight: 82 };
  state.profiles = [p]; state.activeId = p.id; state.planId = 'athlete-threshold'; state.settings.warmup = 'full';
  fillProfileSel(); fillPlanSel();
  speak = () => {};                                    // silence
  startSim(); clearInterval(simTimer);                 // "connected", driven by hand below
  const realNow = Date.now.bind(Date); let off = 0; Date.now = () => realNow() + off;
  const step = () => { off += 1000; onHR(simStep(), 'Simulated'); sessionTick(); planTick(); msgTick(); cueTick(); };
  for (let i = 0; i < 60; i++) step();                 // a minute of HR before starting
  startSession();
  const target = +(new URLSearchParams(location.search).get('t') || 2230);
  while (session.elapsed < target) step();
  // stop at a moment that is on target and settled
  for (let i = 0; i < 120; i++) { const e = effTarget(plan(), p, session.elapsed - 1); if (e && curHR >= e.lo + 1 && curHR <= e.hi - 1) break; step(); }
  $('toast').className = ''; render();
}, 1500);
