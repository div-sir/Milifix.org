import { join } from 'node:path';
import process from 'node:process';
import { readFile } from 'node:fs/promises';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { ATLAS, mergeAirportRows, mergeAirlineRows } from '../../public/meridiel/app/data.js';
import { AIRPORT_ALIASES } from '../../public/meridiel/app/airport-aliases.js';
import { analyzeDrafts } from '../../public/meridiel/app/csv-import.js';
import { flightNumber, flightPattern, formatItinerary, maxLegs } from '../../integrations/meridiel/pass.js';
import { mcpPost, GET } from './mcp-http.js';

export const origin = 'https://milifix.com';
const airport = z.string().trim().regex(/^[a-zA-Z]{3}$/).describe('Three-letter IATA airport code.');
const upper = code => code.toUpperCase();
const reply = data => ({content:[{type:'text',text:JSON.stringify(data)}],structuredContent:data});
const fail = text => ({isError:true,content:[{type:'text',text}]});
let ready;
export function loadAtlas() {
  const read = name => readFile(join(process.cwd(),'public/meridiel/data/openflights-'+name+'.dat'),'utf8');
  ready ??= Promise.all([read('airports').then(mergeAirportRows),read('airlines').then(mergeAirlineRows)])
    .catch(err=>{ready=null;throw err;});
  return ready;
}

export function createMeridielServer(site = origin) {
  const reviewPage = site + '/meridiel/?demo=1';
  const server = new McpServer({name:'milifix-meridiel',title:'Meridiel Photo Club',version:'1.0.0'}, {
    instructions:'Look up airports and prepare flight journal drafts. Use only itinerary fields the user supplies. Never send passenger names, booking references, barcodes, seats or images. No access to saved journals or live schedules. The user reviews and saves in Meridiel.',
  });
  function tool(name,title,description,inputSchema,run) {
    server.registerTool(name,{
      title,description,inputSchema:z.strictObject(inputSchema),
      annotations:{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false},
      _meta:{securitySchemes:[{type:'noauth'}]},
    }, async input=>{await loadAtlas();return run(input);});
  }
  tool('search_airports','搜尋機場','Resolve a city, airport name, or IATA code. Ask which airport if ambiguous.',{
    query:z.string().trim().min(2).max(50),
  },({query})=>{
    const q = query.toLowerCase();
    const matches=[];
    for(const [code,{name,city,country}] of Object.entries(ATLAS.AIRPORTS)){
      const full = [code,city,name,country,AIRPORT_ALIASES[code]].join(' ').toLowerCase();
      if(full.includes(q)) matches.push({code,city,name,country});
    }
    const score = a=> a.code===upper(q)?2:a.city.toLowerCase()===q?1:0;
    return reply({total:matches.length,airports:matches.sort((a,b)=>score(b)-score(a)).slice(0,12)});
  });
  tool('route_distance','估算航程','Great-circle distance between two airports. Does not check operating flights.',{
    from:airport,to:airport,
  },({from,to})=>{
    const o=upper(from),d=upper(to);
    if (!ATLAS.AIRPORTS[o] || !ATLAS.AIRPORTS[d] || o===d) return fail('Choose two different known airports. Use search_airports.');
    return reply({from:o,to:d,distanceKm:ATLAS.distKm(ATLAS.AIRPORTS[o],ATLAS.AIRPORTS[d])});
  });
  tool('prepare_flights','製作航班草稿','Prepare 1–12 user-provided flights. Ask for missing dates and uncertain airports. Return the review URL intact and the copyable itinerary as a fallback. Never claim a flight has been saved.',{
    flights:z.array(z.strictObject({
      from:airport,to:airport,date:z.iso.date().describe('Local departure date, YYYY-MM-DD.'),
      flightNo:z.string().trim().max(7).regex(new RegExp(flightPattern.source,'i')).optional(),
    })).min(1).max(maxLegs),
  },({flights})=>{
    const drafts=flights.map((leg,i)=>({line:i+1,raw:{
      date:leg.date,o:upper(leg.from),d:upper(leg.to),flightNo:flightNumber(leg.flightNo||''),
    }}));
    const result=analyzeDrafts(drafts,{airports:ATLAS.AIRPORTS});
    if(result.flights.length!==flights.length) {
      const bad=result.rows.filter(row=>['duplicate','rejected'].includes(row.status));
      return fail('Please correct these legs: '+bad.map(r=>r.line+' '+r.issues.map(i=>i.code).join(', ')).join(' / '));
    }
    const itinerary=formatItinerary(result.flights);
    const distanceKm=result.flights.reduce((n,f)=>n+ATLAS.distKm(ATLAS.AIRPORTS[f.o],ATLAS.AIRPORTS[f.d]),0);
    return reply({reviewUrl:reviewPage+'#flights='+encodeURIComponent(itinerary),itinerary,distanceKm,
      status:'review_required',warnings:result.rows.filter(r=>r.status==='warning').map(r=>({leg:r.line,issues:r.issues.map(i=>i.code)}))});
  });
  return server;
}

const POST = mcpPost(createMeridielServer,'Meridiel');
export { GET, POST };
