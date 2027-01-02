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

// ── 2) Yazma boğazları ──
const SIL='SIL', yazilan=[];
const kopya=v=>v===undefined?v:JSON.parse(JSON.stringify(v));
Object.assign(ctx, { showToast:()=>{}, setState:p=>Object.assign(ctx.state,p),
  state:{ testMode:false, sandbox:false, currentUser:{displayName:'Erkan'}, opportunities:[] },
  firebase:{ firestore:{ FieldValue:{ delete:()=>SIL, arrayUnion:(...x)=>({union:x}) } } },
  db:{ collection:k=>({ doc:id=>({ set:async(d,o)=>yazilan.push({yol:'set',k,id,d,merge:!!(o&&o.merge)}), update:async d=>yazilan.push({yol:'update',k,id,d}) }) }) } });
vm.runInContext(line('_kopyalar')+line('kopyaAl')+fn('_stableJson')+fn('kayitFarki')+fn('sorumluEkleri')+fn('saveDoc')+fn('_oppPatch'), ctx);
const kur=(cur, base)=>{ yazilan.length=0; ctx.window._kayitKopya={}; ctx.state.opportunities=cur?[cur]:[]; if(base) ctx.kopyaAl('opportunities', base); };
const ozet=e=>plain(e).map(x=>[x.rol,x.kimden,x.kime]);

(async()=>{
  // güncelleme A→B
  const o={id:'o1', title:'P', assignedTo:'A'};
  kur(kopya(o), o); let data={...o, assignedTo:'B'};
  await ctx.saveDoc('opportunities','o1',data);
  assert.deepStrictEqual(ozet(yazilan[0].d.sorumluGecmisi.union), [['satis','A','B']]);
  assert.deepStrictEqual(ozet(data.sorumluGecmisi), [['satis','A','B']], 'çağıranın nesnesi girdiyi taşır');

  // eski ekran: tarihçe başka ekranda eklendi, bu form taşımıyor
  const gec=[g('X','A','2027-01-05'), g('A','B','2027-01-06')];
  const sunucu={id:'o1', title:'P', assignedTo:'A', sorumluGecmisi:gec};
  kur(kopya(sunucu), sunucu); data={id:'o1', title:'Yeni', assignedTo:'A'};
  await ctx.saveDoc('opportunities','o1',data);
  assert.deepStrictEqual(Object.keys(yazilan[0].d), ['title'], 'tarihçe ne yazılır ne silinir');
  assert.strictEqual(data.sorumluGecmisi.length, 2);

  // eski ekran: temsilci başka yerde B oldu, formda A duruyor ve dokunulmadı
  kur({id:'o1', title:'P', assignedTo:'A'}, {id:'o1', title:'P', assignedTo:'A'});
  await ctx.saveDoc('opportunities','o1',{id:'o1', title:'Q', assignedTo:'A'});
  assert.strictEqual(yazilan[0].d.sorumluGecmisi, undefined, 'sahte devir yok');

  // yeni kayıt
  kur(null,null); await ctx.saveDoc('opportunities','o2',{id:'o2', assignedTo:'A', execSiteLead:'S'});
  assert.strictEqual(yazilan[0].d.sorumluGecmisi, undefined);

  // kopyası olmayan ama ekranda bulunan kayıt: tam yazımda eski girdiler korunur
  kur(kopya(sunucu), null); await ctx.saveDoc('opportunities','o1',{id:'o1', assignedTo:'C'});
  assert.strictEqual(yazilan[0].d.sorumluGecmisi.length, 3);

  // _oppPatch
  kur({id:'o1', execSiteLead:'S'}, null);
  await ctx._oppPatch(ctx.state.opportunities[0], {execSiteLead:'M'});
  assert.deepStrictEqual(ozet(yazilan[0].d.sorumluGecmisi.union), [['saha','S','M']]);
  assert.deepStrictEqual(ozet(ctx.state.opportunities[0].sorumluGecmisi), [['saha','S','M']]);

  // deneme modu: girdi yok
  kur({id:'o1', assignedTo:'A'}, {id:'o1', assignedTo:'A'}); ctx.state.testMode=true;
  await ctx.saveDoc('opportunities','o1',{id:'o1', assignedTo:'B'});
  assert.strictEqual(yazilan[0].d.sorumluGecmisi, undefined); ctx.state.testMode=false;

  // Kaynak denetimi: izlenen kayıtları merge olmadan tümden yazan tek yer saveDoc
  const tam=html.split('\n').filter(l=>/collection\('(opportunities|services|maintenances)'\)\.doc\(.*\)\.set\(/.test(l) && !/merge\s*:\s*true/.test(l));
  assert.deepStrictEqual(tam, [], 'merge\'siz tam yazım: '+tam.join('|'));

  console.log('sorumlu-gecmisi: OK');
})().catch(e=>{ console.error(e); process.exit(1); });
