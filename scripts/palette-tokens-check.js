// Whitelist every palette slot / step / status token used in dashboard.html.
const ALLOW = [
  ...['--c1','--c2','--c3','--c4','--other'], ...['--seq-100','--seq-150','--seq-200','--seq-300','--seq-400','--seq-500','--seq-600','--seq-700'],
  ...['--s-good','--s-warn','--s-serious','--s-critical'],
  ...['--text-primary','--text-secondary','--muted','--gridline','--axis','--surface-1','--surface-2','--page-plane','--border','--shadow','--series-color'],
];
const fs = require('fs');
const html = fs.readFileSync(process.argv[2] || 'dashboard.html', 'utf8');
const used = [...new Set([...html.matchAll(/--([a-z0-9][a-z0-9-]*)/g)].map(m => '--' + m[1]))];
const bad = used.filter(t => !ALLOW.includes(t));
console.log('referenced:', used.join(', '));
if (!bad.length) { console.log('\nPASS\n'); } else { console.error('\nFAIL unknown palette tokens:\n  ' + bad.join('\n  ')); process.exit(1); }
