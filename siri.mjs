import {randomBytes,randomInt} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {Bridge,Accessory,Categories,Characteristic,Service,HAPStorage,uuid} from '@homebridge/hap-nodejs';
import {directory,load,connect,run,approved} from './plugins/touchwand/lights.mjs';

export async function pairing(folder) {
  const path=join(folder,'bridge.json');
  try {return JSON.parse(await readFile(path,'utf8'));}
  catch(e){if(e.code!=='ENOENT') throw e;}
  const bytes=randomBytes(6);
  bytes[0]=(bytes[0]&0xfc)|2;
  const username=bytes.toString('hex').toUpperCase().match(/../g).join(':');
  let digits;
  do {digits=String(randomInt(100000000)).padStart(8,'0');}
  while (/^(.)\1{7}$|^12345678$|^87654321$/.test(digits));
  const pincode=digits.replace(/^(...)(..)(...)$/,'$1-$2-$3');
  await writeFile(path,JSON.stringify({username,pincode}),{mode:0o600,flag:'wx'});
  return {username,pincode};
}

export async function makeBridge(config,identity,client) {
  client ??= await connect(config);
  let tail=Promise.resolve();
  function queue(job) {
    const next=tail.then(job);
    tail=next.catch(()=>{});
    return next;
  }
  async function inventory() {
    try {return await client.inventory();}
    catch(e) {
      if(!/login required|expired/i.test(e.message)) throw e;
      await client.login(config.username,config.password);
      return client.inventory();
    }
  }
  const list=async()=>approved(config,await inventory());
  const bridge=new Bridge('Touchwand Lights',uuid.generate('bridge:'+identity));
  const services=new Map();
  for (const light of await list()) {
    const accessory=new Accessory(light.name,uuid.generate(identity+':light:'+light.id));
    accessory.getService(Service.AccessoryInformation)
      .setCharacteristic(Characteristic.Manufacturer,'Touchwand Voice')
      .setCharacteristic(Characteristic.Model,light.type)
      .setCharacteristic(Characteristic.SerialNumber,'Light-'+light.id);
    const service=accessory.addService(Service.Lightbulb,light.name);
    const read=prop=>queue(async()=>{
      const current=(await list()).find(u=>u.id===light.id);
      if(!current?.available || current[prop]==null)throw Error('No current reading.');
      return current[prop];
    });
    const write=action=>queue(async()=>{
      await inventory(); // Renew expired sessions before sending a command.
      const result=await run(config,'set_lights',{selector:{ids:[light.id]},action},client);
      if(!result.confirmed) throw Error('Unconfirmed light change.');
    });
    service.getCharacteristic(Characteristic.On).onGet(()=>read('on')).onSet(v=>write({on:Boolean(v)}));
    if(light.type.toLowerCase()==='dimmer') {
      service.getCharacteristic(Characteristic.Brightness)
        .onGet(()=>read('brightness')).onSet(v=>write({brightness:Number(v)}));
    }
    services.set(light.id,service);
    bridge.addBridgedAccessory(accessory);
  }
  const refresh=()=>queue(async()=>{
    for(const current of await list()) {
      if(!current.available || current.on===null) continue;
      const service=services.get(current.id);
      service.updateCharacteristic(Characteristic.On,current.on);
      if(current.brightness!=null) service.updateCharacteristic(Characteristic.Brightness,current.brightness);
    }
  });
  return {bridge,services,refresh};
}
async function main() {
  process.umask(0o077);
  const config=await load();
  const storage=join(directory,'hap');
  await mkdir(storage,{mode:0o700,recursive:true});
  HAPStorage.setCustomStoragePath(storage);
  const info=await pairing(directory);
  const {bridge,refresh}=await makeBridge(config,info.username);
  await bridge.publish({...info,category:Categories.BRIDGE,port:51847});
  console.log('Touchwand Lights is running. Keep this process open.');
  if(process.stdout.isTTY)console.log('Enter this private code in Apple Home:',info.pincode);
  const timer=setInterval(()=>refresh().catch(()=>console.error('Could not refresh lights. Check controller and approved lights.')),10000);
  async function stop(){clearInterval(timer);await bridge.unpublish();process.exit(0);}
  process.once('SIGINT',stop);
  process.once('SIGTERM',stop);
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  main().catch(e=>{console.error(e.message);process.exitCode=1;});
