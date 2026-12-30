// Uji imbasan QR: video tiruan menggantikan kamera (L1-001 kemudian L1-002). Data rekaan sahaja.
const fs=require('fs'),path=require('path'),http=require('http'),{execFileSync}=require('child_process');
const {chromium}=require('playwright'),{PNG}=require('pngjs'),qr=require('qrcode-generator');
const ROOT=path.join(__dirname,'..'),TMP=path.join(__dirname,'tmp');fs.mkdirSync(TMP,{recursive:true});
const ok=(c,m)=>{console.log((c?'LULUS ':'GAGAL ')+m);if(!c)process.exitCode=1};
function frame(code,i){const q=qr(0,'M');q.addData('SMKRP-'+code);q.make();const n=q.getModuleCount(),k=8,W=640,H=480,p=new PNG({width:W,height:H});p.data.fill(255);
  const x0=(W-n*k)>>1,y0=(H-n*k)>>1;for(let r=0;r<n*k;r++)for(let c=0;c<n*k;c++)if(q.isDark(r/k|0,c/k|0)){const o=((y0+r)*W+x0+c)*4;p.data[o]=p.data[o+1]=p.data[o+2]=0}
  const f=path.join(TMP,`q${i}.png`);fs.writeFileSync(f,PNG.sync.write(p));return f}
// Helaian 8 QR dalam satu paparan: 6 L1 (sudah Mula) dan 2 P1 (belum Mula).
function helaian(codes){const k=5,W=720,H=960,p=new PNG({width:W,height:H});p.data.fill(255);
  codes.forEach((code,i)=>{const q=qr(0,'M');q.addData('SMKRP-'+code);q.make();const n=q.getModuleCount(),x0=150+(i%2)*260,y0=60+(i>>1)*220;
    for(let r=0;r<n*k;r++)for(let c=0;c<n*k;c++)if(q.isDark(r/k|0,c/k|0)){const o=((y0+r)*W+x0+c)*4;p.data[o]=p.data[o+1]=p.data[o+2]=0}});
  const f=path.join(TMP,'helaian.png');fs.writeFileSync(f,PNG.sync.write(p));return f}
(async()=>{
  const a=frame('L1-001',1),b=frame('L1-002',2),v=path.join(TMP,'kamera.y4m');
  execFileSync('ffmpeg',['-y','-loglevel','error','-loop','1','-t','3','-i',a,'-loop','1','-t','3','-i',b,'-filter_complex','concat=n=2:v=1,fps=10,format=yuv420p',v]);
  const v2=path.join(TMP,'helaian.y4m');execFileSync('ffmpeg',['-y','-loglevel','error','-loop','1','-t','3','-i',helaian(['L1-011','L1-012','L1-013','L1-014','L1-015','L1-016','P1-001','P1-002']),'-vf','fps=10,format=yuv420p',v2]);
  const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0],f=path.join(ROOT,u==='/'?'index.html':u);fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':f.endsWith('.html')?'text/html':'application/octet-stream'});r.end(e?'':d)})}).listen(0);
  await new Promise(r=>srv.once('listening',r));
  const buka=async v=>{const br=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+v]});
  const c=await br.newContext({viewport:{width:375,height:812},hasTouch:true,permissions:['camera']}),p=await c.newPage(),er=[];p.on('pageerror',e=>er.push(e.message));
  await p.route(/^https:/,r=>{const u=r.request().url();const f=u.includes('jsqr')?'jsqr/dist/jsQR.js':u.includes('qrcode-generator')?'qrcode-generator/qrcode.js':null;return f?r.fulfill({path:path.join(ROOT,'node_modules',f),contentType:'text/javascript'}):r.abort()});
  // Tiada BarcodeDetector, sama seperti iPhone: app mesti guna jsQR. Kira juga bilangan permintaan kamera.
  await p.addInitScript(()=>{delete window.BarcodeDetector;const m=navigator.mediaDevices,g=m.getUserMedia.bind(m);window.__cam=0;window.__bip=[];const S=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(t){window.__bip.push(this.frequency.value);return S.call(this,t)};m.getUserMedia=x=>{window.__cam++;return g(x)}});return{br,p,er}};
  const url=`http://localhost:${srv.address().port}/`,masuk=async p=>{await p.goto(url);await p.click('.role[data-role=urus]');await p.locator('form:visible button').last().click()};
  const mulaL1=async p=>{await p.click('nav button[data-tab=pelepas]');await p.getByRole('button',{name:'Log masuk pelepas'}).click();await p.locator('input[aria-label="Kod pelepas"]').fill('123456');await p.keyboard.press('Enter');await p.waitForTimeout(400);await p.locator('#tab-pelepas').getByText(/Lelaki Tingkatan 1/).first().click();await p.waitForTimeout(300);await p.getByRole('button',{name:/^Mula/}).last().click();await p.waitForTimeout(1500)};
  const {br,p,er}=await buka(v);await masuk(p);
  await p.click('nav button[data-tab=scanner]');
  ok(!await p.locator('input[type=file]:visible, #photo').count()&&!/Ambil gambar/.test(await p.content()),'tiada pilihan Ambil gambar');ok(await p.locator('#bibIn').isVisible(),'kotak nombor bib masih ada');
  await p.screenshot({path:path.join(TMP,'scanner.png')});
  await p.evaluate(()=>{const m=navigator.mediaDevices;window.__g=m.getUserMedia;m.getUserMedia=()=>Promise.reject(new Error('disekat'))});await p.click('#camBtn');
  await p.waitForTimeout(200);ok(await p.locator('#camBtn').isVisible()&&/Benarkan kamera/.test(await p.locator('#camTxt').innerText()),'kamera disekat: butang kekal untuk cuba lagi');
  await p.evaluate(()=>{navigator.mediaDevices.getUserMedia=window.__g});await p.click('#camBtn');
  await p.waitForFunction(()=>/belum bermula/.test(document.body.innerText),null,{timeout:15000});ok(true,'QR dibaca; kategori belum Mula ditolak dengan mesej');
  await mulaL1(p);
  const sebelum=await p.evaluate(()=>window.__cam);
  await p.click('nav button[data-tab=scanner]');await p.click('#camBtn');
  await p.waitForFunction(()=>/^2 direkod/.test(document.querySelector('#recBtn').textContent),null,{timeout:20000}).catch(()=>{});
  await p.waitForTimeout(7000);
  const t=await p.locator('#recBtn').textContent();ok(/^2 direkod/.test(t),'dua bib direkod sekali sahaja walaupun diimbas berulang ('+t+')');
  ok(await p.evaluate(()=>window.__cam)-sebelum===1,'kamera diminta sekali sahaja untuk semua imbasan');
  await p.screenshot({path:path.join(TMP,'imbas.png')});
  await p.reload();ok(await p.evaluate(()=>JSON.stringify(localStorage).includes('L1-002')),'rekod kekal selepas muat semula');
  ok(!er.length,'tiada ralat skrip '+er.join('; '));
  await br.close();
  {const {br,p,er}=await buka(v2);await masuk(p);await mulaL1(p);await p.click('nav button[data-tab=scanner]');await p.evaluate(()=>{window.__bip=[]});await p.click('#camBtn');
    await p.waitForFunction(()=>/^6 direkod/.test(document.querySelector('#recBtn').textContent),null,{timeout:15000}).catch(()=>{});
    await p.screenshot({path:path.join(TMP,'helaian-imbas.png')});await p.waitForTimeout(6000);
    const t=await p.locator('#recBtn').textContent(),bip=await p.evaluate(()=>window.__bip);
    ok(/^6 direkod/.test(t),'6 bib dalam satu paparan direkod serentak ('+t+')');
    ok(/belum bermula/.test(await p.locator('#res').innerText()),'bib yang ditolak disenaraikan dengan sebab');
    ok(bip.filter(x=>x>1000).length===6,'satu bip bagi setiap bib direkod, tidak berulang ('+bip.join(',')+')');
    ok(bip.filter(x=>x<400).length>0,'bunyi rendah untuk bib yang ditolak');ok(!er.length,'tiada ralat skrip (helaian) '+er.join('; '));await br.close()}
  srv.close();
})().catch(e=>{console.error('GAGAL',e.message);process.exit(1)});
