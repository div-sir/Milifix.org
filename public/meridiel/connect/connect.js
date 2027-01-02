/* global navigator, document, location, URLSearchParams, fetch */
const lang = navigator.language.startsWith('zh') ? 0 : navigator.language.startsWith('ja') ? 2 : 1;
document.documentElement.lang = ['zh-Hant','en','ja'][lang];
const byId = id => document.getElementById(id);
const form = document.querySelector('form');
const params = Object.fromEntries(new URLSearchParams(location.search));
const messages = {
  client:['連接至 ', 'Connect to ', '連携先 '],
  scope:['讀取日期、起降機場和航班號，最長 30 分鐘。','Read dates, airports and flight numbers for up to 30 minutes.','日付・発着空港・便名を最大30分間読み取ります。'],
  open:['開啟手帳，取得配對碼 ↗','Open journal to get a code ↗','ノートでコードを取得 ↗'],
  caption:['配對碼','Pairing code','ペアリングコード'],
  hint:['在手帳按「產生配對碼」，貼到上方。請保持手帳開啟，勿貼到聊天中。','Select “Get pairing code” in your journal and paste it above. Keep the tab open. Never share the code in chat.','ノートで「ペアリングコードを発行」を押し、上の欄に貼ってください。ノートは閉じず、コードはチャットに送信しないでください。'],
  writeLabel:['允許新增及修改航班','Also allow adding and editing flights','フライトの追加・編集も許可'],
  allow:['同意連線','Allow','許可'],
  deny:['取消','Cancel','キャンセル'],
};
for (const [id,copy] of Object.entries(messages)) byId(id).textContent=copy[lang];
async function send(action) {
  const pin=byId('pin').value.replace(/\s/g,'').toUpperCase();
  const res=await fetch('/api/meridiel/authorize',{
    method:'POST',cache:'no-store',credentials:'omit',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action,params,pin,write:byId('write').checked}),
  });
  if (!res.ok) throw new Error('Authorization failed');
  return res.json();
}
send('inspect').then(({client,canWrite})=>{
  byId('client').textContent+=client;
  byId('modify').hidden=!canWrite;
  byId('loading').hidden=true;
  form.hidden=false;
}).catch(()=>{
  byId('loading').textContent=['請從 AI 工具重新連線。','Restart the connection in your AI app.','AI アプリから接続し直してください。'][lang];
});

async function submit(action) {
  byId('allow').disabled=byId('deny').disabled=true;
  try {
    const {redirect}=await send(action);
    location.replace(redirect);
  } catch {
    byId('allow').disabled=byId('deny').disabled=false;
    byId('error').textContent=['無法連線，請重新取得配對碼。','Unable to connect. Get a fresh pairing code.','接続できません。コードを再発行してください。'][lang];
  }
}
form.onsubmit=e=>{e.preventDefault();submit('allow');};
byId('deny').onclick=()=>submit('deny');
