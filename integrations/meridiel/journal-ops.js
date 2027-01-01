import { flightKey, normalizeDate } from '../../public/meridiel/app/flight-utils.js';
import { MeridielData } from '../../public/meridiel/app/model.js';
import { flightNumber } from './pass.js';

// References have meaning only while this tab is connected. Never send local
// identifiers, free text, airline labels or the full record to the relay.
export function journalOps() {
  const refs = new Map();
  function project(flight) {
    const signature = JSON.stringify([flightKey(flight),flight.updatedAt]);
    const old = refs.get(flight.id);
    if (old?.signature!==signature) refs.set(flight.id,{
      id:old?.id || globalThis.crypto.randomUUID(), version:globalThis.crypto.randomUUID(), signature,
    });
    const {id,version} = refs.get(flight.id);
    return {id,version,date:flight.date,from:flight.o,to:flight.d,flightNo:flightNumber(flight.flightNo||'')};
  }

  return function answer({action,input},{records,atlas,write,commit,busy}) {
    if (busy) return {error:'busy'};
    const active = MeridielData.activeRecords(records).filter(f=>normalizeDate(f.date)===f.date &&
      /^[A-Z]{3}$/.test(f.o) && /^[A-Z]{3}$/.test(f.d));
    if (action==='list_flights') {
      const offset=input.offset || 0;
      return {total:active.length,flights:active.slice(offset,offset+25).map(project)};
    }
    if (!write || !['add_flight','update_flight'].includes(action)) return {error:'invalid'};
    let old;
    if (action==='update_flight') {
      old=active.find(f=>refs.get(f.id)?.id===input.id);
      if (!old || project(old).version!==input.version) return {error:'conflict'};
    }
    const {from:o,to:d,date}=input;
    if (normalizeDate(date)!==date || !atlas.AIRPORTS[o] || !atlas.AIRPORTS[d] || o===d ||
        (input.flightNo && !flightNumber(input.flightNo))) return {error:'invalid'};
    const flightNo=input.flightNo ?? old?.flightNo ?? '';
    const form={...old,date,o,d,flightNo};
    const canonical=f=>flightKey({...f,flightNo:flightNumber(f.flightNo||'')});
    const duplicate=active.find(f=>f!==old && canonical(f)===canonical(form));
    if (duplicate) return old ? {error:'duplicate'} : {flight:project(duplicate),status:'already_exists'};
    if (!old || (input.flightNo && old.airline===atlas.AIRLINE_CODES.get(flightNumber(old.flightNo||'').slice(0,2))))
      form.airline=atlas.AIRLINE_CODES.get(flightNo.slice(0,2));
    const saved=commit(old,form);
    return saved ? {flight:project(saved),status:old?'updated':'added'} : {error:'storage'};
  };
}
