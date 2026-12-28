// Kişiye özel Tam Prim kutusu: yöneticiyi yönlendiren metin (tek tutar, ana departman), 0 uyarısı, deneme yılı.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const fn=ad=>{ const i=html.indexOf('function '+ad+'('); assert(i>=0,'işlev yok: '+ad); return html.slice(i, html.indexOf('\n}\n',i)+3); };
const c={PRIM_ODEME_ILK_YIL:2027, primDenemeYili:y=>y<2027, eur:v=>'€'+v, DEPT_LABEL:{proje:'Proje Grubu',satis:'Satış',satinalma:'Satın Alma'}}; vm.createContext(c);
vm.runInContext(fn('primKisiDurum'),c);
const d=(o)=>c.primKisiDurum(Object.assign({girilen:'',yil:2027,anaDept:'proje',ekDeptler:[],deptTutar:2000},o));
let s=d({ekDeptler:['satis','satinalma']});
assert.strictEqual(s.tur,'departman'); assert(/€2000/.test(s.baslik) && /Proje Grubu/.test(s.baslik), s.baslik);
assert(/TEK tutar/.test(s.tekTutar) && /Proje Grubu/.test(s.tekTutar) && /Satış, Satın Alma/.test(s.tekTutar), s.tekTutar);
assert(!/Proje Grubu.*ayrı tutar/.test(d({}).tekTutar) && !/Ek departman/.test(d({}).tekTutar));
assert(!/Ek departman/.test(d({ekDeptler:['proje']}).tekTutar),'ana departman ek sayılmaz');
s=d({girilen:'3000'}); assert.strictEqual(s.tur,'kisi'); assert(/€3000/.test(s.baslik)); assert(!s.uyari);
s=d({girilen:'0'}); assert.strictEqual(s.tur,'sifir'); assert(/prim hesaplanmaz/.test(s.uyari) && /boş/.test(s.uyari));
assert.strictEqual(d({girilen:'-5'}).tur,'hatali'); assert.strictEqual(d({girilen:'abc'}).tur,'hatali');
assert(/deneme yılı/.test(d({yil:2026}).yilNotu) && !d({yil:2027}).yilNotu);
assert.strictEqual(d({anaDept:''}).tur,'deptyok');
// ekran bağlantıları
assert(/primKisiKutusu\(eu/.test(fn('buildAdminModal')),'düzenleme paneli');
assert(/confirm\([^)]*0 €/.test(fn('buildAdminModal')),'0 kaydederken onay');
assert(/editEmail/.test(fn('buildAdminModal')),'karttan doğrudan açma');
assert(/type:'admin',item:\{editEmail:u\.email\}/.test(html),'prim kartında düğme');
console.log('✅ kişiye özel prim ekranı testleri geçti');
// Yeniden çizimde taslak korunur: düzenlenen kullanıcı pencere nesnesinde tutulur, kısayol bir kez tüketilir.
const m=fn('buildAdminModal');
assert(/_mod\.kul\b/.test(m),'taslak pencere nesnesinde');
assert(/delete _mod\.item\.editEmail|_mod\.item\s*=\s*null/.test(m),'kısayol tüketilir');
assert(/pr\.year===activeFiscalYear\(\)/.test(html),'düğme yalnız girişin yazıldığı yılda');
console.log('✅ taslak koruma denetimleri geçti');
