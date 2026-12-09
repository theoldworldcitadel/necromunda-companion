// Colour-token contrast: every text colour against every surface it is used on must reach WCAG AA (4.5:1),
// and the focus ring must reach 3:1. Complements axe (which skips text over gradients and clipped panels).
const fs = require('fs'), path = require('path');
const css = fs.readFileSync(path.join(__dirname, '../src/styles.css'), 'utf8');
const vars = Object.fromEntries([...css.matchAll(/--([a-z0-9]+):(#[0-9A-Fa-f]{6})/g)].map(m => [m[1], m[2]]));
const lum = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
let pass = 0, fail = 0; const check = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); process.exitCode = 1; } };
const surfaces = ['bg', 'bg2', 'panel', 'panel2', 'line'];
for (const t of ['ink', 'muted', 'faint', 'brass', 'brass2', 'amber', 'ok', 'red']) for (const s of surfaces.slice(0, 4)) {
  const r = ratio(vars[t], vars[s]); check(r >= 4.5, `--${t} on --${s}: ${r.toFixed(2)}:1 (needs 4.5)`);
}
check(ratio('#141414', vars.brass) >= 4.5, `dark text on brass buttons: ${ratio('#141414', vars.brass).toFixed(2)}:1`);
check(ratio('#111111', vars.amber) >= 4.5, 'skip link text on amber');
for (const s of surfaces.slice(0, 4)) check(ratio(vars.amber, vars[s]) >= 3, `focus ring (--amber) on --${s} ≥ 3:1`);
for (const s of ['bg', 'bg2', 'panel', 'panel2']) check(ratio(vars.ctl, vars[s]) >= 3, `form-control and button borders (--ctl) on --${s} ≥ 3:1 (WCAG 1.4.11): ${ratio(vars.ctl, vars[s]).toFixed(2)}`);
check(ratio(vars.brass, vars.bg) >= 3, 'search box border (--brass) ≥ 3:1');
console.log(`contrast: ${pass} passed, ${fail} failed`);
