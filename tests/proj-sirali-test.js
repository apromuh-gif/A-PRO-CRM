// Sıralı icra: iş programı satırları → saha görevleri; saha raporu → gerçekleşen %; montaj/test sırası; otomatik aşama; sıradaki iş.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const between=(a,b)=>{ const i=html.indexOf(a), j=html.indexOf(b,i); assert(i>=0&&j>i,a); return html.slice(i,j); };
const fn=name=>{ const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,name); return html.slice(i, html.indexOf('\n}\n',i)+3); };
const one=re=>{ const m=html.match(re); assert(m,String(re)); return m[0]+'\n'; };
const src=[ one(/^const PROJECT_STAGES = .*$/m), between('const PROJECT_STAGE_META','const PROJECT_STAGE_TEMPLATES'), between('const TR_DINI_TATIL','const IP_MAX_HAFTA'),
  between('// AŞAMA KAPISI','const PROJECT_STAGES'), between('// ================= İCRA PLANI v2','// ================= /İCRA PLANI v2'),
  between('// ================= PROJE UYARILARI','// ================= /PROJE UYARILARI'),
  between('// ================= SIRALI İCRA','// ================= /SIRALI İCRA'),
  between('function ipRevSt','async function _ipSetRev'),
  ...['ipNormPlan','ipNewRow','ipProgress','ipRowWeeks','ipWeeks','ipWeekIndex','ipRemindApproval','ipLabel','ipList','_ipTasks','hkDay','_retiredStageTask','autoCreateTask','_toDate','normTask','_taskCtx','taskIsClosed','_isWorkDay'].map(fn),
  one(/^function _ymd\(.*$/m), one(/^function _addDays\(.*$/m), fn('_toISO'),
].join('\n')+'\nthis.PLAN_ITEMS=PLAN_ITEMS;';

function mk({tasks=[], opp={}, now='2026-12-17', reports=[]}={}){
  const log={notes:[], saved:[]};
  const o=Object.assign({id:'p', title:'Rivulis', stage:'KAZANILDI', execActive:true, planV:2, execStage:'montaj', execSiteLead:'Servet', hakedisGunu:5,
    execStartedAt:'2026-12-01', planIB:'2026-12-10', planMB:'2026-12-10'}, opp);
  const ctx={ console, window:{}, today:()=>now, sorumluTutarsizlikSync:()=>{}, IP_MAX_HAFTA:104, IP_OZELLIK_TARIHI:'2026-11-18',
    state:{tasks, opportunities:[o], fieldReports:reports, users:[{displayName:'Erkan', isAdmin:true}], currentUser:{displayName:'Servet'}, testMode:true, trash:{tasks:[]}},
    projStage:x=>x.execStage||'teknik', _projStageIndex:s=>Math.max(0,['teknik','satinalma','saha','montaj','hakedis'].indexOf(s)), projIsActive:x=>x.execActive===true&&!x.execClosedAt,
    ipZorunlu:x=>x.execActive===true&&!x.execClosedAt&&x.salesType!=='urun'&&x.salesType!=='sistem', ipApplies:x=>x.execActive===true&&!x.execClosedAt&&x.salesType!=='servis'&&x.salesType!=='bakim',
    _custName:()=>'', _bizOffsetDay:n=>'is+'+n, _offsetDay:n=>'gun+'+n, deptParent:d=>d, defaultNeedsApproval:()=>true, leastBusyInDept:d=>'kisi-'+d, activeFiscalYear:()=>2026, recordYear:()=>2026, genId:()=>'g'+Math.random(), stamp:()=>({}), showToast:()=>{},
    _oppPatch:async(x,p)=>{ ctx.state.opportunities=ctx.state.opportunities.map(y=>y.id===x.id?Object.assign({},y,p):y); },
    ensureSiteLead:async x=>x.execSiteLead, _hkCur:()=>ctx.state.opportunities[0], hkList:x=>x.hakedisler||[], hkPeriodLabel:x=>x, hkSummary:()=>({count:0,total:0,paid:0,pending:0}), tl:v=>String(v),
    showNotification:(...a)=>log.notes.push(a), playBeep:()=>{}, _toTR:d=>d, _diffDays:()=>0, _sameName:(a,b)=>String(a||'')===String(b||''),
    personelSaveDoc:async(c,d)=>{ log.saved.push(d); const a=(ctx.state[c]||[]).filter(x=>x.id!==d.id); ctx.state[c]=a.concat([d]); },
    setState:p=>Object.assign(ctx.state,p) };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  return {ctx, log, o:()=>ctx.state.opportunities[0], t:k=>ctx.state.tasks.find(x=>x.dedupeKey===k)};
}
const pt=(k,extra)=>Object.assign({id:'p2_p_'+k, dedupeKey:'p2_p_'+k, planKey:k, title:k, linkType:'opportunity', linkId:'p', status:'onaylandi', assignedTo:'Servet'}, extra);
const row=(id,sel,pct,extra)=>Object.assign({id, phase:'C', name:'İş '+id, sel, pct}, extra);
// Haftalar 10.12'den: 0=10–16.12, 1=17–23.12, 2=24–30.12, 3=31.12–06.01
const plan=rows=>({start:'2026-12-10', end:'2027-02-10', rows, workHol:{}, extraHol:[]});
const onayli=rows=>({isProgramiPlan:plan(rows), isProgramiRevs:[{no:1, st:'onayli', date:'2026-12-14', plan:plan(rows)}]});
const rivulis=(rows, tasks, opp)=>mk({tasks:[pt('isg'), pt('montaj'), pt('test',{status:'yapilacak'})].concat(tasks||[]), opp:Object.assign(onayli(rows), opp)});
const arr=x=>JSON.parse(JSON.stringify(x));

(async()=>{
  // 1) Başlangıç haftası gelen saha satırı görev olur; gelecek satır ve başka faz açılmaz; vade satırın bitişi (geçmişse en az 2 iş günü)
  let r=rivulis([row('a',[0],''), row('b',[1,2],0), row('c',[3],0), {id:'d', phase:'A', name:'Ofis', sel:[0], pct:0}]);
  await r.ctx.planSync();
  const a=r.t('ipr_p_a'), b=r.t('ipr_p_b');
  assert(a && b && !r.t('ipr_p_c') && !r.t('ipr_p_d'));
  assert.strictEqual(a.dueDate,'2026-12-21'); assert.strictEqual(b.dueDate,'2026-12-30');
  assert.strictEqual(b.assignedTo,'Servet'); assert.strictEqual(b.lockStage,'hakedis'); assert.strictEqual(b.ipRowId,'b'); assert.strictEqual(b.execStage,'montaj');
  const n=r.ctx.state.tasks.length; await r.ctx.planSync(); assert.strictEqual(r.ctx.state.tasks.length,n,'çift görev yok');
  // Program onaylanmadan ya da İSG bitmeden satır görevi açılmaz
  r=mk({tasks:[pt('isg')], opp:{isProgramiPlan:plan([row('a',[0],0)])}}); await r.ctx.planSync(); assert(!r.t('ipr_p_a'));
  r=rivulis([row('a',[0],0)], [], {}); r.ctx.state.tasks=r.ctx.state.tasks.filter(x=>x.planKey!=='isg'); await r.ctx.planSync(); assert(!r.t('ipr_p_a'));

  // 2) Kapatma kuralları: satır %100 olmadan satır görevi, saha işleri bitmeden montaj ve test kapanmaz
  r=rivulis([row('a',[0],40), row('b',[1],100)]); await r.ctx.planSync();
  assert(r.ctx._planTaskGate(r.t('ipr_p_a')).includes('%40'));
  assert(r.ctx._planTaskGate(pt('test',{status:'yapilacak', checklist:[]})).includes('1 saha işi'));
  assert(r.ctx._planTaskGate(pt('montaj',{status:'yapilacak', checklist:[]})).includes('1 saha işi'));
  assert(!r.t('ipr_p_b'), '%100 olan satır için görev açılmaz');

  // 3) Saha raporu → gerçekleşen %; eski tarihli rapor yeni değeri ezmez; görev kendiliğinden kapanır; değişiklik kaydı tutulur
  r=rivulis([row('a',[0],''), row('b',[1],0)]); await r.ctx.planSync();
  await r.ctx.projRaporIlerleme({id:'fr1', projectId:'p', status:'tamam', reportDate:'2026-12-17', workItems:[{desc:'x', ipRowId:'a', pct:'100'},{desc:'y', ipRowId:'b', pct:'%30'},{desc:'z', pct:'50'}]});
  const rows=()=>r.o().isProgramiPlan.rows;
  assert.strictEqual(rows()[0].pct,100); assert.strictEqual(rows()[1].pct,30); assert.strictEqual(rows()[0].pctAt,'2026-12-17');
  assert.deepStrictEqual(arr(r.o().ipPctLog.map(x=>[x.rowId,x.from,x.to])), [['a',0,100],['b',0,30]]);
  assert(r.ctx.taskIsClosed(r.t('ipr_p_a'))); assert.strictEqual(r.t('ipr_p_a').completedAt,'2026-12-17'); assert(!r.ctx.taskIsClosed(r.t('ipr_p_b')));
  await r.ctx.projRaporIlerleme({id:'fr0', projectId:'p', status:'tamam', reportDate:'2026-12-15', workItems:[{ipRowId:'b', pct:'10'}]});
  assert.strictEqual(rows()[1].pct,30,'eski tarihli rapor ezmez');
  await r.ctx.projRaporIlerleme({id:'fr2', projectId:'p', status:'taslak', reportDate:'2026-12-18', workItems:[{ipRowId:'b', pct:'90'}]});
  assert.strictEqual(rows()[1].pct,30,'taslak yazılmaz');
  // Gerçekleşen % değişince onay düşmez (onay planı kapsar, ilerlemeyi değil)
  assert(r.ctx.ipApprovalOf(r.o(), r.ctx.ipNormPlan(r.o())));

  // 4) Program revizyonu: satır kayınca vade kayar (elle değişmediyse); satır silinirse açık görev performansa sayılmadan kapanır
  r=rivulis([row('a',[0],0), row('b',[1,2],0)]); await r.ctx.planSync();
  await r.ctx._oppPatch(r.o(), {isProgramiPlan:plan([row('b',[1,2,3],0)])});
  await r.ctx.planSync();
  assert.strictEqual(r.t('ipr_p_b').dueDate,'2027-01-06'); assert(r.t('ipr_p_a').planMoved && r.ctx.taskIsClosed(r.t('ipr_p_a')));
  r.ctx.state.tasks=r.ctx.state.tasks.map(x=>x.dedupeKey==='ipr_p_b'?Object.assign({},x,{dueDate:'2027-01-20'}):x);
  await r.ctx._oppPatch(r.o(), {isProgramiPlan:plan([row('b',[1],0)])}); await r.ctx.planSync();
  assert.strictEqual(r.t('ipr_p_b').dueDate,'2027-01-20','elle değiştirilen vade korunur');

  // 5) Montaj vadesi programın saha bitişi; tüm saha işleri %100 olunca montaj kapanır, test aynı turda açılır
  r=mk({now:'2026-12-17', tasks:[pt('isg')], opp:Object.assign(onayli([row('a',[0],100), row('b',[1,2,3,4],0)]), {planDone:{baslangic:true,tasarim:true,satinalma:true,sahaplan:true,sevkiyat:true,teslim:true}})});
  await r.ctx.planSync(); assert.strictEqual(r.t('p2_p_montaj').dueDate,'2027-01-13'); assert(!r.t('p2_p_test'));
  await r.ctx.projRaporIlerleme({id:'f', projectId:'p', status:'tamam', reportDate:'2026-12-17', workItems:[{ipRowId:'b', pct:100}]});
  assert(r.ctx.taskIsClosed(r.t('p2_p_montaj'))); assert(r.t('p2_p_test') && !r.ctx.taskIsClosed(r.t('p2_p_test')));

  // 6) Otomatik aşama: engel kalmayınca ilerler (kayıt + bildirim), Kapanış'a geçince kesin hakediş görevi açılır; engel varsa durur
  const tumuYapildi={baslangic:true,tasarim:true,satinalma:true,sahaplan:true,isg:true,sevkiyat:true,teslim:true,montaj:true,test:true};
  // Onaylı iş programı yoksa: plan görevleri "geçişte yapıldı" sayılsa da Saha Hazırlık'a geçilmez (17.12.2026)
  r=mk({opp:{execStage:'satinalma', planDone:tumuYapildi}}); await r.ctx.planSync();
  assert.strictEqual(r.o().execStage,'satinalma','onaylı program olmadan sahaya geçmez');
  r=mk({opp:Object.assign(onayli([row('a',[0],100)]), {execStage:'satinalma', planDone:tumuYapildi})});
  await r.ctx.planSync();
  assert.strictEqual(r.o().execStage,'hakedis'); const H=r.o().execStageHistory;
  assert.deepStrictEqual(arr(H.map(x=>x.stage)),['saha','montaj','hakedis']); assert(H.every(x=>x.auto && x.by==='sistem'));
  assert(r.t('hakedis_kapanis_p')); assert.strictEqual(r.t('hakedis_kapanis_p').dueDate.endsWith('+30'),true,'30 gün vade'); assert(r.log.notes.some(x=>x[1].includes('Kapanış')));
  r=rivulis([row('a',[0],0)]); await r.ctx.planSync(); assert.strictEqual(r.o().execStage,'montaj','test açıkken Kapanış\'a geçmez');
  r=mk({opp:{planV:undefined, execStage:'satinalma'}}); await r.ctx.planSync(); assert.strictEqual(r.o().execStage,'satinalma','eski plan elle ilerler');
  r=mk({opp:{execStage:'montaj', hakedisGunu:0, planDone:{baslangic:true,tasarim:true,satinalma:true,sahaplan:true,isg:true,sevkiyat:true,teslim:true,montaj:true,test:true}}});
  await r.ctx.planSync(); assert.strictEqual(r.o().execStage,'montaj','hakediş günü yoksa ilerlemez');

  // 7) Saha raporu test bitene kadar istenir (aşama etiketine bakılmaz); test bitince durur
  r=mk({now:'2026-12-24', tasks:[pt('test',{status:'yapilacak'})], opp:{execStage:'hakedis', execStageHistory:[{stage:'hakedis', at:'2026-12-18'}]}});
  assert.deepStrictEqual(arr(r.ctx.projRaporEksik(r.o())), ['2026-12-21']);
  r=mk({now:'2026-12-24', tasks:[pt('test',{completedAt:'2026-12-18'})], opp:{execStage:'hakedis'}});
  assert.deepStrictEqual(arr(r.ctx.projRaporEksik(r.o())), []);

  // 8) Sıradaki iş: saha sorumlusunun son raporu ve en geç rapor günü
  r=mk({now:'2026-12-22', reports:[{projectId:'p', status:'tamam', reportDate:'2026-12-17'}]});
  assert.deepStrictEqual(arr(r.ctx.projRaporDurum(r.o())), {son:'2026-12-17', engec:'2026-12-22', gecikti:false});
  r=mk({now:'2026-12-23', reports:[{projectId:'p', status:'tamam', reportDate:'2026-12-17'}]}); assert.strictEqual(r.ctx.projRaporDurum(r.o()).gecikti,true);
  r=mk({opp:{planIB:''}}); assert.strictEqual(r.ctx.projRaporDurum(r.o()),null);
  // 9) Ofis / tedarik / test / kabul satırları ilgili plan görevi kapanınca %100 olur (sevkiyatın devam partisi açıkken tedarik bekler)
  { const rows=[{id:'o',phase:'A',name:'Tasarım',sel:[0],pct:0},{id:'t',phase:'B',name:'Tedarik',sel:[0],pct:20},{id:'s',phase:'C',name:'Montaj',sel:[0],pct:100},
      {id:'d',phase:'D',name:'Basınç testi',sel:[1],pct:0},{id:'e',phase:'E',name:'Geçici kabul',sel:[1],pct:0}];
    r=mk({tasks:[pt('isg'), pt('tasarim'), pt('sevkiyat'), pt('sevkiyat2',{dedupeKey:'p2_p_sevkiyat2', planKey:undefined, status:'yapilacak'}), pt('test',{status:'tamamlandi', needsApproval:true}), pt('kabul',{status:'revizyon'})], opp:onayli(rows)});
    await r.ctx.planSync();
    const P=()=>Object.fromEntries(r.o().isProgramiPlan.rows.map(x=>[x.id,x.pct]));
    assert.deepStrictEqual(P(), {o:100,t:20,s:100,d:0,e:0}, 'onay bekleyen test, revizyondaki kabul ve açık 2. sevkiyat satırı doldurmaz');
    assert(r.o().ipPctLog.some(x=>x.rowId==='o' && x.by==='sistem' && x.gorev==='tasarim'));
    r.ctx.state.tasks=r.ctx.state.tasks.map(x=>/sevkiyat2|test|kabul/.test(x.dedupeKey)?Object.assign({},x,{status:'onaylandi'}):x);
    await r.ctx.planSync(); assert.deepStrictEqual(P(), {o:100,t:100,s:100,d:100,e:100});
    assert.strictEqual(r.ctx.ipProgress(r.ctx.ipNormPlan(r.o())),100);
    // Geçişte "yapıldı" sayılan görev de satırı doldurur
    r=mk({tasks:[pt('isg')], opp:Object.assign(onayli([{id:'o',phase:'A',name:'Tasarım',sel:[0],pct:0}]), {planDone:{tasarim:true}})});
    await r.ctx.planSync(); assert.strictEqual(r.o().isProgramiPlan.rows[0].pct,100); }
  // 10) Revizyondaki satır ve montaj görevi kendiliğinden yeniden kapanmaz
  r=rivulis([row('a',[0],100)], [{id:'x', dedupeKey:'ipr_p_a', ipRowId:'a', linkType:'opportunity', linkId:'p', status:'revizyon', title:'a'}]);
  r.ctx.state.tasks=r.ctx.state.tasks.map(x=>x.planKey==='montaj'?Object.assign({},x,{status:'revizyon'}):x);
  await r.ctx.planSync(); assert.strictEqual(r.t('ipr_p_a').status,'revizyon'); assert.strictEqual(r.t('p2_p_montaj').status,'revizyon');
  console.log('✅ sıralı icra testleri geçti');
})().catch(e=>{ console.error(e); process.exit(1); });
