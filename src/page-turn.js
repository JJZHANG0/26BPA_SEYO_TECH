// Each strip samples both faces of the same leaf. Its hinge follows the
// previous strip, so changing the curl never opens a gap between neighbours.
export async function animateTurn(book,front,back,forward){
 const sheet=document.createElement('div');
 sheet.className='turn-sheet '+(forward?'forward':'reverse');
 sheet.inert=true;sheet.setAttribute('aria-hidden','true');
 book.append(sheet);
 const width=sheet.getBoundingClientRect().width,count=8,w=width/count;
 const strips=[],frames=Array.from({length:count},()=>[]);
 for(let i=0;i<count;i++){
  const band=document.createElement('div');
  band.className='paper-band';band.style.width=(w+.3)+'px';
  const face=(html,side,left)=>'<div class="band-face '+side+'"><div class="band-print" style="width:'+width+'px;left:'+(-left)+'px">'+html+'</div></div>';
  const frontOffset=(forward?i:count-1-i)*w;
  band.innerHTML=face(front,'front',frontOffset)+face(back,'back',width-frontOffset-w);
  sheet.append(band);strips.push(band);
 }
 const dir=forward?1:-1;
 for(let step=0;step<=32;step++){
  const t=step/32,bend=Math.sin(Math.PI*t);
  let x=forward?0:width,z=0;
  for(let i=0;i<count;i++){
   const angle=dir*(-Math.PI*t+(.5-(i+.5)/count)*.88*bend);
   const dx=dir*w*Math.cos(angle),dz=-dir*w*Math.sin(angle);
   const left=forward?x:x+dx,depth=forward?z:z+dz;
   frames[i].push({offset:t,transform:'translate3d('+left+'px,0,'+depth+'px) rotateY('+angle+'rad)',filter:'brightness('+(1-.13*bend*(1-i/count))+')'});
   x+=dx;z+=dz;
  }
 }
 const animations=strips.map((el,i)=>el.animate(frames[i],{duration:570,easing:'cubic-bezier(.42,0,.18,1)',fill:'forwards'}));
 try{await Promise.all(animations.map(a=>a.finished))}finally{sheet.remove()}
}
export function openCover(){
 const book=document.querySelector('.book');
 if(!book||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 const cover=document.createElement('div');cover.className='opening-cover';cover.inert=true;cover.setAttribute('aria-hidden','true');
 cover.innerHTML='<div class="binding"><small>A LIFE IN MEMORIES</small><strong>人生回路</strong><span>1953 — 2026</span><img src="assets/scenes/01.jpg" alt=""><p>王建国：一个普通人的七十三年</p></div><div class="endpaper"></div>';
 book.append(cover);const anim=cover.animate([{transform:'rotateY(0)'},{transform:'rotateY(-170deg)',opacity:1,offset:.92},{transform:'rotateY(-180deg)',opacity:0}],{duration:680,easing:'cubic-bezier(.38,0,.18,1)',fill:'forwards'});
 anim.finished.finally(()=>cover.remove());
}
