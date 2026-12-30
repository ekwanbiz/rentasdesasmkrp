// Uji 5 rumah sukan, data contoh 15 kelas, dan peralihan telefon yang pernah guna versi 4 rumah.
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const TMP=path.join(__dirname,'tmp');fs.mkdirSync(TMP,{recursive:true});
const ok=(c,m)=>{console.log((c?'LULUS ':'GAGAL ')+m);if(!c)process.exitCode=1};
const R=['Syahbandar','Panglima','Laksamana','Temenggung','Bendahara'],url='file://'+path.join(__dirname,'..','index.html');
(async()=>{
  const br=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']}),er=[];
  const buka=async simpan=>{const c=await br.newContext({viewport:{width:375,height:812},hasTouch:true,permissions:[]}),p=await c.newPage();p.on('pageerror',e=>er.push(e.message));
    await p.route(/^https:/,r=>r.request().url().includes('qrcode-generator')?r.fulfill({path:path.join(__dirname,'..','node_modules/qrcode-generator/qrcode.js'),contentType:'text/javascript'}):r.abort());
    if(simpan)await p.addInitScript(o=>{if(!localStorage.getItem('uji')){localStorage.setItem('uji','1');for(const k in o)localStorage.setItem(k,JSON.stringify(o[k]))}},simpan);await p.goto(url);return p};
  const gambar=(p,n)=>p.screenshot({path:path.join(TMP,n+'.png')}),muat=p=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
  const urus=async p=>{await p.click('.role[data-role=urus]');await p.locator('form:visible button').last().click();await p.waitForTimeout(200)};
  const admin=async p=>{await p.click('#toAdmin');await p.locator('form:visible button').last().click();await p.waitForTimeout(200)};
  await Promise.all([
    (async()=>{const p=await buka();await urus(p);await p.click('nav button[data-tab=peserta]');await p.waitForTimeout(300);await gambar(p,'r-peserta');
      const t=await p.locator('#plist').innerText(),k=[...t.matchAll(/[1-5] (Amanah|Bestari|Cemerlang)/g)].map(x=>x[0]);ok(new Set(k).size===15,'15 kelas: '+[...new Set(k)].join(', '));
      ok(await muat(p),'tab Peserta muat pada telefon');
      await p.locator('#gSeg button[data-g=rumah]').click();const u=await p.locator('#plist').innerText();ok(R.every(r=>u.includes(r))&&!/Merah|Biru|Hijau|Kuning/.test(u),'5 rumah dalam Peserta');await gambar(p,'r-peserta-rumah');
      await p.click('nav button[data-tab=utama]');ok(R.every(r=>true)&&await p.locator('#uHouse .hm').count()===5,'5 rumah di Utama');await gambar(p,'r-utama');
      await p.click('nav button[data-tab=keputusan]');await p.waitForTimeout(200);await gambar(p,'r-ranking');ok(await muat(p),'Live ranking muat pada telefon')})(),
    (async()=>{const p=await buka();await admin(p);await p.click('#aSeg [data-a=data]');await p.click('#aSeg [data-a=akses]');await p.locator('#rmkSum').click();
      ok(/\/5 rumah/.test(await p.locator('#rmkSum').innerText())&&await p.locator('#rmkIn input').count()===5,'5 ID pengurus rumah');await gambar(p,'r-akses');
      await p.click('#aSeg [data-a=murid]');const n=+(await p.locator('#pSum').textContent()).match(/\d+/)[0];ok(n>=450&&n<=525,'jumlah murid contoh '+n);
      await p.click('#aSeg [data-a=cetak]');await p.click('#ckF button');const t=await p.locator('#printArea').textContent();ok(R.every(r=>t.includes(r)),'5 rumah dalam cetakan rekod')})(),
    (async()=>{const p=await buka();await p.click('.role[data-role=rumah]');const o=await p.locator('#rmR option').allTextContents();ok(o.join()===R.join(),'pengurus boleh pilih 5 rumah');
      await p.selectOption('#rmR','Syahbandar');await p.fill('#rmPw','123456');await p.fill('#rmNm','Cg. Demo');await p.locator('form:visible button').last().click();await p.waitForTimeout(300);await gambar(p,'r-pengurus');
      await p.click('#rPrintAll');await p.waitForTimeout(600);await gambar(p,'r-bib');ok(/RUMAH SYAHBANDAR/.test(await p.locator('#printArea .bib').first().textContent()),'bib rumah Syahbandar');
      await p.pdf({path:path.join(TMP,'bib.pdf'),preferCSSPageSize:true,printBackground:true})})(),
    (async()=>{const p=await buka({'mdr-smkrp-peserta4':[{id:'L1-001',nama:'Murid Uji',kelas:'1 Amanah',rumah:'Merah',kat:'L1'}],'mdr-smkrp-v4':{starts:{L1:Date.now()-60000},fin:{'L1-001':Date.now()},log:['L1-001'],by:{},sb:{},dq:{},adj:[{r:'Biru',m:3,w:'uji',t:1}]}});
      const d=await p.evaluate(()=>[localStorage.getItem('mdr-smkrp-peserta5'),localStorage.getItem('mdr-smkrp-v5'),localStorage.getItem('mdr-smkrp-v4')]);
      ok(/Temenggung/.test(d[0])&&/Bendahara/.test(d[1])&&/L1-001/.test(d[1])&&!!d[2],'senarai sendiri dari versi lama dipindah ke nama rumah baharu')})(),
    (async()=>{const n=Date.now(),p=await buka({'mdr-smkrp-pubr':true,'mdr-smkrp-5rumah':1,'mdr-smkrp-v5':{starts:{L1:n-900000},fin:{'L1-001':n-100000,'L1-002':n-90000},log:['L1-002','L1-001'],by:{},sb:{},dq:{},adj:[]}});
      await p.click('.role[data-role=pelawat]');await p.waitForTimeout(200);const lihat=()=>p.locator('main').innerText();
      const a=await lihat();await gambar(p,'pelawat-utama');await p.click('nav button[data-tab=keputusan]');await p.waitForTimeout(200);const b=await lihat();await gambar(p,'pelawat-ranking');
      ok(!/\bmata\b|Kedudukan rumah/i.test(a+b),'pelawat tidak nampak mata atau kedudukan rumah, walaupun tetapan lama didedahkan');ok(/Lelaki Tingkatan 1/.test(b),'pelawat masih nampak keputusan individu');
      await p.locator('#rOut').getByText(/Lelaki Tingkatan 1/).first().click();await p.waitForTimeout(200);await gambar(p,'pelawat-indiv');ok(!/\d+ mata\b/i.test(await p.locator('body').innerText()),'tiada mata dalam butiran individu pelawat')})(),
    (async()=>{const p=await buka({'mdr-smkrp-v4':{starts:{L1:1},fin:{'L1-001':2},log:['L1-001'],by:{},sb:{},dq:{},adj:[]}});
      ok(await p.evaluate(()=>!localStorage.getItem('mdr-smkrp-v5')&&!!localStorage.getItem('mdr-smkrp-v4')),'rekod ujian lama tidak bercampur dengan murid contoh baharu')})()]);
  ok(!er.length,'tiada ralat skrip '+er.join('; '));await br.close();
})().catch(e=>{console.error('GAGAL',e.message);process.exit(1)});
