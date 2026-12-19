// Minimal stand-in for the browser, so index.html's script can run outside one.
// Every element is a permissive object: reading an unknown property gives undefined, and `value` is kept as a string
// like a real <input>. Nothing is drawn; Bluetooth, folders and audio are absent.
(function () {
  const g = globalThis, noop = () => {};
  const define = (name, value) => Object.defineProperty(g, name, { value, writable: true, configurable: true });

  const el = () => new Proxy({
    style: { setProperty: noop }, classList: { toggle: noop, add: noop, remove: noop, contains: () => false }, dataset: {},
    addEventListener: noop, querySelectorAll: () => [], querySelector: () => null, appendChild: noop, closest: () => el(),
    getContext: () => null, getBoundingClientRect: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
    showModal: noop, close: noop, focus: noop, click: noop, setAttribute: noop,
  }, {
    get: (t, k) => k in t ? t[k] : (k === 'clientWidth' || k === 'clientHeight' ? 0 : undefined),
    set: (t, k, v) => { t[k] = k === 'value' && v != null ? String(v) : v; return true; },
  });
  const els = {};
  const store = {};

  define('document', {
    getElementById: id => els[id] || (els[id] = el()), documentElement: el(), addEventListener: noop,
    querySelector: () => null, querySelectorAll: () => [], createElement: () => el(),
  });
  define('window', g);
  define('localStorage', { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } });
  define('navigator', {});
  define('location', { protocol: 'file:', hostname: '', href: 'file:///index.html', replace: noop });
  define('indexedDB', { open: () => ({}) });          // never answers: no saved data folder
  define('speechSynthesis', { speak: noop, cancel: noop, getVoices: () => [] });
  define('AudioContext', function () { this.state = 'running'; });
  define('requestAnimationFrame', noop);
  define('addEventListener', noop);
  define('devicePixelRatio', 1);
  define('innerWidth', 1400);
  define('alert', noop);
  define('confirm', () => false);
  define('setInterval', () => 0);
  define('setTimeout', () => 0);
  define('clearTimeout', noop);
  if (!g.crypto?.randomUUID) define('crypto', { randomUUID: () => 'id-' + Math.random().toString(36).slice(2) });

  // a clock the tests control: Date.now() returns clock.now
  define('clock', { now: 1_700_000_000_000 });
  Date.now = () => g.clock.now;
})();
