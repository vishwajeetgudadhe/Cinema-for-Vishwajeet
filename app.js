/* ================= Cinema for Vishwajeet ================= */
const BUILD='b816b1e9';
const $=i=>document.getElementById(i), fmt=n=>Math.round(n).toLocaleString('en-IN');
const E=(t,p,...k)=>{const e=document.createElement(t);for(const a in p||{}){if(a==='cls')e.className=p[a];else if(a==='text')e.textContent=p[a];else if(a==='html')e.innerHTML=p[a];else if(a.startsWith('on'))e[a]=p[a];else if(p[a]===true)e.setAttribute(a,'');else if(p[a]!==false&&p[a]!=null)e.setAttribute(a,p[a])}e.append(...k.flat(9).filter(x=>x||x===0));return e};
/* everything is kept on this phone first, and then in the Google Sheet */
const KEY='cinema.';
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(KEY+k))??d}catch{return d}};
const put=(k,v)=>{const t=JSON.stringify(v);try{localStorage.setItem(KEY+k,t);return true}catch{}
  /* no room (the jukebox lives at the same address): pictures can be found again, evenings cannot */
  for(const x of [KEY+'art','jukebox.covers','jukebox.faces'])try{localStorage.removeItem(x);localStorage.setItem(KEY+k,t);return true}catch{}return false};
try{navigator.storage?.persist?.().catch(()=>{})}catch{}
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const num=s=>{let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))%99991;return h};
const and=a=>a.length<2?a[0]||'':a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const many=(n,w,z)=>`${fmt(n)} ${n===1?w:z||w+'s'}`;
const plain=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const wait=n=>new Promise(r=>setTimeout(r,n));

/* ---------- what he did ----------
   films: {id:{p minute reached, T length corrected, n evenings, r rating, fin finished, x skip|later, line, im, lb, src, ch changed}}
   a film that is not on the shelf carries its own name: {N,Y,D,K,M}
   sit: [when, film, from, to, where, line] */
const S0=()=>({v:1,len:15,now:'',q:[],door:'tarkovsky',films:{},sit:[],add:{},lb:''});
let S={...S0(),...get('state',{})};
/* these few are the same on every screen: which film is running, which door is open, what comes next */
const prefs=()=>({len:S.len,now:S.now,q:S.q,door:S.door,lb:S.lb});let sig=JSON.stringify(prefs());
const save=()=>{const p=JSON.stringify(prefs());if(p!==sig){sig=p;S.sch=Date.now();later()}if(!put('state',S))toast('This phone has no room left. Save a backup from the Diary.')};
const X=id=>S.films[id]||{};
const touch=(id,o)=>{S.films[id]={...S.films[id],...o,ch:Date.now()};save();later(id)};

/* ---------- the shelf ---------- */
const F=new Map(), SEEN=new Map(), TT=new Map(), DOOR=new Map(), MASTER=new Map();let D={}, CC={}, LANDS=[], FROM={}, ready=0;
const MOOD={c:'Calm',d:'Dreamlike',h:'Tender',l:'Funny',j:'Joyful',t:'Tense',k:'Dark',p:'Political'};
const KIND={f:'Film',s:'Short film',d:'Documentary',t:'Series'};
function film(a){const [id,k,t,o,y,d,c,r,p,m,q,w,why,see,care,i]=a,ep=/^(\d+)x(\d+)$/.exec(r),v=/^v:([\w-]{11}):(.+)$/.exec(w||'');
  return {id,k,t,o,y,d:d.split(', '),c:c?c.split(' '):[],ep:ep&&[+ep[1],+ep[2]],r:ep?ep[1]*ep[2]:+r,p,m:m||'',q:q||t,w:v?'':w||'',v:v?.[1]||'',by:v?.[2]||'',why:why||'',see:see||[],care:care||'',i:i||''}}
const reg=f=>{F.set(f.id,f);if(f.i)TT.set(f.i,f.id);return f};
function take(j){D=j;CC=j.cc;LANDS=j.lands;FROM=j.from;
  for(const a of j.films)reg(film(a));for(const k in S.add)reg(film(S.add[k]));
  for(const [i,t,y,r,at,k,m,d] of j.seen)SEEN.set('tt'+i,{i:'tt'+i,t,y,r,at:at*864e5+432e5,k,m,d:d?d.split(', '):[]});
  for(const d of j.doors)DOOR.set(d[0],{id:d[0],n:d[1],line:d[2],f:d[3]});
  for(const m of j.masters)MASTER.set(m.n,m);ready=1}
/* his own rating, from the app or from his IMDb list */
const rated=f=>X(f.id).r||(f.i&&SEEN.get(f.i)?.r)||0;
const done=f=>!!(X(f.id).fin||rated(f));
const skipped=f=>X(f.id).x==='skip';
const total=f=>X(f.id).T||f.r, at=f=>Math.min(X(f.id).p||0,total(f)), left=f=>Math.max(0,total(f)-at(f));
const last=f=>{const n=f.d[0]||'';return /^(Bong|Park|Lee|Kim|Yu|Wong|Tsai|Zhang|Jia|Chen|Bi) /.test(n)?n:n.split(' ').slice(-1)[0]};
const lands=f=>f.c.map(c=>CC[c]||c);
/* director and year, as far as they are known */
const who=(f,n=2,j=', ')=>[(f.d||[]).filter(x=>x&&x!=='Unknown').slice(0,n).join(j),f.y||''].filter(Boolean).join(', ');

/* ---------- time ---------- */
/* minutes as every player shows them: 16:00, 1:04:00 */
const tc=m=>{const s=Math.max(0,Math.round(m*60)),h=Math.floor(s/3600),p=n=>String(n).padStart(2,'0');return h?`${h}:${p(Math.floor(s/60)%60)}:${p(s%60)}`:`${Math.floor(s/60)}:${p(s%60)}`};
const long=m=>{const h=Math.floor(m/60),r=Math.round(m%60);return m<60?many(Math.round(m),'minute'):r?`${h} h ${r} min`:many(h,'hour')};
/* an evening ends at four in the morning */
const dayOf=t=>{const d=new Date(t-4*36e5);return Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5)};
const today=()=>dayOf(Date.now());
const dn=(k,o)=>new Date(k*864e5+12*36e5).toLocaleDateString('en-GB',{timeZone:'UTC',weekday:'short',day:'numeric',month:'short',...o});
const soon=k=>{const n=k-today();return n<=0?'today':n===1?'tomorrow':n<6?'on '+dn(k,{day:undefined,month:undefined,weekday:'long'}):'on '+dn(k)};
const tonight=()=>S.sit.filter(x=>dayOf(x[0])===today());
/* his speed: minutes a day over the last two weeks. The first evenings lean on fifteen, so one long Sunday does not promise too much */
function pace(){const n=today(),l=S.sit.filter(x=>n-dayOf(x[0])<14);if(!l.length)return {m:15,n:0};
  const first=Math.min(...l.map(x=>dayOf(x[0]))),ev=new Set(l.map(x=>dayOf(x[0]))).size,sum=l.reduce((a,x)=>a+x[3]-x[2],0),pad=Math.max(0,4-ev);
  const days=Math.max(1,n-first+(tonight().length?1:0));return {m:Math.max(2,(sum+15*pad)/(days+pad)),n:ev,sum,days}}

/* ---------- how a film is cut into evenings ---------- */
/* on Saturdays and Sundays a choice of time counts for that day only */
const weekend=()=>[0,6].includes(new Date(Date.now()-4*36e5).getDay());
const lenNow=()=>{const l=get('lenday',0);return l&&l[0]===today()?l[1]:S.len};
const setLen=n=>{if(weekend())put('lenday',[today(),n]);else{put('lenday',0);S.len=n;save()}};
function plan(f,len=lenNow()){const T=total(f),p=at(f),x=X(f.id);
  if(f.ep){const L=f.ep[1],e=Math.min(f.ep[0],Math.floor(p/L)+1),q=p-(e-1)*L,n=Math.max(1,Math.round((L-q)/len)),m=Math.max(1,Math.ceil((L-q)/n)),all=Math.max(1,Math.round(L/len)),k=Math.min(all,Math.floor(q/L*all+.02)+1);return {from:q,to:Math.min(L,q+m),m,k,of:Math.max(all,k-1+n),ep:e,base:(e-1)*L}}
  const R=T-p,n=Math.max(1,Math.round(R/len)),m=Math.max(1,Math.ceil(R/n)),k=(x.n||0)+1;return {from:p,to:Math.min(T,p+m),m,k,of:k-1+n,base:0}}
const evenings=(f,m=pace().m)=>Math.max(1,Math.round(left(f)/m));
function upNext(){const o=[],s=new Set(),add=id=>{const f=F.get(id);if(f&&!s.has(id)&&!done(f)&&!skipped(f)){s.add(id);o.push(f)}};
  if(S.now)add(S.now);S.q.forEach(add);const ds=[...DOOR.keys()],i=Math.max(0,ds.indexOf(S.door));for(const d of [...ds.slice(i),...ds.slice(0,i)])DOOR.get(d).f.forEach(add);return o}
/* only as many films as his speed allows: what begins in the next four weeks, two at least */
function timetable(){const v=pace().m,o=[],off=today()+(tonight().length?1:0);let m=0;
  for(const f of upNext()){const R=left(f),a=off+Math.floor(m/v),b=off+Math.max(0,Math.ceil((m+R)/v)-1);if(o.length>1&&a-off>=28||o.length>13)break;o.push({f,a,b:Math.max(a,b),n:evenings(f,v)});m+=R}return o}
const forecast=f=>today()+(tonight().length?1:0)+Math.max(0,Math.ceil(left(f)/pace().m)-1);
/* ---------- pictures ----------
   Posters and portraits are not kept in this app. Each phone asks Wikipedia for them when it needs them. */
let ART=get('art',{});const need=new Map();let artT=0,artBusy=0;
const WIKI='https://en.wikipedia.org/w/api.php?format=json&formatversion=2&origin=*&';
const ask=async u=>{const r=await fetch(u);if(!r.ok)throw Error(r.status);return r.json()};
const okArt=k=>{const a=ART[k];return a&&(a[0]||Date.now()-a[1]<6048e5)?a:null};
/* k: the key it is kept under, q: the title of the page, alt: a second title to try, s: words to search for */
function want(k,q,alt,s,set){const a=okArt(k);if(a){if(a[0])set(a[0]);return}const w=need.get(k);if(w){w.set.push(set);return}need.set(k,{q,alt,s,set:[set]});clearTimeout(artT);artT=setTimeout(fetchArt,60)}
async function images(titles){const m=new Map();for(let i=0;i<titles.length;i+=40){const j=await ask(WIKI+'action=query&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=500&pilicense=any&pilimit=50&titles='+encodeURIComponent(titles.slice(i,i+40).join('|')));
    const p=new Map((j.query?.pages||[]).map(x=>[x.title,x.missing?null:x.thumbnail?.source||''])),go=new Map([...(j.query?.normalized||[]),...(j.query?.redirects||[])].map(x=>[x.from,x.to]));
    for(const t of titles.slice(i,i+40)){let n=t;for(let k=0;k<4&&go.has(n);k++)n=go.get(n);m.set(t,p.get(n)||'')}}return m}
async function fetchArt(){if(artBusy||!need.size)return;artBusy=1;const l=[...need];need.clear();
  const give=(k,w,u)=>{ART[k]=[u,Date.now()];if(u)for(const f of w.set)f(u)};
  try{let m=await images([...new Set(l.map(x=>x[1].q))]);let r=l.filter(([k,w])=>{const u=m.get(w.q);if(u)give(k,w,u);return !u});
    const a=r.filter(x=>x[1].alt);if(a.length){m=await images([...new Set(a.map(x=>x[1].alt))]);r=r.filter(([k,w])=>{const u=w.alt&&m.get(w.alt);if(u)give(k,w,u);return !u})}
    for(const [k,w] of r.slice(0,24)){let u='';if(w.s)try{const j=await ask(WIKI+'action=query&generator=search&gsrlimit=3&prop=pageimages|description&piprop=thumbnail&pithumbsize=500&pilicense=any&gsrsearch='+encodeURIComponent(w.s));u=(j.query?.pages||[]).sort((a,b)=>a.index-b.index).find(p=>p.thumbnail&&/film|director|filmmaker|series|documentary/i.test(p.description||''))?.thumbnail.source||''}catch{}give(k,w,u)}
    put('art',ART)}catch{for(const [k,w] of l)if(!okArt(k)&&!need.has(k))need.set(k,w);setTimeout(()=>{artT=0;fetchArt()},2e4)}
  artBusy=0;if(need.size&&artT)fetchArt()}
/* an address that stopped working is asked for again next time */
const lost=k=>{if(ART[k]){delete ART[k];put('art',ART)}};
/* the picture lies over the printed bill and fades in when it is there */
const pic=(e,k)=>u=>{const i=E('img',{alt:'',loading:'lazy',decoding:'async',referrerpolicy:'no-referrer'});i.onload=()=>i.classList.add('ok');i.onerror=()=>{i.remove();lost(k)};i.src=u;e.append(i)};
/* a poster. Until there is one, or when there is none, a printed bill of our own stands there */
const INK=[['#7c1626','#f2dfb9'],['#1d3b4a','#f0e2c0'],['#c08a2c','#1d120a'],['#2f4a35','#efe0ba'],['#3a2350','#efdcc0'],['#a8431f','#fbeccd'],['#e2d2ac','#5d1320'],['#20222c','#e4bd6b']];
function bill(f){const [a,b]=INK[num(f.t+f.y)%INK.length],l=f.t.length,w=Math.max(...f.t.split(/\s+/).map(x=>x.length));return E('span',{cls:'bill',style:`--a:${a};--b:${b};--z:${Math.min(l<9?1.5:l<16?1.2:l<28?.95:l<44?.72:.56,10.2/w).toFixed(2)}`},E('b',{text:f.t}),E('i',{text:f.y||''}))}
function poster(f,c=''){const e=E('span',{cls:'poster '+c},bill(f));
  want('f:'+f.id,f.q,f.q===f.t?`${f.t} (${f.y} film)`:`${f.t} (film)`,`"${f.t}" ${f.y} film ${last(f)}`,pic(e,'f:'+f.id));return e}
function face(n,c='',q){const w=n.split(/\s+/),e=E('span',{cls:'face '+c},E('b',{text:(w[0]||'')[0]+(w.length>1?w[w.length-1][0]:''),'aria-hidden':'true'}));
  want('p:'+n,q||n,n+' (director)',n+' film director',pic(e,'p:'+n));return e}
/* ---------- small line drawings ---------- */
const PIC={gear:'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6M12 3.500v2.600M12 17.900v2.600M3.500 12h2.600M17.900 12h2.600M6 6l1.800 1.800M16.200 16.200L18 18M18 6l-1.800 1.800M7.800 16.200L6 18',back:'M14.500 5.500L8 12l6.500 6.500',x:'M6 6l12 12M18 6L6 18',play:'M8 5.500v13l10.500-6.500z',plus:'M12 5v14M5 12h14',minus:'M5 12h14',tick:'M5 12.500l4.500 4.500L19 7.500',out:'M9 6h9v9M18 6L7 17',find:'M10.500 4.500a6 6 0 1 1 0 12 6 6 0 0 1 0-12M15 15l4.500 4.500',clock:'M12 4.500a7.500 7.500 0 1 1 0 15 7.500 7.500 0 0 1 0-15M12 8v4.300l3 1.900',tv:'M4 6.500h16v10.500H4zM9 20h6',star:'M12 4l2.400 5 5.400.700-4 3.800 1 5.500-4.800-2.700L7.200 19l1-5.500-4-3.800 5.400-.700z',down:'M12 5v10M7.500 11l4.500 4.500 4.500-4.500M5 19.500h14',up:'M12 15.500V5M7.500 9.500L12 5l4.500 4.500M5 19.500h14',next:'M6 6v12M10 6l8.500 6L10 18z',copy:'M8.500 8.500h10v11h-10zM5.500 15.500v-11h10',pause:'M8.500 5.500v13M15.500 5.500v13',book:'M5 5.500c2.500-1 5-1 7 .5 2-1.500 4.500-1.500 7-.5v13c-2.500-1-5-1-7 .5-2-1.500-4.500-1.500-7-.5zM12 6v13'};
const icon=(n,c='')=>E('span',{html:`<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${PIC[n]}"/></svg>`}).firstChild;

/* ---------- the letter board ---------- */
const ruler=document.createElement('canvas').getContext('2d');
/* the words go on one to four rails, whichever makes the letters largest */
function rails(t,w,h){const W=t.toUpperCase().split(/\s+/).filter(Boolean);ruler.font='400 100px Letters,"Arial Narrow",Impact,sans-serif';
  const cw=new Map(),one=c=>{if(!cw.has(c))cw.set(c,ruler.measureText(c).width+1.8);return cw.get(c)},wide=s=>[...s].reduce((a,c)=>a+one(c),0),SP=wide(' ');const ws=W.map(wide);let best=null;
  for(let n=1;n<=Math.min(4,W.length);n++){/* the narrowest way to put these words on n rails */
    const memo=new Map(),go=(i,k)=>{const key=i*9+k;if(memo.has(key))return memo.get(key);let r;if(k===1){let s=0;for(let j=i;j<W.length;j++)s+=ws[j]+(j>i?SP:0);r=[s,[W.length]]}else{r=[1e9,[]];let s=0;for(let j=i;j<=W.length-k;j++){s+=ws[j]+(j>i?SP:0);const q=go(j+1,k-1),m=Math.max(s,q[0]);if(m<r[0])r=[m,[j+1,...q[1]]]}}memo.set(key,r);return r};
    const [m,cut]=go(0,n),size=Math.min(w/m*100,h/(n*1.066),150);if(!best||size>best.size*(n>best.l.length?1.06:1)){let a=0;best={size,l:cut.map(c=>{const s=W.slice(a,c).join(' ');a=c;return s})}}}
  return best||{size:60,l:['']}}
function board(o){const big=E('div',{cls:'big',role:'img','aria-label':o.t}),lit=E('div',{cls:'lit'},E('p',{cls:'rail'},E('span',{text:o.a}),E('span',{text:o.b})),big,E('p',{cls:'rail k'},E('span',{text:o.c}),E('span',{text:o.d}))),e=E('div',{cls:'board'+(o.cls?' '+o.cls:'')},lit);
  const fit=()=>{const w=big.clientWidth-24;if(w<40)return;const r=rails(o.t,w,o.h||(innerWidth>899?300:236)),s=num(o.t);big.style.fontSize=r.size.toFixed(1)+'px';
    big.replaceChildren(...r.l.map((l,i)=>E('span',{'aria-hidden':'true'},[...l].map((c,j)=>{const z=num(s+'/'+i+'/'+j);return E('b',{style:`transform:translateY(${((z%15)-7)/11}px) rotate(${((z>>3)%15-7)/11}deg)`,text:c===' '?'\u00a0':c})}))))};
  e.fit=fit;requestAnimationFrame(fit);document.fonts?.load?.('400 40px Letters').then(fit).catch(()=>{});return e}
let fitT=0;addEventListener('resize',()=>{clearTimeout(fitT);fitT=setTimeout(()=>document.querySelectorAll('.board').forEach(b=>b.fit?.()),120)});

/* ---------- buttons, rows, sheets ---------- */
const bt=(t,f,o={})=>E(o.href?'a':'button',{cls:(o.go?'go':'bt')+(o.cls?' '+o.cls:''),type:o.href?null:'button',href:o.href,target:o.href&&!o.href.startsWith('#')?'_blank':null,rel:o.href?'noopener':null,onclick:f||null,'aria-pressed':o.on==null?null:String(!!o.on),disabled:!!o.off},o.i&&icon(o.i),E('span',{text:t}));
const H=(t,more,href)=>E('div',{cls:'hd'},E('h2',{text:t}),more&&E('a',{href,text:more}));
const mark=n=>n?E('span',{cls:'rt','aria-label':`Your rating: ${n}`,text:n}):null;
const size=f=>f.ep?`${f.ep[0]} episodes of ${f.ep[1]} min`:long(total(f));
function row(f,note,o={}){const r=rated(f);return E('li',{},E('a',{cls:'row',href:o.href||'#film/'+f.id},poster(f,'sm'),E('span',{cls:'tx'},E('b',{text:f.t}),E('span',{text:note||who(f)}),E('i',{text:o.i||[size(f),lands(f)[0]].filter(Boolean).join(', ')})),mark(r)))}
const rows=(l,n)=>E('ul',{cls:'rows'},l.map(f=>row(f,n?.(f))));
/* a long list shows itself a page at a time */
function pages(l,make,n=30){const u=E('ul',{cls:'rows'});let i=0;const more=bt('Show more',()=>add(),{cls:'wide'}),box=E('div',{},u,more),add=()=>{u.append(...l.slice(i,i+n).map(make));i+=n;more.hidden=i>=l.length};add();return box}
const dlg=$('dlg'),TOAST=$('toast');
function sheet(...k){dlg.replaceChildren(E('button',{cls:'cx',type:'button','aria-label':'Close',onclick:()=>dlg.close()},icon('x')),E('div',{cls:'sh'},...k));if(!dlg.open)dlg.showModal();dlg.scrollTop=0;dlg.append(TOAST)}
dlg.onclick=e=>{if(e.target===dlg)dlg.close()};dlg.onclose=()=>document.body.append(TOAST);
let toastT=0;function toast(t,b,f){const e=TOAST;e.replaceChildren(E('span',{text:t}),b&&E('button',{type:'button',text:b,onclick:()=>{e.hidden=true;f()}})||'');e.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>e.hidden=true,b?7000:4200)}
/* how far a film has come, as a strip of film: one picture for each evening */
function strip(f){const T=total(f),p=at(f),pl=plan(f),n=Math.min(24,Math.max(1,f.ep?f.ep[0]:pl.of)),d=f.ep?Math.floor(p/f.ep[1]):Math.min(n,(X(f.id).n||0)),e=E('div',{cls:'strip',role:'img','aria-label':`${Math.round(p)} of ${T} minutes seen`});for(let i=0;i<n;i++)e.append(E('i',{cls:i<d?'on':i===d?'now':''}));return e}
/* ten lamps for ten points */
function lamps(v,f){const e=E('div',{cls:'lamps',role:'radiogroup','aria-label':'Your rating'}),dr=()=>e.replaceChildren(...Array.from({length:10},(_,i)=>E('button',{type:'button',role:'radio','aria-checked':String(v===i+1),'aria-label':String(i+1),cls:i<v?'on':'',onclick:()=>{v=i+1;dr();f(v)}},E('i'),E('span',{text:i+1}))));dr();return e}
const share=async(name,text,type)=>{const file=new File([text],name,{type});try{if(navigator.canShare?.({files:[file]})&&/iPhone|iPad|Android/.test(navigator.userAgent)){await navigator.share({files:[file]});return 1}}catch(x){if(x?.name==='AbortError')return 0}
  const u=URL.createObjectURL(file),a=E('a',{href:u,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);return 1};
const copy=async t=>{try{await navigator.clipboard.writeText(t);return true}catch{const a=E('textarea',{style:'position:fixed;opacity:0'});a.value=t;(dlg.open?dlg:document.body).append(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();return ok}};
/* ================= Tonight ================= */
const LENS=[10,15,20,30,60];
let instead='';/* a short film, or another film, chosen for this evening only */
const by=f=>[f.d[0]==='Unknown'?'':last(f),f.y||''].filter(Boolean).join(', ');
/* where a film can be seen. What is on which service changes every week, so the app opens the search of each one */
const SVC={mubi:['MUBI',t=>'https://mubi.com/en/search/films?query='+t],netflix:['Netflix',t=>'https://www.netflix.com/search?q='+t],prime:['Prime Video',t=>'https://www.primevideo.com/search?phrase='+t],hot:['JioHotstar',t=>'https://www.hotstar.com/in/explore?search_query='+t],yt:['YouTube',t=>'https://www.youtube.com/results?search_query='+t],apple:['Apple TV',t=>'https://tv.apple.com/in/search?term='+t]};
const FIRST={h:['prime','netflix','hot','mubi'],w:['mubi','prime','netflix','hot'],n:['netflix','prime','mubi','hot'],y:['yt','mubi','prime','netflix'],j:['hot','prime','mubi','netflix']};
const places=f=>FIRST[f.w]||['mubi','prime','netflix','hot'];
const svcHref=(k,f)=>SVC[k][1](encodeURIComponent(k==='yt'?`${f.t} ${f.y} ${last(f)}`:f.t));
const WHERE={here:'here in the app',tv:'on the TV',laptop:'on the laptop',phone:'on this phone'};
const partText=(f,p)=>f.ep?`Episode ${p.ep}, part ${p.k} of ${p.of}`:p.of>1?`Part ${p.k} of ${p.of}`:'All in one evening';
/* why this film, out of his own ratings */
function because(f,own){if(/You gave|you gave|You have rated|You rated|You know/.test(f.why))return '';const l=[...SEEN.values()];
  const d=l.filter(x=>x.d.some(n=>f.d.includes(n))&&x.r>7).sort((a,b)=>b.r-a.r)[0];if(d)return `You gave ${d.t}, also by ${f.d[0]}, ${d.r}.`;
  const c=f.c[0],m=l.filter(x=>(FROM[x.i]||'').split(' ')[0]===c);if(c!=='US'&&c!=='IN'&&m.length){const a=m.reduce((s,x)=>s+x.r,0)/m.length;if(a>=8)return m.length>1?`You have rated ${many(m.length,'title')} from ${CC[c]}, ${a.toFixed(1)} on average.`:`${m[0].t} is the only title from ${CC[c]} that you have rated, and you gave it ${m[0].r}.`}
  if(!own&&f.k==='f'&&total(f)<110)return 'It is under 110 minutes. Those are the films you rate highest.';return ''}

function vTonight(v){const l=upNext(),f=(instead&&F.get(instead))||l[0],past=tonight(),rest=past.length&&!instead;
  if(!f){v.replaceChildren(stage(E('div',{},board({a:'The end',b:'',t:'You have seen everything',c:'',d:''}))),E('div',{cls:'w'},E('p',{text:'Open another door in the Programme, or add a film of your own.'}),bt('To the Programme',null,{href:'#programme',go:1})));return}
  const p=plan(f),x=X(f.id),tix=E('div',{cls:'tix',role:'group','aria-label':'How many minutes do you have?'},LENS.map(n=>E('button',{type:'button',cls:'tk','aria-pressed':String(lenNow()===n),onclick:()=>{setLen(n);vTonight(v)}},n,E('small',{text:'min'}))));
  const b=board({a:rest?'Tomorrow':f.k==='s'?'Short film':'Tonight',b:many(p.m,'minute'),t:f.t,c:partText(f,p),d:by(f),cls:rest?'dim':''});
  const src=f.v?`Free, on the YouTube channel of ${f.by}`:x.src&&SVC[x.src]?`You are watching it on ${SVC[x.src][0]}`:f.w==='y'?'Look on YouTube first':`Look on ${SVC[places(f)[0]][0]} first, then on ${SVC[places(f)[1]][0]}`;
  const top=stage(b,E('div',{cls:'w under'},
    rest?[E('p',{cls:'said',text:`${long(past.reduce((a,s)=>a+s[3]-s[2],0))} of cinema today. Enough for one evening, or not?`}),bt('One more part',()=>start(f),{go:1,i:'play'})]
        :[bt(at(f)?`Go on with ${f.ep?'episode '+p.ep:'part '+p.k}`:f.k==='s'?'Watch it now':'Start '+(f.ep?'episode 1':p.of>1?'part 1':'the film'),()=>start(f),{go:1,i:'play'}),E('p',{cls:'said',text:src})],
    weekend()&&lenNow()<60&&!rest&&f.k!=='s'?E('p',{cls:'said week'},`It is ${dn(today(),{day:undefined,month:undefined,weekday:'long'})}. `,E('button',{type:'button',cls:'ln',text:'Take an hour today',onclick:()=>{setLen(60);vTonight(v)}})):'',tix,E('div',{cls:'two'},instead?bt('Back to my film',()=>{instead='';vTonight(v)}):bt('A whole short film',()=>shortFilm(v)),bt('Another film',()=>pickSheet()))));
  const line=x.line&&at(f)?E('blockquote',{},E('p',{text:x.line}),E('cite',{text:`Your line, ${(z=>z?dn(dayOf(z)):'last time')([...S.sit].reverse().find(s=>s[1]===f.id&&s[5])?.[0])}`})):null;
  const t=timetable(),n=t.filter(z=>z.f!==f);
  const kids=[top,E('div',{cls:'w'},line&&[H('Where you were'),line],
    H(at(f)?'While you watch':'Before you begin'),E('p',{cls:'lead',text:f.why||'You put this one on the shelf yourself.'}),!at(f)&&because(f)&&E('p',{cls:'bec',text:because(f)}),f.see.length>0&&E('ul',{cls:'see'},f.see.map(s=>E('li',{text:s}))),f.care&&E('p',{cls:'care',text:'Good to know: '+f.care+'.'}),E('p',{cls:'more'},E('a',{href:'#film/'+f.id,text:'All about this film'})),
    f.k!=='s'&&[H('At your speed'),strip(f),E('p',{text:speedText(f)})],
    n.length&&[H('Coming next',`The whole programme`,'#programme'),E('p',{cls:'soft',text:n.length===1?'One film, because that is what fits into the next four weeks at your speed.':`${many(n.length,'film')}. That is what fits into the next four weeks at your speed.`}),E('ul',{cls:'tickets'},n.slice(0,4).map(ticket))],
    lessonCard(f),(!GS||gsNote==='old')&&S.sit.length>0&&E('p',{cls:'soft away'},GS?'Your evenings do not reach your Google Sheet yet. ':'Your evenings are kept on this phone only. ',E('a',{href:'#setup',text:GS?'One step is missing':'Join your Google Sheet'}),'.'))];
  v.replaceChildren(...kids.filter(Boolean));artSoon()}
const stage=(...k)=>E('section',{cls:'stage'},E('div',{cls:'drape'}),E('div',{cls:'pelmet'},E('i')),E('p',{cls:'sign',text:'Cinema for Vishwajeet'}),...k);
function speedText(f){const v=pace(),e=forecast(f);if(!v.n)return `At 15 minutes a day this ${f.ep?'series':'film'} ends ${soon(e)}. Log your evenings, and the app learns your real speed.`;
  return `You watch ${many(Math.round(v.m),'minute')} a day. At that speed this ${f.ep?'series':'film'} ends ${soon(e)}.`}
function ticket(z){const f=z.f;return E('li',{},E('a',{cls:'ticket',href:'#film/'+f.id},E('span',{cls:'st'},E('b',{text:dn(z.a,{weekday:undefined,month:undefined})}),E('i',{text:dn(z.a,{weekday:undefined,day:undefined})})),E('span',{cls:'tx'},E('b',{text:f.t}),E('span',{text:by(f)}),E('i',{text:many(z.n,'evening')+', '+size(f)}))))}
function lessonCard(f){const m=f.d.map(n=>MASTER.get(n)).find(m=>m?.do);return m?[H('Too tired to watch?'),E('a',{cls:'lesson',href:'#master/'+encodeURIComponent(m.n)},face(m.n,'md',m.q),E('span',{cls:'tx'},E('b',{text:'Three minutes with '+m.n}),E('span',{text:m.line})))]:null}
/* one whole short film that fits; every tap brings another */
let sfN=0;function shortFilm(v){const l=[...F.values()].filter(f=>f.k==='s'&&!done(f)&&!skipped(f)),fit=l.filter(f=>f.r<=lenNow()+4),o=(fit.length?fit:l.sort((a,b)=>a.r-b.r).slice(0,6)).sort((a,b)=>num(a.id+today())-num(b.id+today()));if(!o.length){toast('You have seen every short film here.');return}
  instead=o[sfN++%o.length].id;vTonight(v);scrollTo({top:0,behavior:calm?'auto':'smooth'})}

/* ================= starting a part ================= */
/* only one film at a time stands on the board */
function start(f){const go=()=>{if(f.k!=='s'){if(S.now!==f.id){if(S.now&&F.get(S.now)&&!done(F.get(S.now)))S.q=[S.now,...S.q.filter(i=>i!==S.now&&i!==f.id)];S.now=f.id;save();later()}}const x=X(f.id);if(f.v&&x.src!=='else')hall(f,'yt');else whereSheet(f)};
  const n=S.now&&F.get(S.now);if(n&&n!==f&&f.k!=='s'&&at(n)&&!done(n)){sheet(E('h2',{text:'One screen, one film'}),E('p',{text:`${n.t} is still running, ${long(left(n))} to go. If you begin ${f.t} now, it waits right behind it.`}),E('div',{cls:'stack'},bt('Begin '+f.t,()=>{dlg.close();go()},{go:1}),bt('Stay with '+n.t,()=>{dlg.close();location.hash='tonight'})));return}go()}
function whereSheet(f){const p=plan(f),x=X(f.id);
  sheet(E('h2',{text:'Where will you watch?'}),E('p',{text:p.from?`Go to ${tc(p.from)}${f.ep?` in episode ${p.ep}`:''} and press play there.`:`Open ${f.ep?`episode ${p.ep}`:'it'} and press play there.`}),
    E('div',{cls:'grid2'},places(f).concat(places(f).includes('yt')?[]:['yt']).map(k=>bt(SVC[k][0],()=>{touch(f.id,{src:k});put('away',{id:f.id,p,when:Date.now(),k})},{href:svcHref(k,f),i:'out',on:x.src===k||null}))),
    E('p',{cls:'soft',text:'Not there? '},E('a',{href:'https://www.justwatch.com/in/search?q='+encodeURIComponent(f.t),target:'_blank',rel:'noopener',text:'JustWatch knows who has it in India today'}),'.'),
    bt('Start the clock here',()=>{dlg.close();bell(1);hall(f,'clock',{p,since:Date.now()})},{go:1,i:'clock'}),E('p',{cls:'soft tip',text:'On this phone you do not need the clock. Come back when you stop, and the app asks how far you got.'}),f.v&&bt('Play it here instead',()=>{touch(f.id,{src:'here'});dlg.close();hall(f,'yt')},{cls:'wide'}))}

/* ================= the hall: lights down ================= */
let HL=null,ytP=null;
const ytApi=()=>ytP??=new Promise((ok,no)=>{if(window.YT?.Player)return ok();window.onYouTubeIframeAPIReady=()=>ok();const s=E('script',{src:'https://www.youtube.com/iframe_api'});s.onerror=()=>{ytP=null;no(Error('yt'))};document.head.append(s)});
function hall(f,mode,run){put('away',null);const p=run?.p||plan(f),h=$('hall'),scr=E('div',{cls:'scr'}),n=E('p',{cls:'hn'}),bar=E('i'),side=E('div',{cls:'hb'});clearInterval(HL?.t);
  HL={f,p,mode,on:0,el:run?.el||0,since:run?.since||0,now:run?.now??p.from,max:p.to,over:0};const a=HL;
  h.replaceChildren(E('div',{cls:'hw'},E('div',{cls:'ht'},E('button',{type:'button',cls:'ic','aria-label':'Leave',onclick:()=>leave()},icon('x')),E('p',{},E('b',{text:f.t}),E('span',{text:partText(f,p)}))),scr,E('div',{cls:'pg'},bar),n,side),E('div',{cls:'cu l'}),E('div',{cls:'cu r'}));
  h.hidden=false;h.className='shut';document.body.classList.add('dark');void h.offsetWidth;setTimeout(()=>{if(HL===a)h.className='open'},calm?0:450);
  a.draw=()=>{const now=a.now,q=Math.max(0,Math.min(1,(now-p.from)/Math.max(.1,a.max-p.from)));bar.style.width=(q*100).toFixed(1)+'%';const r=a.max-now;
    n.textContent=now>=a.max-.02?(a.max>=(f.ep?f.ep[1]:total(f))-.5?'The end, or nearly. Let the last titles run.':'That was tonight\'s part. Stop at the next cut.'):r>1.5?`${Math.round(r)} minutes left in this part`:'One more minute';
    if(now>=a.max-.02&&!a.over){a.over=1;h.classList.add('over');if(mode==='clock')bell()}};
  const stopB=()=>bt('Stop here',()=>stop(),{go:1});
  if(mode==='yt'){const box=E('div',{cls:'yt'},E('div',{id:'ytv'}));scr.append(box);side.replaceChildren(stopB(),E('div',{cls:'two'},bt('5 more minutes',()=>{a.max=Math.min(total(f),Math.max(a.max,a.now)+5);a.over=0;h.classList.remove('over');a.draw()}),bt('Watch elsewhere',()=>{touch(f.id,{src:'else'});quit();whereSheet(f)})),E('p',{cls:'soft',text:'Subtitles: the CC button in the player. For the TV, use the cast button of the YouTube app.'}));a.draw();
    const bad=()=>{if(HL!==a)return;scr.replaceChildren(E('div',{cls:'no'},E('p',{text:'YouTube does not play this film inside another page just now.'}),bt(`Open it in YouTube at ${tc(a.now)}`,()=>put('away',{id:f.id,p,when:Date.now(),k:'yt'}),{href:`https://youtu.be/${f.v}?t=${Math.round(a.now*60)}`,go:1,i:'out'}),bt('Then start the clock here',()=>hall(f,'clock'),{cls:'wide'})));side.replaceChildren();n.textContent='';bar.parentNode.hidden=true};
    ytApi().then(()=>{if(HL!==a)return;a.pl=new YT.Player('ytv',{width:'100%',height:'100%',videoId:f.v,host:'https://www.youtube.com',playerVars:{playsinline:1,rel:0,autoplay:1,start:Math.floor(p.from*60),cc_load_policy:1,cc_lang_pref:'en',hl:'en',origin:location.origin},events:{onReady:e=>{const i=e.target.getIframe?.();if(i)i.referrerPolicy='strict-origin-when-cross-origin';e.target.playVideo?.()},onStateChange:e=>{if(e.data===1){a.on=1;const d=e.target.getDuration?.()/60;if(d>5&&!X(f.id).T&&Math.abs(d-total(f))>1)touch(f.id,{T:Math.round(d)})}if(e.data===0){a.now=total(f);a.max=a.now;a.draw()}},onError:bad}});
      a.t=setInterval(()=>{const s=a.pl?.getCurrentTime?.();if(s>1&&a.on){a.now=s/60;a.draw();if(Date.now()-(a.kept||0)>9000){a.kept=Date.now();put('run',{id:f.id,mode,p,now:a.now,when:Date.now()})}}},1000)}).catch(bad)}
  else{const big=E('p',{cls:'clk'}),hint=E('p',{cls:'soft'});scr.append(E('div',{cls:'face2'},big,hint));
    const live=()=>a.el+(a.since?(Date.now()-a.since)/6e4:0),keep=()=>put('run',{id:f.id,mode,p,el:a.el,since:a.since,when:Date.now()});
    const tick=()=>{a.now=p.from+live();big.textContent=tc(a.now);a.draw()};
    const set=()=>{const on=!!a.since;hint.textContent=on?'The film runs there, the clock runs here.':live()?'Paused.':p.from||f.ep?`Go to ${tc(p.from)}${f.ep?`, episode ${p.ep}`:''}, press play there, and then here.`:'Press play there, and then here.';
      side.replaceChildren(...(on||live()?[stopB(),E('div',{cls:'two'},bt(on?'Pause':'Go on',()=>{if(a.since){a.el=live();a.since=0}else a.since=Date.now();keep();set();tick()},{i:on?'pause':'play'}),bt('5 more minutes',()=>{a.max+=5;a.over=0;h.classList.remove('over');a.draw()}))]:[bt('Start the clock',()=>{a.since=Date.now();bell(1);awake();keep();set();tick()},{go:1,i:'play'})]))};
    set();tick();a.t=setInterval(()=>{if(a.since)tick()},500);if(a.since){awake();keep()}}
  a.stop=()=>{if(mode==='clock'&&a.since){a.el+=(Date.now()-a.since)/6e4;a.since=0;a.now=p.from+a.el}}}
let wl=null;const awake=async()=>{try{wl=await navigator.wakeLock?.request('screen')}catch{}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&HL?.since)awake()});
/* a small bell when the part is over. The first tap wakes the sound up, silently */
let au=null;function bell(quiet){try{au??=new (window.AudioContext||window.webkitAudioContext)();au.resume?.();if(quiet)return;const t=au.currentTime;for(const [f,g,l] of [[523,.16,3],[1046,.07,2.200],[1571,.035,1.500]]){const o=au.createOscillator(),a=au.createGain();o.frequency.value=f;o.connect(a);a.connect(au.destination);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.02);a.gain.exponentialRampToValueAtTime(.0001,t+l);o.start(t);o.stop(t+l)}}catch{}}
function quit(){const a=HL;if(!a)return;clearInterval(a.t);try{a.pl?.destroy?.()}catch{}HL=null;wl?.release?.().catch(()=>{});wl=null;const h=$('hall');h.className='shut';put('run',null);setTimeout(()=>{if(!HL){h.hidden=true;h.replaceChildren();document.body.classList.remove('dark')}},calm?0:620)}
function stop(){const a=HL;if(!a)return;a.stop();try{a.pl?.pauseVideo?.()}catch{}const {f,p,now,mode}=a;quit();setTimeout(()=>logSheet(f,p,now,mode==='yt'?'here':X(f.id).src||''),calm?0:480)}
function leave(){const a=HL;if(!a)return;if(a.now-a.p.from>1)stop();else quit()}

/* he watched in another app on this phone and is back now */
function back(){const a=get('away',null);if(!a||HL||!F.has(a.id))return;const m=(Date.now()-a.when)/6e4;if(m<4)return;put('away',null);if(m>300)return;const f=F.get(a.id);if(dlg.open)dlg.close();logSheet(f,a.p,a.p.from+m-1,a.k,`You were away for ${many(Math.round(m),'minute')}.`)}

/* ================= the log ================= */
function logSheet(f,p,to,src,note){const L=f.ep?f.ep[1]:total(f);let e=Math.max(p.from,Math.min(L,Math.round(to)));const cur=E('b',{cls:'code'}),say=E('p',{cls:'soft'}),ta=E('textarea',{id:'line',rows:2,maxlength:300,placeholder:'What do you want to remember tomorrow?'});ta.value='';
  const end=()=>e>=L-3,dr=()=>{cur.textContent=tc(e);say.textContent=e>p.from?`${many(Math.round(e-p.from),'minute')} ${src==='here'?'in the app':'tonight'}`:'Nothing seen yet';fin.hidden=!(e>=L-12&&e<L-3);ok.querySelector('span').textContent=end()?(f.ep?'Save, the episode is over':'Save, the film is over'):'Save this evening'};
  const st=(n,t)=>E('button',{type:'button',cls:'sp',text:t,'aria-label':`${n>0?'Later':'Earlier'} by ${Math.abs(n)} ${Math.abs(n)===1?'minute':'minutes'}`,onclick:()=>{e=Math.max(p.from,Math.min(L,e+n));dr()}});
  const save1=x=>{dlg.close();record(f,p.base+p.from,p.base+(x?L:e),src,ta.value.trim(),x||end())};
  const fin=bt('The film ended here',()=>save1(1),{cls:'wide'}),ok=bt('Save this evening',()=>save1(0),{go:1});
  sheet(E('h2',{text:'Where did you stop?'}),(note||f.ep)&&E('p',{cls:'soft',text:[note,f.ep?`Episode ${p.ep}.`:''].filter(Boolean).join(' ')}),E('div',{cls:'step'},st(-5,'−5'),st(-1,'−1'),cur,st(1,'+1'),st(5,'+5')),say,E('label',{for:'line',text:'One line for tomorrow'}),ta,ok,fin,E('p',{cls:'more'},E('button',{type:'button',cls:'ln',text:'Do not save',onclick:()=>dlg.close()})));dr()}
const home=()=>{if(location.hash==='#tonight'||!location.hash)show();else location.hash='tonight';scrollTo(0,0)};
function record(f,from,to,src,line,over){if(to-from<.5&&!over){toast('Nothing to save.');return}const x=X(f.id),t=Date.now(),E1=f.ep&&to>=total(f)-3;S.sit.push([t,f.id,Math.round(from*10)/10,Math.round(to*10)/10,src,line]);
  const o={p:to,n:(x.n||0)+1};if(src&&src!=='here')o.src=src;if(line)o.line=line;touch(f.id,o);
  if(over&&(!f.ep||E1)){rateSheet(f);return}if(f.k==='s'){S.q=[f.id,...S.q.filter(i=>i!==f.id)];save()}if(instead===f.id&&f.k!=='s')instead='';home();toast(f.ep&&over?`Episode ${Math.round(to/f.ep[1])} is done.`:`Saved. ${long(left(f))} to go.`)}

/* ================= the rating: once here, then carried to the two others ================= */
const imdb=f=>f.i?`https://www.imdb.com/title/${f.i}/`:`https://www.imdb.com/find/?s=tt&q=${encodeURIComponent(f.t+' '+f.y)}`;
const lbx=f=>f.i?`https://letterboxd.com/imdb/${f.i}/`:`https://letterboxd.com/search/films/${encodeURIComponent(f.t+' '+f.y)}/`;
function rateSheet(f,old){let v=rated(f);const word=E('p',{cls:'word'}),W=['','Awful','Bad','Weak','Not for me','Half and half','Fine','Good','Very good','Great','A film for life'],ok=bt('Save my rating',()=>{const x=X(f.id);touch(f.id,{r:v,fin:x.fin||(f.i&&SEEN.get(f.i)?.at)||Date.now(),p:total(f)});if(S.now===f.id)S.now='';S.q=S.q.filter(i=>i!==f.id);save();if(instead===f.id)instead='';carry(f)},{go:1,off:!v});
  sheet(E('p',{cls:'fin',text:old?'Your rating':'The end'}),E('h2',{text:f.t}),E('p',{cls:'soft',text:who(f,3,' and ')}),lamps(v,n=>{v=n;word.textContent=W[n];ok.disabled=false}),word,ok,!old&&E('p',{cls:'more'},E('button',{type:'button',cls:'ln',text:'I will rate it later',onclick:()=>{touch(f.id,{fin:Date.now(),p:total(f)});if(S.now===f.id)S.now='';S.q=S.q.filter(i=>i!==f.id);save();if(instead===f.id)instead='';dlg.close();home()}})));word.textContent=W[v]||'Tap a lamp'}
function carry(f){const x=()=>X(f.id),r=rated(f),n=upNext()[0],go=(k,name,href,t)=>{const b=bt(x()[k]?`${name}: done`:`Rate it on ${name}`,()=>{touch(f.id,{[k]:1});b.querySelector('span').textContent=`${name}: done`;b.classList.add('on')},{href,i:'out',cls:'wide'+(x()[k]?' on':'')});return [b,E('p',{cls:'soft tip',text:t})]};
  sheet(E('p',{cls:'fin',text:'Saved here'}),E('h2',{text:`${f.t}: ${r}`}),E('p',{text:'Now carry it to the other two places. Each button opens the page of this film.'}),
    go('im','IMDb',imdb(f),`Tap Rate there and choose ${r}.`),go('lb','Letterboxd',lbx(f),`That is ${r%2?(r-1)/2+' and a half':r/2} of 5 stars there. Or leave it for now: the Diary makes one file for all your new ratings.`),
    n&&E('p',{cls:'lead',text:`Next on the board: ${n.t}.`}),bt('Done',()=>{dlg.close();home()},{go:1}))}
/* ================= one film ================= */
function vFilm(v,id){const f=F.get(id);if(!f){v.replaceChildren(E('div',{cls:'w pagetop'},E('h1',{text:'This film is not here'}),bt('To the Programme',null,{href:'#programme',go:1})));return}
  const x=X(f.id),r=rated(f),p=plan(f),un=!done(f),pl=pace(),n=evenings(f,pl.m),m=f.d.map(n=>MASTER.get(n)).filter(Boolean);
  const head=E('div',{cls:'w fhead'},E('div',{cls:'case'},poster(f,'lg')),E('h1',{text:f.t}),f.o&&E('p',{cls:'own',dir:'auto',text:f.o}),
    E('p',{cls:'facts'},...f.d.filter(n=>n!=='Unknown').flatMap((n,i)=>[i?(i===f.d.length-1?' and ':', '):'',MASTER.has(n)?E('a',{href:'#master/'+encodeURIComponent(n),text:n}):n]).filter(Boolean),f.y?(f.d[0]==='Unknown'?'':', ')+f.y:''),
    E('p',{cls:'soft',text:[KIND[f.k],lands(f).join(' and '),size(f)].filter(Boolean).join(', ')}));
  const what=un?[bt(at(f)?`Go on at ${tc(f.ep?p.from:at(f))}${f.ep?', episode '+p.ep:''}`:f.k==='s'?'Watch it now':'Start it tonight',()=>{if(f.k==='s'){instead=f.id}start(f)},{go:1,i:'play'}),
      E('p',{cls:'said',text:n===1?`One evening${pl.n?' at your speed':''}.`:`${many(n,'evening')} at ${pl.n?'your speed':'15 minutes a day'}.`}),
      E('div',{cls:S.now===f.id?'':'two'},S.now!==f.id&&bt(S.q.includes(f.id)?'It is next':'Watch it next',()=>{S.q=S.q.includes(f.id)?S.q.filter(i=>i!==f.id):[...S.q,f.id];if(x.x)touch(f.id,{x:''});save();later();show();toast(S.q.includes(f.id)?'It comes right after the film you are watching.':'Taken out of the queue.')},{on:S.q.includes(f.id),i:S.q.includes(f.id)?'tick':'next'}),bt('Seen it already',()=>rateSheet(f,1),{i:'tick',cls:S.now===f.id?'wide':''})),
      at(f)>0&&E('div',{cls:'pad'},strip(f),E('p',{cls:'soft',text:f.ep?`${Math.floor(at(f)/f.ep[1])} of ${f.ep[0]} episodes seen, in ${many(x.n||1,'evening')}.`:`${tc(at(f))} of ${tc(total(f))} seen, in ${many(x.n||1,'evening')}.`}))]
    :[E('div',{cls:'verdict'},lampsRow(r),E('p',{text:r?`You gave it ${r}${(z=>z?' on '+dn(dayOf(z),{weekday:undefined,year:'numeric'}):'')(x.fin||SEEN.get(f.i)?.at)}.`:'Seen, and not rated yet.'}),E('div',{cls:'two'},bt(r?'Rate it again':'Rate it',()=>rateSheet(f,1),{i:'star'}),r&&bt('Rate elsewhere',()=>carry(f),{i:'out'})))];
  v.replaceChildren(E('div',{cls:'w'},backTo()),head,E('div',{cls:'w'},what,x.line&&[H('Your line'),E('blockquote',{},E('p',{text:x.line}))],
    f.why&&[H('Why it matters'),E('p',{cls:'lead',text:f.why})],un&&because(f,1)&&E('p',{cls:'bec',text:because(f,1)}),f.see.length>0&&[H('What to notice'),E('ul',{cls:'see'},f.see.map(s=>E('li',{text:s})))],f.care&&E('p',{cls:'care',text:'Good to know: '+f.care+'.'}),
    f.m&&E('p',{cls:'mood'},[...f.m].map(c=>E('span',{text:MOOD[c]})),E('span',{text:['','Slow','Steady','Quick'][f.p]||''})),
    H('Where to watch'),E('p',{cls:'soft',text:f.v?`The studio itself, ${f.by}, shows it free on YouTube, with English subtitles.`:f.w==='y'?'Films like this one are often free on YouTube. Look there first.':`Look on ${SVC[places(f)[0]][0]} first.`}),
      E('div',{cls:'grid2'},f.v&&bt('Free on YouTube',null,{href:`https://youtu.be/${f.v}`,i:'out',on:true}),places(f).concat(places(f).includes('yt')||f.v?[]:['yt']).map(k=>bt(SVC[k][0],null,{href:svcHref(k,f),i:'out'})),bt('JustWatch India',null,{href:'https://www.justwatch.com/in/search?q='+encodeURIComponent(f.t),i:'out'})),
    m.length>0&&[H(m.length>1?'The directors':'The director'),m.map(m=>E('a',{cls:'lesson',href:'#master/'+encodeURIComponent(m.n)},face(m.n,'md',m.q),E('span',{cls:'tx'},E('b',{text:m.n}),E('span',{text:m.line}))))],
    H('More'),E('div',{cls:'grid2'},bt('IMDb',null,{href:imdb(f),i:'out'}),bt('Letterboxd',null,{href:lbx(f),i:'out'}),bt('The length is wrong',()=>lengthSheet(f)),un&&bt(skipped(f)?'Bring it back':'Not for me',()=>{const k=!skipped(f);touch(f.id,{x:k?'skip':''});if(k){S.q=S.q.filter(i=>i!==f.id);if(S.now===f.id)S.now='';save()}show();toast(k?'It will not be suggested again.':'It is back in the programme.')}))));artSoon()}
const lampsRow=n=>E('div',{cls:'lamps still',role:'img','aria-label':n?`${n} of 10`:'Not rated'},Array.from({length:10},(_,i)=>E('i',{cls:i<n?'on':''})));
function lengthSheet(f){const i=E('input',{type:'number',inputmode:'numeric',min:1,max:1200,id:'len'});i.value=total(f);
  sheet(E('h2',{text:'How long is your version?'}),E('p',{cls:'soft',text:'There are often several versions of a film. The parts are cut from this number.'}),E('label',{for:'len',text:'Minutes in all'}),i,bt('Save',()=>{const n=Math.round(+i.value);if(n>0&&n<1300){touch(f.id,{T:n});dlg.close();show()}},{go:1}))}
let trail=[];const backTo=()=>E('button',{type:'button',cls:'back',onclick:()=>{if(trail.length>1)history.back();else location.hash='tonight'}},icon('back'),'Back');

/* ================= the programme ================= */
function vProgramme(v){const t=timetable(),pl=pace();
  const doors=[...DOOR.values()].map(d=>{const l=d.f.map(i=>F.get(i)),n=l.filter(done).length,on=d.id===S.door;return E('li',{},E('a',{cls:'door'+(on?' on':''),href:'#door/'+d.id},E('b',{text:d.n}),E('span',{text:on?'Open now':n?`${n} of ${l.length} seen`:many(l.length,'film')})))});
  v.replaceChildren(E('div',{cls:'w pagetop'},E('h1',{text:'Programme'}),searchBox(),
    H('For the next four weeks'),E('p',{cls:'soft',text:pl.n?`You watch about ${many(Math.round(pl.m),'minute')} a day, so ${t.length===1?'one film fits':many(t.length,'film')+' fit'}. When your speed changes, this list changes with it.`:`At 15 minutes a day, ${many(t.length,'film')} fit. As soon as you log your evenings, this list follows your real speed.`}),
    E('ul',{cls:'tickets'},t.map(ticket)),
    E('div',{cls:'two'},bt('Choose a film for me',()=>pickSheet(),{i:'star'}),bt('Add a film',()=>addSheet(),{i:'plus'})),
    H('The doors'),E('p',{cls:'soft',text:'One door is open at a time. When its films are over, the next one opens.'}),E('ul',{cls:'doors'},doors),
    H('Shelves'),E('ul',{cls:'shelves'},[['s','Short films','A whole film in one evening'],['d','Documentaries','Real people, real places, much music'],['t','Series','From seven minutes to an hour an episode'],['f','All films','Everything on the shelf, by name']].map(([k,n,s])=>E('li',{},E('a',{href:'#shelf/'+k},E('b',{text:n}),E('span',{text:s}),E('i',{text:fmt([...F.values()].filter(f=>f.k===k).length)})))))));artSoon()}
function vDoor(v,id){const d=DOOR.get(id);if(!d){location.hash='programme';return}const l=d.f.map(i=>F.get(i)),un=l.filter(f=>!done(f)&&!skipped(f)),m=un.reduce((a,f)=>a+left(f),0),pl=pace(),on=S.door===id;
  v.replaceChildren(E('div',{cls:'w'},backTo(),E('h1',{text:d.n}),E('p',{cls:'lead',text:d.line}),
    un.length?E('p',{cls:'soft',text:`${many(un.length,'film')} to go, ${long(m)}. At ${pl.n?'your speed':'15 minutes a day'} that is ${many(Math.ceil(m/pl.m),'evening')}.`}):E('p',{cls:'soft',text:'You have seen everything behind this door.'}),
    un.length>0&&(on?E('p',{cls:'okay'},icon('tick'),'This door is open now'):bt('Open this door now',()=>{S.door=id;save();later();show();toast(`${d.n} is open. It begins with ${upNext().find(f=>d.f.includes(f.id))?.t}.`)},{go:1})),rows(l)));artSoon()}
let shelfBy='';function vShelf(v,k){const T={s:'Short films',d:'Documentaries',t:'Series',f:'All films'}[k]||'Films',all=[...F.values()].filter(f=>f.k===k),O=[['','By name'],['r','Shortest first'],['y','Oldest first'],['z','Newest first'],['u','Not seen yet']];
  const box=E('div'),dr=()=>{let l=[...all].sort((a,b)=>plain(a.t).localeCompare(plain(b.t)));if(shelfBy==='r')l.sort((a,b)=>total(a)-total(b));if(shelfBy==='y')l.sort((a,b)=>a.y-b.y);if(shelfBy==='z')l.sort((a,b)=>b.y-a.y);if(shelfBy==='u')l=l.filter(f=>!done(f));box.replaceChildren(pages(l,f=>row(f)));artSoon()};
  v.replaceChildren(E('div',{cls:'w'},backTo(),E('h1',{text:T}),E('p',{cls:'soft',text:many(all.length,k==='t'?'series':'film',k==='t'?'series':null)+', '+many(all.filter(done).length,'one','of them')+' seen by you.'}),chips(O,()=>shelfBy,k=>{shelfBy=k;dr()}),box));dr()}
const chips=(o,cur,f)=>{const e=E('div',{cls:'chips'}),dr=()=>{const x=e.scrollLeft;e.replaceChildren(...o.map(([k,n])=>E('button',{type:'button','aria-pressed':String(cur()===k),text:n,onclick:()=>{f(k);dr()}})));e.scrollLeft=x};dr();return e};

/* ---------- search: the shelf first, then his ratings, then the whole world ---------- */
const hits=q=>{const w=plain(q);if(w.length<2)return [];const o=[];for(const f of F.values()){const t=plain(f.t),z=plain(f.o),d=plain(f.d.join(' ')),c=plain(lands(f).join(' '));const s=t===w?100:t.startsWith(w)?80:t.includes(w)||z.includes(w)?60:d.includes(w)?40:c===w?20:0;if(s)o.push([s-f.t.length/100,f])}return o.sort((a,b)=>b[0]-a[0]).map(x=>x[1])};
const mineHits=q=>{const w=plain(q);return w.length<2?[]:allRated().filter(x=>!x.f&&(plain(x.t).includes(w)||plain(x.d.join(' ')).includes(w)))};
function searchBox(){const i=E('input',{type:'search',id:'q',placeholder:'A film, a director, a country','aria-label':'Search',autocomplete:'off'}),r=E('div',{cls:'res'}),dr=()=>{const q=i.value,l=hits(q).slice(0,12),m=mineHits(q).slice(0,8);if(plain(q).length<2){r.replaceChildren();return}
    r.replaceChildren(...[l.length&&rows(l),m.length&&[E('p',{cls:'soft',text:'Among your ratings'}),E('ul',{cls:'rows'},m.map(seenRow))],!l.length&&!m.length&&E('p',{cls:'soft',text:'Not on the shelf yet.'}),bt(`Look for “${q.trim()}” everywhere`,()=>addSheet(q),{cls:'wide',i:'find'})].flat().filter(Boolean));artSoon()};
  let t=0;i.oninput=()=>{clearTimeout(t);t=setTimeout(dr,140)};return E('div',{cls:'search'},E('label',{for:'q'},icon('find')),i,r)}

/* ---------- choose for me: time and mood, one film at a time ---------- */
let pk={len:95,mood:'',n:0};
function pickSheet(){const out=E('div',{cls:'picked'}),L=[[60,'Under an hour'],[95,'Around 90 min'],[125,'Around two hours'],[999,'Any length']],M=[['','Any mood'],...Object.entries(MOOD)];
  const liked=new Map();for(const x of SEEN.values()){const c=(FROM[x.i]||'').split(' ')[0];if(c&&c!=='US'&&c!=='IN'){const a=liked.get(c)||[0,0];a[0]+=x.r;a[1]++;liked.set(c,a)}}
  const pool=()=>[...F.values()].filter(f=>(f.k==='f'||f.k==='d')&&!done(f)&&!skipped(f)&&f.id!==S.now&&total(f)<=(pk.len===95?100:pk.len===125?135:pk.len)&&total(f)>(pk.len===95?62:pk.len===125?100:0)&&(!pk.mood||f.m.includes(pk.mood)))
    .map(f=>{const c=liked.get(f.c[0]);let s=num(f.id+today()+pk.mood)%40/10;if(c)s+=c[0]/c[1]>=9?2:1;if(because(f,1).startsWith('You gave')||/You gave/.test(f.why))s+=4;if(total(f)<=110)s+=1;if(f.v)s+=1.5;if([...DOOR.values()].some(d=>d.id===S.door&&d.f.includes(f.id)))s-=3;return [s,f]}).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
  const dr=()=>{const l=pool();if(!l.length){out.replaceChildren(E('p',{cls:'soft',text:'Nothing left with these two wishes. Change one of them.'}));return}const f=l[pk.n%l.length],why=because(f);
    out.replaceChildren(E('div',{cls:'one'},poster(f,'md'),E('div',{cls:'tx'},E('h3',{text:f.t}),E('p',{cls:'soft',text:`${who(f,2,' and ')}. ${[lands(f)[0],size(f)].filter(Boolean).join(', ')}.`}),why&&E('p',{cls:'bec',text:why}))),E('p',{text:f.why}),
      bt(at(f)?'Go on with it':'Put it on the board',()=>{dlg.close();instead=f.id;home()},{go:1}),E('div',{cls:'two'},bt('Another one',()=>{pk.n++;dr()}),bt('Watch it next',()=>{S.q=[...S.q.filter(i=>i!==f.id),f.id];save();later();dlg.close();show();toast(`${f.t} comes after the film you are watching.`)})),E('p',{cls:'more'},E('a',{href:'#film/'+f.id,onclick:()=>dlg.close(),text:'All about this film'})));artSoon()};
  sheet(E('h2',{text:'What are you in the mood for?'}),chips(L,()=>pk.len,k=>{pk.len=k;pk.n=0;dr()}),chips(M,()=>pk.mood,k=>{pk.mood=k;pk.n=0;dr()}),out);dr()}

/* ---------- a film that is not on the shelf: Wikipedia and Wikidata know its facts ---------- */
const WD='https://www.wikidata.org/w/api.php?format=json&formatversion=2&origin=*&';
function addSheet(q=''){const i=E('input',{type:'search',id:'aq',placeholder:'Name of the film, and the year if you know it',autocomplete:'off'}),r=E('div',{cls:'res'});i.value=q;
  const go=async()=>{const t=i.value.trim();if(t.length<2)return;r.replaceChildren(E('p',{cls:'soft',text:'Looking…'}));let l=[];try{const j=await ask(WIKI+'action=query&generator=search&gsrlimit=12&prop=pageimages|description|pageprops&ppprop=wikibase_item&piprop=thumbnail&pithumbsize=160&pilicense=any&gsrsearch='+encodeURIComponent(t+' film'));l=(j.query?.pages||[]).sort((a,b)=>a.index-b.index).filter(p=>/film|miniseries|series|documentary|short/i.test(p.description||'')&&!/director|actor|actress|festival|award|genre|company|soundtrack|producer|list/i.test(p.description||'')&&p.pageprops?.wikibase_item)}catch{r.replaceChildren(E('p',{cls:'soft',text:'Wikipedia does not answer just now. Try again in a minute.'}));return}
    if(!l.length){r.replaceChildren(E('p',{cls:'soft',text:'Nothing found under this name.'}),bt('Add it by hand',()=>handSheet(t),{cls:'wide'}));return}
    r.replaceChildren(E('ul',{cls:'rows'},l.slice(0,8).map(p=>E('li',{},E('button',{type:'button',cls:'row',onclick:e=>bring(p,e.currentTarget)},E('span',{cls:'poster sm'},p.thumbnail&&E('img',{cls:'ok',src:p.thumbnail.source,alt:'',referrerpolicy:'no-referrer'})),E('span',{cls:'tx'},E('b',{text:p.title.replace(/ \((?:[^)]*film|[^)]*series|\d{4})\)$/,'')}),E('span',{text:p.description})),icon('plus'))))),bt('It is not here, add it by hand',()=>handSheet(t),{cls:'wide'}))};
  i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}};
  sheet(E('h2',{text:'Add a film'}),E('label',{for:'aq',text:'Which film?'}),i,bt('Find it',go,{go:1,i:'find'}),r);if(q)go();else setTimeout(()=>i.focus(),60)}
async function bring(p,b){b.disabled=true;b.classList.add('wait');try{const j=await ask(WD+'action=wbgetentities&props=claims&ids='+p.pageprops.wikibase_item),c=j.entities[p.pageprops.wikibase_item].claims||{},val=k=>(c[k]||[]).filter(x=>x.rank!=='deprecated').map(x=>x.mainsnak?.datavalue?.value).filter(Boolean);
    const tt=val('P345').find(x=>/^tt\d+$/.test(x))||'',have=tt&&TT.get(tt);if(have&&F.has(have)){dlg.close();location.hash='film/'+have;toast('It is already on the shelf.');return}
    const yr=Math.min(...val('P577').map(x=>+String(x.time).slice(1,5)).filter(Boolean)),mn=val('P2047').map(x=>x.unit?.endsWith('Q7727')?+x.amount:x.unit?.endsWith('Q25235')?x.amount*60:x.unit?.endsWith('Q11574')?x.amount/60:0).filter(x=>x>0),ids=[...val('P57').map(x=>x.id),...val('P495').map(x=>x.id)].slice(0,12);let nm={},iso={};
    if(ids.length){const k=await ask(WD+'action=wbgetentities&props=labels|claims&languages=en&ids='+ids.join('|'));for(const i in k.entities){nm[i]=k.entities[i].labels?.en?.value||'';iso[i]=k.entities[i].claims?.P297?.[0]?.mainsnak?.datavalue?.value||''}}
    const d=val('P57').map(x=>nm[x.id]).filter(Boolean),cs=val('P495').map(x=>{const n=nm[x.id];if(/^Soviet Union$/.test(n))return 'SU';const i=iso[x.id];if(i&&!CC[i])CC[i]=n;return i}).filter(Boolean),t=p.title.replace(/ \((?:[^)]*film|[^)]*series|\d{4})\)$/,''),y=isFinite(yr)?yr:+(/\b(1[89]|20)\d\d\b/.exec(p.description||'')||[0])[0],m=Math.round(mn[0]||100),des=p.description||'';
    keep([tt||'w'+p.pageid,/short/i.test(des)&&m<45||m<40?'s':/documentary/i.test(des)?'d':'f',t,'',y,d.join(', ')||'Unknown',[...new Set(cs)].slice(0,3).join(' '),m,2,'',p.title,'','',[],'',tt],!mn.length)}catch{b.disabled=false;b.classList.remove('wait');toast('The facts did not come. Try again.')}}
function handSheet(t){const a=E('input',{id:'ht'}),y=E('input',{id:'hy',type:'number',inputmode:'numeric'}),d=E('input',{id:'hd'}),m=E('input',{id:'hm',type:'number',inputmode:'numeric'});a.value=t||'';
  sheet(E('h2',{text:'Add it by hand'}),E('label',{for:'ht',text:'Name'}),a,E('label',{for:'hy',text:'Year'}),y,E('label',{for:'hd',text:'Director'}),d,E('label',{for:'hm',text:'Minutes'}),m,bt('Put it on the shelf',()=>{if(!a.value.trim())return;const n=Math.round(+m.value)||100;keep(['h'+num(a.value+y.value)+Date.now().toString(36).slice(-3),n<40?'s':'f',a.value.trim(),'',+y.value||0,d.value.trim()||'Unknown','',n,2,'',a.value.trim(),'','',[],'',''])},{go:1}))}
function keep(a,guess){const f=reg(film(a));S.add[f.id]=a;S.q=[...S.q.filter(i=>i!==f.id),f.id];touch(f.id,{});dlg.close();location.hash='film/'+f.id;toast(guess?`${f.t} is on the shelf. I did not find its length, so please check it.`:`${f.t} is on the shelf, and next in line.`)}
/* ================= the masters ================= */
const ofMaster=m=>[...new Set([...m.f,...[...F.values()].filter(f=>f.d.includes(m.n)).map(f=>f.id)])].map(i=>F.get(i)).filter(Boolean);
function vMasters(v){const l=[...MASTER.values()];
  v.replaceChildren(E('div',{cls:'w wide pagetop'},E('h1',{text:'Masters'}),E('p',{cls:'soft',text:'Where to begin with each of them, in which order, and what to look for.'}),E('ul',{cls:'faces'},l.map(m=>{const f=ofMaster(m),n=f.filter(done).length;return E('li',{},E('a',{href:'#master/'+encodeURIComponent(m.n)},face(m.n,'',m.q),E('b',{text:m.n}),E('span',{text:n?`${n} of ${f.length} seen`:many(f.length,'film')})))}))));artSoon()}
function vMaster(v,n){const m=MASTER.get(n);if(!m){location.hash='masters';return}const l=ofMaster(m),un=l.filter(f=>!done(f)&&!skipped(f)),t=un.reduce((a,f)=>a+left(f),0),pl=pace(),mine=allRated().filter(x=>!x.f&&x.d.includes(n)).sort((a,b)=>b.r-a.r),door=[...DOOR.values()].find(d=>d.n===n||n.endsWith(d.n));
  v.replaceChildren(E('div',{cls:'w'},backTo()),E('div',{cls:'w mhead'},face(m.n,'xl',m.q),E('h1',{text:m.n}),m.o&&E('p',{cls:'own',dir:'auto',text:m.o}),E('p',{cls:'soft',text:`${CC[m.c]}, ${m.y}`}),E('p',{cls:'lead',text:m.line})),
    E('div',{cls:'w'},m.do&&[H(/Varda/.test(n)?'How she works':'How he works'),m.do.map(t=>E('p',{cls:'say',text:t})),H('Look for'),E('ul',{cls:'see'},m.see.map(s=>E('li',{text:s}))),E('p',{cls:'bec',text:m.tip})],
      H('Where to begin'),un.length?E('p',{cls:'soft',text:`${many(un.length,'title')} on the shelf, ${long(t)}. At ${pl.n?'your speed':'15 minutes a day'}: ${many(Math.ceil(t/pl.m),'evening')}.`}):E('p',{cls:'soft',text:'You have seen everything that is on the shelf.'}),
      door&&S.door!==door.id&&un.length>0&&bt('Open this door now',()=>{S.door=door.id;save();later();show();toast(`${door.n} is open.`)},{go:1}),rows(l),
      mine.length>0&&[H('What you have rated'),pages(mine,seenRow,12)]));artSoon()}

/* ================= the atlas: a stamp for every country ================= */
/* the first title he rated from a country gives the stamp its date */
function stamps(){const o=new Map(),add=(c,t,at,r)=>{const x=o.get(c)||{n:0,at:9e15,t:'',r:0};x.n++;if(at&&at<x.at){x.at=at;x.t=t}x.r+=r||0;o.set(c,x)};
  for(const x of SEEN.values())for(const c of (FROM[x.i]||'').split(' ').slice(0,1))if(c)add(c,x.t,x.at,x.r);
  const ind=[...SEEN.values()].filter(x=>!FROM[x.i]);if(ind.length)o.set('IN',{n:ind.length,at:Math.min(...ind.map(x=>x.at)),t:'',r:ind.reduce((a,x)=>a+x.r,0)});
  for(const f of F.values())if(done(f)&&!(f.i&&SEEN.has(f.i))&&f.c[0])add(f.c[0],f.t,X(f.id).fin||0,rated(f));return o}
const SHAPE=['round','oval','box','cut'];
function stamp(c,s){const z=num(c+CC[c]),n=CC[c]||c;return E('a',{cls:`stamp ${SHAPE[/ /.test(n)?2+z%2:z%4]}${s?' on':''}`,style:`--r:${(z%13-6)*(s?1:.4)}deg`,href:'#country/'+c,'aria-label':n+(s?`, ${s.n} seen`:', not yet')},E('b',{style:n.length>8?`font-size:${Math.max(15,Math.round(26-(Math.max(...n.split(' ').map(x=>x.length))-7)*1.3-(n.length>13?3:0)))}px`:null,text:n}),E('span',{text:s?(s.at<9e14?dn(dayOf(s.at),{weekday:undefined,year:'numeric'}):'seen'):'not yet'}))}
function vAtlas(v){const st=stamps(),cs=[...new Set([...F.values()].flatMap(f=>f.c))],on=cs.filter(c=>st.has(c)).length;
  v.replaceChildren(E('div',{cls:'w wide pagetop'},E('h1',{text:'Atlas'}),E('p',{cls:'lead',text:`${on} of ${cs.length} countries are stamped.`}),E('p',{cls:'soft',text:'Every country gives you a stamp for the first film that you see from there. Tap one to find that film.'}),
    LANDS.map(([n,l])=>[H(n),E('div',{cls:'stamps'},l.map(c=>stamp(c,st.get(c))))]),(o=>o.length>0&&[H('Added by you'),E('div',{cls:'stamps'},o.map(c=>stamp(c,st.get(c))))])(cs.filter(c=>!LANDS.some(x=>x[1].includes(c))))))}
function vCountry(v,c){const l=[...F.values()].filter(f=>f.c.includes(c)).sort((a,b)=>(a.c[0]!==c)-(b.c[0]!==c)||done(a)-done(b)||a.y-b.y),s=stamps().get(c),mine=allRated().filter(x=>!x.f&&(c==='IN'?!FROM[x.i]:(FROM[x.i]||'').split(' ').includes(c))).sort((a,b)=>b.r-a.r),un=l.filter(f=>!done(f)&&!skipped(f)&&f.c[0]===c&&f.k!=='t'),first=un.sort((a,b)=>(a.k==='s')-(b.k==='s')||total(a)-total(b))[0];
  v.replaceChildren(E('div',{cls:'w'},backTo(),E('div',{cls:'chead'},stamp(c,s),E('div',{},E('h1',{text:CC[c]||c}),E('p',{cls:'soft',text:s?`${many(s.n,'title')} seen, ${(s.r/s.n).toFixed(1)} on average.`:'You have not been here yet.'}))),
    first&&[H(s?'The quickest way back':'The quickest way in'),E('p',{cls:'lead',text:first.t}),E('p',{text:first.why}),bt('Put it on the board',()=>{instead=first.id;location.hash='tonight'},{go:1})],
    l.length>0&&[H('On the shelf'),rows(l)],mine.length>0&&[H('What you have rated'),pages(mine,seenRow,12)]));artSoon()}
/* ================= everything he has rated ================= */
let ALL1=null,ALLN=0;
function allRated(){const n=Object.keys(S.films).length*7+Object.values(S.films).reduce((a,x)=>a+(x.ch||0),0);if(ALL1&&ALLN===n)return ALL1;ALLN=n;const o=new Map();
  for(const x of SEEN.values())o.set(x.i,{...x,f:F.get(TT.get(x.i))||null});
  for(const id in S.films){const z=S.films[id],f=F.get(id);if(!z.r&&!z.fin)continue;const i=f?.i||id,b=o.get(i);o.set(i,{i,t:f?.t||z.N||b?.t||'',y:f?.y||z.Y||b?.y||0,r:z.r||b?.r||0,at:z.fin||b?.at||0,k:f?.k||z.K||b?.k||'f',m:f?total(f):z.M||b?.m||0,d:f?.d||z.D||b?.d||[],f:f||null})}
  return ALL1=[...o.values()].sort((a,b)=>b.at-a.at)}
const loose=x=>({id:x.i,t:x.t,y:x.y,d:x.d.length?x.d:[''],q:`${x.t} (${x.y} film)`});
function seenRow(x){const on=x.at?dn(dayOf(x.at),{weekday:undefined,year:'numeric'}):'';if(x.f)return row(x.f,'',{i:on});return E('li',{},E('button',{type:'button',cls:'row',onclick:()=>looseSheet(x)},poster(loose(x),'sm'),E('span',{cls:'tx'},E('b',{text:x.t}),E('span',{text:who(x)}),E('i',{text:on})),mark(x.r)))}
function looseSheet(x){let v=x.r;const save1=n=>{v=n;S.films[x.i]={...S.films[x.i],r:n,fin:x.at||Date.now(),N:x.t,Y:x.y,D:x.d,K:x.k,M:x.m,ch:Date.now()};save();later(x.i);toast(`${x.t}: ${n}`)};
  sheet(E('h2',{text:x.t}),E('p',{cls:'soft',text:[x.d.join(' and '),x.y,x.m?long(x.m):''].filter(Boolean).join(', ')}),lamps(v,save1),E('p',{cls:'soft',text:x.at?`Rated on ${dn(dayOf(x.at),{weekday:undefined,year:'numeric'})}. Tap a lamp to change it.`:'Tap a lamp to change it.'}),E('div',{cls:'two'},bt('IMDb',null,{href:`https://www.imdb.com/title/${x.i}/`,i:'out'}),bt('Letterboxd',null,{href:`https://letterboxd.com/imdb/${x.i}/`,i:'out'})),bt('Done',()=>{dlg.close();if(tab==='diary')show()},{go:1}))}

/* ================= the diary ================= */
let dBy='',dQ='';
function vDiary(v){const l=allRated(),film=l.filter(x=>x.k==='f'||x.k==='d'),h=film.reduce((a,x)=>a+(x.m||0),0)/60,pl=pace(),n=today(),bars=Array.from({length:14},(_,i)=>{const k=n-13+i;return [k,S.sit.filter(s=>dayOf(s[0])===k).reduce((a,s)=>a+s[3]-s[2],0)]}),mx=Math.max(30,...bars.map(b=>b[1])),yr=new Date().getFullYear(),yrs=[yr-3,yr-2,yr-1,yr].map(y=>[y,film.filter(x=>x.at&&new Date(x.at).getFullYear()===y).length]);
  const dir=new Map();for(const x of film)if(x.r)for(const d of x.d){const a=dir.get(d)||[0,0];a[0]+=x.r;a[1]++;dir.set(d,a)}const love=[...dir].filter(x=>x[1][1]>3).map(([d,a])=>[d,a[0]/a[1],a[1]]).sort((a,b)=>b[1]-a[1]||b[2]-a[2]).slice(0,6);
  const box=E('div'),dr=()=>{let m=l.filter(x=>x.r||x.at);const w=plain(dQ);if(w)m=m.filter(x=>plain(x.t+' '+x.d.join(' ')+' '+x.y).includes(w));if(dBy==='h')m=[...m].sort((a,b)=>b.r-a.r||b.at-a.at);if(dBy==='l')m=[...m].sort((a,b)=>(a.r||99)-(b.r||99)||b.at-a.at);if(dBy==='s')m=m.filter(x=>x.k==='s');if(dBy==='t')m=m.filter(x=>x.k==='t');box.replaceChildren(m.length?pages(m,seenRow,20):E('p',{cls:'soft',text:'Nothing found.'}));artSoon()};
  const q=E('input',{type:'search',id:'dq',placeholder:'Search your ratings','aria-label':'Search your ratings',autocomplete:'off'});q.value=dQ;let t=0;q.oninput=()=>{clearTimeout(t);t=setTimeout(()=>{dQ=q.value;dr()},140)};
  const news=Object.entries(S.films).filter(([,x])=>x.r&&!x.lb);
  v.replaceChildren(E('div',{cls:'w pagetop'},E('div',{cls:'hd top'},E('h1',{text:'Diary'}),E('a',{href:'#setup'},icon('gear'),'Set-up')),E('div',{cls:'nums'},[[film.length,'films'],[h,'hours'],[film.reduce((a,x)=>a+x.r,0)/Math.max(1,film.filter(x=>x.r).length),'on average']].map(([a,b],i)=>E('p',{},E('b',{text:i===2?a.toFixed(1):fmt(a)}),E('span',{text:b})))),
    H('Your speed'),pl.n?[E('div',{cls:'bars',role:'img','aria-label':`${Math.round(pl.m)} minutes a day on average`},bars.map(([k,m])=>E('i',{cls:k===n?'now':'',style:`--h:${Math.max(2,m/mx*100).toFixed(0)}%`},m>0&&E('b',{text:Math.round(m)}),E('span',{text:new Date(k*864e5+432e5).toLocaleDateString('en-GB',{weekday:'narrow',timeZone:'UTC'})})))),E('p',{text:`${many(Math.round(pl.m),'minute')} a day. That is ${many(Math.max(1,Math.round(pl.m*365/105)),'film')} a year.`})]:E('p',{cls:'soft',text:'No evening logged yet. After the first one your speed stands here, and the programme follows it.'}),
    S.sit.length>0&&[H('Your evenings'),pages([...S.sit].reverse(),s=>{const f=F.get(s[1]);return E('li',{},E('a',{cls:'eve',href:f?'#film/'+f.id:'#diary'},E('span',{cls:'st'},E('b',{text:Math.round(s[3]-s[2])}),E('i',{text:'min'})),E('span',{cls:'tx'},E('b',{text:f?.t||s[1]}),E('span',{text:dn(dayOf(s[0]))+(s[5]?': '+s[5]:'')}))))},5)],
    H('Films you rated'),E('p',{cls:'years'},yrs.map(([y,c])=>E('span',{},E('b',{text:c}),E('i',{text:y})))),
    love.length>0&&[H('The directors you love'),E('ul',{cls:'love'},love.map(([d,a,c])=>E('li',{},MASTER.has(d)?E('a',{href:'#master/'+encodeURIComponent(d),text:d}):E('span',{text:d}),E('i',{text:`${a.toFixed(1)}, ${many(c,'film')}`}))))],
    news.length>0&&[H('Not on Letterboxd yet'),E('p',{text:`${many(news.length,'new rating')} can go there in one file.`}),bt('Make the file for Letterboxd',()=>lbFile(1),{cls:'wide',i:'down'})],
    H('All your ratings'),E('div',{cls:'search'},E('label',{for:'dq'},icon('find')),q),chips([['','Newest'],['h','Highest'],['l','Lowest'],['s','Short films'],['t','Series']],()=>dBy,k=>{dBy=k;dr()}),box));dr()}
const csv=v=>/[",\n]/.test(v)?'"'+String(v).replace(/"/g,'""')+'"':String(v);
async function lbFile(fresh){const l=allRated().filter(x=>x.r&&x.k!=='t'&&(!fresh||(z=>z&&z.r&&!z.lb)(S.films[x.f?.id||x.i]))),d=x=>{const t=new Date(x.at-4*36e5);return x.at?`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`:''};
  if(!l.length){toast('There is nothing new to carry.');return}
  const t='imdbID,Title,Year,Rating10,WatchedDate\n'+l.map(x=>[/^tt\d+$/.test(x.i)?x.i:'',csv(x.t),x.y||'',x.r,d(x)].join(',')).join('\n')+'\n';
  if(await share(fresh?'letterboxd-new.csv':'letterboxd-all.csv',t,'text/csv')&&fresh){for(const x of l)touch(x.f?.id||x.i,{lb:1});sheet(E('h2',{text:'The file is ready'}),E('p',{text:'Open the import page of Letterboxd, choose this file, and confirm. It carries '+many(l.length,'rating')+'.'}),bt('Letterboxd import page',null,{href:'https://letterboxd.com/import/',go:1,i:'out'}),bt('Done',()=>{dlg.close();show()},{cls:'wide'}))}}
/* a file from IMDb: new ratings and changed ones come in, nothing else is touched */
function readCsv(t){const o=[];let r=[],c='',q=0;t=t.replace(/^\ufeff/,'');for(let i=0;i<t.length;i++){const z=t[i];if(q){if(z==='"'){if(t[i+1]==='"'){c+='"';i++}else q=0}else c+=z}else if(z==='"')q=1;else if(z===','){r.push(c);c=''}else if(z==='\n'||z==='\r'){if(z==='\r'&&t[i+1]==='\n')i++;r.push(c);if(r.length>1)o.push(r);r=[];c=''}else c+=z}if(c||r.length){r.push(c);o.push(r)}const h=(o.shift()||[]).map(x=>x.trim());return o.map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]||''])))}
const TYPE=t=>/episode|series/i.test(t)?'t':/short/i.test(t)?'s':/special|video/i.test(t)?'v':'f';
function imdbIn(text){const l=readCsv(text);if(!l.length||!('Const' in l[0])||!('Your Rating' in l[0]))return null;let a=0,b=0;const t=Date.now();
  for(const x of l){const i=x.Const,r=+x['Your Rating'];if(!/^tt\d+$/.test(i)||!(r>0))continue;const id=TT.get(i)||i,f=F.get(id),old=f?rated(f):S.films[i]?.r||SEEN.get(i)?.r||0;if(old===r)continue;const at=Date.parse(x['Date Rated']+'T12:00:00')||t;
    S.films[id]={...S.films[id],r,fin:S.films[id]?.fin||at,im:1,ch:t,...(f?{p:total(f)}:{N:x.Title,Y:+x.Year||0,D:x.Directors?x.Directors.split(/, ?/):[],K:/documentary/i.test(x.Genres)&&TYPE(x['Title Type'])==='f'?'d':TYPE(x['Title Type']),M:+x['Runtime (mins)']||0})};old?b++:a++;later(id)}
  save();return [a,b]}

/* ================= the Google Sheet =================
   One script in his account serves the jukebox and the cinema. The app sends every change and reads what other screens wrote.
   The script makes the sheet itself. When it is still empty, all the ratings of his IMDb list go in first. */
let GS='',gsNote='',busy=0,tm=0,pulledAt=0;
const execOk=u=>/^https:\/\/script\.google\.com\/(a\/[^/]+\/)?macros\/(a\/[^/]+\/)?s\/[\w-]{20,}\/exec$/.test(u||'');
const findGs=()=>{const u=get('sheet','');if(execOk(u))return u;try{const j=JSON.parse(localStorage.getItem('jukebox.sheet')||'{}').u;if(execOk(j))return j}catch{}return ''};
const gs=async q=>{const r=await fetch(GS,{method:'POST',body:JSON.stringify(q),credentials:'omit',redirect:'follow'});if(!r.ok)throw Error('http '+r.status);const j=await r.json();if(!j.ok)throw Error(j.why||'no');return j};
let dirty=new Set(get('dirty',[]));
function later(id){if(id){dirty.add(id);put('dirty',[...dirty])}clearTimeout(tm);tm=setTimeout(push,1500)}
const waits=()=>get('fill',null)!=null||dirty.size>0||S.sit.some(s=>!s[6])||(S.sch||0)>get('setAt',0);
/* one title the way the sheet keeps it */
function rowOf(id){const f=F.get(id),x=X(id),b=f?.i?SEEN.get(f.i):SEEN.get(id);const fin=x.fin||b?.at||0,r=x.r||b?.r||0;
  return {id:S.add[id]?'a:'+id:f?.i||id,t:f?.t||x.N||b?.t||'',o:f?.o||'',y:f?.y||x.Y||b?.y||'',d:(f?.d||x.D||b?.d||[]).join(', '),c:f?lands(f).join(', '):(FROM[id]||'').split(' ').filter(Boolean).map(c=>CC[c]).join(', '),m:f?total(f):x.M||b?.m||'',k:KIND[f?.k||x.K||b?.k]||'Special',r:r||'',at:fin||'',st:fin||r?'Seen':x.x==='skip'?'Not for me':x.p>0?'Watching':S.q.includes(id)?'Next':S.add[id]?'On the shelf':'',p:x.p?Math.round(x.p*10)/10:'',line:x.line||'',im:x.im||b&&(!x.r||x.r===b.r)?'Yes':'',lb:x.lb?'Yes':''}}
const sitId=s=>s[0]+'-'+s[1];
async function push(){if(!GS||busy||!ready||gsNote==='old')return;busy=1;gsSay();
  try{let at=get('fill',null);if(at!=null){const l=[...SEEN.values()].sort((a,b)=>a.at-b.at);let j;
      while(at<l.length){gsNote=`Writing your ratings into the sheet: ${fmt(at)} of ${fmt(l.length)}`;gsSay();j=await gs({op:'cput',films:l.slice(at,at+250).map(x=>rowOf(TT.get(x.i)||x.i))});at+=250;put('fill',at)}put('fill',null);if(j?.now)put('pulled',j.now);gsNote='';gsSay()}
    while(waits()){const ids=[...dirty].slice(0,150),ev=S.sit.filter(s=>!s[6]).slice(0,150),sch=S.sch||0;
      await gs({op:'cput',films:ids.map(rowOf).filter(r=>r.t),sits:ev.map(s=>({id:sitId(s),at:s[0],f:s[1],t:F.get(s[1])?.t||s[1],a:s[2],b:s[3],w:s[4]?WHERE[s[4]]||SVC[s[4]]?.[0]||s[4]:'',line:s[5]||''})),set:sch>get('setAt',0)?{ch:sch,...prefs()}:null});
      ids.forEach(i=>dirty.delete(i));ev.forEach(s=>s[6]=1);put('dirty',[...dirty]);put('setAt',sch);save()}
    gsNote=''}
  catch(e){const old=/Unknown request/.test(e.message);gsNote=old?'old':/missing|openById|permission/i.test(e.message)?'The sheet says: '+e.message:'Not sent yet. It tries again by itself.';if(!old){clearTimeout(tm);tm=setTimeout(push,9e4)}}
  busy=0;gsSay()}
/* what the laptop, or he himself in the sheet, has written since the last visit */
async function pull(){if(!GS)return;pulledAt=Date.now();try{const j=await gs({op:'cget',since:get('pulled',0)});let n=0;if(j.n===0&&get('fill',null)==null)put('fill',0);const byN=new Map(Object.entries(CC).map(([k,v])=>[v,k])),kind=(k,d)=>Object.keys(KIND).find(z=>KIND[z]===k)||d;
    for(const r of j.films||[]){let id=String(r.id||'');const own=id.startsWith('a:');if(own)id=id.slice(2);id=TT.get(id)||id;
      if(own&&!F.has(id)&&r.t){const a=[id,kind(r.k,'f'),String(r.t),String(r.o||''),+r.y||0,r.d||'Unknown',String(r.c||'').split(', ').map(c=>byN.get(c)).filter(Boolean).join(' '),+r.m||100,2,'',String(r.t),'','',[],'',/^tt\d+$/.test(id)?id:''];S.add[id]=a;reg(film(a));n++}
      const x=S.films[id],f=F.get(id);if((x?.ch||0)>=r.ch)continue;const b=f?.i?SEEN.get(f.i):SEEN.get(id);if(!x&&b&&b.r===+r.r&&!+r.p&&!r.line)continue;
      const z={...x,...(+r.r?{r:+r.r}:{}),...(r.at&&!x?.fin?{fin:+r.at}:{}),...(+r.p?{p:+r.p}:{}),...(r.line?{line:String(r.line)}:{}),...(r.im?{im:1}:{}),...(r.lb?{lb:1}:{}),...(r.st==='Not for me'?{x:'skip'}:x?.x?{x:''}:{}),...(f?{}:{N:String(r.t),Y:+r.y||0,D:r.d?String(r.d).split(', '):[],K:kind(r.k,'v'),M:+r.m||0})};
      if(f&&+r.m&&!f.ep&&+r.m!==f.r)z.T=+r.m;if(JSON.stringify({...z,ch:0})!==JSON.stringify({...x,ch:0}))n++;z.ch=r.ch;S.films[id]=z}
    const have=new Set(S.sit.map(sitId));for(const e of j.sits||[]){const id=String(e.id);if(have.has(id))continue;const f=id.slice(id.indexOf('-')+1),k=Object.keys(SVC).find(k=>SVC[k][0]===e.w)||Object.keys(WHERE).find(k=>WHERE[k]===e.w)||'';S.sit.push([+id.split('-')[0],f,+e.a||0,+e.b||0,k,String(e.line||''),1]);const x=S.films[f]={...S.films[f]};x.n=(x.n||0)+1;if((+e.b||0)>(x.p||0))x.p=+e.b;n++}
    if(j.set&&j.set.ch>(S.sch||0)){const {ch,...o}=j.set;Object.assign(S,o);S.sch=ch;put('setAt',ch);sig=JSON.stringify(prefs());n++}
    if(n){S.sit.sort((a,b)=>a[0]-b[0]);if(S.now&&(!F.get(S.now)||done(F.get(S.now))))S.now='';save();if(!HL&&!dlg.open&&!/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName))show()}
    put('pulled',j.now);if(j.url)put('sheetUrl',j.url);if(gsNote!=='')gsNote=''}
  catch(e){if(/Unknown request/.test(e.message))gsNote='old';else if(!gsNote)gsNote=/missing|openById|permission/i.test(e.message)?'The sheet says: '+e.message:'The sheet does not answer just now. It tries again by itself.'}gsSay()}
function gsSay(){const e=$('gss');if(!e)return;const u=get('sheetUrl','');e.replaceChildren(...(!GS?[E('p',{text:'Not joined yet. Until then your evenings are kept on this phone only, and Safari may clear them when you stay away for a week.'})]:gsNote==='old'?[E('p',{cls:'care',text:'Your script in Google is an older one. It does not know the cinema yet. Do these five steps once.'})]:gsNote?[E('p',{text:gsNote})]:[E('p',{cls:'okay'},icon('tick'),busy||waits()?'Joined. Writing…':'Joined. Everything is in your sheet.')]),u?bt('Open the sheet',null,{href:u,cls:'wide',i:'out'}):'')}
async function join(u){u=(u||'').trim();const m=/#(?:join|connect)\/([^;]+)/.exec(u);if(m)try{u=decodeURIComponent(m[1])}catch{}if(!execOk(u)){toast('That is not the web app address. It ends with /exec.');return}GS=u;put('sheet',u);put('pulled',0);gsNote='Talking to your sheet. The first time this takes up to a minute.';if(tab==='setup')show();await pull();if(tab==='setup')show();if(gsNote==='old')return;toast(gsNote||'Your sheet is joined.');await push()}

/* ================= set-up ================= */
function vSetup(v){const old=gsNote==='old',steps=E('ol',{cls:'steps'},[['Tap this button. It copies the script.',bt('Copy the script',async()=>{toast(await copy(D.helper)?'The script is copied.':'Copying did not work here. Try it in Safari.')},{go:1,i:'copy'})],['Open Google Apps Script and choose the project that you made for the jukebox.',bt('Open Apps Script',null,{href:'https://script.google.com/home',cls:'wide',i:'out'})],['Tap into the code, select everything, delete it, and paste the script. Then tap the disk sign to save.'],['Tap Deploy, then Manage deployments, then the pencil. Under Version choose New version, and tap Deploy. The address stays the same.'],['Come back here and tap this button.',bt('I have done it',async()=>{if(!GS){GS=findGs();if(!GS){toast('Now paste the web app address below, and tap Join.');ad.focus();return}}gsNote='Talking to your sheet. The first time this takes up to a minute.';gsSay();await pull();if(gsNote==='old')toast('The old script still answers. In step 4, Version must say New version.');else if(gsNote)toast(gsNote);else{toast('It works. Your sheet is joined.');show();push()}},{go:1,i:'tick'})]].map(([t,b])=>E('li',{},E('p',{text:t}),b)));
  const ad=E('input',{id:'ad',placeholder:'https://script.google.com/macros/s/…/exec',autocomplete:'off',inputmode:'url'}),lb=E('input',{id:'lbn',placeholder:'Your name on Letterboxd',autocomplete:'off',autocapitalize:'none'}),fi=E('input',{type:'file',accept:'.csv,text/csv',id:'fi',hidden:true}),fb=E('input',{type:'file',accept:'.json,application/json',id:'fb',hidden:true});lb.value=S.lb;
  fi.onchange=async()=>{const t=await fi.files[0]?.text();fi.value='';if(!t)return;const r=imdbIn(t);toast(!r?'This is not a ratings file from IMDb.':r[0]+r[1]?`${many(r[0],'new rating')}, ${r[1]} changed.`:'Nothing new in this file.')};
  fb.onchange=async()=>{const t=await fb.files[0]?.text();fb.value='';try{const j=JSON.parse(t);if(!j?.films||!Array.isArray(j.sit))throw 0;S={...S0(),...j};S.sit.forEach(s=>{s[6]=0});for(const k in S.add)reg(film(S.add[k]));Object.keys(S.films).forEach(k=>dirty.add(k));put('dirty',[...dirty]);sig='';save();later();show();toast('The backup is back.')}catch{toast('This is not a backup of the cinema.')}};
  v.replaceChildren(E('div',{cls:'w'},backTo(),E('h1',{text:'Set-up'}),
    H('Your Google Sheet'),E('p',{cls:'soft',text:'A sheet of its own for the cinema: every rating, every evening, and your numbers at a glance. It is private, in your own Drive, and it makes itself.'}),E('div',{id:'gss'}),
    (!GS||old)&&[steps,!GS&&[E('label',{for:'ad',text:'Or paste the web app address, or the link from your other screen'}),ad,bt('Join',()=>join(ad.value),{cls:'wide'})]],
    GS&&!old&&[H('On another screen'),E('p',{text:'Open this link on your laptop, and the cinema there is joined too. If you put the cinema on your Home Screen, paste the link into its Set-up once. Keep the link to yourself.'}),bt('Copy my link',async()=>toast(await copy(location.origin+location.pathname+'#join/'+encodeURIComponent(GS))?'The link is copied.':'Copying did not work here.'),{cls:'wide',i:'copy'})],
    H('IMDb'),E('p',{text:`${fmt(SEEN.size)} ratings from your list are already inside. When you have rated more on IMDb: open Your ratings there, choose Export, and bring me the file.`}),bt('Bring a file from IMDb',()=>fi.click(),{cls:'wide',i:'up'}),fi,
    H('Letterboxd'),E('p',{text:'With your name the app can read your diary there, as long as it is public.'}),E('label',{for:'lbn',text:'Your name'}),lb,bt('Read my Letterboxd diary',()=>readLb(lb.value),{cls:'wide',i:'down'}),E('p',{text:'And the other way round: one file with your ratings, which Letterboxd takes in one go.'}),E('div',{cls:'two'},bt('Only the new ones',()=>lbFile(1)),bt('All of them',()=>lbFile(0))),
    H('A backup'),E('p',{cls:'soft',text:'Everything you did in this app, in one small file.'}),E('div',{cls:'two'},bt('Save a backup',()=>share('cinema-backup.json',JSON.stringify(S),'application/json'),{i:'down'}),bt('Bring it back',()=>fb.click(),{i:'up'})),fb,
    H('Where things come from'),E('p',{cls:'soft',text:'Posters and portraits are shown live from Wikipedia. Facts of films that you add come from Wikidata. The words about the films are written for you. If a fact or a length looks wrong, trust the film.'}),E('p',{cls:'soft',text:'Version '+BUILD})));gsSay()}
/* how many letters two titles differ by: Nostalghia, Nostalgia */
const near=(a,b)=>{if(Math.abs(a.length-b.length)>2)return 9;let r=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=r[0];r[0]=i;for(let j=1;j<=b.length;j++){const t=r[j];r[j]=Math.min(r[j]+1,r[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return r[b.length]};
async function readLb(n){n=(n||'').trim().replace(/^.*letterboxd\.com\//,'').replace(/[/@\s].*$/,'').replace(/^@/,'');if(!/^\w{2,20}$/.test(n)){toast('Please type your name on Letterboxd first.');return}S.lb=n;save();if(!GS){toast('Join the Google Sheet first. It does the reading.');return}toast('Reading…');
  try{const j=await gs({op:'cfeed',name:n});let a=0;const t=Date.now();for(const e of j.l||[]){const w=plain(e.t);let f=[...F.values()].find(f=>Math.abs(f.y-e.y)<2&&(plain(f.t)===w||plain(f.o)===w))||[...F.values()].find(f=>f.y===e.y&&w.length>7&&near(plain(f.t),w)<3);const s=!f&&[...SEEN.values()].find(x=>Math.abs(x.y-e.y)<2&&plain(x.t)===w),r=Math.round(e.r*2),id=f?.id||s?.i||'l'+num(e.t+e.y);if(!r||(f?rated(f):S.films[id]?.r||s?.r||0))continue;S.films[id]={...S.films[id],r,fin:e.at||t,lb:1,ch:t,...(f?{p:total(f)}:{N:e.t,Y:e.y,D:[],K:'f',M:0})};later(id);a++}save();toast(a?`${many(a,'new rating')} from Letterboxd.`:'Nothing new there.')}
  catch(e){toast(/Unknown request/.test(e.message)?'The script in your Google account is older. Do the steps above once.':e.message==='gone'?'Letterboxd does not know this name.':'Letterboxd did not let the script read this diary. The file below works in any case.')}}
/* ================= the way through the house ================= */
let tab='',cur='',scrolls=new Map();
const TABS={tonight:'tonight',programme:'programme',door:'programme',shelf:'programme',film:'programme',masters:'masters',master:'masters',atlas:'atlas',country:'atlas',diary:'diary',setup:'diary'};
const VIEW={tonight:vTonight,programme:vProgramme,door:vDoor,shelf:vShelf,film:vFilm,masters:vMasters,master:vMaster,atlas:vAtlas,country:vCountry,diary:vDiary,setup:vSetup};
let artQ=0;const artSoon=()=>{clearTimeout(artQ);artQ=setTimeout(fetchArt,90)};
function show(){if(!ready)return;const h=decodeURIComponent(location.hash.slice(1))||'tonight',i=h.indexOf('/'),k=i<0?h:h.slice(0,i),a=i<0?'':h.slice(i+1);
  if(k==='join'||k==='connect'){history.replaceState(null,'','#setup');join(a);return}
  if(!VIEW[k]){location.hash='tonight';return}
  /* one step back, or back to a tab: the page is where he left it. Everything else begins at the top */
  const same=cur===h,was=trail[trail.length-2]===h;if(!same){if(cur)scrolls.set(cur,scrollY);if(was)trail.pop();else trail.push(h);if(trail.length>60)trail.shift()}
  const y=k!=='tonight'&&(was||TABS[k]===k)&&scrolls.get(h)||0;cur=h;tab=k;const v=$('view');v.className='v-'+k;VIEW[k](v,a);
  document.querySelectorAll('nav a').forEach(x=>x.toggleAttribute('aria-current',x.getAttribute('href')==='#'+TABS[k]));document.title=k==='film'&&F.get(a)?`${F.get(a).t} - Cinema`:'Cinema for Vishwajeet';
  if(!same)scrollTo(0,y)}
try{history.scrollRestoration='manual'}catch{}
document.querySelectorAll('nav a').forEach(a=>a.onclick=()=>{if(a.getAttribute('href')==='#'+cur)scrollTo({top:0,behavior:calm?'auto':'smooth'})});
addEventListener('hashchange',()=>{if(dlg.open)dlg.close();if(HL&&!location.hash.startsWith('#hall'))return;show()});
/* a clock that was still running when the page was closed */
function resume(){const r=get('run',null);if(!r||!F.has(r.id)){back();return}put('run',null);const f=F.get(r.id);if(Date.now()-r.when>12*36e5||r.p==null)return;
  if(r.mode==='clock'){const el=r.el+(r.since?(Date.now()-r.since)/6e4:0);if(el<.5)return;const full=r.p.to-r.p.from;if(r.since&&el<full+25)hall(f,'clock',r);else logSheet(f,r.p,r.p.from+Math.min(el,full),X(f.id).src||'')}
  else if(r.now-r.p.from>1)logSheet(f,r.p,r.now,'here')}
const fail=t=>{$('view').replaceChildren(E('div',{cls:'w pagetop'},E('h1',{text:'The lights did not go on'}),E('p',{text:t}),bt('Try again',()=>location.reload(),{go:1})))};
async function startApp(){const joins=/^#(join|connect)\//.test(location.hash);try{const r=await fetch('data.json?v='+BUILD);if(!r.ok)throw Error('data '+r.status);const j=await r.json();if(j.build!==BUILD){fail('data.json and app.js on GitHub are from different versions. Upload both again, wait two minutes, and open this page once more.');return}take(j)}catch(e){fail('data.json did not load. Is it next to index.html on GitHub?');return}
  GS=findGs();const first=!sessionStorage.getItem('cinema.in');try{sessionStorage.setItem('cinema.in','1')}catch{}
  if(first&&!calm){const c=$('hall');c.hidden=false;c.className='shut open0';c.replaceChildren(E('div',{cls:'cu l'}),E('div',{cls:'cu r'}));show();setTimeout(()=>{c.className='open open0'},260);setTimeout(()=>{if(!HL){c.hidden=true;c.replaceChildren();c.className=''}resume()},1500)}else{show();resume()}
  if(!joins)pull().then(()=>{if(GS&&waits())push()})}
addEventListener('online',()=>{if(waits())later()});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ready){back();if(cur==='tonight'&&!HL&&!dlg.open)show();if(GS&&Date.now()-pulledAt>6e5)pull().then(()=>{if(waits())push()})}});
window.__up=1;startApp();
