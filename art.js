'use strict';
(()=>{
const icon=(d)=>'<svg aria-hidden="true" fill="none" viewBox="0 0 24 24" width="23" height="23" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor" stroke-width="1.9"><path d="'+d+'"/></svg>';
const paths={rezepte:'M3 5q4-3 9 0 5-3 9 0v15q-4-3-9 0-5-3-9 0zM12 5v15',vorrat:'M3 6h4l2-3h6l2 3h4v14H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',plan:'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M7 14h2m3 0h2m-7 3h2',meine:'M12 21C-8 8 9-2 12 7 15-2 32 8 12 21Z',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',search:'M18 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 6 5 5',filter:'M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0'};
window.glyph=k=>icon(paths[k]);
for(const a of document.querySelectorAll('#nav a'))a.insertAdjacentHTML('afterbegin',window.glyph(a.dataset.view));
const seed=r=>Array.from(r.id).reduce((x,c)=>(x*31+c.charCodeAt(0))%65537,1);
const leaf='<path d="M4 47Q-28 5 2-37Q36-14 4 47" fill="#008258"/><path d="M4 47L1-23M1 2L-8-9M3 23L14 2" fill="none" stroke="#bde640" stroke-width="3"/>';
const slice='<path d="M-30 1a30 30 0 0 1 60 0Z" fill="#fff3cf" stroke="#ff982e" stroke-width="5"/><path fill="#ff8a1e" d="M-24-2h19l-14-14zM-16-19-2-5v-20zM2-25v20l14-14zM18-16 5-2h19z"/>';
const egg='<path d="M-36-7C-29-42 9-30 24-21S44 12 19 29-45 29-36-7" fill="#fff"/><circle r="17" fill="#ffb10b"/><path d="M-11-2q2-9 11-9" stroke="#fff3a7" fill="none" stroke-width="3"/>';
const fish='<rect x="-32" y="-21" width="64" height="42" rx="10" fill="#ff6b45"/><path d="M-23-21l8 20-9 20M-9-21-1-1l-9 21M5-21l8 20-9 21m15-41 8 20-9 21" stroke="#ffd6ba" stroke-width="4" fill="none"/>';
const tofu='<path fill="#e49d4d" d="M-24 4 1-11 24 3v14L0 32l-24-15Z"/><path fill="#fff0b7" d="M-24 4 0-10 24 3 0 18Z"/><path fill="#bf6726" d="M0 18v14l24-15V3Z"/>';
const berry='<circle r="15" fill="#4139b5"/><circle cx="-4" cy="-4" r="5" fill="#8685fe"/>';
const tomato='<circle r="21" fill="#ff4333"/><path d="m-12-13 12 2 7-9-1 11 9 6-13-2-9 8 3-11" fill="#006843"/>';
const put=(x,y,angle,size,body)=>'<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+size+')">'+body+'</g>';
function art(r){
 const n=seed(r),has=ks=>r.items.some(i=>ks.split(' ').includes(i.key)),fruit=has('apfel birne pfirsich heidel banane mango aprikose')&&r.meal==='b',meat=has('forelle dorsch thon lachs seelachs garnele'),main=has('tofu raeucher')?tofu:has('ei')?egg:meat?fish:fruit?slice:has('mozza huette')?egg:tomato;
 const back=['#ffb9d7','#ffd152','#bfc2fc','#c4ea93','#ffa277','#9de1d5'][n%6];
 const dish=['#ffd268','#ffc091','#fa9d5f','#ffcf9f','#ffd880'][n%5];
 let svg='<ellipse cx="104" cy="110" rx="79" ry="78" fill="#291f4820"/><circle cx="100" cy="98" r="80" fill="#fffaf0"/><circle cx="100" cy="98" r="66" fill="'+(fruit?'#ffe5c7':dish)+'"/>';
 const circle=(x,y,a,b)=>put(100+Math.cos(a)*x,98+Math.sin(a)*x,a*57+90,y,b);
 for(let i=0;i<6;i++)svg+=circle(44,0.57,(i+n%10)*1.047,fruit?i%2?berry:slice:i%3?leaf:tomato);
 for(let i=0;i<3;i++)svg+=circle(28,.75,2.09*i+n,fruit?berry:i%2?tofu:leaf);
 svg+=put(96,96,n%110-55,1.18,main);
 if(main===tofu)svg+=put(118,64,9,.83,tofu);
 for(let j=0;j<18;j++)svg+=circle(25+(j*n%31),1,j*2.37+n,'<ellipse rx="1.8" ry="4" fill="'+(j%3?'#fff9dc':'#27204d')+'"/>');
 return '<svg aria-hidden="true" style="background:'+back+'" class="dish" viewBox="0 0 200 200">'+svg+'</svg>';
}
window.foodArt=art;
window.heroArt='<svg aria-hidden="true" viewBox="0 0 320 216"><path d="M32 61l8 19 20 4-20 7-6 20-7-20-20-6 19-6M279 123l5 13 14 3-13 5-5 14-5-14-13-4 13-5" fill="#fffad6"/><g transform="translate(68 -4) rotate(-16 100 100)"><ellipse cx="111" cy="119" rx="100" ry="98" fill="#171451"/><circle cx="100" cy="106" r="98" fill="#fff3ce"/><circle cx="100" cy="106" r="84" fill="#ffb7cf"/>'+put(54,78,-28,1.15,leaf)+put(97,79,5,1.15,leaf)+put(46,116,-74,0.93,leaf)+put(148,104,33,1.1,fish)+put(104,150,54,.9,leaf)+put(82,107,-39,1.27,egg)+put(117,57,18,.8,tomato)+put(137,146,-9,.8,tomato)+put(68,169,28,1,slice)+'</g><path d="M218 139 304 12M212 132 278 2" stroke="#ffc02d" stroke-width="7" stroke-linecap="round"/></svg>';
})();
