'use strict';
(() => {
const {recipes,archive}=window.TABLE_DATA;
const norm=t=>String(t??'').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replaceAll('ß','ss').trim();
const alias={feige:'feigen',karotte:'karotte karotten rübe möhre möhren',rande:'rote bete rote beete',kale:'grünkohl',ei:'eier hühnerei',pilz:'pilze champignon champignons',zucchetti:'zucchini zucchini',peperoni:'paprika paprikaschote',broccoli:'brokkoli',dorsch:'kabeljau',thon:'thunfisch',quark:'magerquark',suess:'süsskartoffeln süßkartoffel',nuss:'walnuss walnüsse nüsse',kicher:'kichererbsen',hafer:'hafer',pasta:'nudel nudeln spaghetti',tofu:'naturtofu',erdnussbutter:'erdnussmus',banane:'bananen',apfel:'äpfel',orange:'orangen',erdbeere:'erdbeeren',gurke:'gurken',birne:'birnen',brot:'brot weizen',blattsalat_mangold:'mangold',gries:'weizen',feta:'feta',raeucher:'tofu',garnele:'crevetten shrimps',mozza:'mozzarella',tomate:'tomaten',bohne:'bohnen',kartoffel:'kartoffeln',mandel:'nüsse',hasel:'nüsse',pistazie:'nüsse'};
const dict=new Map();
for(const r of [...recipes,...archive]) for(const i of r.items)dict.set(i.key,i);
const terms=new Map([...dict].map(([k,i])=>[k,norm([i.name,i.label,alias[k],i.allergen].join(' ')).replace(/[()·,/-]/g,' ')]));
const list=s=>[...new Set(String(s||'').split(/[,;\n]+/).map(norm).filter(Boolean))];
function hit(i,q){
 const t=terms.get(i.key)||norm(i.name);
 if(['ei','eier','reis','öl','salz','mais'].map(norm).includes(q))return t.split(/\s+/).includes(q)||(q==='reis'&&i.key==='reis')||(q==='ol'&&['oliven','raps'].includes(i.key));
 return t.includes(q);
}
function foodMatch(r,q){return r.items.some(i=>hit(i,q))}
const limited=(x,lo,hi)=>(lo===''||lo==null||x>=+lo)&&(hi===''||hi==null||x<=+hi);
function match(r,f){
 const p=f.person==='B'?'B':'A';
 return (!f.cat||f.cat===r.category)&&(!f.meal||f.meal===r.meal)&&
 (!f.tofu||r.items.some(i=>['tofu','raeucher'].includes(i.key)))&&
 limited(r.minutes,'',f.time)&&limited(r['kcal'+p],f.min,f.max)&&limited(r['fiber'+p],f.fmin,f.fmax)&&
 !list(f.no).some(q=>foodMatch(r,q))&&list(f.yes).every(q=>foodMatch(r,q))&&
 norm(f.q).split(/[\s,]+/).every(w=>!w||norm(r.title).includes(w)||foodMatch(r,w));
}
function tally(r,p,key){
 const sum=r.items.reduce((s,i)=>s+i[p==='A'?'grams':'grams2']*(i[key+'100']||0)/100,0);
 return key==='kcal'?Math.round(sum+1e-8):Math.round((sum+1e-8)*10)/10;
}
function explain(r,p){
 const unit=p==='A'?'grams':'grams2',k=tally(r,p,'kcal'),f=tally(r,p,'fiber'),pr=tally(r,p,'protein');
 const best=key=>[...r.items].sort((a,b)=>b[unit]*(b[key+'100']||0)-a[unit]*(a[key+'100']||0))[0];
 const a=best('protein'),b=best('fiber'),cal=best('kcal');
 const qualifier=r.items.some(i=>i.fiber100==null)?' (ohne nicht bezifferte Spuren)':'';
 const nutrient=f>=4?'Von rund '+f+' g Ballaststoffen'+qualifier+' stammen etwa '+Math.round(b[unit]*b.fiber100/10)/10+' g aus der Zutat „'+b.label+'“. ':'';
 const protein=pr>=8?'Die Portion liefert etwa '+pr+' g Eiweiss. Davon kommen rund '+Math.round(a[unit]*a.protein100/10)/10+' g von „'+a.label+'“. ':'';
 const fruit=!nutrient&&!protein?'Mit '+cal[unit]+' g '+cal.label+' liefert die Portion rund '+f+' g Ballaststoffe'+qualifier+' und '+pr+' g Protein. ':'';
 const small=k<250?'Als kleine Mahlzeit oder Ergänzung einplanen. Für eine Hauptmahlzeit je nach Bedarf mit weiteren Lebensmitteln kombinieren.':
 k>=600?'Energiereiche Portion. Auf „'+cal.label+'“ entfallen allein rund '+Math.round(cal[unit]*cal.kcal100/100)+' kcal. Die abgewogene Menge hilft beim Einplanen.':
 'Für die Planung lohnt sich ein Blick auf die grösste Energiequelle. Auf '+cal.label+' entfallen davon etwa '+Math.round(cal[unit]*cal.kcal100/100)+' kcal.';
 const benefit=r.items.some(i=>['weissbohne','kicher','linse','rotlinse','schwarz','bohne','edamame'].includes(i.key))?'Hülsenfrüchte bringen pflanzliches Eiweiss und Ballaststoffe in dieselbe Mahlzeit. ':r.items.some(i=>['hafer','knaecke','flour','brot','reis','pasta'].includes(i.key))?'Das Vollkorngetreide liefert neben Stärke auch Ballaststoffe. ':r.items.some(i=>['tofu','raeucher','tempeh'].includes(i.key))?'Soja sorgt für Abwechslung bei den pflanzlichen Eiweissquellen. ':r.items.some(i=>['lachs','seelachs','forelle','dorsch','thon','garnele','muschel','sardine'].includes(i.key))?'Fisch oder Meeresfrüchte ergänzen die pflanzlichen Zutaten um Eiweiss. ':r.meal==='b'&&r.items.some(i=>['apfel','birne','mango','pfirsich','banane','aprikose','heidel','brombeer','himbeer','ananas'].includes(i.key))?'Das Fruchtfleisch bleibt erhalten und trägt Ballaststoffe bei. ':'Die Mengen lassen sich auf den persönlichen Bedarf abstimmen. ';
 return (benefit+nutrient+protein+fruit+small).replace(/(\d)\.(\d)/g,'$1,$2');
}
const sides='apfel banane heidel birne pfirsich erdbeere orange aprikose mango gurke karotte radies tomate rucola'.split(' ');
function suggest(have,pantry,no,offset=0) {
 const q=list(have),base=list(pantry);
 if(!q.length)return;
 const ranked=recipes.filter(r=>match(r,{no})).map(r=>{
  const found=q.filter(w=>foodMatch(r,w)),need=r.items.filter(i=>i.key!=='wasser'&&![...q,...base].some(w=>hit(i,w)));
  return {r,found,points:found.length*100-need.length*4-r.minutes*.04};
 }).filter(x=>x.found.length).sort((a,b)=>b.points-a.points);
 if(!ranked.length)return;
 const selected=ranked[offset%ranked.length],source=selected.r;
 const r=JSON.parse(JSON.stringify(source));
 const side=sides.map(k=>dict.get(k)).find(i=>i&&!r.items.some(t=>t.key===i.key)&&q.some(w=>hit(i,w))&&!list(no).some(w=>hit(i,w)));
 if(side){
  r.items.push({...side,grams:80,grams2:65});
  const prep={
   apfel:'Apfel waschen, vierteln, Kerngehäuse entfernen und die Viertel in Spalten schneiden.',
   banane:'Banane schälen und in Scheiben schneiden.',heidel:'Heidelbeeren verlesen, waschen und ganz lassen.',
   birne:'Birne waschen, vierteln, das Kerngehäuse entfernen und die Viertel dünn schneiden.',
   pfirsich:'Pfirsich waschen, halbieren, Stein entfernen und in Spalten schneiden.',
   erdbeere:'Erdbeeren waschen, Blattansatz entfernen und halbieren.',
   orange:'Orange schälen und in Filets teilen. Weisse Häute und allfällige Kerne entfernen.',
   aprikose:'Aprikosen waschen, halbieren und entsteinen.',mango:'Mango schälen, Fruchtfleisch vom Stein lösen und würfeln.',
   gurke:'Gurke waschen und in Scheiben schneiden.',karotte:'Rüebli waschen, schälen und in dünne Stifte schneiden.',
   radies:'Radieschen waschen, Wurzeln und Blattansatz entfernen und in Scheiben schneiden.',
   tomate:'Tomaten waschen, den Stielansatz entfernen und die Tomaten in Schnitze schneiden.',
   rucola:'Rucola verlesen, waschen und trocken schleudern.'
  };
  r.steps.unshift(prep[side.key]+' Nur die essbaren Anteile abwiegen und als frische Beilage servieren.');r.times.unshift(4);r.minutes+=4;
 }
 r.baseID=source.id;
 r.title=source.title+(side?' + '+side.label:'');
 for(const p of ['A','B'])for(const v of ['kcal','fiber','protein'])r[v+p]=tally(r,p,v);
 r.id='local-'+Date.now()+'-'+Math.random().toString(36).slice(2);
 r.inventory={used:[],pantry:[],missing:[],unused:q.filter(w=>!foodMatch(r,w))};
 for(const i of r.items)r.inventory[q.some(w=>hit(i,w))?'used':i.key==='wasser'||base.some(w=>hit(i,w))?'pantry':'missing'].push(i.label);
 return r;
}
window.Kitchen={list,match,foodMatch,tally,explain,suggest,dict};
})();
