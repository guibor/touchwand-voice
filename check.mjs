import {load,run} from './plugins/touchwand/lights.mjs';
try {
  const result=await run(await load(),'set_lights',{selector:{all:true},action:{on:false},dryRun:true});
  console.table(result.targets);
  console.log('Read-only check complete. No command was sent.');
} catch(e) {console.error(e.message);process.exitCode=1;}
