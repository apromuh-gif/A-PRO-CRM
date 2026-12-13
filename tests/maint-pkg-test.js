// Bakım paketi (mtPkg) ve arıza çağrısında sözleşme/paket tespiti. Çalıştır: node tests/maint-pkg-test.js
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const main=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).sort((a,b)=>b.length-a.length)[0];
new vm.Script(main);   // ana betik söz dizimi
const fn=name=>{ const i=main.indexOf('function '+name+'('); assert(i>=0,name); const j=main.indexOf('\n}\n',i); const line=main.slice(i,main.indexOf('\n',i)); return /}\s*$/.test(line) ? line : main.slice(i,j+2); };
const ctx={ state:{}, today:()=>'2026-12-13', _isSaneISODate:d=>/^\d{4}-\d{2}-\d{2}$/.test(d),
  _addMonth:(d,n)=>{ const x=new Date(d+'T00:00:00Z'); x.setUTCMonth(x.getUTCMonth()+n); return x.toISOString().slice(0,10); } };
vm.createContext(ctx);
vm.runInContext(main.match(/const MT_PKG_OPTS = \[.*\];/)[0].replace('const','var')+'\n'+['maintPkgFromQuote','maintPkg','maintPkgOpts','brkContract'].map(fn).join('\n'), ctx);
const base={ id:'m1', customerId:'c', mtEndDate:'2027-09-30', createdAt:'2026-10-01' };
const run=(m,proposals=[],services=[])=>{ ctx.state={ maintenances:[].concat(m), proposals, services }; return ctx.brkContract('c','2026-12-13'); };
const quote=(opp,pkg)=>({ opportunityId:opp, mtPricing:{ l1:{ pkg } } });

assert.strictEqual(run(base).pkg,'', 'elle açılan, paketsiz');
assert.strictEqual(run({...base,mtPkg:'KAPSAMLI'}).pkg,'KAPSAMLI', 'elle seçilen paket tanınır');
assert.strictEqual(run({...base,opportunityId:'o1'},[quote('o1','KAPSAMLI')]).pkg,'KAPSAMLI', 'tekliften');
assert.strictEqual(run({...base,opportunityId:'o1',mtPkg:'TEMEL'},[quote('o1','KAPSAMLI')]).pkg,'TEMEL', 'elle seçim tekliften önce gelir');
assert.strictEqual(run([base,{...base,id:'m2',mtPkg:'KAPSAMLI'}]).m.id,'m2', 'Kapsamlı sözleşme öncelikli');
const call={ id:'s', customerId:'c', createdAt:'2026-12-01', breakdown:{ on:true, included:true } };
assert.strictEqual(run({...base,mtPkg:'KAPSAMLI'},[],[call]).used,1, 'kullanılan dahil çağrı sayılır');
ctx.state={ proposals:[] };
assert.strictEqual(ctx.maintPkgOpts(base)[0].l,'-- Belirtilmemiş --');
ctx.state={ proposals:[quote('o1','STANDART')] };
assert.strictEqual(ctx.maintPkgOpts({...base,opportunityId:'o1'})[0].l,'Tekliften: Standart paket');
// Arıza çağrısında kişi sayısı
ctx.mtNum=v=>{ const t=String(v==null?'':v).trim().replace(',','.'); return t===''?null:Number(t); };
vm.runInContext(['brkFree','brkMissing','brkPayload'].map(fn).join('\n'), ctx);
const brk=o=>({ customerId:'c', breakdown:{ on:true, il:'Ankara', days:'1', extraKm:'', included:true, ...o } });
assert.strictEqual(ctx.brkFree(brk({})), true);
assert.strictEqual(ctx.brkFree(brk({days:'3'})), true, 'dahil hak gün sayısından bağımsız');
assert.deepStrictEqual([...ctx.brkMissing(brk({days:'0'}))], ['İş günü (1-30 tam sayı)']);
assert.deepStrictEqual([...ctx.brkMissing(brk({il:''}))], ['Arıza ili']);
assert.deepStrictEqual(Object.keys(ctx.brkPayload(brk({persons:'4'}))).sort(), ['contracted','days','il','included','timing'], 'sabit tarife: kişi/ulaşım/km gönderilmez');
// Paket seçimi zorunlu
ctx.mtScopeLocs=()=>[{lid:'l1'}]; ctx.mtLocName=()=>'Adana';
vm.runInContext(fn('mtPricingMissing'), ctx);
assert.deepStrictEqual([...ctx.mtPricingMissing([], {l1:{persons:'2',workDays:'1',pkg:''}})], ['Adana: bakım paketi seçilmedi']);
assert.deepStrictEqual([...ctx.mtPricingMissing([], {l1:{persons:'2',workDays:'1',pkg:'TEMEL'}})], []);
// Tek ziyaret süresi → yıllık toplam
vm.runInContext(main.match(/const MT_VISITS = \{.*\};/)[0].replace('const','var')+'\n'+fn('mtNum')+'\n'+fn('mtDurationText'), ctx);
assert.strictEqual(ctx.mtDurationText([{freq:'3aylik'},{freq:'3aylik'}],'10'), 'Bu girişle: yılda 4 ziyaret × 10 gün = 40 iş günü.');
assert.ok(ctx.mtDurationText([{freq:'3aylik'},{freq:'6aylik'}],'1,5').includes('× 1,5 gün = 6 iş günü. Ziyaretlerin'));
assert.strictEqual(ctx.mtDurationText([{freq:'3aylik'}],''), '');
console.log('✅ bakım paketi testleri geçti');
