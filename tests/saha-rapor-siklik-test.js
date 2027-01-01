// Saha raporu puanı hatırlatma kuralıyla aynı sıklığı bekler: 2027+ 3 iş gününde bir. node tests/saha-rapor-siklik-test.js
const fs=require('fs'), assert=require('assert'), path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
assert(/const PROJ_RAPOR_ARALIK = 3;/.test(html));
const i=html.indexOf("case 'saha_rapor': {"), blok=html.slice(i, html.indexOf("case 'proje_butce': {", i));
const govde=blok.slice(blok.indexOf('{')+1, blok.lastIndexOf('}'));
const calis=(yil, gun)=>new Function('state','siteOwnedProjects','_sahaProjesi','_periodYear','_pEndISO','_QW','projSiteWorkdays','PRIM_ODEME_ILK_YIL','PUAN_DUZELTME_YIL','PROJ_RAPOR_ARALIK','FR_DEFAULT_FREQ','name','period', govde)(
  {fieldReports:Array.from({length:gun},(_,k)=>({projectId:'p',status:'tamam',reportDate:yil+'-01-'+String(k+4).padStart(2,'0')}))},
  ()=>[{id:'p'}], ()=>true, ()=>yil, ()=>yil+'-03-31', null, ()=>60, 2027, 2027, 3, 1, 'A', yil+'-03');
assert.strictEqual(calis(2027,20), 1, '60 iş gününde 20 rapor tam puan');
assert.strictEqual(calis(2027,10), 0.5);
assert.strictEqual(calis(2026,20), 20/60, '2026 günlük kuralda kalır');
console.log('✅ saha raporu sıklığı testleri geçti');
