// Yönetici puanı: çeyreğin son günü açılır, 5 gün sonrası son gün, yöneticiye görev gelir
const fs=require('fs'), vm=require('vm');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const fn=n=>{ const m=html.match(new RegExp('^(async )?function '+n+'\\(','m')); if(!m) throw new Error('yok: '+n);
  const rest=html.slice(m.index); const one=rest.slice(0,rest.indexOf('\n'));
  return /\}\s*(\/\/.*)?$/.test(one) ? one : rest.slice(0,rest.indexOf('\n}')+2); };
let gun='2027-01-01', acilan=[], kayitli={}, kapanan=[];
const ctx={ PRIM_ODEME_ILK_YIL:2027, state:{currentUser:{isAdmin:true,email:'a@t'}, userPrivateReady:true, tasks:[]},
  today:()=>gun, personelPeople:()=>[{displayName:'Ali',email:'ali@t'},{displayName:'Muaf',email:'m@t'},{displayName:'Naa',email:'n@t'}],
  personelScore:u=>({rows:[{kod:'yonetici',na:u.displayName==='Naa'}]}), _puanMuaf:u=>u.displayName==='Muaf', _p27PuanKaydi:(u,y,q)=>kayitli[u.displayName+y+q]||null, skEksik:()=>[],
  autoCreateTask:t=>{ acilan.push(t); ctx.state.tasks.push(Object.assign({status:'yapilacak'},t)); }, taskIsClosed:t=>t.status==='onaylandi'||t.status==='tamamlandi',
  personelSaveDoc:async(c,d)=>{ kapanan.push(d); } };
vm.createContext(ctx);
vm.runInContext(['_ymd','_toISO','_toDate','_addDays','_quarterEndISO','_toTR','puanAcilis','puanSonGun','puanGirilebilir','puanBekleyen','evalManagerScoreSync'].map(fn).join('\n'), ctx);
let pass=0, fail=0;
const eq=(ad,b,v)=>{ if(JSON.stringify(b)===JSON.stringify(v)) pass++; else { fail++; console.log('✗',ad,'beklenen',JSON.stringify(b),'bulunan',JSON.stringify(v)); } };
const run=g=>{ gun=g; ctx.evalManagerScoreSync(); };
eq('tarihler', ['2027-03-31','2027-04-05','2027-12-31','2028-01-05'], [ctx.puanAcilis(2027,1),ctx.puanSonGun(2027,1),ctx.puanAcilis(2027,4),ctx.puanSonGun(2027,4)]);
gun='2027-01-01'; eq('1 Ocakta Q1 girilemez', false, ctx.puanGirilebilir(2027,1));
run('2027-01-01'); run('2027-03-30'); eq('çeyrek bitmeden görev yok', 0, acilan.length);
run('2027-03-31'); eq('Q1 görevi: son gün 5 Nisan, yönetici', [1,'eval_manuel_2027_Q1','2027-04-05','Erkan KARACAKALE'], [acilan.length, acilan[0]&&acilan[0].dedupeKey, acilan[0]&&acilan[0].dueDate, acilan[0]&&acilan[0].assignedTo]);
eq('görevde yalnız puanı beklenen kişiler', [true,false,false], [/Ali/.test(acilan[0].desc), /Muaf/.test(acilan[0].desc), /Naa/.test(acilan[0].desc)]);
run('2027-04-02'); eq('ikinci görev açılmaz', 1, acilan.length);
kayitli['Ali20271']={qScore:4}; run('2027-04-03'); eq('puanlar girilince görev kapanır', 'tamamlandi', kapanan[0]&&kapanan[0].status);
run('2027-07-20'); eq('geç açılan CRMde de Q2 görevi gelir', 'eval_manuel_2027_Q2', acilan[1]&&acilan[1].dedupeKey);
run('2028-01-03'); eq('Q4 görevi ertesi yıl Ocakta da aynı yıla', ['eval_manuel_2027_Q4','2028-01-05'], [acilan[2]&&acilan[2].dedupeKey, acilan[2]&&acilan[2].dueDate]);
console.log((fail?'✗ ':'✓ ')+pass+' geçti, '+fail+' kaldı'); process.exit(fail?1:0);
