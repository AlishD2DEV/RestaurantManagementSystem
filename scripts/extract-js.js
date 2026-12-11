const fs = require('fs');
const html = fs.readFileSync(process.argv[2] || 'dashboard.html', 'utf8');
// Capture every <script ...>...</script> pair; keep only the last one (our inline logic)
const blocks = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
let js = blocks.join('\n;\n');
fs.writeFileSync(process.argv[3] || '.tmp-check.js', js);
console.log('extracted', js.length, 'chars from', blocks.length, 'blocks');
