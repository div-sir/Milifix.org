import { AccessPanel } from './connection.jsx';
import * as runtime from './runtime.js';
import { UI, t } from './runtime.js';
import { say } from './reader-copy.js';

export function ScanIcon() {
  return <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 18 18" fill="currentColor">
    <path d="M1 1h5v2H3v3H1zM12 1h5v5h-2V3h-3zM1 12h2v3h3v2H1zM15 12h2v5h-5v-2h3zM1 8h16v2H1zM5 5h8v2H5zm0 6h8v2H5z"/>
  </svg>;
}
export const ReaderButton = ({onClick}) => <button className="btn pass-entry" onClick={onClick}><ScanIcon/>{say('entry')}<UI.Icon.arrow/></button>;

export function ReaderActions({open}) {
  return <div className="reader-actions">
    <button className="btn" onClick={()=>open('scan')} aria-haspopup="dialog"><ScanIcon/>{say('scan')}</button>
    <button className="btn" onClick={()=>open('ai')} aria-haspopup="dialog"><UI.Icon.link/>{say('ai')}</button>
  </div>;
}


let pending;
function loadReader(){
  if (pending) return pending;
  const root = new URL('reader/',document.baseURI);
  const url = new URL('desk.js',root).href;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('desk.css',root).href;
  const styled = new Promise((resolve,reject)=>{
    css.onload=resolve;
    css.onerror=reject;
    document.head.appendChild(css);
  });
  pending=Promise.all([import(/* @vite-ignore */ url),styled]).then(([module])=>{
    module.bindClub(runtime);
    return module.Reader;
  }).catch(error=>{css.remove();pending=null;throw error;});
  return pending;
}

export function Reader(props) {
  const [panel,setPanel]=React.useState(null);
  React.useEffect(()=>{
    let active=true;
    loadReader().then(component=>{ if(active)setPanel(()=>component); })
      .catch(()=>{ if(active)setPanel(false); });
    return ()=>{active=false;};
  },[]);
  if(panel) return React.createElement(panel,{...props,AccessPanel});
  return <div className="backdrop"><div className="modal paper-tex" role="status">
    <div className="modal-body">{panel===false?t('tools.failed'):t('tools.loading')}
      <button className="btn" onClick={props.onClose}>{t('common.close')}</button>
    </div>
  </div></div>;
}
