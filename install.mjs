import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url));
for (const args of [['marketplace','add',root],['add','touchwand@touchwand-voice']]) {
  const {error,status}=spawnSync('codex',['plugin',...args],{stdio:'inherit'});
  if(error || status!==0) {
    console.error(error?.code==='ENOENT' ? 'Install the Codex CLI or open this checkout in ChatGPT desktop Work mode.' : 'Check the Codex message above.');
    process.exit(1);
  }
}
console.log('Restart the desktop client, start a new local chat and ask which lights are on.');
