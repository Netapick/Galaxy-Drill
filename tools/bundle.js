// Assemble www/ en UN fichier HTML autonome (aperçu / artefact). Usage : node tools/bundle.js
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'www'), out = path.join(__dirname, '..', 'dist');
let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, f) => '<script>\n' + fs.readFileSync(path.join(dir, f), 'utf8') + '\n</script>');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'galaxy-drill-preview.html'), html);
console.log('dist/galaxy-drill-preview.html', (html.length / 1024).toFixed(1) + ' KB');
