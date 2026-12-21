// Builds the single-file version of the site for publishing as a claude.ai artifact.
// Usage: node tools/build-artifact.js [output path]   (default: dist/dotnet-field-guide.artifact.html)
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const out = process.argv[2] || path.join(root, 'dist', 'dotnet-field-guide.artifact.html');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

const html = read('index.html');
const css = read('css/styles.css');

// every local <script src="js/..."> in page order, inlined in that order
const scriptTags = [...html.matchAll(/<script src="(js\/[^"]+)"><\/script>/g)];
if (!scriptTags.length) throw new Error('no local <script src="js/..."> tags found in index.html');
const js = scriptTags.map(m => `// ---- ${m[1]} ----\n${read(m[1])}`).join('\n');

const title = html.match(/<title>[\s\S]*?<\/title>/)[0];
const fontLinks = (html.match(/<link rel="(?:preconnect|stylesheet)" href="https:\/\/fonts[^>]*>/g) || []).join('\n');
const bodyStart = html.indexOf('<body>') + '<body>'.length;
const bodyEnd = scriptTags[0].index;
if (bodyStart < 6) throw new Error('index.html layout changed: <body> not found');
if (/<\/script>/i.test(js) || /<\/style>/i.test(css)) throw new Error('closing tag inside css/js would break inlining');

// the artifact host wraps the page in its own doctype/head/body
const page = `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${title}
<meta name="claude:viewport-fit-sides" content="cover">
${fontLinks}
<style>
${css}</style>

${html.slice(bodyStart, bodyEnd).trim()}

<script>
${js}</script>
`;

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, page);
console.log(`wrote ${out} (${page.length} chars)`);
