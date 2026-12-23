// Yeni plandaki projede eski 15 günlük "İş programı hazırla / revizyonu" görevleri kendiliğinden kapanır (performansa sayılmaz).
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
function fn(name){
  const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,name);
  return html.slice(i, html.indexOf('\n}\n',i)+3);
}
(async()=>{
  const saved=[];
  const T=(id,key,status,extra)=>Object.assign({ id, dedupeKey:key, status, linkType:'opportunity', linkId:key.split('_')[2], comments:[] }, extra||{});
  const ctx={
    state:{ currentUser:{displayName:'Yönetici'}, opportunities:[{id:'L',planV:2},{id:'H'}], tasks:[
      T('a','is_programi_L_0','bekliyor'),                       // açık, eski döngü → kapanır
      T('b','is_programi_L_1','devam'),                          // açık → kapanır
      T('c','is_programi_L_2','tamamlandi',{needsApproval:true}),// onay bekliyor → kalır
      T('d','is_programi_L_3','revizyon'),                       // revizyonda → kalır
      T('e','is_programi_L_4','onaylandi'),                      // zaten kapalı
      T('f','is_programi_H_0','bekliyor'),                       // eski plandaki proje → kalır
      T('g','plan_L_isg','bekliyor',{planKey:'isg'}),            // plan görevi → dokunulmaz
    ]},
    normTask:t=>t, today:()=>'2026-12-23', stamp:()=>({updatedAt:'2026-12-23'}),
    personelSaveDoc:async(col,rec)=>{ assert.strictEqual(col,'tasks'); saved.push(rec); const i=ctx.state.tasks.findIndex(x=>x.id===rec.id); ctx.state.tasks[i]=rec; },
  };
  vm.createContext(ctx);
  vm.runInContext(fn('taskIsClosed')+fn('_ipTasks')+fn('planOldIpClose'), ctx);

  assert.strictEqual(await ctx.planOldIpClose('L'), 2);
  assert.deepStrictEqual(saved.map(r=>r.id).sort(), ['a','b']);
  saved.forEach(r=>{ assert.strictEqual(r.status,'onaylandi'); assert.strictEqual(r.planMoved,true); assert.strictEqual(r.approvedBy,'Yönetici'); assert.strictEqual(r.comments.length,1); });
  assert.strictEqual(await ctx.planOldIpClose('L'), 0, 'ikinci tur yazmaz');
  assert.strictEqual(await ctx.planOldIpClose('H'), 0, 'eski plandaki projeye dokunulmaz');
  assert.strictEqual(ctx.state.tasks.find(t=>t.id==='f').status,'bekliyor');
  assert.strictEqual(ctx.state.tasks.find(t=>t.id==='g').status,'bekliyor');

  // planSync zinciri yardımcıyı çağırıyor; geçiş penceresi kapanacak görevleri ayrı gösteriyor
  assert(/await planOldIpClose\(o\.id\); await ipRowSync/.test(fn('planSync')));
  assert(/Kapanacak eski iş programı görevleri/.test(fn('buildPlanGecModal')));
  assert(/!_isIp\(t\)/.test(fn('buildPlanGecModal')));
  console.log('✅ eski iş programı görevi testleri geçti');
})().catch(e=>{ console.error(e); process.exit(1); });
