import {input,password,checkbox,confirm} from '@inquirer/prompts';
import {connect,localOrigin,save,fingerprint,approved} from './plugins/touchwand/lights.mjs';
import {controllable,actionValue} from './plugins/touchwand/touchwand.mjs';
process.umask(0o077);
async function setup(){
  console.log('Use your own controller on trusted home Wi-Fi. HTTP sends your login in clear text on that network.');
  const origin=localOrigin(await input({message:'Controller base URL including http:// or https://'}));
  const username=await input({message:'Local Touchwand username',required:true});
  const secret=await password({message:'Local password',validate:p=>!!p});
  const config={origin,username,password:secret,lights:[]};
  const snapshot=await (await connect(config)).inventory();
  const choices=snapshot.units.filter(controllable).map(u=>{
    const room=snapshot.rooms.find(r=>String(r.id)===String(u.roomId));
    return {name:[room?.name,u.name,u.type,'#'+u.id].filter(Boolean).join(' · '),value:u};
  });
  if(!choices.length) throw Error('No switch or dimmer found.');
  const lights=await checkbox({message:'Select LIGHTS only with Space. Skip heaters, outlets, relays and unknown switches. Enter to finish.',choices,required:true});
  const customize=await confirm({message:'Choose spoken names for the selected lights?',default:false});
  for(const u of lights) {
    actionValue(u,{on:true});
    const alias=customize ? await input({message:'Name for '+u.name,default:u.name}) : u.name;
    config.lights.push({key:fingerprint(u),alias});
  }
  console.table(approved(config,snapshot).map(({name,room,type,id})=>({name,room,type,id})));
  if(!await confirm({message:'Approve only these lights and save login locally? Replaces any earlier selection.',default:false}))return;
  await save(config);
  console.log('Saved. No light changed. Run npm run check, then npm run plugin or npm run siri.');
}
setup().catch(e=>{console.error(e.message);process.exitCode=1;});
