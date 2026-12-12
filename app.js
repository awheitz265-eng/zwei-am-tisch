'use strict';
(() => {
const $=(id)=>document.getElementById(id), main=$('main'), dialog=$('sheet'), details=$('sheet-body'), notice=$('notice');
const groups={eu:'Europa',asia:'Asien',sud:'Südamerika',mild:'Milde Küche',gut:'Darmgesundheit'}, meals={b:'Frühstück',l:'Mittagessen',d:'Abendessen'}, keys=Object.keys(meals);
const data=window.TABLE_DATA||{}, recipes=Array.isArray(data.recipes)?data.recipes:[], lookup=new Map([...recipes,...data.archive].map(r=>[String(r.id),r]));
const esc=(v)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fold=(v)=>String(v??'').toLocaleLowerCase('de-CH').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/ß/g,'ss');
const num=(v)=>v!==''&&v!=null&&Number.isFinite(Number(v))?Number(v):null;
const fmt=(n)=>new Intl.NumberFormat('de-CH',{maximumFractionDigits:1}).format(n), energy=(n)=>n==null?'nicht verfügbar':fmt(n)+' kcal';
const fibre=(r,p)=>num(p==='B'?r?.fiberB:r?.fiberA);
const fibreText=(r,p)=>{const f=fibre(r,p);return f==null?'nicht verfügbar':fmt(f)+' g';};
const grammar=(item,p)=>num(p==='B'?(item.grams2??item.grams):item.grams);
const kcal=(r,p)=>{if(!r?.items?.length)return null;let sum=0;for(const item of r.items){const n=num(item.kcal100), g=grammar(item,p);if(n==null||g==null)return null;sum+=n*g/100;}return Math.round(sum+1e-8);};
const dayKey=(d)=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const asDay=(s)=>new Date(s+'T12:00:00');
const plus=(s,n)=>{const d=asDay(s);d.setDate(d.getDate()+n);return dayKey(d);};
const today=dayKey(new Date()), week=(s)=>{const off=(asDay(s).getDay()+6)%7;return Array.from({length:7},(_,i)=>plus(s,i-off));};
const dayLabel=(s,short=false)=>new Intl.DateTimeFormat('de-CH',short?{weekday:'short',day:'numeric'}:{weekday:'long',day:'numeric',month:'long'}).format(asDay(s));
const name=(p)=>state.names[p]||'Person '+p;
let saved={};
try { const t=JSON.parse(localStorage.getItem('zwei-am-tisch-v4')||localStorage.getItem('zwei-am-tisch-v1')||'{}'); if(t&&typeof t==='object')saved=t; } catch {}
const {foodMatch,match,dict,list,tally,explain,suggest}=Kitchen;
const state={...saved,plan:saved.plan&&typeof saved.plan==='object'&&!Array.isArray(saved.plan)?saved.plan:{},names:{A:saved.names?.A||'',B:saved.names?.B||''},targets:{A:num(saved.targets?.A),B:num(saved.targets?.B)},favourites:Array.isArray(saved.favourites)?saved.favourites:[],own:Array.isArray(saved.own)?saved.own:[],checked:saved.checked||{},no:String(saved.no||'')};
for(const r of state.own)lookup.set(r.id,r);
let noticeID;
function say(s){notice.textContent=s;clearTimeout(noticeID);noticeID=setTimeout(()=>notice.textContent='',4400)}
function save(){try{localStorage.setItem('zwei-am-tisch-v4',JSON.stringify(state));return true}catch{say('Speicher blockiert oder voll. Änderungen gelten nur vorübergehend.');return false}}
const blankBrowse=(meal='',p='A')=>({q:'',yes:'',no:state.no,time:'',cat:'',meal,min:'',max:'',fmin:'',fmax:'',person:p,tofu:false,sort:''});
let date=today,planMode='day',person='both',listMax=18,focusOrigin=null,active='',planFilter={profile:'A',min:'',max:''},browse=blankBrowse(),pickerSlot=null,currentRecipe=null,proposal=null,shopping=null;
const opt=(v,t,current)=>'<option value="'+esc(v)+'"'+(v===current?' selected':'')+'>'+esc(t)+'</option>';
const selectOptions=(obj,current)=>Object.entries(obj).map(([k,t])=>opt(k,t,current)).join('');
const sourceList=(items)=>'<ul>'+items.filter(s=>s?.name&&/^https:\/\//.test(s?.url||'')).map(s=>'<li><a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.name)+'</a>'+(s.note?' · '+esc(s.note):'')+'</li>').join('')+'</ul>';

const bad=(a,b)=>num(a)!=null&&num(b)!=null&&Number(a)>Number(b);
const titleFor=r=>esc(r.title);
const chip=(k,s,pressed)=>'<button type="button" class="chip" '+k+' aria-pressed="'+pressed+'">'+esc(s)+'</button>';
const input=(name,label,type='text',placeholder='')=>'<label>'+label+'<input name="'+name+'" type="'+type+'" '+(type==='number'?'min="0" step="any" inputmode="decimal"':'')+' placeholder="'+esc(placeholder)+'" value="'+esc(browse[name])+'"></label>';
const star=r=>'<button type="button" class="heart" aria-pressed="'+state.favourites.includes(r.id)+'" aria-label="Favorit für '+titleFor(r)+'" data-star="'+esc(r.id)+'">'+glyph('meine')+'</button>';
function card(r,p){
 return '<article class="card '+r.category+'"><button class="tile" data-recipe="'+esc(r.id)+'">'+foodArt(r)+'<span class="info"><span class="eyebrow">'+groups[r.category]+' · '+meals[r.meal]+'</span><b>'+titleFor(r)+'</b><span class="metrics">'+glyph('clock')+r.minutes+' Min. <i></i> '+kcal(r,p)+' kcal'+(r.category==='gut'?' · '+fibreText(r,p)+' Fasern':'')+'</span></span></button>'+star(r)+'</article>';
}
const filterHint='Ausschlüsse gelten auch für neue Plan- und Vorratsvorschläge. Zutaten und Produktetikett immer prüfen. Keine Allergenprüfung.';
function home(){
 const filterOpen=['yes','no','time','min','max','fmin','fmax','meal'].some(k=>browse[k]);
 main.innerHTML=(pickerSlot?'<div class="bar"><h1>'+meals[pickerSlot.meal]+' wählen</h1><button class="quiet" data-cancel-pick>Abbrechen</button></div>':
 '<section class="hero"><div><p class="eyebrow">1 000 Rezepte · 5 Küchen</p><h1>Was kochen<br>wir heute?</h1><button class="lime" data-view="vorrat">'+glyph('vorrat')+' Aus dem Vorrat</button></div>'+heroArt+'</section>')+
 '<form id="search" autocomplete="off"><div class="search">'+glyph('search')+'<input type="search" name="q" aria-label="Rezept oder Zutat" value="'+esc(browse.q)+'" placeholder="Rezept oder Zutat"><button type="button" id="filters" aria-controls="options" aria-expanded="'+filterOpen+'">'+glyph('filter')+'Filter</button></div>'+
 '<div class="strip" aria-label="Küche">'+chip('data-cuisine=""','Alle',!browse.cat)+Object.keys(groups).map(k=>chip('data-cuisine="'+k+'"',groups[k],browse.cat===k)).join('')+chip('data-tofu','Nur Tofu',browse.tofu)+'</div>'+
 '<div id="options" class="box" '+(filterOpen?'':'hidden')+'><div class="filters">'+input('yes','Mit allen Zutaten','text','Tofu, Spinat')+input('no','Ohne diese Zutaten','text','Nüsse, Sellerie')+
 '<label>Mahlzeit<select name="meal">'+opt('','Alle',browse.meal)+selectOptions(meals,browse.meal)+'</select></label>'+input('time','Max. Minuten gesamt','number')+input('min','Ab kcal pro Portion','number')+input('max','Bis kcal pro Portion','number')+input('fmin','Ab g Ballaststoffe','number')+input('fmax','Bis g Ballaststoffe','number')+'<label>Werte je Portion<select name="person">'+opt('A',name('A'),browse.person)+opt('B',name('B'),browse.person)+'</select></label></div><p class="tiny">Zutaten mit Komma trennen. '+filterHint+'</p><button type="button" class="quiet" id="remember">Ausschlüsse lokal merken</button></div>'+
 '<div class="bar"><h2 id="result" role="status"></h2><button type="reset" class="link">Zurücksetzen</button><label><select aria-label="Sortierung" name="sort">'+selectOptions({'':'Empfohlen',time:'Schnell zuerst',cal:'Weniger kcal',fibre:'Mehr Fasern'},browse.sort)+'</select></label></div></form><div id="status"></div><div id="cards"></div>';
 const form=$('search');
 $('filters').onclick=()=>{$('options').hidden=!$('options').hidden;$('filters').setAttribute('aria-expanded',!$('options').hidden)};
 $('remember').onclick=()=>{state.no=browse.no;if(save())say('Ausschlüsse gespeichert.')};
 form.addEventListener('submit',e=>e.preventDefault());
 form.addEventListener('input',()=>{Object.assign(browse,Object.fromEntries(new FormData(form)));listMax=18;renderCards()});
 form.addEventListener('reset',e=>{e.preventDefault();browse=blankBrowse(pickerSlot?.meal||'');listMax=18;home();$('search').elements.q.focus()});
 renderCards();
}
const selections=['tofu-asia-07','gut-105','eu-001-1','neu-sud-011','neu-mild-085','neu-eu-036'];
const ordered=[...selections.map(id=>lookup.get(id)).filter(Boolean),...recipes.filter(r=>!selections.includes(r.id))];
function renderCards(){
 const invalid=bad(browse.min,browse.max)||bad(browse.fmin,browse.fmax)||['time','max','min','fmin','fmax'].some(k=>num(browse[k])<0);
 const pool=invalid?[]:ordered.filter(r=>match(r,browse)&&(!pickerSlot||r.category!=='mild'));
 const p=browse.person;
 if(browse.sort)pool.sort((a,b)=>browse.sort==='time'?a.minutes-b.minutes:browse.sort==='cal'?kcal(a,p)-kcal(b,p):fibre(b,p)-fibre(a,p));
 $('search').querySelector('[type=reset]').hidden=!Object.entries(browse).some(([k,v])=>k==='person'?v!=='A':k==='no'?v!==state.no:!!v);
 $('result').textContent=invalid?'Filter prüfen':pool.length+' '+(pool.length===1?'Rezept':'Rezepte');
 document.querySelectorAll('[data-cuisine]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cuisine===browse.cat));
 main.querySelector('[data-tofu]').setAttribute('aria-pressed',browse.tofu);
 const hints=[browse.yes?'Mit '+browse.yes:'',browse.no?'Ohne '+browse.no:'',browse.time?'Bis '+browse.time+' Min.':'',browse.min||browse.max?(browse.min||0)+'–'+(browse.max||'∞')+' kcal':'',browse.meal?meals[browse.meal]:'',browse.fmin||browse.fmax?(browse.fmin||0)+'–'+(browse.fmax||'∞')+' g Fasern':'',browse.person==='B'?name(p):''].filter(Boolean);
 $('status').innerHTML=invalid?'<p role="alert">Nur positive Werte verwenden. Untergrenze und Obergrenze prüfen.</p>':(hints.length?'<p class="tiny">'+esc(hints.join(' · '))+'</p>':'')+(browse.cat==='gut'?'<p class="note">Mindestens 6 g Ballaststoffe pro Portion und drei Pflanzenzutaten. Ballaststoffe nach eigener Verträglichkeit schrittweise steigern. Keine garantierte Wirkung auf das Mikrobiom.</p>':'')+(browse.cat==='mild'?'<p class="note">Milde Ideen für den Alltag. Verträglichkeit ist individuell. Diese Gerichte sind von der automatischen Planung ausgenommen.</p>':'');
 $('cards').innerHTML=pool.length?'<div class="cards">'+pool.slice(0,listMax).map(r=>card(r,p)).join('')+'</div>'+(pool.length>listMax?'<button class="quiet more" data-more="all">Weitere Rezepte laden</button>':''):invalid?'':'<div class="empty">Kein Treffer. Versuche eine einzelne Zutat oder erweitere die Zeitspanne.</div>';
}
function showSheet(html,origin){
 const opening=!dialog.open;
 if(opening)focusOrigin=origin||document.activeElement;
 details.innerHTML=html;dialog.scrollTop=0;
 if(opening)dialog.showModal();
 details.querySelector('h2')?.focus();
}
const closeSheet=()=>{if(dialog.open)dialog.close();};
dialog.addEventListener('close',()=>{currentRecipe=null;const origin=focusOrigin;focusOrigin=null;if(origin?.isConnected)origin.focus();else main.focus();});
$('close-sheet').addEventListener('click',closeSheet);
const h2=(s)=>'<h2 tabindex="-1">'+esc(s)+'</h2>';


const inv=r=>'<section class="note"><strong>Abgleich für beide Portionen</strong>'+[['used','Aus deinem Vorrat'],['pantry','Grundvorrat'],['missing','Noch besorgen'],['unused','Nicht verwendet']].map(([k,label])=>'<p><b>'+label+'</b><br>'+esc(r.inventory[k].join(' · ')||'–')+'</p>').join('')+'<small>Mengen und Produkt vor dem Kochen abgleichen. Wasser gilt als vorhanden.</small></section>';
function recipeDetail(r,origin){
 currentRecipe=r;
 const both=person==='both',ps=both?['A','B']:[person];
 const qty=(i)=>both?i.grams+i.grams2:grammar(i,person);
 const fact=p=>'<div><b>'+esc(name(p))+' · etwa '+energy(kcal(r,p))+'</b><br>'+fmt(tally(r,p,'protein'))+' g Protein · '+fibreText(r,p)+' Ballaststoffe<p>'+esc(explain(r,p))+'</p></div>';
 showSheet('<p class="eyebrow">'+groups[r.category]+' · '+meals[r.meal]+' · '+r.minutes+' Min. gesamt</p>'+h2(r.title)+
 (r.archive?'<p class="note">Frühere Fassung aus deinem Plan. Sie zählt separat zum Archiv.</p>':'')+
 '<div class="row segment">'+['A','B','both'].map(p=>chip('data-person="'+p+'"',p==='both'?'Für zwei':name(p),p===person)).join('')+'</div>'+
 '<p class="portion-summary">'+ps.map(p=>esc(name(p))+' · '+energy(kcal(r,p))).join(' &nbsp; / &nbsp; ')+' <small>geschätzt</small></p>'+
 (r.inventory?inv(r):'')+
 '<div class="row"><button class="primary" data-cook="0">Schritt für Schritt</button>'+(r===proposal?'<button class="quiet" data-store>Vorschlag speichern</button>':star(r))+'</div>'+
 '<h3>Zutaten</h3><p class="tiny">Alle Mengen in Gramm, auch Flüssigkeiten. '+(both?'Die letzte Spalte ist die Gesamtmenge. Für exakte Einzelportionen getrennt abwiegen und zubereiten.':'Nur die gewählte Portion abwiegen.')+'</p>'+
 '<table><thead><tr><th>Zutat</th>'+ps.map(p=>'<th>'+esc(name(p))+'</th>').join('')+(both?'<th>Beide</th>':'')+'</tr></thead><tbody>'+r.items.map(i=>'<tr><td>'+esc(i.name)+'</td>'+ps.map(p=>'<td>'+fmt(grammar(i,p))+'</td>').join('')+(both?'<td><strong>'+fmt(qty(i))+'</strong></td>':'')+'</tr>').join('')+'</tbody></table>'+
 '<p class="tiny">Beim Zubereiten benötigtes Wasser zum Kochen, Dämpfen und Abgiessen wird separat im Schritt angegeben. Die Gesamtzeit setzt die angegebenen Garzustände voraus. Warme Komponenten bis zum Servieren bei mindestens 60 °C halten.</p>'+
 '<h3>Zubereitung</h3><ol class="steps">'+r.steps.map((s,i)=>'<li><b>'+r.times[i]+' Min.</b> '+esc(s)+'</li>').join('')+'</ol>'+
 '<section class="note"><h3>Was die Portion liefert</h3>'+ps.map(fact).join('')+'<p class="tiny">Schätzwerte. Für das Gewicht zählen das gesamte Essmuster, die Energiemenge über längere Zeit und Bewegung. Ein Gericht allein bewirkt keine Gewichtsabnahme.</p></section>'+
 '<details><summary>Rechenweg und Quellen</summary><p>Gramm × kcal je 100 g ÷ 100. Alle Beiträge werden je Portion addiert und erst am Schluss gerundet. Die angezeigten Zwischensummen sind gerundet.</p>'+
 r.items.map(i=>'<p class="tiny"><b>'+esc(i.name)+'</b><br>'+ps.map(p=>esc(name(p))+' · '+grammar(i,p)+' × '+i.kcal100+' ÷ 100 ≈ '+fmt(grammar(i,p)*i.kcal100/100)+' kcal').join('<br>')+'<br>BLV #'+i.sourceId+' · '+esc(i.sourceName)+' · '+i.protein100+' g Protein und '+(i.fiber100==null?'&lt;0,5':i.fiber100)+' g Fasern je 100 g</p>').join('')+'<p>Ballaststoffspuren ohne Zahlenwert bei Tofu bleiben in der Summe offen. Markenwerte und Kochverluste können abweichen.</p>'+sources()+'</details>'+
 '<p class="tiny">'+(r.allergens?.length?'Hinweise aus der Liste – '+esc(r.allergens.join(', '))+'. ':'')+'Allergene und Spuren auf jeder Packung prüfen. Der Filter bietet keine Sicherheitsgarantie.</p>'+
 '<details><summary>Hygiene und Reste</summary><p>Fisch und Meeresfrüchte unter 5 °C lagern, strengere Etikettangaben beachten. Getrennte Bretter benutzen. Hände vor und nach Kontakt mit rohem Fisch oder Ei gründlich waschen. Eier vollständig stocken lassen. Fisch, Eier und aufgewärmte Speisen überall mindestens 2 Minuten auf 70 °C erhitzen.</p><p>Reste in flachen Behältern rasch abkühlen, abgedeckt unter 5 °C aufbewahren und spätestens am Folgetag aufbrauchen. Verbrauchsdatum und kürzere Herstellerhinweise beachten. Bei zweifelhafter Kühlung entsorgen.</p></details>'+
 (r.category==='mild'?'<p class="note">Milde Alltagsidee. Kein Kostaufbauplan. In der automatischen Planung ausgelassen.</p>':'')+
 (r===proposal?'':'<hr><form id="add-form"><div class="filters"><label>Datum<input type="date" required name="day" value="'+esc(pickerSlot?.date||date)+'"></label><label>Mahlzeit<select name="meal">'+selectOptions(meals,pickerSlot?.meal||r.meal)+'</select></label></div><button class="primary" type="submit">Für beide einplanen</button></form>'),origin);
 $('add-form')?.addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.currentTarget),d=f.get('day'),m=f.get('meal');if(!d||!keys.includes(m))return;
  if(state.plan[d]?.[m]&&state.plan[d][m]!==String(r.id)&&!confirm('Das bereits geplante Gericht ersetzen?'))return;
  (state.plan[d]??={})[m]=String(r.id);date=d;const persisted=save();pickerSlot=null;closeSheet();navigate('plan');if(persisted)say(r.title+' eingeplant.');
 });
}
function dayInfo(d){const slots=state.plan[d]||{}, chosen=keys.map(m=>lookup.get(slots[m])).filter(Boolean);return {count:chosen.length,totals:Object.fromEntries(['A','B'].map(p=>{const a=chosen.map(r=>kcal(r,p));return [p,a.length&&!a.includes(null)?a.reduce((s,n)=>s+n,0):null];}))};}
function weekMatches(d){const lo=num(planFilter.min),hi=num(planFilter.max);if(lo==null&&hi==null)return true;const x=dayInfo(d);const n=x.totals[planFilter.profile];return x.count===3&&n!=null&&(lo==null||n>=lo)&&(hi==null||n<=hi);}
function makeDay(d){const info=dayInfo(d), refs=['A','B'].filter(p=>state.targets[p]!=null);return '<section class="box plan-day"><p class="eyebrow red">'+(d===today?'Heute':'Menü')+'</p><h3>'+esc(dayLabel(d))+'</h3>'+
 keys.map(m=>{const r=lookup.get(state.plan[d]?.[m]);return '<div class="slot"><div><p class="tiny">'+esc(meals[m])+'</p>'+(r?'<button class="link" type="button" data-recipe="'+esc(r.id)+'">'+titleFor(r)+'</button>':'<p>Noch offen</p>')+'</div><div class="row"><button class="quiet" type="button" data-pick="'+m+'" data-day="'+d+'">'+(r?'Tauschen':'Wählen')+'</button>'+(r?'<button type="button" class="quiet" data-remove="'+m+'" data-day="'+d+'" aria-label="'+esc(meals[m])+' entfernen">×</button>':'')+'</div></div>';}).join('')+
 '<div class="plan-total">'+['A','B'].map(p=>'<div class="total"><span class="tiny">'+esc(name(p))+'</span><b>'+(info.count===0?'–':energy(info.totals[p]))+'</b></div>').join('')+'</div><p class="tiny">Schätzung · '+info.count+' von 3 Mahlzeiten geplant. Nicht eingeplante Speisen und Getränke fehlen.</p>'+
 (refs.length?'<p class="tiny refs">Eingetragene Tagesreferenz · '+refs.map(p=>esc(name(p))+' '+energy(state.targets[p])).join(' · ')+'</p>':'')+'</section>';}
function renderPlanDays(){
 const el=$('plan-days');if(planMode==='day'){el.innerHTML=makeDay(date);return;}
 if(bad(planFilter.min,planFilter.max)){el.innerHTML='<p class="error">Die Untergrenze liegt über der Obergrenze.</p>';return;}
 const ds=week(date).filter(weekMatches);
 el.innerHTML=ds.length?ds.map(makeDay).join(''):'<div class="empty">Kein vollständiger Tagesplan in diesem Bereich. Entferne den Filter, um offene Tage zu sehen.</div>';
}
function plan(){
 const ds=week(date);
 main.innerHTML='<section class="intro"><p class="eyebrow red">Euer Tisch · euer Rhythmus</p><h1>Mein Plan</h1><p>Plant einzeln oder füllt freie Plätze mit abwechslungsreichen Vorschlägen. Die automatische Auswahl lässt die milde Küche aus und berücksichtigt eure Ausschlüsse. Aktuell ausgeschlossen – '+esc(browse.no||'nichts')+'.</p></section>'+
 '<div class="plan-top"><div class="segment row" aria-label="Ansicht">'+['day','week'].map(m=>'<button type="button" data-mode="'+m+'" aria-pressed="'+(m===planMode)+'">'+(m==='day'?'Tag':'Woche')+'</button>').join('')+'</div><div class="row"><button class="quiet" type="button" data-week="-7">Vorherige Woche</button><button class="quiet" type="button" data-week="7">Nächste Woche</button></div></div>'+
 '<div class="day-picker" aria-label="Wochentag">'+ds.map(d=>'<button type="button" data-date="'+d+'" aria-label="'+esc(dayLabel(d))+'"'+(date===d?' aria-current="date"':'')+'><small>'+esc(new Intl.DateTimeFormat('de-CH',{weekday:'short'}).format(asDay(d)))+'</small><strong>'+asDay(d).getDate()+'.</strong></button>').join('')+'</div>'+
 '<div class="plan-top"><div class="row"><button class="primary blue" type="button" data-fill="'+planMode+'">'+(planMode==='day'?'Tag':'Woche')+' vorschlagen</button><button class="quiet" type="button" data-shop="'+planMode+'">Einkaufsliste</button></div><button class="link" type="button" data-today>Heute</button></div>'+
 (planMode==='week'?'<details class="box"'+(planFilter.min||planFilter.max?' open':'')+'><summary>Vollständige Tage nach kcal filtern</summary><form id="day-filter" autocomplete="off"><div class="filters"><label>Portion von<select name="profile">'+opt('A',name('A'),planFilter.profile)+opt('B',name('B'),planFilter.profile)+'</select></label><label>Ab kcal pro Tag<input name="min" type="number" min="0" step="1" value="'+esc(planFilter.min)+'"></label><label>Bis kcal pro Tag<input name="max" type="number" min="0" step="1" value="'+esc(planFilter.max)+'"></label></div><p class="tiny">Der Filter zeigt nur bereits geplante Tage mit drei Mahlzeiten. Er ändert und erzeugt keine Pläne.</p><button type="reset" class="quiet">Tagesfilter löschen</button></form></details>':'')+
 '<div id="plan-days" class="plan-days'+(planMode==='day'?' single':'')+'"></div>';
 const f=$('day-filter');
 f?.addEventListener('submit',e=>e.preventDefault());
 f?.addEventListener('input',()=>{planFilter={...planFilter,...Object.fromEntries(new FormData(f))};renderPlanDays();});
 f?.addEventListener('reset',e=>{e.preventDefault();planFilter={profile:'A',min:'',max:''};plan();$('day-filter')?.elements.min.focus();});
 renderPlanDays();
}
function fill(mode){
 const days=mode==='week'?week(date):[date], used=new Set(days.flatMap(d=>Object.values(state.plan[d]||{}))), cats=['eu','asia','sud','gut'];
 const usedFamilies=new Set([...used].map(id=>lookup.get(id)?.family));let added=0;for(const [i,d] of days.entries())for(const [j,m] of keys.entries()){
   if(state.plan[d]?.[m])continue;
   const pool=recipes.filter(r=>r.meal===m&&r.category!=='mild'&&match(r,{no:browse.no})&&!used.has(String(r.id)));
   const fresh=pool.filter(r=>!usedFamilies.has(r.family)), chosen=fresh.length?fresh:pool;const candidate=chosen.filter(r=>r.category===cats[(i+j)%cats.length]);const options=candidate.length?candidate:chosen;
   if(!options.length)continue;
   const r=options[Math.floor(Math.random()*options.length)];
   (state.plan[d]??={})[m]=String(r.id);used.add(String(r.id));usedFamilies.add(r.family);added++;
 }
 if(save())say(added?added+' freie Plätze gefüllt.':'Keine freien Plätze mit passenden Rezepten.');
 plan();
}

function shop(mode,origin){
 const ds=mode==='week'?week(date):[date],rows=new Map();
 for(const d of ds)for(const m of keys)for(const i of lookup.get(state.plan[d]?.[m])?.items||[]){
  if(i.key==='wasser')continue;
  const row=rows.get(i.key)||{...i,amount:0};
  row.amount+=i.grams+i.grams2;rows.set(i.key,row);
 }
 shopping=[...rows.values()].sort((a,b)=>a.name.localeCompare(b.name,'de-CH'));
 const key=mode+ds[0];
 showSheet(h2(mode==='week'?'Wocheneinkauf':'Tageseinkauf')+'<p>Mengen für zwei Personen. Abhaken merkt den aktuellen Bedarf. Bei einer anderen Menge erscheint die Zutat wieder offen.</p>'+
 (shopping.length?shopping.map(i=>'<label class="tick"><input type="checkbox" data-check="'+key+'-'+i.key+'" data-amount="'+i.amount+'" '+(state.checked[key+'-'+i.key]===i.amount?'checked':'')+'><span>'+esc(i.name)+'</span><b>'+i.amount+' g</b></label>').join(''):'<p>Plane zuerst ein Gericht ein.</p>'),origin);
}
function settings(){
 showSheet(h2('Portionen & Referenzen')+'<p>Die Rezepte haben zwei unterschiedlich bemessene Portionen. Vergib bei Bedarf eigene Namen.</p>'+
 '<form id="prefs-form"><div class="filters">'+['A','B'].map(p=>'<label>Name Person '+p+'<input name="name'+p+'" maxlength="24" value="'+esc(state.names[p])+'"></label>').join('')+'</div><hr>'+
 '<h3>Optionale Tagesreferenzen</h3><p class="safety">Nur einen fachlich vereinbarten Wert eintragen. Tiefkalorische Ziele sind nicht für alle geeignet und gehören in fachliche Begleitung. Keine Werte sind voreingestellt. Die App steuert die Planung nicht nach diesen Zielen.</p>'+
 '<div class="filters">'+['A','B'].map(p=>'<label>'+esc(name(p))+' · kcal pro Tag<input name="target'+p+'" type="number" min="1" step="1" value="'+esc(state.targets[p]??'')+'"></label>').join('')+'</div>'+
 '<label class="confirm"><input name="agreed" type="checkbox"> Ich verwende nur mit einer medizinischen oder ernährungsfachlichen Fachperson vereinbarte Tagesziele.</label><p id="prefs-error" class="error" hidden>Bitte bestätige zuerst, dass die eingetragenen Ziele fachlich vereinbart sind. Sonst lasse die Felder leer.</p>'+
 '<button class="primary" type="submit">Speichern</button></form>',$('preferences'));
 $('prefs-form').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.currentTarget);const next={A:num(f.get('targetA')),B:num(f.get('targetB'))};
 if((next.A!=null||next.B!=null)&&!f.has('agreed')){$('prefs-error').hidden=false;return;}
 for(const p of ['A','B'])state.names[p]=String(f.get('name'+p)||'').trim().slice(0,24);
 state.targets=next;const persisted=save();closeSheet();render();if(persisted)say('Einstellungen gespeichert.');});
}
$('preferences').addEventListener('click',settings);

function sources(){return '<p>Bundesamt für Lebensmittelsicherheit und Veterinärwesen BLV, Schweizer Nährwertdatenbank V7.1 vom 01.07.2026. Redaktionelle Kochideen, keine Probeverkostung. Küchen sind als Inspiration zu verstehen.</p>'+sourceList(data.sources)+'<p>Illustrationen sind symbolisch.</p>'+(window.PhotoAssistant?'<p>Für die Fotoerkennung gelten die <a href="scan/NOTICE.txt">Hinweise zur Bildanalyse</a>, <a href="oi/NOTICE.txt">Open Images</a>, <a href="vision/NOTICE.txt">COCO</a> und die <a href="vision/LICENSE.txt">Lizenz</a>.</p>':'')}
$('sources').onclick=()=>showSheet(h2('Quellen & Hinweise')+sources(),$('sources'));
let clockID,deadline=0,seconds=0;
function stopTimer(){clearInterval(clockID);deadline=0}
dialog.addEventListener('close',stopTimer);
function cook(n){
 stopTimer();
 const r=currentRecipe;
 seconds=r.times[n]*60;
 showSheet('<p class="eyebrow">'+esc(r.title)+'</p>'+h2('Schritt '+(n+1)+' von '+r.steps.length)+'<progress value="'+(n+1)+'" max="'+r.steps.length+'"></progress><p class="cooking">'+esc(r.steps[n])+'</p>'+
 '<div class="note"><div class="row"><output id="remaining"></output><button class="primary" id="start">Timer starten</button></div><small>Richtzeit für den Schritt. Garzustand prüfen. Hinweis nur in dieser geöffneten Ansicht.</small></div>'+
 '<div class="row">'+(n?'<button class="quiet" data-cook="'+(n-1)+'">Zurück</button>':'')+(n+1<r.steps.length?'<button class="primary" data-cook="'+(n+1)+'">Weiter</button>':'')+'<button class="link" data-overview>Zum Rezept</button></div><details><summary>Mengen einblenden</summary>'+r.items.map(i=>'<p>'+esc(i.name)+' · '+(person==='both'?i.grams+i.grams2:grammar(i,person))+' g</p>').join('')+'</details>');
 const tick=()=>{
  if(deadline)seconds=Math.max(0,Math.ceil((deadline-Date.now())/1000));
  $('remaining').textContent=seconds?Math.floor(seconds/60)+' min '+String(seconds%60).padStart(2,'0')+' s':'Zeit um';
  if(!seconds){stopTimer();$('start').textContent='Neu starten'}
 };
 $('start').onclick=()=>{
  if(deadline){tick();stopTimer();$('start').textContent='Fortsetzen'}
  else{if(!seconds)seconds=r.times[n]*60;deadline=Date.now()+seconds*1000;clockID=setInterval(tick,500);$('start').textContent='Pause';tick()}
 };tick();
}
function collection(){
 const fav=state.favourites.map(id=>lookup.get(id)).filter(Boolean);
 const grid=rr=>'<div class="cards">'+rr.map(r=>card(r,browse.person)).join('')+'</div>';
 main.innerHTML='<h1>Meine Rezepte</h1><p>Auf diesem Gerät in diesem Browser gespeichert. Beim Löschen der Browserdaten gehen die Einträge verloren.</p><h2>Eigene Vorschläge · '+state.own.length+'</h2>'+
 (state.own.length?grid(state.own):'<p>Speichere deine erste Idee aus dem Vorrat.</p>')+'<button class="primary" data-view="vorrat">Vorrat öffnen</button><h2>Favoriten · '+fav.length+'</h2>'+(fav.length?grid(fav):'<p>Tippe beim Rezept auf das Herz.</p>');
}


let photoSession=null
function releasePhoto(){photoSession?.clear();photoSession=null}
function pantry(){
 let offset=0
 proposal=null
 const quick=['Tomaten','Gurke','Peperoni','Rüebli','Broccoli','Tofu','Ei','Pilz','Zitrone','Apfel','Banane','Orange','Kartoffeln','Quark','Linsen','Spinat']
 main.innerHTML='<p class="eyebrow">Aus deinen Zutaten</p><h1>Was ist noch da?</h1><div id="photo-host"></div>'+
 '<form id="inventory" class="box"><h2>Deine Zutaten</h2>'+
 '<label>Direkt eingeben · mit Komma trennen<textarea id="have" rows="2" placeholder="z. B. Tofu, Broccoli, Rüebli"></textarea></label><div class="foodchips" id="chosen" aria-label="Ausgewählte Zutaten"></div>'+
 '<div class="pickhead"><h3>Schnellauswahl</h3><button id="reset-picks" class="link" type="button" hidden>Leeren</button></div>'+
 '<div class="foodchips" id="quick">'+quick.map(s=>'<button type="button" data-quick="'+s+'" aria-pressed="false">'+s+'</button>').join('')+'</div>'+
 '<div class="filters"><label>Grundvorrat<input id="basic" value="Olivenöl, Rapsöl"></label><label>Ohne Zutaten<input id="exclude" placeholder="z. B. Soja" value="'+esc(browse.no)+'"></label></div>'+
 '<p class="tiny">Wasser gilt als vorhanden. Ausschlüsse gelten für diesen Vorschlag. Etikett und mögliche Spuren immer prüfen.</p><button class="primary" type="submit">Zutaten bestätigen & Idee finden</button><p id="manual-status" role="status" hidden></p></form><section id="idea" aria-live="polite"></section>'
 const input=$('have')
 function invalidate(){proposal=null;offset=0;$('idea').innerHTML='';$('manual-status').hidden=true}
 function unique(words){
  const names=new Map()
  for(const s of words.map(x=>x.trim()).filter(Boolean))if(!names.has(fold(s)))names.set(fold(s),s)
  return [...names.values()]
 }
 const entries=()=>unique(input.value.split(/[,;\n]/))
 function chips(){
  const current=entries()
  $('chosen').innerHTML=current.map((s,j)=>'<button type="button" data-drop="'+j+'" aria-label="'+esc(s)+' entfernen">'+esc(s)+' <span aria-hidden="true">×</span></button>').join('')
  for(const b of $('quick').children)b.setAttribute('aria-pressed',current.some(s=>fold(s)===fold(b.dataset.quick)))
  $('reset-picks').hidden=!current.length
  photoSession?.sync()
 }
 function set(words){input.value=unique(words).join(', ');invalidate();chips()}
 function append(words){set([...entries(),...words])}
 $('quick').onclick=e=>{
  const b=e.target.closest('[data-quick]');if(!b)return
  const key=b.dataset.quick
  if(b.getAttribute('aria-pressed')==='true')set(entries().filter(x=>fold(x)!==fold(key)))
  else append([key])
 }
 $('chosen').onclick=e=>{
  const b=e.target.closest('[data-drop]');if(!b)return
  const j=Number(b.dataset.drop),items=entries()
  items.splice(j,1);set(items)
  const group=$('chosen').children
  ;(group[Math.min(j,group.length-1)]||input).focus({preventScroll:true})
 }
 $('reset-picks').onclick=()=>{set([]);input.focus()}
 $('inventory').oninput=()=>{invalidate();chips()}
 if(window.PhotoAssistant)photoSession=window.PhotoAssistant({$,esc,glyph,fold,list,invalidate,append})
 function propose(){
  const next=suggest($('have').value,$('basic').value,$('exclude').value,offset++);
  proposal=next;
  $('idea').innerHTML=next?'<h2>Dein Vorschlag</h2><p class="tiny">Aus dem Kochbuch'+(next.steps.length!==lookup.get(next.baseID).steps.length?' mit zusätzlicher frischer Beilage':'')+' · '+next.minutes+' Min. · '+kcal(next,'A')+' kcal für '+esc(name('A'))+'</p><h3>'+titleFor(next)+'</h3>'+inv(next)+'<div class="row"><button data-proposal class="quiet">Rezept ansehen</button><button data-store class="primary">Idee speichern</button><button id="other" class="link">Andere Idee</button></div>':'<p class="note">Kein passendes Rezept. Mindestens eine bekannte Zutat eingeben, zum Beispiel Apfel oder Tofu. Ausschlüsse prüfen.</p>';
  if(next)$('other').onclick=propose;
  $('idea').scrollIntoView({block:'nearest'});
 }
 $('inventory').onsubmit=e=>{
  e.preventDefault()
  if(!entries().length){
   $('manual-status').hidden=false
   $('manual-status').textContent=photoSession?.hasPending()?'Prüfe und übernimm die Fototreffer oder wähle eigene Zutaten.':'Wähle mindestens eine Zutat oder gib sie ein.'
   if(photoSession?.hasPending())$('review').scrollIntoView({block:'center'})
   else input.focus()
   return
  }
  const pending=photoSession?.hasPending()
  photoSession?.clear()
  photoSession?.message(pending?'Unbestätigte Vorschläge verworfen. Es zählen nur deine Eingaben.':'Deine Zutaten wurden übernommen.')
  propose()
 }
}
window.addEventListener('pagehide',()=>photoSession?.clear())
document.addEventListener('visibilitychange',()=>{if(document.hidden)photoSession?.stopCamera()})
for(const event of ['offline','online'])window.addEventListener(event,()=>photoSession?.message('Manuelle Eingabe ist verfügbar.'))
function render(){
 if(active==='plan')plan();else if(active==='vorrat')pantry();else if(active==='meine')collection();else home();
 for(const a of $('nav').querySelectorAll('a'))if(a.dataset.view===active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
}
function navigate(v,focus=true){releasePhoto();closeSheet();active=v;if(location.hash!=='#'+v)history.pushState(null,'','#'+v);render();if(focus){main.focus({preventScroll:true});window.scrollTo(0,0)}}
function route(){const v=location.hash.slice(1);if(v==='main'&&active)return;if(v==='darmgesundheit')browse.cat='gut';if(v==='fasten')browse.cat='mild';if(!active||active!==v)navigate(['plan','vorrat','meine'].includes(v)?v:'rezepte',!!active)}
window.addEventListener('hashchange',route);window.addEventListener('popstate',route);
document.addEventListener('change',e=>{const d=e.target.dataset;if(d.check){state.checked[d.check]=e.target.checked?Number(d.amount):0;save()}});
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a');if(!b)return;const d=b.dataset;
 if(d.view||b.classList.contains('brand')){e.preventDefault();if(pickerSlot)browse.meal='';pickerSlot=null;navigate(d.view||'rezepte');return}
 if(d.star){
  const on=!state.favourites.includes(d.star);state.favourites=state.favourites.filter(k=>k!==d.star);if(on)state.favourites.push(d.star);
  for(const btn of document.querySelectorAll('[data-star]'))if(btn.dataset.star===d.star)btn.setAttribute('aria-pressed',on);
  if(save()&&!dialog.open)say(on?'Zu den Favoriten hinzugefügt.':'Aus den Favoriten entfernt.');
  if(active==='meine'){collection();if(!dialog.open)main.querySelector('[data-star="'+d.star+'"]')?.focus()}return
 }
 if(d.store!==undefined&&proposal){
  if(!lookup.has(proposal.id)){
   state.own.unshift(proposal);if(!save()){state.own.shift();if(dialog.open)closeSheet();return}
   lookup.set(proposal.id,proposal)
  }
  proposal=null;navigate('meine');say('In deinen eigenen Rezepten gespeichert.');return
 }
 if(d.proposal!==undefined&&proposal){person='both';recipeDetail(proposal,b);return}
 if(d.cook!==undefined){cook(+d.cook);return}
 if(d.overview!==undefined){stopTimer();recipeDetail(currentRecipe,b);return}
 if(d.tofu!==undefined){browse.tofu=!browse.tofu;listMax=18;renderCards();return}
 if(d.cuisine!==undefined){browse.cat=browse.cat===d.cuisine?'':d.cuisine;listMax=18;renderCards();return}
 if(d.recipe){const r=lookup.get(d.recipe);if(r){person='both';recipeDetail(r,b)}return}
 if(d.person&&currentRecipe){person=d.person;recipeDetail(currentRecipe,b);details.querySelector('[data-person="'+person+'"]')?.focus();return}
 if(d.more){listMax+=18;renderCards();$('cards').querySelectorAll('[data-recipe]')[listMax-18]?.focus();return}
 if(b.hasAttribute('data-cancel-pick')){pickerSlot=null;browse.meal='';listMax=18;home();$('search').elements.q.focus();return;}
 if(d.mode){planMode=d.mode;plan();document.querySelector('[data-mode="'+planMode+'"]')?.focus();return;}
 if(d.week){date=plus(date,Number(d.week));plan();document.querySelector('[data-week="'+d.week+'"]')?.focus();return;}
 if(d.date){date=d.date;plan();document.querySelector('[data-date="'+date+'"]')?.focus();return;}
 if(b.hasAttribute('data-today')){date=today;plan();document.querySelector('[data-date="'+date+'"]')?.focus();return;}
 if(d.fill){fill(d.fill);document.querySelector('[data-fill]')?.focus();return;}
 if(d.shop){shop(d.shop,b);return;}
 if(d.remove){delete state.plan[d.day]?.[d.remove];if(save())say('Gericht entfernt.');plan();document.querySelector('[data-day="'+d.day+'"][data-pick="'+d.remove+'"]')?.focus();return;}
 if(d.pick){pickerSlot={date:d.day,meal:d.pick};browse={...blankBrowse(d.pick,browse.person),no:browse.no};listMax=18;navigate('rezepte');$('search').elements.q.focus();}
});
route();
})();

