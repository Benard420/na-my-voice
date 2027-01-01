// Gathers the try-it page into one folder:  node people/try/build.mjs <folder with shared.bin and hero.bin> <out> <node_modules/three>
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)), [cast,out,three]=process.argv.slice(2), page=fs.readFileSync(path.join(here,'../../skills/na-my-voice/recorder/index.html'),'utf8');
fs.mkdirSync(out,{recursive:true}); const a=page.indexOf('const Lips = (() => {'), b=page.indexOf('\n})();',a)+6;
fs.writeFileSync(path.join(out,'lips.js'),'/* Hears speech and names the mouth shape. Copied from the recorder page. */\n'+page.slice(a,b)+'\nexport {Lips};\n');
for(const f of ['act','life','made','skin','person','wear']) fs.copyFileSync(path.join(here,'..',f+'.js'),path.join(out,f+'.js'));
for(const f of ['index.html','hello.mp3','hero.webp']) if(fs.existsSync(path.join(here,f))) fs.copyFileSync(path.join(here,f),path.join(out,f));
/* Claude pages refuse .bin files, so the numbers travel as text inside a script */
for(const f of ['shared','hero']) fs.writeFileSync(path.join(out,f+'.data.js'),'export default "'+fs.readFileSync(path.join(cast,f+'.bin')).toString('base64')+'";\n');
fs.mkdirSync(path.join(out,'three/environments'),{recursive:true}); /* three.js travels with the page, so nothing is fetched from another site */
for(const f of ['three.module.js','three.core.js']) fs.copyFileSync(path.join(three,'build',f),path.join(out,'three',f));
fs.copyFileSync(path.join(three,'examples/jsm/environments/RoomEnvironment.js'),path.join(out,'three/environments/RoomEnvironment.js')); fs.copyFileSync(path.join(three,'LICENSE'),path.join(out,'three/LICENSE.txt'));
