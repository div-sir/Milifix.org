// The connector accepts only structured route fields. Keep its text format
// readable even when a chat client drops the link's URL fragment.
import { normalizeDate } from '../../public/meridiel/app/flight-utils.js';
import { findDates, findFlightNumbers, extractFlightsFromText } from '../../public/meridiel/app/text-import.js';

export const maxLegs = 12;
export const flightPattern = /^([A-Z][A-Z0-9]|[0-9][A-Z])\s?(\d{1,4})$/;
export function flightNumber(value) {
  const m = value.trim().toUpperCase().match(flightPattern);
  return m ? m[1] + ' ' + Number(m[2]) : '';
}

export function formatItinerary(legs) {
  return legs.map(f => [f.date, f.o, f.d, f.flightNo?.replace(/\s/g,'')].filter(Boolean).join(' ')).join('\n');
}

export function parseItinerary(value, airlines) {
  if (value.length > 1200) return [];
  const lines = value.trim().replace(/^```(?:text)?\s*\n/i,'').replace(/\n```$/,'').trim().split(/\r?\n/);
  if (!lines.length || lines.length > maxLegs) return [];
  const legs = [];
  for (const line of lines) {
    const row = line.trim().toUpperCase().match(/^(\d{4}-\d\d-\d\d)\s+([A-Z]{3})(?:\s+|\s*(?:→|->|-)\s*)([A-Z]{3})(?:\s+(.+))?$/);
    if (!row || !normalizeDate(row[1]) || (row[4] && !flightPattern.test(row[4]))) return [];
    const [,date,o,d] = row;
    const flightNo = flightNumber(row[4] || '');
    legs.push({date,o,d,flightNo,airline:airlines.get(flightNo.slice(0,2)) || ''});
  }
  return legs;
}

// Airport codes can also be common words or months. Prefer an explicit
// itinerary, labelled fields, or two unambiguous codes in reading order.
const words = new Set('AND FOR THE ONE AIR FLY BAG OFF TAX OUT VIA YOU NOT DAY MAY JUN JUL JAN FEB MAR APR AUG SEP OCT NOV DEC SUN MON TUE WED THU FRI SAT UTC STD STA ETD ETA PAX SEQ REF ARR DEP FLT GTE GAT DOC PNR TKT'.split(' '));
export function readPrintedPass(value, {airports, airlines, today}) {
  const text = value.slice(0,12000).normalize('NFKC').toUpperCase()
    .replace(/\b(\d{1,2})[- ]?(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)-?(\d{2,4})\b/g,'$1 $2 $3')
    .replace(/\b(\d{1,2})[./-](\d{1,2})[./-](20\d\d)\b/g, (s,d,m,y)=> +d>12 ? y+'-'+m+'-'+d : s);
  const lines = text.split(/\n/);
  const routes = extractFlightsFromText(text.replace(/\bTO\b/g,'to'), {airports,airlines,today});
  if (routes.length > 1) return routes.length<=maxLegs ? routes : [];
  const isAirport = k=>/^[A-Z]{3}$/.test(k) && airports[k] && !words.has(k);
  // Sparse OCR puts large airport labels on separate lines. A dotted
  // divider between them can produce a whole line of spurious IATA codes.
  const labels = [...new Set(lines.map(line=>line.trim()).filter(isAirport))];
  const codes = labels.length===2 ? labels :
    [...new Set([...text.matchAll(/\b[A-Z]{3}\b/g)].map(m=>m[0]).filter(isAirport))];
  const label = re => {
    const code = text.match(re)?.[1];
    return airports[code] && !words.has(code) ? code : '';
  };
  const from = label(/\b(?:FROM|ORIGIN|DEPARTURE)\b[\s:]+([A-Z]{3})\b/);
  const to = label(/\b(?:TO|DESTINATION|ARRIVAL)\b[\s:]+([A-Z]{3})\b/);
  const route = routes[0];
  const o = from || route?.o || (codes.length===2 ? codes[0] : '');
  const d = to || route?.d || (codes.length===2 ? codes[1] : '');
  const numbers = findFlightNumbers(text,airlines);
  const number = numbers.find(n=>/(?:FLIGHT|FLT|FLIGHT NO\.?)[:\s]*$/.test(text.slice(0,n.index))) || numbers[0];
  const dates = findDates(text,today);
  const seat = text.match(/\bSEAT(?:\s+NO\.?)?[:\s]+0?(\d{1,3}[A-K])\b/)?.[1] ||
    (lines.some(s=>/\bSEAT\b/.test(s)) ? text.match(/\b(\d{1,3}[A-K])\b/)?.[1] : '');
  if ((!o || !d) && !number && !dates.length) return [];
  return [{o,d, date:dates[0]?.date || '',seat:seat || '',flightNo:number?.flightNo || '',airline:airlines.get(number?.code) || ''}];
}
