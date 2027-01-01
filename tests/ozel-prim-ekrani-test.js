// Prim kutusu: tutar girilmez; tek ayar "Bu kişi prim almaz".
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const fn=ad=>{ const i=html.indexOf('function '+ad+'('); assert(i>=0,'işlev yok: '+ad); return html.slice(i, html.indexOf('\n}\n',i)+3); };
const c={}; vm.createContext(c); vm.runInContext(fn('primAlmazUygula'),c);
const J=x=>JSON.parse(JSON.stringify(x));
assert.deepStrictEqual(J(c.primAlmazUygula({2026:500},2027,true)),{pby:{2026:500,2027:0},yeni:true});
assert.deepStrictEqual(J(c.primAlmazUygula({2027:0},2027,true)),{pby:{2027:0},yeni:false},'zaten işaretli: onay istenmez');
assert.deepStrictEqual(J(c.primAlmazUygula({2026:500,2027:3},2027,false)),{pby:{2026:500},yeni:false},'işaretsiz: otomatiğe döner, eski yıllar kalır');
assert.deepStrictEqual(J(c.primAlmazUygula(undefined,2027,false)),{pby:{},yeni:false});
const m=fn('buildAdminModal');
assert(/primAlmazKutusu\(eu/.test(m) && /primAlmazUygula\(/.test(m),'panel ve kaydetme');
assert(/confirm\([\s\S]{0,120}?prim hesaplanmayacak/.test(m),'yeni işarette onay');
assert(!/type:?\s*'number'|primKisiKutusu/.test(fn('primAlmazKutusu')),'tutar girişi yok');
assert(/editEmail/.test(m) && /type:'admin',item:\{editEmail:u\.email\}/.test(html),'prim kartından açma');
assert(/_mod\.kul\b/.test(m),'taslak pencere nesnesinde');
assert(/delete _mod\.item\.editEmail|_mod\.item\s*=\s*null/.test(m),'kısayol tüketilir');
assert(/pr\.year===activeFiscalYear\(\)/.test(html),'düğme yalnız girişin yazıldığı yılda');
console.log('✅ prim almaz kutusu testleri geçti');
