// Firestore kuralı: sorumlu geçmişi yalnız sonuna eklenir; dolu bir sorumlu alanı girdisiz değiştirilemez.
// Kural metni firestore.rules'tan okunup JS'de çalıştırılır (emülatör yerine geçmez).
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const rules=fs.readFileSync(__dirname+'/../firestore.rules','utf8');
const i=rules.indexOf('    function sorumluListeOk('), j=rules.indexOf('    // /sorumlu');
assert(i>0 && j>i, 'kural bölümü bulunamadı');
const src=rules.slice(i,j).replace(/\/\/[^\n]*/g,'').replace(/(\w)\[0:o\.size\(\)\] == o/, 'esit($1.slice(0,o.size()), o)');
const R={}; vm.createContext(R);
vm.runInContext(`var resource, request; Array.prototype.size=function(){ return this.length; };
function esit(a,b){ return JSON.stringify(a)===JSON.stringify(b); }
function D(x){ const o=JSON.parse(JSON.stringify(x)); Object.defineProperty(o,'get',{value:(k,d)=>{ let v=o; for(const p of [].concat(k)){ if(!v || !(p in v)) return d; v=v[p]; } return v; }}); return o; }
${src}
function opp(a,b){ resource={data:D(a)}; request={resource:{data:D(b)}}; return oppSorumluOk(); }
function svc(a,b){ resource={data:D(a)}; request={resource:{data:D(b)}}; return svcSorumluOk(); }`, R);
const e=(n)=>({rol:'satis',kimden:'A',kime:'B',zaman:n});
const o={assignedTo:'A', execSiteLead:'S', planOwners:{proje:'P'}, sorumluGecmisi:[e('1')]};
const u=(ek)=>Object.assign({}, o, ek);
const kabul=(a,b,ad,f='opp')=>assert.strictEqual(R[f](a,b), true, ad), red=(a,b,ad,f='opp')=>assert.strictEqual(R[f](a,b), false, ad);
kabul(o, u({title:'x'}), 'ilgisiz alan');
kabul(o, u({assignedTo:'B', sorumluGecmisi:[e('1'),e('2')]}), 'girdiyle temsilci değişimi');
kabul(o, u({execSiteLead:'M', sorumluGecmisi:[e('1'),e('2')]}), 'girdiyle saha');
kabul(o, u({planOwners:{proje:'P', depo:''}}), 'boş rol anahtarı');
kabul(o, u({planOwners:{proje:'P', depo:'D'}}), 'boş rolü girdisiz doldurma');
kabul({assignedTo:''}, {assignedTo:'A'}, 'boş temsilci doldurulur (teklif eşitlemesi)');
kabul({}, {assignedTo:'A', title:'y'}, 'geçmişi olmayan kayıt');
kabul({assignedTo:null}, {assignedTo:'A'}, 'null alan');
red(o, u({assignedTo:'B'}), 'dolu temsilci girdisiz');
red(o, u({execSiteLead:'M'}), 'saha girdisiz');
red(o, u({planOwners:{proje:'Q'}}), 'plan rolü girdisiz');
red(o, u({sorumluGecmisi:[]}), 'girdi silme');
red(o, u({sorumluGecmisi:[e('0'),e('1')]}), 'araya girdi');
red(o, u({assignedTo:'B', sorumluGecmisi:[e('9'),e('2')]}), 'eski girdiyi değiştirme');
const s={assignedTo:'A', serviceContact:'T', sorumluGecmisi:[e('1')]};
kabul(s, Object.assign({}, s, {serviceContact:'U', sorumluGecmisi:[e('1'),e('2')]}), 'servis girdiyle','svc');
kabul(s, Object.assign({}, s, {execTargetDate:'2027-02-18', devirGecikme:[{}]}), 'arıza yeni hedef','svc');
red(s, Object.assign({}, s, {serviceContact:'U'}), 'servis ilgilisi girdisiz','svc');
// kazanılmış servis: kilit + sorumlu kuralı birlikte; devirde yazılan alanlar yönetici dışına da açık
const k0=rules.indexOf('    function svcWonLock()'), k1=rules.indexOf('\n    }\n', k0)+7;
vm.runInContext(rules.slice(k0,k1).replace(/\/\/[^\n]*/g,'').replace(/!\(o\.get\('status', ''\) in (\[[^\]]*\])\)/,"!($1.includes(o.get('status','')))").replace(/n\.get\('status', ''\) in (\[[^\]]*\])/,"$1.includes(n.get('status',''))"), R);
vm.runInContext("function svcUpd(a,b){ resource={data:D(a)}; request={resource:{data:D(b)}}; return svcWonLock() && svcSorumluOk(); }", R);
const won=Object.assign({}, s, {status:'Kazanıldı', amount:100, wonAt:'2027-01-01', fiscalYear:2027, execActive:true});
kabul(won, Object.assign({}, won, {execTargetDate:'2027-02-18', devirGecikme:[{}]}), 'kazanılmış serviste yeni hedef','svcUpd');
kabul(won, Object.assign({}, won, {serviceContact:'U', sorumluGecmisi:[e('1'),e('2')]}), 'kazanılmış serviste ilgili devri','svcUpd');
// update kurallarına bağlı mı: yönetici dışı yolda
const blok=ad=>{ const k=rules.indexOf('match /'+ad+'/{id} {'); return rules.slice(k, rules.indexOf('allow delete', k)); };
assert(/oppWonLock\(\) && oppSorumluOk\(\)/.test(blok('opportunities')));
assert(/isAdmin\(\) \|\| \(svcWonLock\(\) && svcSorumluOk\(\)\)/.test(blok('services')));
assert(/isAdmin\(\) \|\| \(maintLock\(\) && svcSorumluOk\(\)\)/.test(blok('maintenances')));
console.log('sorumlu-kural: OK');
