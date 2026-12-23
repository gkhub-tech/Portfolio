(()=>{
const $=(s,c=document)=>c.querySelector(s), $$=(s,c=document)=>[...c.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine=matchMedia('(pointer: fine)').matches;

// Headline letters
let n=0;
$$('h1 .word').forEach(w=>{w.setAttribute('aria-hidden','true');w.innerHTML=[...w.textContent].map(c=>`<span class="ch" style="--i:${n++}">${c}</span>`).join('')});

// Reveal on scroll
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('live');io.unobserve(e.target)}}),{threshold:.15});
$$('.title,.info,.about-copy p,.console,.cert-grid,.huge,.contact-grid').forEach(el=>{el.classList.add('rv');io.observe(el)});
$$('.shot,.chart').forEach(el=>io.observe(el));

// Count up
if(!reduce)$$('[data-count]').forEach(el=>{const end=+el.dataset.count;let t0;const step=t=>{t0??=t;const p=Math.max(0,Math.min(1,(t-t0-1500)/1400));el.textContent=Math.round(end*(1-(1-p)**3))+'+';if(p<1)requestAnimationFrame(step)};el.textContent='0+';requestAnimationFrame(step)});

// SQL console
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

// Scroll: progress, nav, hero depth, project parallax, marquee
const bar=$('.progress'),nav=$('.nav'),art=$('.hero-art'),hero=$('.hero'),track=$('.track'),links=$$('.nav nav a[href^="#"]:not(.pill)');
let last=scrollY,px=0,py=0;
function onScroll(){
  const y=scrollY,max=document.documentElement.scrollHeight-innerHeight;
  bar.style.transform=`scaleX(${max?y/max:0})`;
  nav.classList.toggle('hide',y>last&&y>500&&!$('#menu').classList.contains('open'));last=y;
  let current='';$$('main section[id]').forEach(s=>{if(s.getBoundingClientRect().top<innerHeight*.4)current=s.id});
  links.forEach(a=>a.classList.toggle('on',a.hash==='#'+current));
  if(reduce)return;
  if(y<hero.offsetHeight)art.style.transform=`translate3d(${px}px,${y*.28+py}px,0) scale(${1+y*.00018})`;
  $$('.shot:not(.light) img').forEach(i=>{const r=i.parentElement.getBoundingClientRect();const p=Math.max(0,Math.min(1,(innerHeight-r.top)/(innerHeight+r.height)));i.style.setProperty('--py',`${-p*10.5}%`)});
}
addEventListener('scroll',onScroll,{passive:true});onScroll();

if(!reduce){
  track.innerHTML+=track.innerHTML;
  let x=0,speed=.6,prev=scrollY;
  (function move(){const v=Math.abs(scrollY-prev);prev=scrollY;speed+=(.6+Math.min(v*.25,9)-speed)*.08;x=(x+speed)%(track.scrollWidth/2);track.style.transform=`translateX(${-x}px)`;requestAnimationFrame(move)})();
}

// Pointer effects
if(fine&&!reduce){
  hero.addEventListener('pointermove',e=>{px=(e.clientX/innerWidth-.5)*-22;py=(e.clientY/innerHeight-.5)*-14;onScroll()});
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
if(!reduce){
  const c=$('.motes'),g=c.getContext('2d');let w,h,dots,visible=true;
  const size=()=>{w=c.width=c.offsetWidth;h=c.height=c.offsetHeight;dots=Array.from({length:Math.min(70,w/18|0)},()=>({x:Math.random()*w,y:Math.random()*h,r:Math.random()*2+.6,s:Math.random()*.35+.08,p:Math.random()*7}))};
  size();addEventListener('resize',size);
  new IntersectionObserver(e=>visible=e[0].isIntersecting).observe(hero);
  (function draw(){if(visible){g.clearRect(0,0,w,h);for(const d of dots){d.y-=d.s;d.p+=.02;if(d.y<-5){d.y=h+5;d.x=Math.random()*w}g.globalAlpha=.3+.3*Math.sin(d.p);g.fillStyle=d.r>1.8?'#ffb25e':'#cfeaff';g.beginPath();g.arc(d.x+Math.sin(d.p*.6)*8,d.y,d.r,0,7);g.fill()}}requestAnimationFrame(draw)})();
}

// Mobile menu
const burger=$('.burger'),menu=$('#menu');
const setMenu=o=>{menu.classList.toggle('open',o);burger.setAttribute('aria-expanded',o)};
burger.addEventListener('click',()=>setMenu(!menu.classList.contains('open')));
menu.addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false)});

// Certificate viewer
const dlg=$('.viewer');
$$('.cert').forEach(b=>b.addEventListener('click',()=>{const i=$('img',dlg);i.src=$('img',b).src;i.alt=$('strong',b).textContent+' certificate';dlg.showModal()}));
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});

// Contact
const form=$('.contact form'),note=$('.note');
form.addEventListener('submit',e=>{
  // Until a real Web3Forms key is set, open the visitor's email app instead of failing.
  if(form.access_key.value.startsWith('a1b2c3d4')){
    e.preventDefault();const f=new FormData(form);
    location.href=`mailto:gokulkrishna7510@gmail.com?subject=${encodeURIComponent(f.get('subject')||'Portfolio enquiry')}&body=${encodeURIComponent(f.get('message')+'\n\n'+f.get('name')+' ('+f.get('email')+')')}`;
    note.textContent='Opening your email app with the message filled in.';
  }
});
$('.copy').addEventListener('click',async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText('gokulkrishna7510@gmail.com');b.textContent='Email copied'}catch{b.textContent='Select the address above'}setTimeout(()=>b.textContent='Copy email',2200)});

$('#yr').textContent=new Date().getFullYear();
const tick=()=>$('#clock').textContent=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Dubai',hour:'2-digit',minute:'2-digit'}).format(new Date());
tick();setInterval(tick,15000);
})();
