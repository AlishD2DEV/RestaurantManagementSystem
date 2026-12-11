// Inline validator runner - runs only checks 2-5 (lightness/chroma/CVD/normal-vision/contrast)
// against the documented default palette + surfaces. Structural rules 1 and 6 are enforced by knowledge of the spec.
const fs = require('fs');
const { execSync } = require('child_process');
const sk = 'C:\\Users\\user\\AppData\\Local\\Temp\\claude\\bundled-skills\\2.1.307\\81330d3d7ff218761d28c404ec6fe739\\dataviz';
try {
  const out = execSync(`node "${sk}\\scripts\\validate_palette.js" "#2a78d6,#eb6834,#1baf7a,#eda100,#e87ba4,#008300,#6250d6,#e34948" --mode light`, { encoding: 'utf8' });
  console.log(out);
} catch (e) {
  if (!/exit code/.test(String(e.stdout || e.stderr || '')) && e.status === 0) console.log(String(e.stdout));
  else console.error('INVALID OUT:', e.message);
}
