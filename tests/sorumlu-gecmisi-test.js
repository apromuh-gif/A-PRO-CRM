// Sorumlu geçmişi (1. aşama): fark, "şu tarihte kim sorumluydu", yazma boğazları, kayıtsız değişiklik, ekran satırları.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const fn=name=>{ const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,name); return html.slice(i, html.indexOf('\n}\n',i)+3); };
const line=name=>{ const i=html.indexOf('function '+name+'('); assert(i>=0,name); return html.slice(i, html.indexOf('\n',i)+1); };
const sabit=name=>{ const i=html.indexOf('const '+name+' ='); assert(i>=0,name); return html.slice(i, html.indexOf('\n};\n',i)+4).replace('const ','var '); };
const plain=v=>JSON.parse(JSON.stringify(v));
const ctx={ console, window:{}, Date, devirUygula:async()=>{} };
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
  db:{ collection:k=>({ doc:id=>({ get:async()=>({ exists:false }), set:async(d,o)=>yazilan.push({yol:'set',k,id,d,merge:!!(o&&o.merge)}), update:async d=>yazilan.push({yol:'update',k,id,d}) }) }) } });
vm.runInContext(line('_kopyalar')+line('kopyaAl')+line('kopyaYamala')+fn('_stableJson')+fn('kayitFarki')+fn('sorumluEkleri')+fn('sorumluSunucu')+fn('saveDoc')+fn('_oppPatch'), ctx);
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

  // ── 3) Kayıtsız değişiklik (eski açık sekme) ──
  vm.runInContext(line('kopyaYamala')+fn('sorumluTutarsizlikleri')+fn('sorumluTutarsizlikSync'), ctx);
  const h1=[{rol:'satis',kimden:'A',kime:'B',zaman:'2027-02-01T09:00:00.000Z',yapan:'E'}];
  assert.deepStrictEqual(plain(ctx.sorumluTutarsizlikleri('opportunities',{assignedTo:'C', sorumluGecmisi:h1},'2027-03-01')),
    [{rol:'satis',kimden:'B',kime:'C',zaman:'2027-03-01T00:00:00.000Z',yapan:'kayıtsız değişiklik'}]);
  assert.deepStrictEqual(plain(ctx.sorumluTutarsizlikleri('opportunities',{assignedTo:'C'},'2027-03-01')), []);

  let sunucuKaydi, toast=0;
  ctx.today=()=>'2027-03-01'; ctx.showToast=()=>toast++; ctx._taskLiveRender=()=>{};
  ctx.db={ collection:k=>({ doc:id=>({ get:async()=>({exists:!!sunucuKaydi, data:()=>kopya(sunucuKaydi)}), set:async(d,o)=>yazilan.push({k,id,d,merge:!!(o&&o.merge)}) }) }) };
  const hazirla=(ekran, sunucu, ek)=>{ yazilan.length=0; ctx.window={}; sunucuKaydi=sunucu; Object.assign(ctx.state,{ opportunities:[ekran], services:[], maintenances:[], testMode:false, sandbox:false, currentUser:{displayName:'Erkan',isAdmin:true} }, ek||{}); };
  const bozuk={id:'o1', assignedTo:'C', sorumluGecmisi:h1};
  hazirla(kopya(bozuk), bozuk); await ctx.sorumluTutarsizlikSync();
  assert.deepStrictEqual(Object.keys(yazilan[0].d), ['sorumluGecmisi']); assert.strictEqual(yazilan[0].merge, true);
  assert.strictEqual(ctx.state.opportunities[0].sorumluGecmisi.length, 2); assert.strictEqual(toast, 1);
  hazirla(kopya(bozuk), {id:'o1', assignedTo:'C', sorumluGecmisi:h1.concat([{rol:'satis',kimden:'B',kime:'C',zaman:'2027-02-20T09:00:00.000Z',yapan:'E'}])});
  await ctx.sorumluTutarsizlikSync(); assert.strictEqual(yazilan.length, 0, 'yalnız ekran eskiyse yazılmaz (sunucudan doğrulanır)');
  for(const ek of [{currentUser:{displayName:'S',isAdmin:false}}, {testMode:true}, {sandbox:true}]){ hazirla(kopya(bozuk), bozuk, ek); await ctx.sorumluTutarsizlikSync(); assert.strictEqual(yazilan.length, 0, JSON.stringify(ek)); }
  hazirla(kopya(bozuk), bozuk); ctx.window._archiveLock=true; await ctx.sorumluTutarsizlikSync(); assert.strictEqual(yazilan.length, 0, 'arşiv kilidi');
  assert(/sorumluTutarsizlikSync\(\)/.test(fn('planSync')), 'planSync zincirinden çağrılır');

  // ── 4) Ekran satırları ve ad koruması ──
  vm.runInContext(sabit('SORUMLU_ROL_ADI')+fn('sorumluGecmisiSatirlari')+fn('userRenameBlock'), ctx);
  const kayit={sorumluGecmisi:[{rol:'saha',kimden:'Servet',kime:'Mehmet',zaman:'2027-02-15T09:00:00.000Z',yapan:'Erkan'},
    {rol:'satis',kimden:'',kime:'Ahsen',zaman:'2027-03-02T09:00:00.000Z',yapan:'kayıtsız değişiklik'}]};
  assert.deepStrictEqual(plain(ctx.sorumluGecmisiSatirlari(kayit)), [
    '02.03.2027 · Satış temsilcisi: — → Ahsen (kayıtsız değişiklik)',
    '15.02.2027 · Saha sorumlusu: Servet → Mehmet (Erkan)']);
  assert.deepStrictEqual(plain(ctx.sorumluGecmisiSatirlari({})), []);
  ctx.state={ services:[{assignedTo:'X', sorumluGecmisi:[{rol:'satis',kimden:'Eski',kime:'X',zaman:'2027-01-01T00:00:00.000Z'}]}] };
  assert(ctx.userRenameBlock('Eski','Yeni'), 'yalnız geçmişte geçen ad da engellenir');
  assert.strictEqual(ctx.userRenameBlock('Yok','Yeni'), '');
  for(const m of ['buildOppModal','buildServModal','buildMaintModal']) assert(/sorumluGecmisiBlok\(/.test(fn(m)), m);

  // ── 5) İnceleme bulguları ──
  let uzak; let cizim=0, setCagri=0;
  ctx.db={ collection:k=>({ doc:id=>({ get:async()=>({exists:!!uzak, data:()=>kopya(uzak)}), set:async(d,o)=>yazilan.push({yol:'set',k,id,d,merge:!!(o&&o.merge)}), update:async d=>yazilan.push({yol:'update',k,id,d}) }) }) };
  ctx._taskLiveRender=()=>cizim++;
  const hatalar=[]; const dene=async(ad,f)=>{ try{ Object.assign(ctx.state,{testMode:false,sandbox:false,modal:null,currentUser:{displayName:'Erkan',isAdmin:true}}); ctx.window={}; yazilan.length=0; uzak=undefined; await f(); }catch(e){ hatalar.push(ad+': '+e.message.split('\n').slice(0,6).join(' ')); } };

  await dene('C1 kopyasız eski ekran', async()=>{
    uzak={id:'o1', title:'P', assignedTo:'B', value:5, sorumluGecmisi:[g('A','B','2027-01-05')]};
    ctx.state.opportunities=[{id:'o1', title:'P', assignedTo:'A'}];
    await ctx.saveDoc('opportunities','o1',{id:'o1', title:'Q', assignedTo:'A'});
    assert.deepStrictEqual(plain(yazilan.map(y=>[y.yol,y.d])), [['update',{title:'Q'}]]);
  });
  await dene('C1 kopyasız, temsilci değiştirildi', async()=>{
    uzak={id:'o1', assignedTo:'B'}; ctx.state.opportunities=[{id:'o1', assignedTo:'A'}];
    await ctx.saveDoc('opportunities','o1',{id:'o1', assignedTo:'C'});
    assert.deepStrictEqual(ozet(yazilan[0].d.sorumluGecmisi.union), [['satis','B','C']]);
  });
  await dene('C1 yeni kayıt', async()=>{
    ctx.state.opportunities=[]; await ctx.saveDoc('opportunities','n1',{id:'n1', assignedTo:'A'});
    assert.strictEqual(yazilan[0].yol,'set'); assert.strictEqual(yazilan[0].d.sorumluGecmisi, undefined);
  });
  await dene('I1 formda olmayan sorumlu alanı silinmez', async()=>{
    const s={id:'o1', title:'P', execSiteLead:'M'}; ctx.state.opportunities=[kopya(s)]; ctx.kopyaAl('opportunities', s);
    await ctx.saveDoc('opportunities','o1',{id:'o1', title:'Q'});
    assert.deepStrictEqual(plain(yazilan[0].d), {title:'Q'});
  });
  await dene('I2 _oppPatch kopyayı günceller', async()=>{
    const s={id:'o1', execSiteLead:'S', planOwners:{proje:'P1', depo:'D'}}; ctx.state.opportunities=[kopya(s)]; ctx.kopyaAl('opportunities', s);
    await ctx._oppPatch(ctx.state.opportunities[0], {execSiteLead:'M', planOwners:{depo:'E'}});
    const k=ctx.window._kayitKopya.opportunities.o1;
    assert.strictEqual(k.execSiteLead,'M'); assert.deepStrictEqual(plain(k.planOwners), {proje:'P1',depo:'E'});
    assert.deepStrictEqual(plain(ctx.state.opportunities[0].planOwners), {proje:'P1',depo:'E'});
    assert.strictEqual(k.sorumluGecmisi.length, 2);
  });
  await dene('I3 projSetOwners yalnız değişeni yazar', async()=>{
    vm.runInContext(fn('projSetOwners'), ctx);
    let yama; const asilPatch=ctx._oppPatch; ctx._oppPatch=async(o,p)=>{ yama=p; };
    Object.assign(ctx,{ normTask:x=>x, taskIsClosed:()=>false, stamp:()=>({}) }); ctx.state.tasks=[];
    ctx.state.opportunities=[{id:'o1', execSiteLead:'S', planOwners:{depo:'D', proje:'P'}}];
    try{
      await ctx.projSetOwners('o1',{saha:'S', owners:{depo:'E', proje:'P'}, acilis:{saha:'S', owners:{depo:'D', proje:'P'}}});
      assert(!('execSiteLead' in yama), 'dokunulmayan saha yazılmaz'); assert.deepStrictEqual(plain(yama.planOwners), {depo:'E'});
      await ctx.projSetOwners('o1',{saha:'Yeni', owners:{idari:'I'}, acilis:{saha:'', owners:{idari:''}}});
      assert.strictEqual(yama.execSiteLead,'Yeni'); assert.deepStrictEqual(plain(yama.planOwners), {idari:'I'});
    } finally { ctx._oppPatch=asilPatch; }
  });
  await dene('I4 açık formda dokunulmayan alan güncel değeri alır', async()=>{
    vm.runInContext(fn('sorumluTazele'), ctx);
    ctx.state.maintenances=[{id:'m1', serviceContact:'B', assignedTo:'X'}];
    const acilis={id:'m1', serviceContact:'A', assignedTo:'X'};
    assert.strictEqual(ctx.sorumluTazele('maintenances',{id:'m1', serviceContact:'A', assignedTo:'X'}, acilis).serviceContact, 'B');
    assert.strictEqual(ctx.sorumluTazele('maintenances',{id:'m1', serviceContact:'C', assignedTo:'X'}, acilis).serviceContact, 'C');
    assert.strictEqual(ctx.sorumluTazele('maintenances',{serviceContact:'A'}, null).serviceContact, 'A');
    ctx.state.opportunities=[{id:'o1', planOwners:{depo:'Z'}}];
    assert.strictEqual(ctx.sorumluTazele('opportunities',{id:'o1', planOwners:{depo:'D'}}, {id:'o1', planOwners:{depo:'D'}}).planOwners.depo, 'Z');
    assert.strictEqual((html.match(/save(Opp|Serv|Maint)\(sorumluTazele\(/g)||[]).length, 4, 'dört kaydet çağrısı');
  });
  await dene('I5 açık pencere yeniden çizilmez', async()=>{
    const bozuk={id:'o1', assignedTo:'C', sorumluGecmisi:[g('A','B','2027-01-05')].map(e=>({...e,rol:'satis'}))};
    const asilSet=ctx.setState; ctx.setState=()=>setCagri++; setCagri=0;
    try{
      uzak=bozuk; Object.assign(ctx.state,{opportunities:[kopya(bozuk)], services:[], maintenances:[], modal:{type:'opp'}}); cizim=0;
      await ctx.sorumluTutarsizlikSync();
      assert.strictEqual(setCagri+cizim, 0); assert.strictEqual(ctx.state.opportunities[0].sorumluGecmisi.length, 2);
      ctx.state.modal=null; ctx.state.opportunities=[kopya(bozuk)]; await ctx.sorumluTutarsizlikSync();
      assert.strictEqual(cizim, 1);
    } finally { ctx.setState=asilSet; }
  });
  await dene('C1b okuma hatasında tüm belge yazılmaz', async()=>{
    const asilDb=ctx.db; ctx.db={ collection:k=>({ doc:id=>({ get:async()=>{ throw new Error('offline'); }, set:async d=>yazilan.push({yol:'set',d}), update:async d=>yazilan.push({yol:'update',d}) }) }) };
    try{ ctx.state.opportunities=[{id:'o1', title:'P', assignedTo:'A'}];
      await ctx.saveDoc('opportunities','o1',{id:'o1', title:'Q', assignedTo:'A'});
      assert.deepStrictEqual(plain(yazilan.map(y=>[y.yol,y.d])), [['update',{title:'Q'}]]);
    } finally { ctx.db=asilDb; }
  });
  await dene('I4 eski ekranda "kimden" sunucudan alınır (saveDoc)', async()=>{
    const ekran={id:'o1', title:'P', assignedTo:'A'}; ctx.state.opportunities=[kopya(ekran)]; ctx.kopyaAl('opportunities', ekran);
    uzak={id:'o1', title:'P', assignedTo:'B'};
    await ctx.saveDoc('opportunities','o1',{id:'o1', title:'P', assignedTo:'C'});
    assert.deepStrictEqual(ozet(yazilan[0].d.sorumluGecmisi.union), [['satis','B','C']]);
  });
  await dene('I4 aynı durum _oppPatch yolunda', async()=>{
    ctx.state.opportunities=[{id:'o1', execSiteLead:'A'}]; uzak={id:'o1', execSiteLead:'B'};
    await ctx._oppPatch(ctx.state.opportunities[0], {execSiteLead:'C'});
    assert.deepStrictEqual(ozet(yazilan[0].d.sorumluGecmisi.union), [['saha','B','C']]);
  });
  assert.deepStrictEqual(hatalar, [], '\n'+hatalar.join('\n'));

  console.log('sorumlu-gecmisi: OK');
})().catch(e=>{ console.error(e); process.exit(1); });
