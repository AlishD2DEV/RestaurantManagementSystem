// Lightweight syntax + balance sanity check on dashboard.html
const fs = require('fs');
const html = fs.readFileSync(process.argv[2] || 'dashboard.html', 'utf8');
// 1) bracket/paren balance over the document body
const body = html; // full doc is what we inspect here
function balanced(s) {
  let depthP = 0, depthB = 0, depthS = 0;
  for (const ch of s) {
    if (ch === '(') depthP++; else if (ch === ')') depthP--;
    else if (ch === '[') depthB++; else if (ch === ']') depthB--;
    else if (ch === '{') depthS++; else if (ch === '}') depthS--;
  }
  return depthP === 0 && depthB === 0 && depthS === 0;
}
console.log('doc brackets balanced:', balanced(body));
console.log('open <script>:', (body.match(/<script[^>]*>/g) || []).length);
console.log('close </script>:', (body.match(/<\/script>/g) || []).length);
console.log('has Chart.js CDN:', /chart\.js@\d/.test(body));
console.log('unique JS blocks:', new Set((body.match(/<script[^>]*>/g) || []).map(m => m.slice(7, -9))).size);
