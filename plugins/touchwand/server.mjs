import {createInterface} from 'node:readline';
import {load,run} from './lights.mjs';
import {lightingTools} from './tools.mjs';

// One JSON-RPC message per line. Process in order so writes never overlap.
for await(const line of createInterface({input:process.stdin,crlfDelay:Infinity})) {
  const send=message=>process.stdout.write(JSON.stringify({jsonrpc:'2.0',...message})+'\n');
  let message;
  try {message=JSON.parse(line);} catch {send({id:null,error:{code:-32700,message:'Invalid JSON'}});continue;}
  if(message?.jsonrpc!=='2.0'||typeof message.method!=='string'){
    send({id:null,error:{code:-32600,message:'Invalid request'}});continue;
  }
  const {method,id,params}=message;
  if(id===undefined) continue;
  const ok=result=>send({id,result});
  if(method==='initialize'){
    const versions=['2025-11-25','2025-06-18','2025-03-26','2024-11-05'];
    ok({protocolVersion:versions.includes(params?.protocolVersion)?params.protocolVersion:versions[0],
      capabilities:{tools:{}},serverInfo:{name:'touchwand',version:'0.1.0'}});
  } else if(method==='ping') ok({});
  else if(method==='tools/list') ok({tools:lightingTools});
  else if(method==='tools/call') {
    try {
      const data=await run(await load(),params.name,params.arguments);
      ok({content:[{type:'text',text:JSON.stringify(data)}],structuredContent:data,isError:data.confirmed===false});
    } catch(e) {
      ok({isError:true,content:[{type:'text',text:e.message}]});
    }
  } else send({id,error:{code:-32601,message:'Method not found'}});
}
