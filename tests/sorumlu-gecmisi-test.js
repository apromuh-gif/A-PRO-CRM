// Sorumlu geçmişi (1. aşama): fark, "şu tarihte kim sorumluydu", yazma boğazları, kayıtsız değişiklik, ekran satırları.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const fn=name=>{ const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,name); return html.slice(i, html.indexOf('\n}\n',i)+3); };
const line=name=>{ const i=html.indexOf('function '+name+'('); assert(i>=0,name); return html.slice(i, html.indexOf('\n',i)+1); };
const sabit=name=>{ const i=html.indexOf('const '+name+' ='); assert(i>=0,name); return html.slice(i, html.indexOf('\n};\n',i)+4).replace('const ','var '); };
const plain=v=>JSON.parse(JSON.stringify(v));
const ctx={ console, window:{}, Date };
vm.createContext(ctx);
vm.runInContext(sabit('SORUMLU_ALANLARI')+fn('sorumluDegeri')+fn('sorumluFarki')+fn('sorumlu')+line('_sorumluGun'), ctx);

// ── 1) Çekirdek ──
const f=(p,n,k='opportunities')=>plain(ctx.sorumluFarki(k,p,n,'Erkan','2027-02-15T09:00:00.000Z'));
assert.deepStrictEqual(f({assignedTo:'A'},{assignedTo:'B'}), [{rol:'satis',kimden:'A',kime:'B',zaman:'2027-02-15T09:00:00.000Z',yapan:'Erkan'}]);
assert.deepStrictEqual(f({assignedTo:'A'},{title:'x'}), []);
assert.deepStrictEqual(f(null,{assignedTo:'A'}), []);
assert.deepStrictEqual(f({planOwners:{proje:'A',depo:'D'}},{planOwners:{proje:'B'}}).map(e=>e.rol), ['proje']);
assert.deepStrictEqual(f({serviceContact:'A'},{serviceContact:''},'services').map(e=>[e.rol,e.kime]), [['servis','']]);
assert.deepStrictEqual(f({assignedTo:'A'},{assignedTo:'B'},'proposals'), []);
assert.deepStrictEqual(f({title:'x'},{assignedTo:''}), [], 'boştan boşa değişiklik değildir');

const g=(kimden,kime,gun)=>({rol:'saha',kimden,kime,zaman:gun+'T09:00:00.000Z',yapan:'E'});
const r={execSiteLead:'C', assignedTo:'S', sorumluGecmisi:[g('A','B','2027-02-15'), g('B','C','2027-05-01')]};
const s=(t,kayit=r)=>ctx.sorumlu('opportunities',kayit,'saha',t);
assert.strictEqual(s('2027-02-14'),'A'); assert.strictEqual(s('2027-02-15'),'B','devir günü yeni kişinin');
assert.strictEqual(s('2027-06-01'),'C'); assert.strictEqual(s(),'C');
assert.strictEqual(s('2027-01-01',{assignedTo:'S'}),'S','geçmiş yok: execSiteLead||assignedTo');
assert.strictEqual(s('2027-01-01',{execSiteLead:'M', sorumluGecmisi:[g('','M','2027-02-01')]}),'M','ilk atama devir değildir');
assert.strictEqual(s('2027-03-01',{execSiteLead:'A', sorumluGecmisi:[g('A','B','2027-03-01'), g('B','A','2027-03-01')]}),'A','aynı gün A→B→A');
assert.strictEqual(ctx.sorumlu('services',{preparedBy:'P'},'servis','2027-01-01'),'P');

console.log('sorumlu-gecmisi: OK');
