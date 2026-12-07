'use strict';
(() => {
const $=(id)=>document.getElementById(id), main=$('main'), dialog=$('sheet'), details=$('sheet-body'), notice=$('notice');
const groups={eu:'Europa',asia:'Asien',sud:'Südamerika',mild:'Milde Küche'}, meals={b:'Frühstück',l:'Mittagessen',d:'Abendessen'}, keys=Object.keys(meals);
const data=window.TABLE_DATA||{}, recipes=Array.isArray(data.recipes)?data.recipes:[], lookup=new Map(recipes.map(r=>[String(r.id),r]));
const esc=(v)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fold=(v)=>String(v??'').toLocaleLowerCase('de-CH').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/ß/g,'ss');
const num=(v)=>v!==''&&v!=null&&Number.isFinite(Number(v))?Number(v):null;
const fmt=(n)=>new Intl.NumberFormat('de-CH',{maximumFractionDigits:1}).format(n), energy=(n)=>n==null?'nicht verfügbar':fmt(n)+' kcal';
const grammar=(item,p)=>num(p==='B'?(item.grams2??item.grams):item.grams);
const kcal=(r,p)=>{if(!r?.items?.length)return null;let sum=0;for(const item of r.items){const n=num(item.kcal100), g=grammar(item,p);if(n==null||g==null)return null;sum+=n*g/100;}return Math.round(sum);};
const dayKey=(d)=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const asDay=(s)=>new Date(s+'T12:00:00');
const plus=(s,n)=>{const d=asDay(s);d.setDate(d.getDate()+n);return dayKey(d);};
const today=dayKey(new Date()), week=(s)=>{const off=(asDay(s).getDay()+6)%7;return Array.from({length:7},(_,i)=>plus(s,i-off));};
const dayLabel=(s,short=false)=>new Intl.DateTimeFormat('de-CH',short?{weekday:'short',day:'numeric'}:{weekday:'long',day:'numeric',month:'long'}).format(asDay(s));
const name=(p)=>state.names[p]||'Person '+p;
let saved={};
try { const t=JSON.parse(localStorage.getItem('zwei-am-tisch-v1')||'{}'); if(t&&typeof t==='object')saved=t; } catch {}
const state={plan:saved.plan&&typeof saved.plan==='object'&&!Array.isArray(saved.plan)?saved.plan:{},names:{A:typeof saved.names?.A==='string'?saved.names.A:'',B:typeof saved.names?.B==='string'?saved.names.B:''},targets:{A:num(saved.targets?.A),B:num(saved.targets?.B)}};
function save(){try{localStorage.setItem('zwei-am-tisch-v1',JSON.stringify(state));return true;}catch{say('Der Browser konnte diese Änderung nicht dauerhaft speichern.');return false;}}
function say(s){notice.textContent=s;}
let date=today, planMode='day', person='A', listMax=24, mildMax=12, focusOrigin=null, active='', planFilter={profile:'A',min:'',max:''}, browse={q:'',cat:'',meal:'',min:'',max:'',person:'A'}, pickerSlot=null, currentRecipe=null;
const opt=(v,t,current)=>'<option value="'+esc(v)+'"'+(v===current?' selected':'')+'>'+esc(t)+'</option>';
const selectOptions=(obj,current)=>Object.entries(obj).map(([k,t])=>opt(k,t,current)).join('');
const sourceList=(items)=>'<ul>'+items.filter(s=>s?.name&&/^https:\/\//.test(s?.url||'')).map(s=>'<li><a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.name)+'</a>'+(s.note?' · '+esc(s.note):'')+'</li>').join('')+'</ul>';
const motifs={eu:'<path d="M8 31c8-14 21-19 32-15-1 12-13 24-25 23-6 0-7-3-7-8Z"/><path d="M14 32l20-11M21 29l1-6m4 3l6 2"/>',asia:'<path d="M5 31h40c-3 9-9 13-20 13S8 40 5 31Zm8-5L41 9m-20 17L44 16"/>',sud:'<path d="M7 33c3-13 20-22 32-15 7 4 2 18-8 22-13 5-26 2-24-7Z"/><path d="M13 33l20-11m-13 9l1 6m7-11l6 3"/>',mild:'<path d="M9 23h26v12c0 4-4 7-13 7s-13-3-13-7V23Zm26 2h6v7l-6 4M16 17c-3-6 5-6 2-12m9 12c-3-6 5-6 2-12"/>'};
const catArt=(k)=>'<svg aria-hidden="true" viewBox="0 0 50 50" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">'+motifs[k]+'</svg>';
const hero='<svg aria-hidden="true" viewBox="0 0 264 250"><ellipse cx="136" cy="130" rx="100" ry="99" fill="#fff3d4" stroke="#231a13" stroke-width="3"/><ellipse cx="136" cy="130" rx="80" ry="79" fill="none" stroke="#9e2f27" stroke-width="2"/><path d="M103 146c-34-8-45-31-33-49 12-16 30-7 35-1 4-28 29-31 41-16 18 27 1 63-43 66Z" fill="#9e2f27"/><path d="M104 99c1-14 9-23 17-27M103 99c-13-16-25-18-34-18" stroke="#243a84" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M139 158c21-22 53-37 64-16 12 24-2 41-22 47-14 4-33-8-42-31Z" fill="#f7c455" stroke="#8a470d" stroke-width="2"/><path d="M157 163l22 17m-16-23 27 9m-20-14 24 2" stroke="#8a470d" stroke-width="2" stroke-linecap="round"/><path d="M101 176c10-22 33-17 35-5 2 11-15 22-30 20-6-1-8-7-5-15Zm64-65c4-16 15-25 33-23-7 16-17 22-33 23Z" fill="#243a84"/><path d="M225 50l11-12m-5 21 17-5M31 188l-15 9m20-3-5 15" stroke="#9e2f27" stroke-width="3" stroke-linecap="round"/></svg>';
function matches(r,f){const hay=fold([r.title,...r.items.map(i=>i.name),r.note].join(' '));const ks=kcal(r,f.person),lo=num(f.min),hi=num(f.max);return (!f.cat||r.category===f.cat)&&(!f.meal||r.meal===f.meal)&&fold(f.q).trim().split(/\s+/).every(word=>hay.includes(word))&&(lo==null||(ks!=null&&ks>=lo))&&(hi==null||(ks!=null&&ks<=hi));}
const bad=(a,b)=>num(a)!=null&&num(b)!=null&&Number(a)>Number(b);
function titleFor(r){return esc(r.title);}
function card(r,p){return '<article class="card '+esc(r.category)+'"><p class="eyebrow">'+esc(groups[r.category])+' · '+esc(meals[r.meal])+(r.variant?' · Variante':'')+'</p><h3>'+titleFor(r)+'</h3><p class="card-note">'+esc(r.items.slice(0,3).map(i=>i.name).join(' · '))+'</p><div class="row"><span class="tiny">'+(r.minutes?esc(r.minutes)+' Min. · ':'')+energy(kcal(r,p))+'</span><button type="button" class="quiet" data-recipe="'+esc(r.id)+'" aria-label="Rezept öffnen: '+titleFor(r)+'">Rezept</button></div></article>';}
function home(){
 main.innerHTML='<section class="hero" aria-labelledby="home-title"><div><p class="eyebrow">Kochbuch · für zwei</p><h1 id="home-title">Gut essen.<br>Zusammen.</h1><p>Finde Gerichte nach Zutaten oder Küche. Koche mit zwei Portionen und stelle daraus euren Tages- oder Wochenplan zusammen.</p></div>'+hero+'</section>'+
 '<div class="cuisine-strip" aria-label="Küchen direkt wählen">'+Object.keys(groups).map(k=>'<button class="cuisine '+k+'" type="button" data-cuisine="'+k+'" aria-pressed="'+(browse.cat===k)+'">'+catArt(k)+'<span>'+groups[k]+'</span></button>').join('')+'</div>'+
 '<section aria-label="Rezepte suchen"><form class="search-box" id="search" autocomplete="off"><div class="search-top"><label>Zutat oder Gericht<input type="search" name="q" value="'+esc(browse.q)+'" placeholder="z. B. Tofu, Fenchel oder Linsen"></label><button class="quiet" type="reset" id="reset">Zurücksetzen</button></div>'+
 '<details'+((browse.cat||browse.meal||browse.min||browse.max||browse.person==='B')?' open':'')+'><summary>Filter: Küche, Mahlzeit, Kalorien</summary><div class="filters"><label>Küche<select name="cat">'+opt('','Alle',browse.cat)+selectOptions(groups,browse.cat)+'</select></label><label>Mahlzeit<select name="meal">'+opt('','Alle',browse.meal)+selectOptions(meals,browse.meal)+'</select></label><label>Ab kcal pro Portion<input name="min" type="number" min="0" step="1" inputmode="numeric" value="'+esc(browse.min)+'"></label><label>Bis kcal pro Portion<input name="max" type="number" min="0" step="1" inputmode="numeric" value="'+esc(browse.max)+'"></label></div><label>Kalorien beziehen sich auf<select name="person">'+opt('A',name('A'),browse.person)+opt('B',name('B'),browse.person)+'</select></label></details></form>'+
 '<div class="bar"><p class="eyebrow" id="result" role="status">Rezepte</p>'+ (pickerSlot?'<button type="button" class="link" data-cancel-pick>Planauswahl beenden</button>':'') +'</div><p id="filter-error" class="error" hidden>Die Untergrenze liegt über der Obergrenze.</p><div id="cards"></div></section>';
 const form=$('search');
 form.addEventListener('submit',e=>e.preventDefault());
 form.addEventListener('input',()=>{Object.assign(browse,Object.fromEntries(new FormData(form)));listMax=24;renderCards();});
 form.addEventListener('reset',e=>{e.preventDefault();browse={q:'',cat:'',meal:'',min:'',max:'',person:'A'};pickerSlot=null;listMax=24;home();$('search').elements.q.focus();});
 renderCards();
}
function renderCards(){
 const area=$('cards'), invalid=bad(browse.min,browse.max);for(const b of main.querySelectorAll('[data-cuisine]'))b.setAttribute('aria-pressed',b.dataset.cuisine===browse.cat);
 $('filter-error').hidden=!invalid;
 if(invalid){$('result').textContent='Filter überprüfen';area.innerHTML='';return;}
 const pool=recipes.filter(r=>matches(r,browse)&&(!pickerSlot||r.category!=='mild'));
 $('result').textContent=pool.length+' '+(pool.length===1?'Rezept':'Rezepte')+(pickerSlot?' für '+meals[pickerSlot.meal]:'');
 area.innerHTML=pool.length?'<div class="cards">'+pool.slice(0,listMax).map(r=>card(r,browse.person)).join('')+'</div>'+(pool.length>listMax?'<button class="quiet" type="button" data-more="all">'+Math.min(24,pool.length-listMax)+' weitere anzeigen</button>':''):'<div class="empty"><strong>Keine passenden Rezepte</strong><p>Versuche eine andere Zutat oder öffne den Kalorienbereich.</p></div>';
}
function showSheet(html,origin){
 const opening=!dialog.open;
 if(opening)focusOrigin=origin||document.activeElement;
 details.innerHTML=html;
 if(opening)dialog.showModal();
 details.querySelector('h2')?.focus();
}
const closeSheet=()=>{if(dialog.open)dialog.close();};
dialog.addEventListener('close',()=>{currentRecipe=null;const origin=focusOrigin;focusOrigin=null;if(origin?.isConnected)origin.focus();else main.focus();});
$('close-sheet').addEventListener('click',closeSheet);
const h2=(s)=>'<h2 tabindex="-1">'+esc(s)+'</h2>';
function recipeDetail(r,origin){
 currentRecipe=r;
 if(!['A','B','both'].includes(person))person='A';
 const both=person==='both', units=' g';
 showSheet('<p class="eyebrow">'+esc(groups[r.category])+' · '+esc(meals[r.meal])+'</p>'+h2(r.title)+
 '<div class="segment row" aria-label="Portion wählen">'+['A','B','both'].map(p=>'<button type="button" data-person="'+p+'" aria-pressed="'+(person===p)+'">'+esc(p==='both'?'Für zwei':name(p))+'</button>').join('')+'</div>'+
 '<p class="tiny">'+(r.minutes?esc(r.minutes)+' Min. · ':'')+(both?esc(name('A'))+' '+energy(kcal(r,'A'))+' · '+esc(name('B'))+' '+energy(kcal(r,'B')):energy(kcal(r,person)))+' · Schätzung</p>'+
 '<h3>Zutaten</h3><table><thead><tr><th scope="col">Zutat</th>'+(both?'<th scope="col">'+esc(name('A'))+'</th><th scope="col">'+esc(name('B'))+'</th><th scope="col">Zusammen</th>':'<th scope="col">Menge</th>')+'</tr></thead><tbody>'+
 r.items.map(i=>{const a=grammar(i,'A'),b=grammar(i,'B'),g=p=>p==null?'nach Bedarf':fmt(p)+units;return '<tr><td>'+esc(i.name)+'</td>'+(both?'<td>'+g(a)+'</td><td>'+g(b)+'</td><td>'+g(a==null||b==null?null:a+b)+'</td>':'<td>'+g(person==='A'?a:b)+'</td>')+'</tr>';}).join('')+'</tbody></table>'+
 '<h3>Zubereitung</h3><ol>'+r.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>'+(r.note?'<p class="tiny">'+esc(r.note)+'</p>':'')+(r.allergens?.length?'<p class="tiny"><b>Enthält laut Zutaten:</b> '+esc(r.allergens.join(' · '))+'</p>':'')+
 '<p class="tiny">Bei Allergien alle Zutatenlisten und mögliche Spuren prüfen, besonders bei Saucen und Fleischersatz.</p>'+
 (r.category==='mild'?'<p class="safety">Milde Rezeptidee, kein Kostaufbauplan und keinem Fastentag zugeordnet.</p>':
 '<hr><form id="add-form"><div class="filters"><label>Datum<input type="date" required name="day" value="'+esc(pickerSlot?.date||date)+'"></label><label>Mahlzeit<select name="meal">'+selectOptions(meals,pickerSlot?.meal||r.meal)+'</select></label></div><button class="primary" type="submit">In den Plan übernehmen</button></form>'), origin);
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
 (refs.length?'<p class="tiny refs">Fachlich vereinbarte persönliche Referenz: '+refs.map(p=>esc(name(p))+' '+energy(state.targets[p])).join(' · ')+'</p>':'')+'</section>';}
function renderPlanDays(){
 const el=$('plan-days');if(planMode==='day'){el.innerHTML=makeDay(date);return;}
 if(bad(planFilter.min,planFilter.max)){el.innerHTML='<p class="error">Die Untergrenze liegt über der Obergrenze.</p>';return;}
 const ds=week(date).filter(weekMatches);
 el.innerHTML=ds.length?ds.map(makeDay).join(''):'<div class="empty">Kein vollständiger Tagesplan in diesem Bereich. Entferne den Filter, um offene Tage zu sehen.</div>';
}
function plan(){
 const ds=week(date);
 main.innerHTML='<section class="intro"><p class="eyebrow red">Euer Tisch · euer Rhythmus</p><h1>Mein Plan</h1><p>Plant einzeln oder füllt freie Plätze mit abwechslungsreichen Vorschlägen. Kalorien sind Schätzwerte und steuern die Vorschläge nicht.</p></section>'+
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
 const days=mode==='week'?week(date):[date], used=new Set(days.flatMap(d=>Object.values(state.plan[d]||{}))), cats=['eu','asia','sud'];
 const usedFamilies=new Set([...used].map(id=>lookup.get(id)?.family));let added=0;for(const [i,d] of days.entries())for(const [j,m] of keys.entries()){
   if(lookup.has(state.plan[d]?.[m]))continue;
   const pool=recipes.filter(r=>r.meal===m&&r.category!=='mild'&&!used.has(String(r.id)));
   const fresh=pool.filter(r=>!usedFamilies.has(r.family)), chosen=fresh.length?fresh:pool;const candidate=chosen.filter(r=>r.category===cats[(i+j)%cats.length]);const options=candidate.length?candidate:chosen;
   if(!options.length)continue;
   const r=options[Math.floor(Math.random()*options.length)];
   (state.plan[d]??={})[m]=String(r.id);used.add(String(r.id));usedFamilies.add(r.family);added++;
 }
 if(save())say(added?added+' freie Plätze gefüllt.':'Keine freien Plätze mit passenden Rezepten.');
 plan();
}
function shop(mode,origin){
 const ds=mode==='week'?week(date):[date], rows=new Map();
 for(const d of ds)for(const m of keys)for(const i of lookup.get(state.plan[d]?.[m])?.items||[]){
   const k=fold(i.name).trim();if(k==='wasser')continue;const item=rows.get(k)||{name:i.name,amount:0,approx:false};const a=grammar(i,'A'),b=grammar(i,'B');
   item.amount+=(a??0)+(b??0);item.approx ||= (a==null||b==null);rows.set(k,item);
 }
 const sorted=[...rows.values()].sort((a,b)=>a.name.localeCompare(b.name,'de-CH'));
 showSheet(h2(mode==='week'?'Einkaufsliste der Woche':'Einkaufsliste für den Tag')+'<p class="tiny">Mengen für beide Personen zusammen. Vorräte und Packungsgrössen bitte abgleichen.</p>'+
 (sorted.length?'<ul>'+sorted.map(i=>'<li>'+esc(i.name)+' · '+(i.amount?fmt(i.amount)+' g':'nach Bedarf')+(i.amount&&i.approx?' + nach Bedarf':'')+'</li>').join('')+'</ul>':'<p>Plane zuerst ein Gericht ein.</p>'),origin);
}
function fast(){
 const guide=Array.isArray(window.TABLE_GUIDE)?window.TABLE_GUIDE:[];
 main.innerHTML='<section class="intro"><p class="eyebrow red">Wissen & milde Küche</p><h1>Fasten & Aufbau</h1><p>Orientierung für die ersten drei Tage nach dem Fasten. Der passende Kostaufbau hängt unter anderem davon ab, wie lange und wie stark die Ernährung eingeschränkt war. Diese App erstellt keinen individuellen Kostaufbauplan.</p></section>'+
 '<div class="guide">'+guide.map((g,i)=>'<details'+(i===0?' open':'')+'><summary>'+esc(g.title)+'</summary>'+g.html+'</details>').join('')+'</div>'+
 '<h2>Milde Rezeptideen</h2><p>Diese Rezepte sind nicht nach Tagen eingeteilt und werden nicht automatisch eingeplant.</p><div id="mild-cards"></div>';
 renderMild();
}
function renderMild(){const rs=recipes.filter(r=>r.category==='mild');$('mild-cards').innerHTML='<p class="eyebrow red">'+rs.length+' Rezeptideen</p><div class="cards">'+rs.slice(0,mildMax).map(r=>card(r,browse.person)).join('')+'</div>'+(rs.length>mildMax?'<button class="quiet" type="button" data-more="mild">Weitere Rezepte anzeigen</button>':'');}
function settings(){
 showSheet(h2('Portionen & Tagesziele')+'<p>Die Rezepte haben zwei unterschiedlich bemessene Portionen. Vergib bei Bedarf eigene Namen.</p>'+
 '<form id="prefs-form"><div class="filters">'+['A','B'].map(p=>'<label>Name Person '+p+'<input name="name'+p+'" maxlength="24" value="'+esc(state.names[p])+'"></label>').join('')+'</div><hr>'+
 '<h3>Persönliche Tagesziele</h3><p class="safety">Nur einen fachlich vereinbarten Wert eintragen. Tiefkalorische Ziele sind nicht für alle geeignet und gehören in fachliche Begleitung. Keine Werte sind voreingestellt. Die App steuert die Planung nicht nach diesen Zielen.</p>'+
 '<div class="filters">'+['A','B'].map(p=>'<label>'+esc(name(p))+' · kcal pro Tag<input name="target'+p+'" type="number" min="1" step="1" value="'+esc(state.targets[p]??'')+'"></label>').join('')+'</div>'+
 '<label class="confirm"><input name="agreed" type="checkbox"> Ich verwende nur mit einer medizinischen oder ernährungsfachlichen Fachperson vereinbarte Tagesziele.</label><p id="prefs-error" class="error" hidden>Bitte bestätige zuerst, dass die eingetragenen Ziele fachlich vereinbart sind. Sonst lasse die Felder leer.</p>'+
 '<button class="primary" type="submit">Speichern</button></form>',$('preferences'));
 $('prefs-form').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.currentTarget);const next={A:num(f.get('targetA')),B:num(f.get('targetB'))};
 if((next.A!=null||next.B!=null)&&!f.has('agreed')){$('prefs-error').hidden=false;return;}
 for(const p of ['A','B'])state.names[p]=String(f.get('name'+p)||'').trim().slice(0,24);
 state.targets=next;const persisted=save();closeSheet();render();if(persisted)say('Einstellungen gespeichert.');});
}
$('preferences').addEventListener('click',settings);
$('sources').addEventListener('click',()=>showSheet(h2('Quellen & Hinweise')+'<p>Nährwerte werden aus Zutatenmengen berechnet, nicht gemessen. Marken, Zubereitung und die tatsächliche Portion können die Werte verändern.</p>'+sourceList(data.sources||[])+'<p>Keine App ersetzt eine persönliche Beratung zum Fastenaufbau.</p>',$('sources')));
function render(){if(active==='plan')plan();else if(active==='fasten')fast();else home();for(const a of $('nav').querySelectorAll('a'))if(a.dataset.view===active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
function navigate(v,focus=true){active=v;if(location.hash!=='#'+v)history.pushState(null,'','#'+v);render();if(focus){main.focus({preventScroll:true});window.scrollTo(0,0);}}
const route=()=>{const v=location.hash.slice(1);if(v==='main'&&active)return;if(!active||active!==v)navigate(['plan','fasten'].includes(v)?v:'rezepte',!!active);};
window.addEventListener('hashchange',route);window.addEventListener('popstate',route);
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a');if(!b)return;const d=b.dataset;
 if(d.view||b.classList.contains('brand')){e.preventDefault();if(pickerSlot)browse.meal='';pickerSlot=null;navigate(d.view||'rezepte');return;}
 if(d.cuisine){const el=$('search').elements.cat;el.value=browse.cat===d.cuisine?'':d.cuisine;browse.cat=el.value;listMax=24;renderCards();return;}
 if(d.recipe){const r=lookup.get(d.recipe);if(r){person=active==='rezepte'?browse.person:'A';recipeDetail(r,b);}return;}
 if(d.person&&currentRecipe){person=d.person;recipeDetail(currentRecipe,b);details.querySelector('[data-person="'+person+'"]')?.focus();return;}
 if(d.more){if(d.more==='mild'){mildMax+=12;renderMild();$('mild-cards').querySelectorAll('[data-recipe]')[mildMax-12]?.focus();}else{listMax+=24;renderCards();$('cards').querySelectorAll('[data-recipe]')[listMax-24]?.focus();}return;}
 if(b.hasAttribute('data-cancel-pick')){pickerSlot=null;browse.meal='';listMax=24;home();$('search').elements.q.focus();return;}
 if(d.mode){planMode=d.mode;plan();document.querySelector('[data-mode="'+planMode+'"]')?.focus();return;}
 if(d.week){date=plus(date,Number(d.week));plan();document.querySelector('[data-week="'+d.week+'"]')?.focus();return;}
 if(d.date){date=d.date;plan();document.querySelector('[data-date="'+date+'"]')?.focus();return;}
 if(b.hasAttribute('data-today')){date=today;plan();document.querySelector('[data-date="'+date+'"]')?.focus();return;}
 if(d.fill){fill(d.fill);document.querySelector('[data-fill]')?.focus();return;}
 if(d.shop){shop(d.shop,b);return;}
 if(d.remove){delete state.plan[d.day]?.[d.remove];if(save())say('Gericht entfernt.');plan();document.querySelector('[data-day="'+d.day+'"][data-pick="'+d.remove+'"]')?.focus();return;}
 if(d.pick){pickerSlot={date:d.day,meal:d.pick};browse={q:'',cat:'',meal:d.pick,min:'',max:'',person:browse.person};listMax=24;navigate('rezepte');$('search').elements.q.focus();}
});
route();
})();
