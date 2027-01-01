import { describe, it, expect } from 'vitest';
import { handleJournal } from '../src/lib/meridiel-journal.js';
import { digest, secret, key } from '../src/lib/meridiel-connection.js';
import { resource } from '../src/lib/meridiel-oauth.js';
import { journalOps } from '../integrations/meridiel/journal-ops.js';
import { ATLAS } from '../public/meridiel/app/data.js';

const origin='https://milifix.com';
const redirect_uri='https://chatgpt.com/connector_platform_oauth_redirect';
const leg={date:'2025-03-14',from:'TPE',to:'NRT',flightNo:'CI 100'};

function fixture() {
  const entries=new Map<string,string>();
  const db={
    async limited(){return false;},
    async get(k:string){return JSON.parse(entries.get(k) || 'null');},
    async put(k:string,value:unknown){entries.set(k,JSON.stringify(value));},
    async change(k:string,before:unknown,after:unknown){
      if ((entries.get(k) ?? 'null')!==JSON.stringify(before)) return false;
      if (after==null) entries.delete(k);
      else entries.set(k,JSON.stringify(after));
      return true;
    },
    async close(id:string){entries.delete(key('tab',id));entries.delete(key('job',id));},
  };
  function post(action:string,body:Record<string,unknown>,auth='',source=origin) {
    const form=action==='token';
    return handleJournal(action,new Request(origin+'/api/meridiel/'+action,{
      method:'POST',headers:{origin:source,accept:'application/json, text/event-stream',
        'Content-Type':form?'application/x-www-form-urlencoded':'application/json',
        Authorization:'Bearer '+auth},
      body:form?new URLSearchParams(body as Record<string,string>):JSON.stringify(body),
    }),db);
  }
  const rpc=(method:string,auth:string,params={})=>post('journal',{jsonrpc:'2.0',method,params,id:1},auth);
  async function link(write=true,approve=true){
    const {owner,pin}=await (await post('connect',{action:'open',write})).json();
    const {client_id}=await (await post('register',{redirect_uris:[redirect_uri]})).json();
    const code_verifier=secret();
    const params={client_id,redirect_uri,resource,state:'example',response_type:'code',code_challenge_method:'S256',
      code_challenge:digest(code_verifier),scope:'flights:read flights:write'};
    const consent={params,action:'allow',write:approve,pin};
    const {redirect}=await (await post('authorize',consent)).json();
    expect((await post('authorize',consent)).status).toBe(400);
    const url=new URL(redirect);
    expect(url.searchParams.get('state')).toBe('example');
    expect(url.searchParams.get('iss')).toBe(origin+'/api/meridiel');
    const form={code:url.searchParams.get('code'),client_id,redirect_uri,resource,grant_type:'authorization_code',code_verifier};
    expect((await post('token',{...form,code_verifier:secret()})).status).toBe(400);
    expect((await post('token',{...form,resource:origin})).status).toBe(400);
    const {access_token,scope}=await (await post('token',form)).json();
    expect(scope).toBe(write && approve?'flights:read flights:write':'flights:read');
    expect((await post('token',form)).status).toBe(400);
    expect([...entries.values()].join('')).not.toContain(access_token);
    return {owner,access:access_token};
  }
  return {post,rpc,link,db};
}

describe('private Meridiel MCP',()=>{
  it('requires authorization, rejects other origins and untrusted callbacks',async()=>{
    const {post,rpc}=fixture();
    const res=await rpc('tools/list','');
    expect(res.status).toBe(401);
    expect(res.headers.get('WWW-Authenticate')).toContain('oauth-protected-resource/mcp/meridiel/journal');
    expect((await post('connect',{action:'open',write:true},'','https://example.com')).status).toBe(403);
    for (const url of [redirect_uri+'?next=abc','https://example.org/callback','http://localhost.example:8080/callback'])
      expect((await post('register',{redirect_uris:[url]})).status).toBe(400);
  });
  it('narrows scope at either approval step and cannot cross tab or account boundaries',async()=>{
    const {rpc,link,post,db}=fixture();
    for (const pair of [await link(false,true),await link(true,false)]) {
      const {owner,access}=pair;
      expect((await rpc('tools/list',owner)).status).toBe(401);
      expect((await post('connect',{action:'poll'},access)).status).toBe(401);
      const list=await (await rpc('tools/list',access)).json();
      expect(list.result.tools.map((t:{name:string})=>t.name)).toEqual(['list_flights']);
      const write=await (await rpc('tools/call',access,{name:'add_flight',arguments:leg})).json();
      expect(write.result?.isError || write.error).toBeTruthy();
      const name=key('tab',digest(owner));
      await db.put(name,{...await db.get(name),expires:1});
      expect((await rpc('tools/list',access)).status).toBe(401);
    }
  });
  it('waits for the owner to confirm storage and rejects revoked or foreign capabilities',async()=>{
    const {post,rpc,link}=fixture();
    const {owner,access}=await link();
    const other=await link();
    const call=(args:Record<string,unknown>)=>rpc('tools/call',access,{name:'add_flight',arguments:args});
    for(const args of [{...leg,seat:'12A'},{...leg,date:'2025-02-29'},{...leg,to:'TPE'}])
      expect((await (await call(args)).json()).result.isError).toBe(true);
    const writing=call(leg);
    await new Promise(resolve=>setTimeout(resolve,100));
    const poll=async (id:string)=>(await (await post('connect',{action:'poll'},id)).json()).job;
    const job=await poll(owner);
    expect(await poll(other.owner)).toBeNull();
    expect(job.input).toEqual(leg);
    const result={status:'added',flight:{...leg,id:crypto.randomUUID(),version:crypto.randomUUID()}};
    const answer={action:'answer',ticket:job.ticket,result};
    expect((await post('connect',answer,other.owner)).status).toBe(409);
    expect((await post('connect',{...answer,result:{...result,private:'secret'}},owner)).status).toBe(400);
    expect((await post('connect',answer,owner)).ok).toBe(true);
    expect((await (await writing).json()).result.structuredContent).toEqual(result);
    expect((await post('connect',{action:'close'},owner)).ok).toBe(true);
    expect((await rpc('tools/list',access)).status).toBe(401);
    expect((await rpc('tools/list',other.access)).ok).toBe(true);
  });
});

it('projects only itinerary fields, rejects duplicates, stale edits and failed saves',()=>{
  const answer=journalOps();
  const record={id:'local-id',o:'TPE',d:'NRT',flightNo:'CI0100',date:leg.date,seat:'5A',notes:'private',photo:'data',updatedAt:10};
  const context={records:[record,{id:'gone',deletedAt:20}],atlas:ATLAS,write:true,busy:false,commit:()=>null};
  const read=()=>answer({action:'list_flights',input:{}},context).flights![0];
  const ref=read();
  expect(ref).toEqual({...leg,id:expect.any(String),version:expect.any(String)});
  expect(ref.id).not.toBe(record.id);
  expect(answer({action:'add_flight',input:leg},context).status).toBe('already_exists');
  const edit={action:'update_flight',input:{...ref,date:'2025-03-15'}};
  expect(answer(edit,context).error).toBe('storage');
  record.updatedAt++;
  expect(answer(edit,context).error).toBe('conflict');
  expect(read().version).not.toBe(ref.version);
});
