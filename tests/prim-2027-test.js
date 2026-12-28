// 2027 prim kuralları (politika §4-§9): ciro kademesi %80/%85, kalite eşiği %60/%70, aşım, eksik veri, yönetici puanı ölçeği.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const a=html.indexOf('// ═══ 2027 KURAL ÇEKİRDEĞİ BAŞI'), b=html.indexOf('// ═══ 2027 KURAL ÇEKİRDEĞİ SONU');
assert(a>0&&b>a,'2027 çekirdek bloğu yok');
const c={}; vm.createContext(c); vm.runInContext(html.slice(a,b),c);
const W=(x,y)=>assert(Math.abs(x-y)<1e-6, x+' ≠ '+y);
// kademeler
[[0.799,0],[0.8,0.5],[0.849,0.5],[0.85,1],[1.4,1],[null,0]].forEach(([r,t])=>assert.strictEqual(c.p27CiroKademe(r),t,'ciro '+r));
[[0.599,0],[0.6,0.5],[0.699,0.5],[0.7,1],[1,1]].forEach(([r,t])=>assert.strictEqual(c.p27KaliteKademe(r),t,'kalite '+r));
assert.deepStrictEqual([1,2,3,4,5,0].map(x=>c.p27PuanOran(x)),[0,0.4,0.7,0.85,1,null]);
// politika örneği: satış, Tam Prim 2000, 2. çeyrek → 761 €
const ciro=(q,bir,sir,kar)=>c.p27Ciro(2000,q,[{kod:'birey_hedef',w:0.35,oran:bir},{kod:'sirket_hedef',w:0.10,oran:sir},{kod:'karlilik',w:0.25,oran:kar}],true);
W(ciro(2,0.88,0.82,0.90).total, 350+50+250);
const kal=c.p27Kalite(2000,0.30,[{kod:'x',w:0.30,oran:0.74,durum:'ok'}]);
W(kal.puan,0.74); W(kal.tutar,111); W(ciro(2,0.88,0.82,0.90).total+kal.tutar,761);
// kârlılık yalnız bireysel satış ≥ %80 ise (yalnız satış bölümünde)
W(ciro(2,0.79,0.90,1).total, 2000*0.10*0.5); W(ciro(2,0.80,0,1).total, 2000*0.35*0.5*0.5+2000*0.25*0.5);
W(c.p27Ciro(2000,4,[{kod:'karlilik',w:0.25,oran:1}],false).total,500);
// kalite: her kriter en çok %100; düşen kriter paydadan çıkar; ölçülebilen <%70 → otomatik ödeme yok
let k=c.p27Kalite(2000,0.40,[{w:0.2,oran:1.5,durum:'ok'},{w:0.1,oran:0.5,durum:'ok'},{w:0.1,oran:null,durum:'yok'}]);
W(k.puan,(0.2*1+0.1*0.5)/0.3); W(k.olculen,0.75); assert(!k.kararGerekli); W(k.tutar,2000*0.40/4*k.puan);
k=c.p27Kalite(2000,0.40,[{w:0.2,oran:1,durum:'ok'},{w:0.2,oran:null,durum:'yok'}]); assert(k.kararGerekli); W(k.olculen,0.5);
// bekleyen (yönetici eksiği) → çeyrek hesaplanmaz; personel eksiği (süresi dolmuş) → sıfır
k=c.p27Kalite(2000,0.40,[{kod:'yonetici',w:0.2,oran:null,durum:'bekliyor'},{w:0.2,oran:1,durum:'ok'}]); assert(k.bekliyor.length===1); W(k.tutar,0);
k=c.p27Kalite(2000,0.40,[{w:0.2,oran:null,durum:'sifir'},{w:0.2,oran:1,durum:'ok'}]); W(k.puan,0.5); W(k.tutar,0);
// aşım: yalnız >%100, tavan %150; kârlılık aşımı bireysel satış ≥%80 ister
const as=(bir,kar)=>c.p27Asim(2000,[{kod:'birey_hedef',w:0.35,oran:bir},{kod:'karlilik',w:0.25,oran:kar}],true,1.5);
W(as(1.2,1.1),2000*(0.35*0.2+0.25*0.1)); W(as(2,1),2000*0.35*0.5); W(as(0.79,1.3),0);
// ödeme: ciro yıl başından − ödenen ciro (eksiye düşmez) + bu çeyreğin kalitesi
W(c.p27Odeme(600,400,111).odenecek, 200+111); W(c.p27Odeme(300,400,111).odenecek, 111); W(c.p27Odeme(300,400,111).devir,100);
console.log('✅ 2027 kural çekirdeği testleri geçti');
