(()=>{
const $=(s,c=document)=>c.querySelector(s), $$=(s,c=document)=>[...c.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine=matchMedia('(pointer: fine)').matches;
const store={get(k){try{return sessionStorage.getItem(k)}catch{return null}},set(k,v){try{sessionStorage.setItem(k,v)}catch{}},del(k){try{sessionStorage.removeItem(k)}catch{}}};
const bundle=!!$('template[data-page]');
const keyOf=url=>(url.split('#')[0].split('?')[0].split('/').pop()||'index.html').replace('.html','')||'index';
let page=$('main').dataset.page, busy=false, px=0, py=0;

/* ---------- page transitions: each destination has its own ---------- */
const KIND={index:['doors','Home'],projects:['columns','Projects'],about:['rows','About'],certifications:['iris','Certifications'],contact:['sweep','Contact']};
const COUNT={doors:2,columns:6,rows:7,iris:2,sweep:3};
const EASE='cubic-bezier(.76,0,.18,1)';
function frames(kind,i,o){
  if(kind==='doors')return [{transform:`translateX(${i?101:-101}%)`},{transform:'none'},{transform:`translateX(${i?101:-101}%)`}];
  if(kind==='columns')return [{transform:'translateY(101%)'},{transform:'none'},{transform:'translateY(-101%)'}];
  if(kind==='rows')return [{transform:`translateX(${i%2?101:-101}%)`},{transform:'none'},{transform:`translateX(${i%2?-101:101}%)`}];
  if(kind==='sweep')return [{transform:'translateX(-130%) skewX(-14deg)'},{transform:'none'},{transform:'translateX(130%) skewX(-14deg)'}];
  const at=`at ${o.x}px ${o.y}px`;return [{clipPath:`circle(0px ${at})`},{clipPath:`circle(150vmax ${at})`},{clipPath:`circle(0px at 50% 50%)`}];
}
function overlay(o){
  const el=document.createElement('div');el.className='pt pt-'+o.kind;el.setAttribute('aria-hidden','true');
  el.style.setProperty('--x',o.x+'px');el.style.setProperty('--y',o.y+'px');
  for(let i=0;i<COUNT[o.kind];i++){const p=document.createElement('i');p.style.setProperty('--n',i);el.append(p)}
  const s=document.createElement('strong');s.textContent=o.label;el.append(s);document.documentElement.append(el);return el;
}
function play(el,o,out){
  const gap={columns:55,rows:45,iris:110,sweep:110,doors:0}[o.kind];
  const anims=$$('i',el).map((p,i)=>{const f=frames(o.kind,i,o);return p.animate(out?[f[1],f[2]]:[f[0],f[1]],{duration:out?750:620,delay:i*gap+(out?120:0),easing:EASE,fill:'both'})});
  anims.push($('strong',el).animate(out?[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-60px)'}]:[{opacity:0,transform:'translateY(60px)'},{opacity:1,transform:'none'}],{duration:out?350:550,delay:out?0:300,easing:EASE,fill:'both'}));
  return Promise.all(anims.map(a=>a.finished));
}
const full={left:'0px',top:'0px',width:'100vw',height:'100vh',borderRadius:'0px'};
const box=r=>({left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',borderRadius:'28px'});
function morph(o){
  const el=document.createElement('div');el.className='pt pt-morph';el.setAttribute('aria-hidden','true');
  const f=document.createElement('i');if(o.light)f.className='light';const im=new Image();im.src=o.img;f.append(im);el.append(f);document.documentElement.append(el);return el;
}
async function cover(o){
  if(o.kind!=='morph'){const el=overlay(o);await play(el,o,false);return el}
  const el=morph(o);await $('i',el).animate([box(o.rect),full],{duration:700,easing:EASE,fill:'forwards'}).finished;return el;
}
async function reveal(el,o){
  if(o.kind!=='morph')await play(el,o,true);
  else{
    const target=$('.detail-shot');
    if(target){await $('i',el).animate([full,box(target.getBoundingClientRect())],{duration:750,easing:EASE,fill:'forwards'}).finished}
    await el.animate([{opacity:1},{opacity:0}],{duration:300,fill:'forwards'}).finished;
  }
  el.remove();busy=false;
}
function plan(a,e){
  const to=keyOf(a.getAttribute('href'));
  const x=e.clientX||innerWidth/2, y=e.clientY||innerHeight/2;
  if(KIND[to])return {kind:KIND[to][0],label:KIND[to][1],x,y};
  // Project pages: the picture you clicked grows into the next page.
  const link=a.closest('.project')?$('.shot img',a.closest('.project')):null;
  const img=link?link.getAttribute('src'):`images/${to}.webp`;
  const from=link?link.parentElement:a;
  const src=bundle?window.ASSETS[img]||img:img;
  return {kind:'morph',img:src,light:to==='clinic',rect:from.getBoundingClientRect().toJSON(),x,y};
}
async function go(href,o){
  busy=true;setMenu(false);
  const el=await cover(o);
  if(!bundle){store.set('pt',JSON.stringify(o));location.href=href;return}
  swap(keyOf(href));
  await new Promise(r=>setTimeout(r,120));
  await reveal(el,o);
}
function swap(to){
  const t=$(`template[data-page="${to}"]`);if(!t)return;
  const main=$('main');main.innerHTML=t.innerHTML;main.dataset.page=page=to;document.title=t.dataset.title;
  $('.peek')?.remove();
  document.documentElement.classList.remove('first');
  scrollTo({top:0,behavior:'instant'});$('.nav').classList.remove('hide');
  init();
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]');
  if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target==='_blank')return;
  const href=a.getAttribute('href');
  if(!/^[\w-]+\.html$/.test(href))return;
  if(busy){e.preventDefault();return}
  if(keyOf(href)===page){e.preventDefault();setMenu(false);scrollTo({top:0,behavior:reduce?'instant':'smooth'});return}
  if(reduce){if(bundle){e.preventDefault();setMenu(false);swap(keyOf(href))}return}
  e.preventDefault();go(href,plan(a,e));
});
// Returning with the Back button can restore a page with the cover still on it.
addEventListener('pageshow',e=>{if(e.persisted){$$('.pt').forEach(n=>n.remove());store.del('pt');busy=false}});

/* ---------- things that are set up once ---------- */
const bar=$('.progress'),nav=$('.nav'),burger=$('.burger'),menu=$('#menu'),dlg=$('.viewer');
function setMenu(o){menu.classList.toggle('open',o);burger.setAttribute('aria-expanded',o)}
burger.addEventListener('click',()=>setMenu(!menu.classList.contains('open')));
menu.addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false)});
addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
addEventListener('pointerdown',e=>{if(!nav.contains(e.target))setMenu(false)});
let last=0;
function onScroll(){
  const y=scrollY,max=document.documentElement.scrollHeight-innerHeight;
  bar.style.transform=`scaleX(${max>0?y/max:0})`;
  nav.classList.toggle('hide',y>last&&y>500&&!menu.classList.contains('open'));last=y;
  if(reduce)return;
  const art=$('.hero-art'),hero=$('.hero');
  if(art&&y<hero.offsetHeight)art.style.transform=`translate3d(${px}px,${y*.28+py}px,0) scale(${1+y*.00018})`;
  $$('.shot:not(.light) img').forEach(i=>{const r=i.parentElement.getBoundingClientRect();const p=Math.max(0,Math.min(1,(innerHeight-r.top)/(innerHeight+r.height)));i.style.setProperty('--py',`${-p*10.5}%`)});
}
addEventListener('scroll',onScroll,{passive:true});
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
$('#yr').textContent=new Date().getFullYear();
const tick=()=>$('#clock').textContent=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Dubai',hour:'2-digit',minute:'2-digit'}).format(new Date());
tick();setInterval(tick,15000);

/* ---------- set up for each page ---------- */
function init(){
  const current={clinic:'projects',billing:'projects',attendance:'projects'}[page]||page;
  $$('.nav nav a:not(.pill)').forEach(a=>{const on=keyOf(a.getAttribute('href'))===current;a.classList.toggle('on',on);on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
// Headline letters
let n=0;
$$('h1 .word').forEach(w=>{w.setAttribute('aria-hidden','true');w.innerHTML=[...w.textContent].map(c=>`<span class="ch" style="--i:${n++}">${c}</span>`).join('')});

// Reveal on scroll
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('live');io.unobserve(e.target)}}),{threshold:.15});
$$('.title,.page-title,.detail-grid,.index,.info,.about-copy p,.console,.cert-grid,.huge,.contact-grid').forEach(el=>{el.classList.add('rv');io.observe(el)});
$$('.shot,.chart').forEach(el=>io.observe(el));

// Count up
if(!reduce)$$('[data-count]').forEach(el=>{const end=+el.dataset.count;let t0;const step=t=>{t0??=t;const p=Math.max(0,Math.min(1,(t-t0-1500)/1400));el.textContent=Math.round(end*(1-(1-p)**3))+'+';if(p<1)requestAnimationFrame(step)};el.textContent='0+';requestAnimationFrame(step)});

// SQL console
if($('.console')){
const sql='SELECT area, tools\nFROM   Gokul.Skills;', code=$('.sql'), rows=$$('.console tbody tr'), count=$('.rows'), run=$('.run');
let timers=[];
function play(){
  timers.forEach(clearTimeout);timers=[];[...rows,count].forEach(r=>r.classList.remove('on'));
  if(reduce){code.textContent=sql;return}
  code.textContent='';
  [...sql].forEach((c,i)=>timers.push(setTimeout(()=>code.textContent+=c,i*35)));
  [...rows,count].forEach((r,i)=>timers.push(setTimeout(()=>r.classList.add('on'),sql.length*35+300+i*170)));
}
new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){play();o.disconnect()}},{threshold:.4}).observe($('.console'));
run.addEventListener('click',play);
}

// Hero window: slides, colour wand, watching eyes
const win=$('.window');
if(win){
  const slideEls=$$('.slide',win),plates=$$('.plate',win),wand=$('.wand',win);let cur=0,timer,held=false;
  const show=n=>{cur=(n+slideEls.length)%slideEls.length;slideEls.forEach((s,i)=>s.classList.toggle('on',i===cur));plates.forEach((p,i)=>p.classList.toggle('on',i===cur));$('.count',win).textContent=`${cur+1} of ${slideEls.length}`};
  const auto=()=>{clearInterval(timer);if(!reduce)timer=setInterval(()=>{if(!win.isConnected)return clearInterval(timer);if(!held&&!document.hidden)show(cur+1)},6000)};
  $('.prev',win).addEventListener('click',()=>{show(cur-1);auto()});
  $('.next-slide',win).addEventListener('click',()=>{show(cur+1);auto()});
  win.addEventListener('pointerenter',()=>held=true);win.addEventListener('pointerleave',()=>held=false);
  win.addEventListener('focusin',()=>held=true);win.addEventListener('focusout',()=>held=false);
  let sx=0,sy=0;win.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY;held=true},{passive:true});
  win.addEventListener('touchend',e=>{held=false;const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5){show(cur+(dx<0?1:-1));auto()}},{passive:true});
  wand.addEventListener('click',()=>{const on=win.classList.toggle('magic');wand.setAttribute('aria-pressed',on)});
  win.addEventListener('pointermove',e=>$$('.badge i',win).forEach(i=>{const r=i.getBoundingClientRect(),a=Math.atan2(e.clientY-r.top-22,e.clientX-r.left-22);i.style.setProperty('--ex',50+Math.cos(a)*22+'%');i.style.setProperty('--ey',50+Math.sin(a)*22+'%')}));
  show(0);auto();
}
// Marquee reacts to scroll speed
const track=$('.track');
if(track&&!reduce){
  track.innerHTML+=track.innerHTML;
  let x=0,speed=.6,prev=scrollY;
  (function move(){if(!track.isConnected)return;const v=Math.abs(scrollY-prev);prev=scrollY;speed+=(.6+Math.min(v*.25,9)-speed)*.08;x=(x+speed)%(track.scrollWidth/2||1);track.style.transform=`translateX(${-x}px)`;requestAnimationFrame(move)})();
}
// Project list: a preview follows the pointer
if(fine&&!reduce&&$('.index')){
  const peek=new Image();peek.className='peek';peek.alt='';document.body.append(peek);
  $$('[data-peek]').forEach(a=>{
    a.addEventListener('pointerenter',()=>{const s=a.dataset.peek;peek.src=bundle?window.ASSETS[s]||s:s;peek.classList.add('on')});
    a.addEventListener('pointermove',e=>{peek.style.left=e.clientX+180+'px';peek.style.top=e.clientY+'px'});
    a.addEventListener('pointerleave',()=>peek.classList.remove('on'));
  });
}
// Pointer effects
if(fine&&!reduce){
  $('.hero')?.addEventListener('pointermove',e=>{px=(e.clientX/innerWidth-.5)*-22;py=(e.clientY/innerHeight-.5)*-14;onScroll()});
  $$('[data-tilt]').forEach(el=>{
    el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
      el.style.setProperty('--ry',`${(x-.5)*9}deg`);el.style.setProperty('--rx',`${(.5-y)*9}deg`);el.style.setProperty('--mx',x*100+'%');el.style.setProperty('--my',y*100+'%')});
    el.addEventListener('pointerleave',()=>{el.style.setProperty('--rx','0deg');el.style.setProperty('--ry','0deg')});
  });
  $$('[data-magnet]').forEach(el=>{
    el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect();el.style.translate=`${(e.clientX-r.left-r.width/2)*.2}px ${(e.clientY-r.top-r.height/2)*.35}px`});
    el.addEventListener('pointerleave',()=>el.style.translate='');
  });
}

// Drifting light motes over the hero
if(!reduce&&$('.motes')){
  const hero=$('.hero'),c=$('.motes'),g=c.getContext('2d');let w,h,dots,visible=true;
  const size=()=>{w=c.width=c.offsetWidth;h=c.height=c.offsetHeight;dots=Array.from({length:Math.min(70,w/18|0)},()=>({x:Math.random()*w,y:Math.random()*h,r:Math.random()*2+.6,s:Math.random()*.35+.08,p:Math.random()*7}))};
  size();addEventListener('resize',()=>c.isConnected&&size());
  new IntersectionObserver(e=>visible=e[0].isIntersecting).observe(hero);
  (function draw(){if(!c.isConnected)return;if(visible){g.clearRect(0,0,w,h);for(const d of dots){d.y-=d.s;d.p+=.02;if(d.y<-5){d.y=h+5;d.x=Math.random()*w}g.globalAlpha=.3+.3*Math.sin(d.p);g.fillStyle=d.r>1.8?'#ffb25e':'#cfeaff';g.beginPath();g.arc(d.x+Math.sin(d.p*.6)*8,d.y,d.r,0,7);g.fill()}}requestAnimationFrame(draw)})();
}

// Certificate viewer
$$('.cert').forEach(b=>b.addEventListener('click',()=>{const i=$('img',dlg);i.src=$('img',b).src;i.alt=$('strong',b).textContent+' certificate';dlg.showModal()}));

// Contact
const form=$('.contact form'),note=$('.note');
form?.addEventListener('submit',e=>{
  // Until a real Web3Forms key is set, open the visitor's email app instead of failing.
  if(form.access_key.value.startsWith('a1b2c3d4')){
    e.preventDefault();const f=new FormData(form);
    location.href=`mailto:gokulkrishna7510@gmail.com?subject=${encodeURIComponent(f.get('subject')||'Portfolio enquiry')}&body=${encodeURIComponent(f.get('message')+'\n\n'+f.get('name')+' ('+f.get('email')+')')}`;
    note.textContent='Opening your email app with the message filled in.';
  }
});
$('.copy')?.addEventListener('click',async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText('gokulkrishna7510@gmail.com');b.textContent='Email copied'}catch{b.textContent='Select the address above'}setTimeout(()=>b.textContent='Copy email',2200)});

onScroll();
}
init();
const root=document.documentElement;
let pending=null;try{pending=JSON.parse(store.get('pt'))}catch{}
store.del('pt');store.set('seen','1');
if(pending&&!reduce){
  busy=true;
  const el=pending.kind==='morph'?morph(pending):overlay(pending);
  if(pending.kind==='morph')Object.assign($('i',el).style,full);else play(el,{...pending},false).then(()=>{});
  $$('i',el).forEach(p=>p.getAnimations().forEach(a=>a.finish()));
  $$('strong',el).forEach(p=>p.getAnimations().forEach(a=>a.finish()));
  root.classList.remove('arriving');
  requestAnimationFrame(()=>reveal(el,pending));
}else root.classList.remove('arriving');
})();
