import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { ATLAS } from '../../public/meridiel/app/data.js';
import { flightPattern, flightNumber } from '../../integrations/meridiel/pass.js';
import { loadAtlas, origin } from './meridiel-mcp.js';
import { readJson, RequestError } from './burger-http.js';
import { mcpPost, GET } from './mcp-http.js';
import { bearer, connection, current, digest, error, json, key, openTab, secret } from './meridiel-connection.js';
import { authorize, challenge, metadata, register, resource, token } from './meridiel-oauth.js';

const leg = {
  date:z.iso.date().refine(v=>+v.slice(0,4)>=1900),
  from:z.string().regex(/^[A-Z]{3}$/), to:z.string().regex(/^[A-Z]{3}$/),
  flightNo:z.union([z.literal(''),z.string().regex(flightPattern)]),
};
const ref = {id:z.uuid(),version:z.uuid()};
const row = z.strictObject({...ref,...leg});
const resultSchema = z.union([
  z.strictObject({flights:z.array(row).max(25), total:z.int().nonnegative()}),
  z.strictObject({flight:row,status:z.enum(['added','updated','already_exists'])}),
  z.strictObject({error:z.enum(['conflict','duplicate','storage','busy','invalid'])}),
]);
const airport = z.string().trim().regex(/^[a-zA-Z]{3}$/);
const fields = {
  date:leg.date, from:airport, to:airport,
  flightNo:z.string().trim().max(7).regex(new RegExp(flightPattern.source,'i')).optional(),
};
const fail = text => ({isError:true,content:[{type:'text',text}]});
const retry = 'The journal did not confirm this request. Open Meridiel and list flights before retrying.';

// One operation at a time per tab. A separate 16-second key bounds the lifetime
// of flight data even if a function is interrupted or the browser disappears.
async function run(db,id,tab,action,input) {
  const name = key('job',id);
  const job = {ticket:secret(),action,input,deadline:Date.now()+12000};
  if (!await db.change(name,null,job,16)) return fail('Journal busy. Retry after the current operation.');
  try {
    while (Date.now() < job.deadline + 2000) {
      await new Promise(resolve=>setTimeout(resolve,500));
      const item = await db.get(name);
      if (item?.ticket !== job.ticket) return fail(retry);
      if (item.result) {
        if ((await current(db,id))?.token !== tab.token) return fail('Disconnected.');
        await db.change(name,item,null);
        if (item.result.error === 'busy') return fail('Journal access is paused. Keep the Meridiel tab open. Check the AI connector for sync or sign-in prompts, then retry.');
        if (item.result.error) return fail('Journal: '+item.result.error+'. Refresh the journal and list flights again.');
        return {content:[{type:'text',text:JSON.stringify(item.result)}],structuredContent:item.result};
      }
    }
    return fail(retry);
  } finally {
    await db.change(name,job,null);
  }
}

function journalServer(db,id,tab) {
  const server = new McpServer({name:'meridiel-journal',title:'Meridiel Journal',version:'1.0.0'},{
    instructions:'Work only on the linked flight journal. Only change flights at the user’s request. Never ask for a pairing code, ticket, booking reference or passenger details. Dates are local departure dates. Writes are acknowledged by the open tab, not by cloud backup.',
  });
  function tool(name,description,schema,write) {
    const scopes = write ? ['flights:read','flights:write'] : ['flights:read'];
    server.registerTool(name,{
      description, inputSchema:z.strictObject(schema),
      annotations:{readOnlyHint:!write, destructiveHint:name==='update_flight', idempotentHint:name!=='update_flight',openWorldHint:false},
      _meta:{securitySchemes:[{type:'oauth2',scopes}]},
    }, async input=>{
      try {
        if (write) {
          if (!tab.write) return fail('Read-only journal.');
          await loadAtlas();
          input.from=input.from.toUpperCase();
          input.to=input.to.toUpperCase();
          if (!ATLAS.AIRPORTS[input.from] || !ATLAS.AIRPORTS[input.to] || input.from===input.to)
            return fail('Choose two distinct IATA airports.');
          if (input.flightNo) input.flightNo=flightNumber(input.flightNo);
        }
        return await run(db,id,tab,name,input);
      } catch { return fail(retry); }
    });
  }
  tool('list_flights','Read up to 25 flights with date, airports, flight number and edit references.',
    {offset:z.int().nonnegative().optional()},false);
  if (tab.write) {
    tool('add_flight','Save one flight to the open journal. An exact duplicate returns already_exists.',fields,true);
    tool('update_flight','Edit a listed flight using its current id and version. Supply the complete date and route. Omit flightNo to keep it.',
      {...ref,...fields},true);
  }
  return server;
}

async function journal(db,request) {
  const access = bearer(request);
  const id = access.split('.')[0];
  const tab = /^[\w-]{43}\.[\w-]{43}$/.test(access) && await current(db,id);
  if (!tab || tab.aud!==resource || digest(access)!==tab.token) {
    return json({error:'invalid_token'},401,{'WWW-Authenticate':challenge});
  }
  if (request.method !== 'POST') return GET();
  return mcpPost(()=>journalServer(db,id,tab),'Meridiel journal',
    async()=>await db.limited(request,'mcp:'+id,90) ? 60 : 0)(request);
}

async function browser(db,request) {
  const body = await readJson(request);
  if (body?.action==='open' && typeof body.write==='boolean') {
    if (await db.limited(request,'open',12)) return error('slow_down',429);
    return openTab(db,body.write);
  }
  const owner=bearer(request);
  if (!/^[\w-]{43}$/.test(owner)) return error('unpaired',401);
  const id = digest(owner);
  const tab = await current(db,id);
  if (!tab) return error('disconnected',401);
  if (body?.action==='close') {
    await db.close(id);
    return json({closed:true});
  }
  const name=key('job',id);
  const job=tab.token ? await db.get(name) : null;
  const pending=job && !job.result && job.deadline>Date.now();
  if (body?.action==='poll') {
    return json({linked:!!tab.token,write:tab.write,job:pending ? job : null});
  }
  if (body?.action==='answer' && pending && body.ticket===job.ticket) {
    const data = resultSchema.safeParse(body.result);
    if (!data.success) return error('invalid_result');
    if (await db.change(name,job,{ticket:job.ticket,result:data.data})) return json({ok:true});
  }
  return error('stale',409);
}

export async function handleJournal(action,request,db=connection()) {
  if (Object.hasOwn(metadata,action)) return json(metadata[action],200,{'Access-Control-Allow-Origin':'*'});
  if (!['journal','register','token','authorize','connect'].includes(action)) return new Response(null,{status:404});
  if (!db) return error('unavailable',503);
  try {
    if (action==='journal') return await journal(db,request);
    if (request.method!=='POST') return GET();
    if (action==='register') return await register(db,request);
    if (action==='token') return await token(db,request);
    if (request.headers.get('origin')!==origin) return error('origin',403);
    if (action==='authorize') return await authorize(db,request);
    return await browser(db,request);
  } catch (e) {
    return e instanceof RequestError ? error('invalid_request',e.status) : error('unavailable',503);
  }
}
