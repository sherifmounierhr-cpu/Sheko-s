import { readFileSync } from 'node:fs'; import vm from 'node:vm';
const src = readFileSync((process.argv[2] ?? '.') + '/hr/js/theme.js', 'utf8');
const run = (framed, topThrows) => {
  const html = { style: {}, dataset: {}, lang: 'ar', dir: 'rtl' };
  let replaced = null; const self = { location: { href: 'https://x/hr/' } };
  const top = framed ? { get location() { if (topThrows) throw new Error('SecurityError'); return { replace: (u) => { replaced = u; } }; } } : self;
  self.top = top; self.self = self;
  vm.runInNewContext(src, { window: self, document: { documentElement: html }, localStorage: { getItem: () => null } });
  return { hidden: html.style.visibility === 'hidden', replaced };
};
let f = 0; const ok = (n, c) => { if (!c) f++; console.log(c ? 'PASS' : 'FAIL', n); };
const a = run(false); ok('top-level page: shown, no redirect', !a.hidden && a.replaced === null);
const b = run(true, false); ok('framed: hidden and takes over the top window', b.hidden && b.replaced === 'https://x/hr/');
const c = run(true, true); ok('framed, top not reachable (sandbox): stays hidden, no error', c.hidden);
process.exit(f ? 1 : 0);
