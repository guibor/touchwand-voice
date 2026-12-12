const object = properties => ({type:'object', properties, additionalProperties:false});
const string = {type:'string'};
export const lightingTools = [
  {name:'list_lights',title:'List approved lights',description:'Refresh the apartment controller and list designated lights, exact names, rooms, current on/off state and dimmer support. Use for state questions, toggle requests, exclusions, or unclear targets; clear named/room/all-light commands go directly to set_lights.',
    inputSchema:object({state:{type:'string',enum:['on','off']},room:string,query:string}),
    annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}},
  {name:'set_lights',title:'Set approved lights',description:'Turn selected lights on/off or set dimmer brightness in one call, without a preliminary list_lights call for clear targets. The server refreshes and resolves names, validates all targets, and skips lights already in the requested state. Select exact IDs, exact names, a room, or all designated lights. Waits for controller read-back. dryRun validates without changing lights. Never retry an uncertain write automatically.',
    inputSchema:{...object({selector:{...object({ids:{type:'array',items:{type:['string','number']},minItems:1,maxItems:100},names:{type:'array',items:string,minItems:1,maxItems:100},room:string,all:{const:true}})},action:{...object({on:{type:'boolean'},brightness:{type:'integer',minimum:0,maximum:100}})},dryRun:{type:'boolean'}}),required:['selector','action']},
    annotations:{readOnlyHint:false,destructiveHint:false,idempotentHint:true,openWorldHint:false}},
];
