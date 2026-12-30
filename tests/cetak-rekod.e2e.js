// Uji bahagian Cetak admin: L1 ditutup, P1 masih berjalan, ada DQ dan pelarasan mata. Data rekaan sahaja.
const fs=require('fs'),path=require('path');
const {execFileSync}=require('child_process'),{chromium}=require('playwright');
const TMP=path.join(__dirname,'tmp');fs.mkdirSync(TMP,{recursive:true});
const ok=(c,m)=>{console.log((c?'LULUS ':'GAGAL ')+m);if(!c)process.exitCode=1};
(async()=>{
  const br=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox']});
  const c=await br.newContext({viewport:{width:375,height:812},hasTouch:true}),p=await c.newPage(),er=[];p.on('pageerror',e=>er.push(e.message));
  await p.route(/^https:/,r=>r.abort());
  await p.addInitScript(()=>{window.print=()=>{window.__cetak=(window.__cetak||0)+1;window.__tajuk=document.title};
    const n=Date.now(),L=n-40*60000,P=n-20*60000,st={starts:{L1:L,P1:P},fin:{},log:[],by:{},sb:{},dq:{'L1-040':'Potong laluan <b>x</b>'},adj:[{r:'Temenggung',m:-5,w:'Penalti',t:n}]};
    for(let i=1;i<=30;i++){const id='L1-'+String(i).padStart(3,'0');st.fin[id]=L+600000+i*5000;st.by[id]='Cg. Aminah';st.log.unshift(id)}
    for(let i=1;i<=20;i++){const id='P1-'+String(i).padStart(3,'0');st.fin[id]=P+700000+i*5000;st.by[id]='Cg. Lim'}
    localStorage.setItem('mdr-smkrp-v5',JSON.stringify(st))});
  await p.goto('file://'+path.join(__dirname,'..','index.html'));
  await p.click('#toAdmin');await p.locator('form:visible button').last().click();await p.waitForTimeout(300);
  await p.click('#aSeg [data-a=cetak]');await p.screenshot({path:path.join(TMP,'cetak-borang.png')});
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('#aSeg button')].every(b=>b.scrollWidth<=b.clientWidth)),'enam tab admin muat pada skrin telefon');
  await p.check('#ck4');await p.click('#ckF button');await p.screenshot({path:path.join(TMP,'cetak-pratonton.png')});
  const t=await p.locator('#printArea').textContent(),kira=+(await p.locator('#ckN').innerText()).match(/\d+/)[0];
  const J=+t.match(/· (\d+) peserta · 30 tamat/)[1];ok(t.includes('Tamat (30)')&&t.includes(`DNF (${J-31})`)&&t.includes('DQ (1)'),`L1: 30 tamat, ${J-31} DNF, 1 DQ (jumlah ${J})`);
  ok(t.includes('Tamat (20)')&&t.includes('Kategori masih berjalan')&&/Belum muktamad.*P1/.test(t),'P1 yang masih berjalan ditanda belum muktamad');
  ok(t.includes('Penalti')&&t.includes('Disahkan oleh')&&t.includes('Log aktiviti'),'pelarasan, tandatangan dan log ada');
  ok(t.includes('Potong laluan <b>x</b>'),'teks sebab dipaparkan sebagai teks biasa (selamat)');
  await p.click('#pGo');ok(await p.evaluate(()=>window.__cetak===1&&window.__tajuk.startsWith('Rekod Merentas Desa')),'butang Cetak membuka cetakan');
  const f=path.join(TMP,'rekod.pdf');await p.pdf({path:f,preferCSSPageSize:true,printBackground:true});
  const m=+execFileSync('pdfinfo',[f]).toString().match(/Pages:\s+(\d+)/)[1];ok(Math.abs(m-kira)<=2,`anggaran ${kira} muka, sebenar ${m} muka`);
  await p.click('#pClose');await p.selectOption('#ckK','L1');for(const x of['#ck1','#ck3','#ck4'])await p.uncheck(x);await p.click('#ckF button');
  const u=await p.locator('#printArea').textContent();ok(u.includes('Tamat (30)')&&!u.includes('DNF (')&&!u.includes('Tamat (20)')&&!u.includes('Ringkasan rekod'),'pilihan satu kategori dan isi dipatuhi');
  await p.click('#pClose');await p.selectOption('#ckK','L5');await p.click('#ckF button');ok(await p.locator('#printArea').isHidden(),'tiada rekod: mesej, bukan muka kosong');
  ok(!er.length,'tiada ralat skrip '+er.join('; '));await br.close();
})().catch(e=>{console.error('GAGAL',e.message);process.exit(1)});
