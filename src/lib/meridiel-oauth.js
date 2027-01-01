// Public OAuth clients with exact registered callback URLs, authorization
// code + S256 only. There are no cookies, refresh tokens or Drive credentials.
import { z } from 'zod';
import { readJson } from './burger-http.js';
import { origin } from './meridiel-mcp.js';
import { key, secret, digest, current, json, error } from './meridiel-connection.js';

const issuer = origin + '/api/meridiel';
export const resource = origin + '/mcp/meridiel/journal';
const scopes = ['flights:read','flights:write'];
export const metadata = {
  'resource-info': {resource, resource_name:'Meridiel Journal', authorization_servers:[issuer],
    scopes_supported:scopes, bearer_methods_supported:['header']},
  'oauth-info': {
    issuer, authorization_endpoint:origin + '/meridiel/connect/',
    token_endpoint:issuer + '/token', registration_endpoint:issuer + '/register',
    scopes_supported:scopes, response_types_supported:['code'], grant_types_supported:['authorization_code'],
    code_challenge_methods_supported:['S256'], token_endpoint_auth_methods_supported:['none'],
    authorization_response_iss_parameter_supported:true,
  },
};
export const challenge = 'Bearer resource_metadata="' + origin +
  '/.well-known/oauth-protected-resource/mcp/meridiel/journal", scope="' + scopes.join(' ') + '"';

function callback(uri) {
  if (/^https:\/\/chatgpt\.com\/(?:connector_platform_oauth_redirect|connector\/oauth\/[A-Za-z0-9_-]{1,160})$/.test(uri)) return 'ChatGPT';
  if (/^http:\/\/(?:127\.0\.0\.1|\[::1\]|localhost):[1-9]\d{0,4}\/(?:oauth\/)?callback$/.test(uri)
    && URL.canParse(uri)) return new URL(uri).origin;
  return null;
}

const registration = z.object({
  redirect_uris:z.array(z.string().max(256).refine(callback)).min(1).max(8),
  token_endpoint_auth_method:z.literal('none').optional(),
});

export async function register(db, request) {
  if (await db.limited(request,'register',30)) return error('slow_down',429);
  const params = registration.safeParse(await readJson(request));
  if (!params.success) return error('invalid_client_metadata');
  const client_id = secret();
  const {redirect_uris} = params.data;
  await db.put(key('client',client_id), redirect_uris, 365 * 86400);
  return json({client_id, redirect_uris, grant_types:['authorization_code'], response_types:['code'],
    token_endpoint_auth_method:'none'}, 201);
}

const opaque = z.string().regex(/^[a-zA-Z0-9_-]{43}$/);
const authorization = z.object({
  response_type:z.literal('code'), client_id:opaque, redirect_uri:z.string().max(256),
  resource:z.literal(resource), code_challenge_method:z.literal('S256'), code_challenge:opaque,
  state:z.string().min(1).max(2048), scope:z.string().max(128).default(scopes.join(' ')),
});

// The tab offers a maximum scope. The user approves a specific client and
// can further narrow that scope on the first-party pairing page.
export async function authorize(db, request) {
  const body = await readJson(request);
  if (await db.limited(request,'approval',30)) return error('slow_down',429);
  const params = authorization.safeParse(body?.params);
  if (!params.success) return error('invalid_request');
  const {client_id,redirect_uri,code_challenge,state,scope} = params.data;
  const client = callback(redirect_uri);
  if (!client || !(await db.get(key('client',client_id)))?.includes(redirect_uri)) return error('invalid_client');
  const wanted = scope.split(' ').filter(Boolean);
  if (wanted.some(s=>!scopes.includes(s)) || !wanted.includes(scopes[0])) return error('invalid_scope');
  const canWrite = wanted.includes(scopes[1]);
  if (body.action === 'inspect') return json({client,canWrite});
  const redirect = new URL(redirect_uri);
  redirect.searchParams.set('state',state);
  redirect.searchParams.set('iss',issuer);
  if (body.action === 'deny') redirect.searchParams.set('error','access_denied');
  else {
    if (body.action !== 'allow' || !/^[A-F0-9]{20}$/.test(body.pin)) return error('invalid_pin');
    const name = key('pin',digest(body.pin));
    const link = await db.get(name);
    const tab = link && await current(db,link.id);
    if (!tab || tab.token || !await db.change(name,link,null)) return error('invalid_pin');
    const code = secret();
    const write = tab.write && canWrite && body.write === true;
    await db.put(key('code',digest(code)), {id:link.id,client_id,redirect_uri,code_challenge,write}, 90);
    redirect.searchParams.set('code',code);
  }
  return json({redirect:redirect.href});
}

export async function token(db, request) {
  if (!/^application\/x-www-form-urlencoded(?:;|$)/i.test(request.headers.get('content-type')||'')
    || Number(request.headers.get('content-length')) > 16384) return error('invalid_request');
  if (await db.limited(request,'token',60)) return error('slow_down',429);
  const raw = await request.text();
  if (raw.length > 16384) return error('invalid_request');
  const form = new URLSearchParams(raw);
  if ([...form.keys()].length !== new Set(form.keys()).size) return error('invalid_request');
  const {grant_type,code,client_id,redirect_uri,code_verifier,resource:aud} = Object.fromEntries(form);
  if (grant_type !== 'authorization_code' || aud !== resource || !opaque.safeParse(code).success ||
    !/^[\w.~-]{43,128}$/.test(code_verifier)) return error('invalid_grant');
  const name = key('code',digest(code));
  const grant = await db.get(name);
  if (!grant || grant.client_id !== client_id || grant.redirect_uri !== redirect_uri ||
    grant.code_challenge !== digest(code_verifier) || !await db.change(name,grant,null)) return error('invalid_grant');
  const {id,write} = grant;
  const tab = await current(db,id);
  const access_token = id + '.' + secret();
  if (!tab || tab.token || !await db.change(key('tab',id),tab,{...tab,write,token:digest(access_token),aud}))
    return error('invalid_grant');
  return json({access_token, token_type:'Bearer', expires_in:Math.floor((tab.expires-Date.now())/1000),
    scope:write ? scopes.join(' ') : scopes[0]});
}
