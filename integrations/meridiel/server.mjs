/* global Request */
import { URL } from "node:url";
import { Readable } from 'node:stream';
import { GET, mcpPost } from '../../src/lib/mcp-http.js';
import { createMeridielServer } from '../../src/lib/meridiel-mcp.js';
export const origin='http://127.0.0.1:4397';
const POST=mcpPost(()=>createMeridielServer(origin),'Meridiel');

// Serve the same Web Request / Response handler used by the site's other
// stateless connectors, bound only to the local preview server.
export function connectorPlugin() {
  return {
    name:'meridiel-connector',
    configurePreviewServer(server) {
      server.middlewares.use(async (req,res,next)=>{
        if(!/^\/mcp\/meridiel\/?$/.test(req.url)) return next();
        if(req.headers.host!==new URL(origin).host) {res.writeHead(403).end();return;}
        try {
          const response=req.method==='POST' ? await POST(new Request(origin+req.url,{
            method:'POST',headers:req.headers,body:Readable.toWeb(req),duplex:'half',
          })) : GET();
          res.writeHead(response.status,Object.fromEntries(response.headers));
          if(response.body) Readable.fromWeb(response.body).pipe(res);
          else res.end();
        } catch {res.writeHead(500).end();}
      });
    },
  };
}
