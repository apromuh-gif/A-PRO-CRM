// Yıl kapanışı: parçalama, geçerli kapanış seçimi, kapatılacak yıl, Firestore kuralı ve yazma engeli bağlantıları.
const fs=require('fs'), vm=require('vm');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const rules=fs.readFileSync(__dirname+'/../firestore.rules','utf8');
const fn=n=>{ const m=html.match(new RegExp('^(async )?function '+n+'\\(','m')); if(!m) throw new Error('yok: '+n);
  const rest=html.slice(m.index); const one=rest.slice(0,rest.indexOf('\n'));
  return /\}\s*(\/\/.*)?$/.test(one) ? one : rest.slice(0,rest.indexOf('\n}')+2); };
let pass=0, fail=0;
const eq=(ad,b,v)=>{ if(JSON.stringify(b)===JSON.stringify(v)) pass++; else { fail++; console.log('✗',ad,'beklenen',JSON.stringify(b),'bulunan',JSON.stringify(v)); } };
let bugun='2026-12-26', yil=2026;
const ctx={ state:{}, today:()=>bugun, recordYear:()=>yil, YC_MIN_YEAR:2026 }; vm.createContext(ctx);
vm.runInContext(['yearCloseOf','yearCloseTarget','yearCloseOpen','_ycBatches'].map(fn).join('\n'), ctx);
ctx.state.yearCloses=[{id:'a',year:2026,complete:true,closedTs:'2026-12-31T10'},{id:'b',year:2026,complete:true,closedTs:'2027-01-02T10'},{id:'c',year:2026,complete:false,closedTs:'2027-03-01T10'}];
eq('en yeni TAMAMLANMIŞ kapanış geçerli', 'b', ctx.yearCloseOf(2026).id);
ctx.state.yearCloses=[];
eq('Aralık 2026: hedef 2026, henüz açık değil', [2026,false], [ctx.yearCloseTarget(), ctx.yearCloseOpen(2026)]);
bugun='2026-12-31'; eq('31 Aralık açılır', true, ctx.yearCloseOpen(2026));
bugun='2027-01-04'; yil=2027;
eq('Ocakta unutulan 2026 hedeflenir', 2026, ctx.yearCloseTarget());
ctx.state.yearCloses=[{year:2026,complete:true,closedTs:'x'}];
eq('2026 kapalıysa hedef 2027', 2027, ctx.yearCloseTarget());
const big=Array.from({length:700},(_,i)=>({data:{i}}));
eq('300lük partiler', [300,300,100], ctx._ycBatches(big).map(p=>p.length));
eq('büyük kayıtlar boyuta göre bölünür', [2,2,1], ctx._ycBatches(Array.from({length:5},()=>({data:{img:'x'.repeat(1400000)}}))).map(p=>p.length));
// Kural
const blok=rules.slice(rules.indexOf('match /yearCloses/{closeId}'), rules.indexOf('// Tanımsız yol'));
eq('kopya kayıtları güncellenemez/silinemez', 1, (blok.match(/allow update, delete: if false;/g)||[]).length);
eq('bildirim silinemez', true, /allow delete: if false;/.test(blok));
eq('bildirimde yalnız yönetici ve yalnız kullanıcı listesi (özel alan ayıklama)', 1, (blok.match(/allow update: if isAdmin\(\)\s*&& request\.resource\.data\.diff\(resource\.data\)\.affectedKeys\(\)\.hasOnly\(\['users'\]\);/g)||[]).length);
eq('yazma yalnız yönetici', 2, (blok.match(/allow create: if isAdmin\(\)/g)||[]).length);
eq('tamamlanmış kopyaya ekleme yok', true, /!exists\(.*yearCloses\/\$\(closeId\)\)/.test(blok));
eq('allow write yok', false, /allow write|allow read, write/.test(blok));
// Kopyalanan her koleksiyon zaten herkese okunur (kopya yetkiyi genişletmez)
const kopya=eval(html.match(/^const YC_COPY=(\[.*\]);/m)[1]);
eq('değerlendirme/rapor/ayar kopyalanmaz', [], kopya.filter(c=>['evaluations','prim','reports','settings','users'].includes(c)));
eq('kopyalananların okuma kuralı herkese açık', [], kopya.filter(c=>{ const i=rules.indexOf('match /'+c+'/{id}'); return !/allow (read|read, write|read, create|read, create, update): if (?:signedIn|isMember)\(\)/.test(rules.slice(i,i+400)); }));
// Yazma engeli merkezi
eq('yazma engeli set/update/delete/add/commit/transaction', true, ["['set','update','delete']","['add']","['commit']","['runTransaction']"].every(x=>html.includes(x)));
eq('kopya prim yazımından ÖNCE', true, fn('closeYear').indexOf('writeYearClose')<fn('closeYear').indexOf('saveYearEndPrim'));
console.log((fail?'✗ ':'✓ ')+pass+' geçti, '+fail+' kaldı'); process.exit(fail?1:0);
