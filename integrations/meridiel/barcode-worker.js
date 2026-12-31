/* global self, URL */
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';

prepareZXingModule({overrides:{locateFile:name=>new URL(name,self.location.href).href}});
self.onmessage = async event=>{
  try {
    const codes = await readBarcodes(event.data,{
      formats:['PDF417','Aztec','QRCode','DataMatrix'],tryHarder:true,maxNumberOfSymbols:6,
    });
    self.postMessage(codes.map(c=>c.text));
  } catch { self.postMessage([]); }
};
