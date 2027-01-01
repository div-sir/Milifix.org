import { UI } from '../../public/meridiel/app/ui-registry.js';
import { getLocale, t } from '../../public/meridiel/app/i18n.js';


const copy = {
  en: { places: ['Kamakura, Japan', 'Taipei, Taiwan', 'Paris, France'], view: 'Photo strip', save: 'Save story', zoom: 'Zoom' },
  ja: { places: ['鎌倉、日本', '台北、台湾', 'パリ、フランス'], view: '写真を見る', save: '保存する', zoom: 'ズーム' },
  'zh-Hant': { places: ['鎌倉，日本', '台北，台灣', '巴黎，法國'], view: '限動三連拍', save: '下載限動', zoom: '縮放' },
};
const cities = ['Kamakura','Taipei','Paris'];
const src = (name) => 'art/club/' + name + '.png';

function Print({ name, label, save, onClose }) {
  const modal = React.useRef(null);
  const [file, setFile] = React.useState(null);
  const title = 'Meridiel-' + name;
  const url = src(title);
  React.useEffect(() => {
    modal.current.showModal();
    if (!navigator.canShare || !navigator.share) return;
    const request = new AbortController();
    fetch(url, { signal: request.signal })
      .then(response => {
        if (response.ok) return response.blob();
        throw new Error('Missing print');
      })
      .then(blob => {
        const image = new File([blob], title + '.png', { type: 'image/png' });
        if (navigator.canShare({ files: [image] })) setFile(image);
      })
      .catch(() => setFile(null));
    return () => request.abort();
  }, [url, title]);

  async function share() {
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      if (error.name !== 'AbortError') setFile(null);
    }
  }

  return <dialog className="print" ref={modal} aria-label={label} onClose={onClose}
    onClick={e => { if (e.target === modal.current) modal.current.close(); }}>
    <div>
      <img src={url} alt={label} width="1080" height="1920" />
      <button className="icon-btn" aria-label={t('common.close')} onClick={() => modal.current.close()}><UI.Icon.x /></button>
      <div className="print-actions">
        <a className="btn btn-accent" href={url} download={title + '.png'}><UI.Icon.download /> {save}</a>
        {file && <button className="btn btn-ghost" onClick={share}><UI.Icon.share />{t('top.share')}</button>}
      </div>
    </div>
  </dialog>;
}

function PhotoClub() {
  const [current, setCurrent] = React.useState(0);
  const [printing, setPrinting] = React.useState(false);
  const [zoomed, setZoomed] = React.useState(false);
  const { places, save, view, zoom } = copy[getLocale()];
  const name = cities[current];
  const next = (current + 1) % cities.length;
  const prev = (current + cities.length - 1) % cities.length;
  const print = () => setPrinting(true);
  const instant = (direction, index) => (
    <button type="button" className={'instant ' + direction} onClick={() => setCurrent(index)} aria-label={places[index]}>
      <img src={src(cities[index])} alt="" />
      <span>{cities[index]}</span>
    </button>
  );
  return <div className="photo-stage">
    <span className="club-sign" lang="en"><UI.Icon.planeFill/>Photo Club</span>
    <div className="collection">
      {instant('before', prev)}
      {instant('after', next)}
      <div className="digicam">
        <img className="shell" src={src('camera')} alt="" />
        <img className="fob" src={src('pendant')} alt="" />
        <button type="button" className={zoomed ? 'lcd zoomed' : 'lcd'} onClick={() => setCurrent(next)} aria-label={t('login.next')}>
          <img key={name} alt="" src={src(name)} />
          <span aria-hidden="true">0{current+1} / 03</span>
          <i aria-hidden="true" />
        </button>
        <button className="zoom" aria-pressed={zoomed} aria-label={zoom} title={zoom} onClick={() => setZoomed(!zoomed)} />
        <button className="shutter" onClick={print} aria-label={view} title={view} aria-haspopup="dialog" />
        <button className="cam-key back" onClick={() => setCurrent(prev)} aria-label={t('login.prev')} title={t('login.prev')} />
        <button className="cam-key forward" onClick={() => setCurrent(next)} aria-label={t('login.next')} title={t('login.next')} />
      </div>
      <i className="twinkle one" /><i className="twinkle two" /><i className="twinkle three" /><i className="twinkle four" />
    </div>
    <div className="photo-bar">
      <button onClick={() => setCurrent(prev)} aria-label={t('login.prev')}><UI.Icon.arrow /></button>
      <b aria-live="polite">{places[current]}</b>
      <button onClick={() => setCurrent(next)} aria-label={t('login.next')}><UI.Icon.arrow /></button>
      <button className="show-print" onClick={print} aria-haspopup="dialog"><UI.Icon.download /> {view}</button>
    </div>
    {printing && <Print name={name} label={places[current]} save={save} onClose={() => setPrinting(false)} />}
  </div>;
}
UI.PhotoClub = PhotoClub;
