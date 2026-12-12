import http from 'node:http';
export async function mockController() {
 const rooms=[{id:1,name:'מטבח'},{id:2,name:'Studio'}];
 const units=[
  {id:101,name:'Island',type:'Dimmer',roomId:1,currStatus:50,status:'ALIVE'},
  {id:102,name:'Heater',type:'Switch',roomId:1,currStatus:0,status:'ALIVE'},
  {id:103,name:'Shutter',type:'Shutter',roomId:2,currStatus:0,status:'ALIVE'},
  {id:104,name:'Desk',type:'Switch',roomId:2,currStatus:0,status:'ALIVE'}];
 const actions=[];
 const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://mock');
  const send=(status,payload,headers={})=>{res.writeHead(status,{'Content-Type':'application/json',...headers});res.end(JSON.stringify(payload));};
  if(url.pathname==='/auth/login') {
   if(url.searchParams.get('user')==='demo'&&url.searchParams.get('psw')==='demo')return send(200,{login:'demo'},{'Set-Cookie':'fixture=session; HttpOnly'});
   return send(401,{error:'denied'});
  }
  if(req.headers.cookie!=='fixture=session')return send(401,{error:'denied'});
  if(url.pathname==='/units/listUnits')return send(200,units);
  if(url.pathname==='/rooms/listRooms')return send(200,rooms);
  if(url.pathname==='/units/action'&&req.method==='POST'){
   let raw='';for await(const chunk of req)raw+=chunk;
   const action=JSON.parse(raw),unit=units.find(u=>u.id===action.id);actions.push(action);
   if(!unit)return send(404,{});unit.currStatus=action.value;res.writeHead(204);return res.end();
  }
  send(404,{});
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 return {server,units,rooms,actions,url:`http://127.0.0.1:${server.address().port}`,close:()=>new Promise(r=>server.close(r))};
}
