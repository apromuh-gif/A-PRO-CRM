// Proje uyarıları (yalnız uyarır, engellemez): saha raporu, iş programı, hakediş, montaj, İSG, kapanış.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const between=(a,b)=>{ const i=html.indexOf(a), j=html.indexOf(b,i); assert(i>=0&&j>i,a); return html.slice(i,j); };
const fn=name=>{ const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,name); return html.slice(i, html.indexOf('\n}\n',i)+3); };
const src=[ between('const TR_DINI_TATIL','const IP_MAX_HAFTA'), 'const IP_MAX_HAFTA=104;',
  fn('_isWorkDay'), fn('ipNormPlan'), fn('ipNewRow'), fn('ipWeeks'), fn('ipWeekIndex'), fn('ipRowWeeks'), fn('ipProgress'),
  between('// ================= PROJE UYARILARI','// ================= /PROJE UYARILARI') ].join('\n');

const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const toDate=s=>{ const p=String(s).slice(0,10).split('-').map(Number); return new Date(p[0],p[1]-1,p[2]); };
function mk({opp={}, reports=[], tasks=[], now='2027-01-13', confirmAns=true}={}){
  const log={confirms:[], notes:[], created:[]};
  const o=Object.assign({id:'p', title:'Rivulis', stage:'KAZANILDI', execActive:true, planV:2, planIB:'2027-01-04', execStage:'montaj', execStartedAt:'2026-12-10', execSiteLead:'Servet', hakedisGunu:5, hakedisler:[]}, opp);
  const ctx={ console, window:{}, today:()=>now, _ymd:ymd, _toDate:toDate, _taxBizDay:d=>{ while(d.getDay()%6===0) d.setDate(d.getDate()+1); return d; }, _toTR:d=>d, genId:()=>'g',
    _addDays:(s,n)=>{ const d=toDate(s); d.setDate(d.getDate()+n); return ymd(d); },
    _diffDays:s=>Math.round((toDate(s)-toDate(now))/86400000),
    state:{opportunities:[o], fieldReports:reports, tasks, currentUser:{displayName:'Servet'}},
    ipZorunlu:x=>x.execActive===true&&!x.execClosedAt&&x.salesType!=='urun'&&x.salesType!=='sistem', ipApplies:x=>x.execActive===true&&!x.execClosedAt&&x.salesType!=='servis'&&x.salesType!=='bakim',
    ipList:x=>x.isProgramiRevs||[], ipHasApproved:x=>(x.isProgramiRevs||[]).some(r=>r.st==='onayli'),
    hkList:x=>x.hakedisler||[], hkDay:x=>x.hakedisGunu||0, hkPeriodLabel:p=>p, hkAyAd:x=>x.period+' '+(x.dosya||'')+'hakedişi',
    normTask:t=>t, taskIsClosed:t=>t.status==='onaylandi',
    showNotification:(...a)=>log.notes.push(a), confirm:m=>{ log.confirms.push(m); return confirmAns; },
    ensureSiteLead:async x=>x.execSiteLead, _custName:()=>'', hkSummary:()=>({count:0,total:0,paid:0,pending:0}), tl:v=>v, _hkCur:()=>ctx.state.opportunities[0],
    autoCreateTask:async t=>{ log.created.push(t); },
    planTask:(x,k)=>(ctx.state.tasks||[]).find(t=>t.dedupeKey==='p2_'+x.id+'_'+k)||null, planWaived:()=>false, ipSahaRows:()=>[] };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  return {ctx, log, o:()=>ctx.state.opportunities[0]};
}
const rapor=(d,extra)=>Object.assign({id:d, projectId:'p', reportDate:d, status:'tamam'},extra);
const arr=x=>JSON.parse(JSON.stringify(x));
const plan=rows=>({start:'2027-01-04', end:'2027-02-28', rows});

(async()=>{
  // Saha raporu: 3 iş gününde en az bir kayıt; dönen tarihler rapor gelmeden dolan 3. iş günleri. Taslak sayılmaz, "çalışma yok" sayılır
  let r=mk({reports:[rapor('2027-01-04'), rapor('2027-01-06',{status:'taslak'})]});   // 05,06,07 boş → 07; 08,11,12 boş → 12
  assert.deepStrictEqual(arr(r.ctx.projRaporEksik(r.o())), ['2027-01-07','2027-01-12']);
  r=mk({reports:[rapor('2027-01-06'), rapor('2027-01-11',{noWork:true})]});   // aralar en çok 2 iş günü → eksik yok
  assert.strictEqual(r.ctx.projRaporEksik(r.o()).length,0);
  r=mk({now:'2027-01-06'}); assert.strictEqual(r.ctx.projRaporEksik(r.o()).length,0);   // 3 iş günü henüz dolmadı
  r=mk({now:'2027-01-07'}); assert.strictEqual(r.ctx.projRaporEksik(r.o()).length,1);
  // Kural başlangıcından önceki günler sayılmaz (17, 18, 21 Aralık)
  r=mk({opp:{planIB:'2026-12-01'}, now:'2026-12-22'});
  assert.deepStrictEqual(arr(r.ctx.projRaporEksik(r.o())), ['2026-12-21']);
  // Yeni planda iş başı girilmeden rapor istenmez; eski planda yalnız montaj aşamasında istenir
  r=mk({opp:{planIB:''}}); assert.strictEqual(r.ctx.projRaporEksik(r.o()).length,0);
  r=mk({opp:{planV:1, planIB:'', execStage:'satinalma'}}); assert.strictEqual(r.ctx.projRaporEksik(r.o()).length,0);
  r=mk({opp:{planV:1, planIB:''}}); assert(r.ctx.projRaporEksik(r.o()).length>0);
  // Eski planda Kapanış aşamasına geçtikten sonraki günler istenmez (yeni planda test bitene kadar: proj-sirali-test)
  r=mk({opp:{planV:1, execStage:'hakedis', execStageHistory:[{stage:'hakedis', at:'2027-01-07'}]}});
  assert.deepStrictEqual(arr(r.ctx.projRaporEksik(r.o())), ['2027-01-06']);
  // Servis/bakım ve kapanmış projede uyarı yok
  r=mk({opp:{salesType:'servis'}}); assert.strictEqual(r.ctx.projUyarilar(r.o()).length,0);
  r=mk({opp:{execClosedAt:'2027-01-10'}}); assert.strictEqual(r.ctx.projUyarilar(r.o()).length,0);

  // İş programı: onaysız, bayat, geçen haftanın %'si boş, bitiş geçmiş
  r=mk(); assert(r.ctx.projProgramUyari(r.o()).join('|').includes('onaylı değil'));
  const rows=[{phase:'C',name:'Kazı',sel:[0],pct:''},{phase:'C',name:'Montaj',sel:[5],pct:''}];
  r=mk({opp:{isProgramiRevs:[{no:0,st:'onayli',date:'2026-12-01'}], isProgramiPlan:plan(rows)}});
  let s=r.ctx.projProgramUyari(r.o()).join('|');
  assert(s.includes('43 gündür güncellenmedi'),s); assert(s.includes('1 işin gerçekleşen'),s); assert(!s.includes('bitiş'),s);
  r=mk({now:'2027-03-10', opp:{isProgramiRevs:[{no:0,st:'onayli',date:'2027-03-01'}], isProgramiPlan:plan([{phase:'C',name:'Kazı',sel:[0],pct:50}])}});
  assert(r.ctx.projProgramUyari(r.o()).join('|').includes('bitiş tarihi geçti'));

  // 15 günü geçen program uyarır, 15. günde uyarmaz
  const rev=d=>({opp:{isProgramiRevs:[{no:0,st:'onayli',date:d}]}});
  assert.strictEqual(mk(rev('2026-12-29')).ctx.projProgramUyari(mk(rev('2026-12-29')).o()).length,0);
  assert.strictEqual(mk(rev('2026-12-28')).ctx.projProgramUyari(mk(rev('2026-12-28')).o()).length,1);
  // Hakediş: vadesi (o ayın görevi; yoksa ayın son iş günü) geçmeden uyarı yok
  r=mk({opp:{hakedisler:[{id:'h',period:'2027-01',no:1,amount:0,status:'hazirlaniyor'}]}}); assert.strictEqual(r.ctx.projHakedisUyari(r.o()).length,0);
  r=mk({now:'2027-01-13', tasks:[{dedupeKey:'hakedis_p_2027_01', dueDate:'2027-01-12'}], opp:{hakedisler:[{id:'h',period:'2027-01',no:1,amount:0,status:'hazirlaniyor'}]}}); assert.strictEqual(r.ctx.projHakedisUyari(r.o()).length,1);
  // Vadesi geçmiş ve hâlâ hazırlanıyor → uyarı; "bu ay hakediş yok" ve gönderilmiş kayıt uyarmaz; eski dönemler istenmez
  const hk=(period,extra)=>Object.assign({id:'hk_'+period,period,no:1,amount:0,status:'hazirlaniyor'},extra);
  r=mk({now:'2027-02-03', opp:{hakedisler:[hk('2027-01')]}}); assert.strictEqual(r.ctx.projHakedisUyari(r.o()).length,1);
  r=mk({opp:{hakedisler:[hk('2027-01',{yok:true,yokNeden:'imalat yok'}), hk('2026-12',{status:'gonderildi',amount:5}), hk('2026-11')]}});
  assert.strictEqual(r.ctx.projHakedisUyari(r.o()).length,0);

  // Görev kapatma uyarıları: aylık hakediş görevi o ayın kaydına bakar; montaj saha montaj satırlarına bakar
  const hkTask={dedupeKey:'hakedis_p_2027_01', linkType:'opportunity', linkId:'p'};
  r=mk(); assert(r.ctx.projGorevUyarilari(hkTask).join('|').includes('2027-01 hakedişi'));
  r=mk({opp:{hakedisler:[hk('2027-01',{status:'gonderildi',amount:5})], isProgramiRevs:[{no:0,st:'onayli',date:'2027-01-10'}]},
    reports:['04','05','06','07','08','11','12'].map(d=>rapor('2027-01-'+d))});
  assert.strictEqual(r.ctx.projGorevUyarilari(hkTask).length,0);
  // Malzeme ve işçilik ayrıysa: yalnız açık kalan kayıt sorulur (ilk kayıt gönderilmiş olsa da)
  r=mk({opp:{hakedisler:[hk('2027-01',{status:'gonderildi',amount:5,dosya:'M-',tpId:'m'}), hk('2027-01',{id:'h2',dosya:'I-',tpId:'i'})]}});
  assert(r.ctx.projGorevUyarilari(hkTask).join('|').includes('2027-01 I-hakedişi') && !r.ctx.projGorevUyarilari(hkTask).join('|').includes('M-hakedişi'));
  const montaj={planKey:'montaj', linkType:'opportunity', linkId:'p'};
  r=mk({opp:{isProgramiPlan:plan(rows)}}); assert(r.ctx.projGorevUyarilari(montaj).join('|').includes('2 saha montaj'));
  r=mk({opp:{isProgramiPlan:plan([{phase:'C',name:'Kazı',sel:[0],pct:100},{phase:'D',name:'Test',sel:[6],pct:0}])}});
  assert.strictEqual(r.ctx.projGorevUyarilari(montaj).length,0);
  // Onay penceresi: uyarı yoksa sormaz; varsa "Yine de" cevabı belirler
  assert.strictEqual(r.ctx.projUyariOnay(montaj),true); assert.strictEqual(r.log.confirms.length,0);
  r=mk({confirmAns:false}); assert.strictEqual(r.ctx.projUyariOnay(montaj),false); assert(r.log.confirms[0].includes('Yine de'));

  // Kapanış: açık İSG, eksik rapor, program yüzdesi, gönderilmemiş hakediş
  r=mk({reports:[rapor('2027-01-04',{safetyIncidents:[{desc:'Baret yok'},{desc:'İskele'}], safetyClosures:{i0:{}}})], opp:{isProgramiPlan:plan(rows)}});
  s=r.ctx.projKapanisUyarilari(r.o()).join('|');
  assert(s.includes('1 İSG uygunsuzluğu açık'),s); assert(s.includes('saha raporu girilmedi'),s); assert(s.includes('%0'),s); assert(s.includes('Müşteriye gönderilmiş hakediş yok'),s);

  // Hatırlatma saha sorumlusuna gider
  r=mk(); r.ctx.projUyariHatirlat(); assert(r.log.notes.some(n=>n[4]==='Servet' && n[1].includes('Saha raporu')));
  // Kesin hakediş görevi: mevcut anahtar, kapanışı kilitlemez
  r=mk(); await r.ctx.projKesinHakedisGorevi(r.o());
  assert.strictEqual(r.log.created[0].dedupeKey,'hakedis_kapanis_p'); assert.strictEqual(r.log.created[0].extra.lockStage,'yok'); assert.strictEqual(r.log.created[0].dueOffset,7);
  await r.ctx.projKesinHakedisGorevi(r.o(), 30); assert.strictEqual(r.log.created[1].dueOffset,30);
  console.log('✅ proje uyarı testleri geçti');
})().catch(e=>{ console.error(e); process.exit(1); });
