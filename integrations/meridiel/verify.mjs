/* global document, localStorage, DataTransfer, File, ClipboardEvent */
// Integration checks against the local C preview. Uses an isolated test
// profile, synthetic tickets and Chromium's fake video input only.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { URL } from 'node:url';
import { Buffer } from 'node:buffer';
import process from 'node:process';
import console from 'node:console';
import { chromium, expect } from '@playwright/test';
import { prepareZXingModule, writeBarcode } from 'zxing-wasm/writer';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { origin } from './server.mjs';

const base=origin+'/meridiel/?demo=1';
const wasmBinary=await readFile(new URL('../../node_modules/zxing-wasm/dist/writer/zxing_writer.wasm',import.meta.url));
prepareZXingModule({overrides:{wasmBinary}});
const pass='M1'+'SAMPLE/TEST'.padEnd(20)+'E'+'TEST001'+'KIXTPE'+'CI '+'0153 '+'200'+'Y'+'030C'+'0012 '+'1'+'00';
const browser=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const client=new Client({name:'meridiel-preview-check',version:'1.0'});
const dest=process.env.READER_SCREENSHOTS;
try {
  await client.connect(new StreamableHTTPClientTransport(new URL('/mcp/meridiel',origin)));
  const {structuredContent}=await client.callTool({name:'prepare_flights',arguments:{
    flights:[{from:'TPE',to:'NRT',flightNo:'CI100',date:'2025-03-14'},{from:'NRT',to:'TPE',date:'2025-03-20'}],
  }});
  assert.equal(structuredContent.status,'review_required');
  for(const [width,height,locale] of [[390,844,'zh-TW'],[1366,850,'en'],[320,685,'ja']]){
    const page=await browser.newPage({viewport:{width,height},locale,colorScheme:width===320?'dark':'light'});
    page.setDefaultTimeout(8000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const requests=[];
    page.on('request',r=>{if(r.method()!=='GET' || !r.url().startsWith(origin+'/')) requests.push(r.method()+' '+r.url());});
    const dlg=page.locator('.pass-reader');
    const fields=dlg.locator('fieldset input');
    const values=()=>fields.evaluateAll(els=>els.map(input=>input.value));
    const save=dlg.locator('.reader-save');
    const close=()=>dlg.locator('header .icon-btn').click();
    const scan=()=>page.locator('.reader-actions button').first().click();
    const empty=async()=>assert.equal(await page.evaluate(()=>localStorage.getItem('fa-flights:local')),null);
    const shot=async name=>{
      if(dest) await page.screenshot({path:dest+'/reader-'+name+'-'+width+'.png'});
      assert(await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('.book-page,.pass-reader,.pass-body')].every(n=>n.scrollWidth<=n.clientWidth+1)),name+' overflow '+width);
    };
    await page.goto(base+'#scan');
    await dlg.waitFor();
    await shot('scan');
    assert.equal(new URL(page.url()).hash,'');
    await dlg.locator('.try-pass').click();
    await expect(save).toBeEnabled({timeout:20000});
    assert.deepEqual(await values(),['TPE','NRT','2025-03-14','CI 100','China Airlines','14A']);
    await empty();
    await shot('review');
    if(width===390){
      // Test a screenshot paste without accessing the system clipboard.
      const png=await dlg.locator('canvas').screenshot();
      await close();
      await page.locator('.reader-actions button').first().click();
      await dlg.evaluate((node,bytes)=>{
        const data=new DataTransfer();
        data.items.add(new File([new Uint8Array(bytes)],'screenshot.png',{type:'image/png'}));
        node.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));
      },Array.from(png));
      await expect(save).toBeEnabled({timeout:20000});
      assert.deepEqual((await values()).slice(0,3),['TPE','NRT','2025-03-14']);
      await empty();
    }
    await close();
    await shot('journal');
    await page.locator('.reader-actions button').last().click();
    await shot('ai');
    await dlg.locator('textarea').fill('2025-03-14 TPE NRT CI100\n2025-03-20 NRT TPE');
    await dlg.locator('button.btn-accent').click();
    await expect(fields).toHaveCount(12);
    await close();
    await page.goto(structuredContent.reviewUrl);
    await expect(fields).toHaveCount(12);
    assert.equal(new URL(page.url()).hash,'');
    await empty();
    await dlg.locator('fieldset').last().locator('button').click();
    await fields.last().fill('28D');
    await save.click();
    await page.locator('.is-empty').waitFor();
    await empty();
    assert.equal((await values()).at(-1),'28D');
    await save.click();
    await expect(page.locator('.memory')).toHaveCount(1);
    await page.locator('.top-actions .btn-accent').click();
    await page.locator('.pass-entry').click();
    await dlg.locator('.try-pass').click();
    await expect(fields).toHaveCount(6,{timeout:20000});
    await expect(save).toBeDisabled();
    await close();
    await scan();
    const file=dlg.locator('input[type=file]:not([capture])');
    const format=width===390?'PDF417':width===1366?'Aztec':'QRCode';
    const code=await writeBarcode(pass,{format,scale:5});
    assert.ok(code.image,code.error);
    await file.setInputFiles({name:'pass.png',mimeType:'image/png',buffer:Buffer.from(await code.image.arrayBuffer())});
    await expect(save).toBeEnabled();
    const result=await values();
    assert.deepEqual([result[0],result[1],result[3],result[5]],['KIX','TPE','CI 153','30C']);
    await save.click();
    await expect(page.locator('.memory')).toHaveCount(2);
    await page.locator('.top-actions .btn-accent').click();
    await page.locator('.tab-row button').nth(1).click();
    await page.locator('.import-actions .btn-ghost').click();
    await dlg.waitFor();
    await close();
    const data=await page.evaluate(()=>localStorage.getItem('fa-flights:local'));
    assert.ok(!/TEST001|SAMPLE|data:image/.test(data));
    await scan();
    await file.setInputFiles({name:'broken.jpg',mimeType:'image/jpeg',buffer:Buffer.from('invalid')});
    await expect(dlg.locator('[role=alert]')).toBeVisible();
    if(width===1366){
      await dlg.locator('.reader-buttons .btn-accent').click();
      const video=dlg.locator('video');
      await expect(dlg.locator('.reader-buttons .btn-accent')).toBeEnabled();
      const track=await video.evaluateHandle(el=>el.srcObject.getVideoTracks()[0]);
      await dlg.locator('.reader-buttons .btn-accent').click();
      await expect.poll(()=>track.evaluate(t=>t.readyState)).toBe('ended');
    }
    await page.keyboard.press('Escape');
    await expect(dlg).toHaveCount(0);
    await page.reload();
    await page.locator('.club-book .memory').first().waitFor();
    assert.equal(await page.evaluate(()=>localStorage.getItem('fa-flights:local')),data);
    assert.deepEqual(errors,[]);
    assert.deepEqual(requests,[]);
    await page.close();
    console.log('Verified',width,locale,format);
  }
} finally {
  await client.close();
  await browser.close();
}
