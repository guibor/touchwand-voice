import {homedir} from 'node:os';
import {join} from 'node:path';
import {readFile,writeFile,rename,mkdir,chmod} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {setTimeout as sleep} from 'node:timers/promises';
import {Touchwand,level,controllable,actionValue} from './touchwand.mjs';
import {selectLights} from './select.mjs';

export const directory = join(homedir(), '.touchwand-voice');
const file = join(directory,'config.json');

export function localOrigin(value) {
  const url = new URL(value);
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash ||
      !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|127\.)\d+(\.\d+)*$/.test(url.hostname) ||
      url.hostname.split('.').length !== 4)
    throw Error('Enter the controller base URL with a private IPv4 address.');
  return url.origin;
}
export async function save(config) {
  await mkdir(directory,{mode:0o700,recursive:true});
  await chmod(directory,0o700);
  const tmp = file + '.' + randomUUID();
  await writeFile(tmp, JSON.stringify(config), {mode:0o600,flag:'wx'});
  await rename(tmp,file);
}
export async function load() {
  try { return JSON.parse(await readFile(file,'utf8')); }
  catch { throw Error('Run npm run setup from your touchwand-voice checkout first.'); }
}
export function fingerprint(u) {
  return JSON.stringify([String(u.id),u.name,u.type,String(u.roomId)]);
}
export async function connect(config) {
  const client = new Touchwand(localOrigin(config.origin));
  await client.login(config.username,config.password);
  return client;
}
export function approved(config,snapshot) {
  const {units,rooms} = snapshot;
  return config.lights.map(({key,alias})=>{
    const unit = units.find(u=>fingerprint(u)===key);
    if (!unit || !controllable(unit) || units.filter(u=>String(u.id)===String(unit.id)).length!==1)
      throw Error('The device list changed. Review lights again with npm run setup.');
    const value=level(unit);
    return {id:unit.id,name:alias,controllerName:unit.name,type:unit.type,roomId:unit.roomId,
      room:rooms.find(r=>String(r.id)===String(unit.roomId))?.name || 'Unassigned',
      available:String(unit.status).toUpperCase()!=='DEAD',
      on:value===null ? null : value>0,
      brightness:unit.type.toLowerCase()==='dimmer' ? (value===99?100:value) : undefined};
  });
}

function matches(unit,action) {
  const value = level(unit);
  return value !== null && (action.on !== undefined ? (value>0)===action.on : value===actionValue(unit,action));
}
export async function run(config,tool,input={},client) {
  client ??= await connect(config);
  const snapshot=await client.inventory();
  const lights=approved(config,snapshot);
  if(tool==='list_lights') {
    const norm = s=>String(s).toLowerCase();
    if(![undefined,'on','off'].includes(input.state)) throw Error('Invalid state filter.');
    return {lights:lights.filter(u=>(!input.state || u.on===(input.state==='on')) &&
      (!input.room || norm(u.room)===norm(input.room) || String(u.roomId)===input.room) &&
      (!input.query || norm([u.name,u.controllerName,u.room].join(' ')).includes(norm(input.query))))};
  }
  if(tool!=='set_lights') throw Error('Unknown tool.');
  const {selector,action,dryRun=false}=input;
  if(Object.keys(input).some(k=>!['selector','action','dryRun'].includes(k)) || typeof dryRun!=='boolean' ||
     !action || Object.keys(action).length!==1 || !['on','brightness'].includes(Object.keys(action)[0]))
    throw Error('Use exactly one action and a boolean dryRun.');
  const targets=selectLights({lights},selector);
  for(const u of targets) {
    if(!u.available) throw Error('A selected light is unavailable.');
    actionValue(u,action);
  }
  if(dryRun) return {targets,dryRun,commandsSent:0};
  let commandsSent=0;
  const results=[];
  for(const target of targets) {
    const unit=snapshot.units.find(u=>u.id===target.id);
    const result={id:unit.id,name:target.name,status:'uncertain'};
    results.push(result);
    try {
      const read=async()=>{
        const candidates=(await client.units()).filter(u=>String(u.id)===String(target.id));
        if(candidates.length!==1 || fingerprint(candidates[0])!==fingerprint(unit) ||
           String(candidates[0].status).toUpperCase()==='DEAD') throw Error('Device changed.');
        return candidates[0];
      };
      if(matches(await read(),action)) {
        result.status='unchanged';
        continue;
      }
      commandsSent++;
      await client.action(unit,action);
      for(let i=0;i<5;i++) {
        await sleep(i===0?180:500);
        if(matches(await read(),action)){result.status='confirmed';break;}
      }
    } catch { /* A dropped response cannot establish the physical outcome. */ }
    if(result.status==='uncertain') break;
  }
  return {confirmed:results.length===targets.length && results.every(r=>r.status!=='uncertain'),
    commandsSent,results,notAttempted:targets.slice(results.length).map(t=>t.name)};
}
