const fs = require('fs');
const html = fs.readFileSync(process.argv[2] || 'dashboard.html', 'utf8');
// Extract last <script>...</script> (the inline app logic)
const m = html.match(/<script[^>]*>([\s\S]*)<\/script>/);
const js = m ? m[1] : '';
// Strip line comments and block comments; strip strings via a small state machine,
// then count brackets on the remaining code.
let state = 'code'; let buf = ''; let result = [];
for (let i = 0; i < js.length; i++) {
  const c = js[i], n = js[i+1];
  if (state === 'code') {
    if (c === '/' && n === '/') { state = 'lineComment'; i++; }
    else if (c === '/' && n === '*') { state = 'blockComment'; i++; }
    else if (c === '"' || c === "'" || c === '`') { state = 'string'; i++; buf = c; }
    else buf += c;
  } else if (state === 'lineComment') { if (c === '\n') { state = 'code'; } }
  else if (state === 'blockComment') { if (c === '*' && n === '/') { state = 'code'; i++; } }
  else if (state === 'string') { buf += c; if (c === '\\' ) { i++; } else if (c === buf[buf.length - 1]) { state = 'code'; } }
  if ((c === ')' || c === ']' || c === '}') !== (/[()\[\]{}]/.test(buf)) && /\S/.test(buf)) {}
}
function scanBalanced(s, open, close) {
  let d = 0, unbalancedAt = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (open.includes(ch)) d++;
    else if (close.includes(ch)) { d--; if (d === 0) return i; }
  }
  return -1;
}
let endsP = scanBalanced(js, ['(', '['], [')', ']']);
let endsC = scanBalanced(js, ['{', '['], ['}', ']']);
console.log('paren balance bad at char', endsP + 1);
console.log('brace balance bad at char', endsC + 1);
