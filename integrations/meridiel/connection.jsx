import { ATLAS, getLocale } from './runtime.js';
import { journalOps } from './journal-ops.js';
import { MeridielData } from '../../public/meridiel/app/model.js';

const labels = {
  title:['私人手帳','Private journal','自分のノート'],
  copy:['複製網址','Copy URL','URL をコピー'],
  hint:['在 AI 工具新增此 MCP 網址，選 OAuth。','Add this MCP URL in your AI app with OAuth.','AI アプリでこの MCP URL と OAuth を選択。'],
  grant:['日期、起降機場、航班號 · 30 分鐘','Dates, airports & flight numbers · 30 min','日付・空港・便名のみ · 30分間'],
  read:['只讀','Read only','読み取り'],
  write:['讀寫','Read & write','読み書き'],
  start:['產生配對碼','Get pairing code','ペアリングコードを発行'],
  syncing:['同步完成後，AI 才能存取航班。','AI access starts after sync finishes.','同期が終わるまで AI は利用できません。'],
  reauth:['AI 存取暫停，請重新連結原本的 Google 帳號。','AI access is paused. Reconnect the same Google account.','AI の利用を再開するには元の Google アカウントで再接続してください。'],
  offline:['雲端同步失敗，AI 存取暫停。','Drive sync failed. AI access is paused.','同期に失敗したため AI の利用を一時停止中です。'],
  storage:['儲存失敗，AI 存取暫停。請清出裝置空間後重試。','AI access is paused. Free up space, then retry saving.','保存できません。空き容量を増やして再試行してください。'],
  reconnect:['重新連結 Google','Reconnect Google','Google に再接続'],
  retry:['重試同步','Retry sync','同期を再試行'],
  retrySave:['重試儲存','Retry save','保存を再試行'],
  linked:['已配對','Paired','ペアリング済み'],
  rate:['請等一分鐘再取得配對碼。','Wait a minute before requesting another code.','1分ほど待ってからコードを再発行してください。'],
  pairing:['等待配對','Pairing','接続待ち'],
  pin:['只貼到 Milifix 授權頁，5 分鐘內有效。','Paste only on the Milifix approval page within 5 min.','5分以内に Milifix の認証画面だけに貼り付けてください。'],
  copyPin:['複製配對碼','Copy code','コードをコピー'],
  until:['已連線至','Connected until','接続期限'],
  keep:['請保持手帳開啟。','Keep this journal open.','このタブを開いたままにしてください。'],
  stop:['中斷連線','Disconnect','接続を解除'],
  ended:['AI 連線已結束','AI disconnected','AI 接続終了'],
  failed:['連線失敗，請稍後重試。','Connection failed. Try again.','接続できません。再試行してください。'],
  changed:['AI 已儲存航班','AI saved a flight','AI がフライトを保存しました'],
  draft:['草稿匯入','Import a draft','下書きの取り込み'],
};
const msg=k=>labels[k][{'zh-Hant':0,en:1,ja:2}[getLocale()]];
async function send(action,owner,fields={},options={}) {
  const res=await fetch('/api/meridiel/connect',{
    method:'POST',cache:'no-store',
    headers:{'Content-Type':'application/json',...(owner && {Authorization:'Bearer '+owner})},
    body:JSON.stringify({action,...fields}),...options,
  });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}
function close(owner) {
  send('close',owner,{}, {keepalive:true}).catch(()=>{});
}

export function AccessPanel({link,setLink,Copy,issue,retryAccess,children}) {
  const [write,choose]=React.useState(false);
  const [status,set]=React.useState('');
  const mounted=React.useRef(true);
  React.useEffect(()=>()=>{mounted.current=false;},[]);
  const start=async()=>{
    set('busy');
    try {
      const data=await send('open',null,{write},{signal:AbortSignal.timeout(10000)});
      if (!mounted.current) return close(data.owner);
      setLink({...data,write,linked:false});
      set('');
    } catch (err) {if(mounted.current)set(err.message==='429'?'rate':'failed');}
  };
  const host='https://milifix.com/';
  const path='mcp/meridiel/journal';
  return <>
    <div className="mcp-info journal-access">
      <div><b>{msg('title')}</b><Copy title={msg('copy')} value={host+path}/></div>
      <code>{host}<wbr/>{path}</code>
      <p>{msg('hint')}</p>
      <div className="access-grant">{msg('grant')}</div>
      {issue && <section className="pair-notice">
        <p role="status">{msg(issue)}</p>
        {issue!=='syncing' && <button type="button" className="btn pair-retry" onClick={retryAccess}>
          {msg(issue==='reauth'?'reconnect':issue==='storage'?'retrySave':'retry')}
        </button>}
      </section>}
      {link ? <>
        <strong role="status">{msg(link.write?'write':'read')} · {!link.linked ? msg('pairing') :
          issue ? msg('linked') : msg('until')+' '+new Date(link.expires).toLocaleTimeString(getLocale(),{hour:'2-digit',minute:'2-digit'})}</strong>
        {!link.linked && <>
          <code className="access-pin" dir="ltr">{link.pin.match(/.{4}/g).join(' ')}</code>
          <p>{msg('pin')}</p>
          <Copy title={msg('copyPin')} value={link.pin}/>
        </>}
        <p>{msg('keep')}</p>
        <button className="btn" onClick={()=>setLink(null)}>{msg('stop')}</button>
      </> : <>
        <div className="access-modes">{[false,true].map(v=><button key={String(v)} className="btn"
          disabled={status==='busy'} aria-pressed={write===v} onClick={()=>choose(v)}>{msg(v?'write':'read')}</button>)}</div>
        <button className="btn btn-accent" disabled={status==='busy'} onClick={start}>
          {status==='busy'?'…':msg('start')}</button>
        {status && status!=='busy' && <p role="alert">{msg(status)}</p>}
      </>}
    </div>
    <details className="draft-options"><summary>{msg('draft')}</summary><div className="reader-ai">{children}</div></details>
  </>;
}

// Lives outside the reader dialog. No persistence of credentials on reload,
// demo, logout, account change or pagehide. Stop locally even while offline.
export function JournalLink(props) {
  const state=React.useRef(props);
  React.useLayoutEffect(()=>{state.current=props;});
  const {link:{owner},setLink}=props;
  React.useLayoutEffect(()=>{
    const answer=journalOps();
    const controller=new AbortController();
    const {signal}=controller;
    let timer,failures=0;
    function stop(){
      if (signal.aborted) return;
      controller.abort();
      clearTimeout(timer);
      close(owner);
    }
    function finish(){
      stop();
      setLink(null);
      state.current.pushToast(msg('ended'));
    }
    async function poll(){
      if (signal.aborted) return;
      const {expires,linked}=state.current.link;
      if (Date.now()>=expires || (!linked && Date.now()>expires-24*60000)) return finish();
      try {
        const data=await send('poll',owner,{}, {signal:AbortSignal.any([signal,AbortSignal.timeout(8000)])});
        if (signal.aborted) return;
        if (data.linked && !linked) setLink(l=>l && {...l,pin:null,linked:true,write:data.write && l.write});
        if (data.job && data.job.deadline>Date.now()) {
          const {records,storageKey,flightFields,apply,busy,pushToast,link}=state.current;
          const commit=(old,form)=>{
            const saved={id:MeridielData.createId(),...old,...flightFields(form)};
            const next=old ? records.map(f=>f===old?saved:f) : [...records,saved];
            if (!MeridielData.writeJson(localStorage,storageKey,next).ok) return null;
            apply(next);
            pushToast(msg('changed'));
            return saved;
          };
          const stale=JSON.stringify(MeridielData.readJson(localStorage,storageKey,[]))!==JSON.stringify(records);
          const result=busy ? {error:'busy'} : stale ? {error:'conflict'} : answer(data.job,{
            records,atlas:ATLAS,write:link.write && data.write,commit,busy,
          });
          await send('answer',owner,{ticket:data.job.ticket,result},{signal});
        }
        failures=0;
      } catch (err) {
        if (signal.aborted) return;
        if (err.message==='401' || ++failures>=3) return finish();
      }
      timer=setTimeout(poll,2500);
    }
    window.addEventListener('pagehide',finish);
    poll();
    return ()=>{window.removeEventListener('pagehide',finish);stop();};
  },[owner,setLink]);
  return null;
}
