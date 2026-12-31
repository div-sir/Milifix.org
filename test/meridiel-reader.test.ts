import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GET, POST } from '../api/meridiel/[action].js';
import { origin } from '../src/lib/meridiel-mcp.js';
import { parseItinerary, readPrintedPass } from '../integrations/meridiel/pass.js';
import { ATLAS } from '../public/meridiel/app/data.js';

const options = { airports:ATLAS.AIRPORTS,airlines:ATLAS.AIRLINE_CODES,today:'2026-03-01' };
const draft = {date:'2025-03-14',o:'TPE',d:'NRT',flightNo:'CI 100',airline:'China Airlines'};

describe('boarding pass OCR',()=>{
  it('finds printed details without copying private text',()=>{
    const input='BOARDING PASS\nDOE/JANE PNR XYZ123\nFROM TPE TO NRT\nFLIGHT CI100 SEAT 014A\n14MAR25';
    expect(readPrintedPass(input,options)).toEqual([{...draft,seat:'14A'}]);
  });
  it('reads a route spread across lines and leaves missing fields blank',()=>{
    expect(readPrintedPass('FLIGHT\nCI 100\nTPE\nNRT\nSEAT 14A',options)).toEqual([{...draft,date:'',seat:'14A'}]);
    expect(readPrintedPass('BOARDING PASS\nNAME DOE',options)).toEqual([]);
  });
  it('ignores divider noise between standalone airport codes on screenshots',()=>{
    const airports={...options.airports,EEN:{},BEN:{}};
    const screenshot='TPE\n\nEE EE EEN EEN BEN BEN BE\n\nNRT\nTaipei\nTokyo Narita\nFLIGHT\nDATE\nSEAT\nBR 198\n2025-09-28\n32K';
    expect(readPrintedPass(screenshot,{...options,airports})).toMatchObject([
      {o:'TPE',d:'NRT',date:'2025-09-28',flightNo:'BR 198',seat:'32K'},
    ]);
    expect(readPrintedPass('TPE\nNRT\nKIX\nBR 198',{...options,airports})[0]).toMatchObject({o:'',d:''});
  });
  it('handles multiple lines with separate dates and flight numbers',()=>{
    const legs=readPrintedPass('2025-03-14 CI100 TPE-NRT\n2025-03-20 BR197 NRT-TPE',options);
    expect(legs).toMatchObject([draft,{date:'2025-03-20',o:'NRT',d:'TPE',flightNo:'BR 197'}]);
  });
  it('rejects unrelated text, ambiguous input and partial batches from AI',()=>{
    const line='2025-03-14 TPE NRT CI100';
    expect(parseItinerary(line,options.airlines)).toEqual([draft]);
    for(const text of [line+' ABC123',line+'\nJune',line.replace('03-14','02-30'),Array(13).fill(line).join('\n')]){
      expect(parseItinerary(text,options.airlines)).toEqual([]);
    }
  });
});

describe('Meridiel MCP over Streamable HTTP',()=>{
  const url=new URL('/mcp/meridiel',origin);
  const client=new Client({name:'preview-test',version:'1.0.0'});
  beforeAll(()=>client.connect(new StreamableHTTPClientTransport(url,{
    fetch:async (input,init)=>{
      const request=new Request(input,init);
      return request.method==='POST'?POST(request):GET(request);
    },
  })));
  afterAll(()=>client.close());
  const call=(name:string,args:Record<string,unknown>)=>client.callTool({name,arguments:args});
  const flight={date:'2025-03-14',from:'tpe',to:'nrt',flightNo:'ci0100'};
  it('advertises only three read-only tools and resolves a city and route',async()=>{
    const {tools}=await client.listTools();
    expect(tools.map(t=>t.name)).toEqual(['search_airports','route_distance','prepare_flights']);
    expect(tools.every(t=>t.annotations?.readOnlyHint)).toBe(true);
    expect((await call('search_airports',{query:'成田'})).structuredContent).toMatchObject({airports:[{code:'NRT'}]});
    expect((await call('route_distance',{from:'TPE',to:'NRT'})).structuredContent).toMatchObject({distanceKm:2182});
    expect((await call('route_distance',{from:'TPE',to:'TPE'})).isError).toBe(true);
  });
  it('round-trips multi-flight drafts without sending their fields in a request URL', async()=>{
    const response=await call('prepare_flights',{flights:[flight,{date:'2025-03-20',from:'NRT',to:'TPE'}]});
    const data=response.structuredContent as {reviewUrl:string;itinerary:string;status:string};
    const link=new URL(data.reviewUrl);
    expect(data.status).toBe('review_required');
    expect(link.search).toBe('?demo=1');
    expect(link.origin).toBe(origin);
    expect(decodeURIComponent(link.hash.slice(9))).toBe(data.itinerary);
    expect(parseItinerary(data.itinerary,options.airlines)).toMatchObject([draft,{date:'2025-03-20',o:'NRT',d:'TPE'}]);
  });
  it('rejects additional identifying fields, duplicate, unknown and invalid legs',async()=>{
    for(const flights of [[{...flight,passenger:'test'}],[flight,flight],[{...flight,to:'TPE'}],[{...flight,to:'ZZZ'}],[{...flight,date:'2025-02-29'}],Array(13).fill(flight)]) {
      expect((await call('prepare_flights',{flights})).isError).toBe(true);
    }
  });
  it('rejects off-site browser requests',async()=>{
    const result=await POST(new Request(url,{method:'POST',headers:{Origin:'https://example.org'}}));
    expect(result.status).toBe(403);
    expect(result.headers.get('Cache-Control')).toBe('no-store');
  });
});
