// Saha raporu görevi (23.12.2026): 3 iş günü rapor gelmezse saha sorumlusuna görev; rapor girilince kapanır; elle kapanmaz; performansa sayılmaz.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const between=(a,b)=>{ const i=html.indexOf(a), j=html.indexOf(b,i); assert(i>=0&&j>i,a); return html.slice(i,j); };
const fn=name=>{ const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,name); return html.slice(i, html.indexOf('\n}\n',i)+3); };
const src=[ between('const TR_DINI_TATIL','const IP_MAX_HAFTA'), 'const IP_MAX_HAFTA=104;',
  fn('_isWorkDay'), fn('bizAdd'), fn('ipNormPlan'), fn('ipNewRow'), fn('ipWeeks'), fn('ipWeekIndex'), fn('ipRowWeeks'), fn('ipProgress'), fn('taskIsClosed'), fn('_taskFormGate'),
  between('// ================= PROJE UYARILARI','// ================= /PROJE UYARILARI') ].join('\n');

const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const toDate=s=>{ const p=String(s).slice(0,10).split('-').map(Number); return new Date(p[0],p[1]-1,p[2]); };
function mk({opps, reports=[], tasks=[], now='2026-12-23'}){
  const ctx={ console, window:{}, today:()=>now, _ymd:ymd, _toDate:toDate, _toTR:d=>d, stamp:()=>({}),
    _taxBizDay:d=>d, _addDays:(s,n)=>{ const d=toDate(s); d.setDate(d.getDate()+n); return ymd(d); }, _diffDays:s=>Math.round((toDate(s)-toDate(now))/86400000),
    state:{opportunities:opps, fieldReports:reports, tasks, currentUser:{displayName:'Erkan'}},
    ipZorunlu:x=>x.execActive===true&&!x.execClosedAt, ipApplies:x=>x.execActive===true&&!x.execClosedAt&&x.salesType!=='servis'&&x.salesType!=='bakim',
    projIsActive:x=>x.execActive===true&&!x.execClosedAt,
    ipList:x=>x.isProgramiRevs||[], ipHasApproved:()=>true, hkList:()=>[], hkDay:()=>0, hkPeriodLabel:p=>p,
    normTask:t=>t, showNotification:()=>{}, ensureSiteLead:async x=>x.execSiteLead, _custName:()=>'', hkSummary:()=>({}), tl:v=>v, _hkCur:()=>null,
    planOwner:(o,r)=>'Yedek', planTask:()=>null, planWaived:()=>false, ipSahaRows:()=>[], clHasFreshCompleted:()=>true, sfHasFreshCompleted:()=>true,
    personelSaveDoc:async(c,rec)=>{ const i=ctx.state.tasks.findIndex(x=>x.id===rec.id); if(i>=0) ctx.state.tasks[i]=rec; else ctx.state.tasks.push(rec); },
    autoCreateTask:async o=>{ if(ctx.state.tasks.some(t=>t.dedupeKey===o.dedupeKey)) return null; const t=Object.assign({ id:o.id, dedupeKey:o.dedupeKey, title:o.title, assignedTo:o.assignedTo, linkType:o.linkType, linkId:o.linkId, dueDate:o.dueDate, priority:o.priority, context:o.context, status:'yapilacak', comments:[] }, o.extra||{}); ctx.state.tasks.push(t); return t; } };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  ctx.rt=id=>ctx.state.tasks.filter(t=>t.linkId===id && /^saha_rapor_/.test(t.dedupeKey));
  return ctx;
}
const P=(id,lead,extra)=>Object.assign({id, title:id, execActive:true, planV:2, planIB:'2026-12-01', execStage:'montaj', execSiteLead:lead}, extra||{});
const R=(p,d,extra)=>Object.assign({id:p+d, projectId:p, reportDate:d, status:'tamam'}, extra||{});

(async()=>{
  // Rivulis (Servet): 17.12'den sonra rapor yok → 18-21-22.12 boş, son eksik gün 22.12; Henkel (Mehmet Eren) her gün rapor → görev yok
  const daily=['2026-12-17','2026-12-18','2026-12-21','2026-12-22','2026-12-23'].map(d=>R('henkel',d));
  let c=mk({ opps:[P('rivulis','Servet SAVAŞÇI'), P('henkel','Mehmet Eren ÖZGÜVEN')], reports:[R('rivulis','2026-12-17')].concat(daily) });
  assert.strictEqual(await c.projRaporGorevSync(), 1);
  let t=c.rt('rivulis')[0];
  assert.strictEqual(t.assignedTo,'Servet SAVAŞÇI'); assert.strictEqual(t.raporGun,'2026-12-22'); assert.strictEqual(t.dueDate,'2026-12-23');
  assert.strictEqual(t.perfDisi,true); assert.strictEqual(t.lockStage,'yok'); assert.strictEqual(t.needsApproval,false); assert(/Saha raporu gir/.test(t.title));
  assert.strictEqual(c.rt('henkel').length,0,'her gün rapor giren projede görev yok');
  assert.strictEqual(await c.projRaporGorevSync(), 0,'ikinci tur çift görev açmaz');

  // Elle kapatılamaz
  assert(/elle kapatılamaz/.test(c._taskFormGate(t)));
  // Taslak rapor kapatmaz; tamamlanan rapor kapatır
  c.state.fieldReports.push(R('rivulis','2026-12-23',{status:'taslak'})); await c.projRaporGorevSync();
  assert.strictEqual(c.rt('rivulis')[0].status,'yapilacak');
  c.state.fieldReports.push(R('rivulis','2026-12-23',{id:'x', noWork:true})); await c.projRaporGorevSync();
  t=c.rt('rivulis')[0]; assert.strictEqual(t.status,'tamamlandi'); assert(/kendiliğinden kapandı/.test(t.comments[0].text));
  assert.strictEqual(c._taskFormGate(t),'','rapor girildikten sonra kapı açık');
  assert.strictEqual(c.rt('rivulis').length,1,'rapor girilince yenisi açılmaz');

  // Mehmet Eren de 3 iş günü rapor girmezse görev ona açılır (proje bazlı)
  c=mk({ now:'2027-01-07', opps:[P('henkel','Mehmet Eren ÖZGÜVEN')], reports:[R('henkel','2026-12-31')] });
  await c.projRaporGorevSync(); t=c.rt('henkel')[0];
  assert.strictEqual(t.assignedTo,'Mehmet Eren ÖZGÜVEN'); assert.strictEqual(t.raporGun,'2027-01-06','31.12 sonrası: 1 Ocak tatil, 4-5-6 Ocak');

  // Sorumlu yoksa planın saha sorumlusu; proje kapanınca açık görev iptal
  c=mk({ opps:[P('limak','')], reports:[] }); await c.projRaporGorevSync();
  assert.strictEqual(c.rt('limak')[0].assignedTo,'Yedek');
  c.state.opportunities[0].execClosedAt='2026-12-23'; await c.projRaporGorevSync();
  assert.strictEqual(c.rt('limak')[0].status,'iptal');

  // İş başı gelecekteyse (Limak 15.01.2027) görev yok
  c=mk({ opps:[P('limak','Servet',{planIB:'2027-01-15'})] }); assert.strictEqual(await c.projRaporGorevSync(),0);

  // Bağlantılar: performans dışı, planSync ve rapor kaydı tetikler
  assert(/!t\.perfDisi/.test(fn('_perfTasks')));
  assert(/await projRaporGorevSync\(\)/.test(fn('planSync')));
  assert(/await projRaporGorevSync\(\)/.test(fn('frSave')));
  console.log('✅ saha raporu görevi testleri geçti');
})().catch(e=>{ console.error(e); process.exit(1); });
