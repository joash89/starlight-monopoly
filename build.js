import { build, context } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';

const serving = process.argv.includes('--serve');
const options = { entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, target: ['es2020'], charset: 'utf8' };
async function render(result) {
  const read = file => readFile(file, 'utf8');
  const [html, css, dialog, metro, menu, license] = await Promise.all(['src/page.html','src/style.css','src/dialog.css','src/metro.css','src/menu.css','node_modules/three/LICENSE'].map(read));
  return html.replace('/*STYLE*/', () => css+dialog+metro+menu).replace('/*GAME*/', () => result.outputFiles[0].text.replaceAll('</script','<\\/script'))
    + '\n<!-- Three.js\n' + license + '-->\n';
}
if (serving) {
  const ctx = await context(options);
  createServer(async (req,res) => {
    if (req.url === '/favicon.ico') {res.writeHead(204); res.end();return;}
    try {
      const page = await render(await ctx.rebuild());
      res.writeHead(200, {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
      res.end(page);
    } catch (e) { res.writeHead(500); res.end(e.message); }
  }).listen(4173,'127.0.0.1',() => console.log('http://127.0.0.1:4173'));
} else {
  const page=await render(await build(options));
  const version=createHash('sha256').update(page).digest('hex').slice(0,20);
  await writeFile('index.html',page.replace('__POCKET_BUILD__',version));
  await writeFile('version.json',JSON.stringify({version})+'\n');
  console.log('Built index.html');
}
