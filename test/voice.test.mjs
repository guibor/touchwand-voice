import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {Characteristic} from '@homebridge/hap-nodejs';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {mockController} from '../fixtures/controller.mjs';
import {run,connect,localOrigin,fingerprint} from '../plugins/touchwand/lights.mjs';
import {makeBridge,pairing} from '../siri.mjs';

async function home(t) {
  const mock=await mockController();
  t.after(()=>mock.close());
  const config={origin:mock.url,username:'demo',password:'demo',
    lights:[0,3].map(i=>({key:fingerprint(mock.units[i]),alias:mock.units[i].name}))};
  return {mock,config};
}
async function temporary(t){
  const path=await mkdtemp(join(tmpdir(),'touchwand-test-'));
  t.after(()=>rm(path,{recursive:true,force:true}));
  return path;
}
test('only local controller origins',()=>{
  for(const bad of ['https://example.org','http://127.0.0.1/login','http://a:b@10.0.0.2','http://172.32.0.1','file:///tmp'])assert.throws(()=>localOrigin(bad));
  assert.equal(localOrigin('http://10.0.0.2:9010/'),'http://10.0.0.2:9010');
});
test('MCP client discovers tools and exercises plugin on a simulated home',async t=>{
  const {mock,config}=await home(t);
  const other=await home(t);
  const path=await temporary(t);
  await mkdir(join(path,'.touchwand-voice'));
  await writeFile(join(path,'.touchwand-voice/config.json'),JSON.stringify(config));
  const root=process.env.TEST_PLUGIN_ROOT || fileURLToPath(new URL('../plugins/touchwand',import.meta.url));
  const {mcpServers:{touchwand:server}}=JSON.parse(await readFile(join(root,'mcp.json'),'utf8'));
  const expand=v=>v.replace('${PLUGIN_ROOT}',root);
  const client=new Client({name:'fixture',version:'1.0.0'});
  await client.connect(new StdioClientTransport({command:server.command,args:server.args.map(expand),cwd:expand(server.cwd),env:{HOME:path,PATH:process.env.PATH}}));
  t.after(()=>client.close());
  assert.deepEqual((await client.listTools()).tools.map(t=>t.name),['list_lights','set_lights']);
  const call=(name,args)=>client.callTool({name,arguments:args});
  const status=await call('list_lights',{state:'on'});
  assert.deepEqual(status.structuredContent.lights.map(l=>l.id),[101]);
  const request={selector:{room:'מטבח'},action:{on:false}};
  assert.equal((await call('set_lights',{...request,dryRun:true})).structuredContent.commandsSent,0);
  assert.equal(mock.actions.length,0);
  assert.equal((await call('set_lights',request)).structuredContent.confirmed,true);
  assert.equal((await call('set_lights',request)).structuredContent.commandsSent,0);
  assert.equal((await call('set_lights',{selector:{ids:[102]},action:{on:true}})).isError,true);
  assert.deepEqual(mock.actions,[{id:101,value:0}]);
  assert.deepEqual(other.mock.actions,[]);
});
test('mixed targets, stale mapping, invalid inputs and ambiguous names fail before writes',async t=>{
  const {mock,config}=await home(t);
  const set=(selector,action,extra={})=>run(config,'set_lights',{selector,action,...extra});
  await assert.rejects(set({all:true},{brightness:35}));
  await assert.rejects(set({all:true},{on:true},{except:'kitchen'}));
  await assert.rejects(set({all:true},{on:true},{dryRun:'yes'}));
  await assert.rejects(set({ids:[103]},{on:true}));
  config.lights[1].alias='Island';
  await assert.rejects(set({names:['Island']},{on:true}),/Ambiguous/);
  mock.units[0].name='Different circuit';
  await assert.rejects(set({all:true},{on:false}),/changed/);
  assert.deepEqual(mock.actions,[]);
});
test('uncertain write stops the batch without retry',async t=>{
  const {config}=await home(t);
  const c=await connect(config);
  let attempts=0;
  c.action=async()=>{attempts++;throw Error('connection lost');};
  const result=await run(config,'set_lights',{selector:{all:true},action:{on:false}},c);
  assert.equal(result.confirmed,false);
  assert.deepEqual(result.notAttempted,['Desk']);
  assert.equal(attempts,1);
});
test('HomeKit bridge persists pairing identity and switches and dims through real characteristic handlers without advertising',async t=>{
  const {mock,config}=await home(t);
  const dir=await temporary(t);
  const info=await pairing(dir);
  assert.match(info.pincode,/^\d{3}-\d{2}-\d{3}$/);
  assert.deepEqual(await pairing(dir),info);
  assert.equal((await stat(join(dir,'bridge.json'))).mode & 0o777,0o600);
  const {bridge,services,refresh}=await makeBridge(config,info.username);
  assert.equal(bridge.bridgedAccessories.length,2);
  assert.equal(services.get(104).testCharacteristic(Characteristic.Brightness),false);
  const dimmer=services.get(101).getCharacteristic(Characteristic.Brightness);
  await dimmer.handleSetRequest(30);
  assert.equal(await dimmer.handleGetRequest(),30);
  const desk=services.get(104).getCharacteristic(Characteristic.On);
  await desk.handleSetRequest(true);
  assert.equal(await desk.handleGetRequest(),true);
  mock.units[3].currStatus=0;
  await refresh();
  assert.equal(desk.value,false);
  assert.deepEqual(mock.actions,[{id:101,value:30},{id:104,value:99}]);
});
