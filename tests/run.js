// Runs the tests against the script inside index.html.
//   node tests/run.js          (Node 18 or newer, no packages needed)
// On macOS it also runs with the built-in JavaScriptCore shell:
//   /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc tests/run.js
// Run it from the repository root.
(function () {
  const isNode = typeof process !== 'undefined' && !!process.versions?.node;
  const readText = isNode ? f => require('fs').readFileSync(f, 'utf8') : f => read(f);
  // run code as a top-level script, so its const/let/function declarations are shared like <script> tags
  const runScript = isNode ? (code, name) => require('vm').runInThisContext(code, { filename: name }) : code => loadString(code);
  const log = isNode ? s => console.log(s) : s => print(s);

  const html = readText('index.html');
  const app = html.slice(html.indexOf('<script>') + '<script>'.length, html.lastIndexOf('</script>'));

  globalThis.__tests = [];
  globalThis.test = (name, fn) => __tests.push({ name, fn });
  runScript(readText('tests/browser-stub.js'), 'tests/browser-stub.js');
  runScript(app, 'index.html <script>');
  runScript(readText('tests/app.test.js'), 'tests/app.test.js');

  let failed = 0;
  for (const t of __tests) {
    try { t.fn(); log('ok    ' + t.name); }
    catch (e) { failed++; log('FAIL  ' + t.name + '\n      ' + (e && e.message || e)); }
  }
  log(`\n${__tests.length - failed} passed, ${failed} failed`);
  if (failed) { if (isNode) process.exitCode = 1; else throw new Error(failed + ' test(s) failed'); }
})();
