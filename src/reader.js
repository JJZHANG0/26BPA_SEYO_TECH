import {animateTurn} from './page-turn.js';
import {pages,chapters,pad} from './data/book.js';
import {pic,para,btn,icon} from './ui.js';
const mode=matchMedia('(max-width:760px)');
const types={profile:'人物档案',chapter:'章节扉页',year:'年度故事',object:'人生物件',oral:'口述回忆'};
export const store={
 get(k,def=null){try{return JSON.parse(localStorage.getItem('suiyu.'+k))??def}catch{return def}},
 put(k,v){try{localStorage.setItem('suiyu.'+k,JSON.stringify(v))}catch{}}
};
export let cursor=1;
let turning=false,generation=0;
const spread=n=>mode.matches?[n]:[(n%2?n:n-1),(n%2?n+1:n)].filter(x=>x<=150);
const folio=n=>String(n).padStart(3,'0');
const marks=()=>store.get('bookmarks',[]);
function leaf(num){
 const p=pages[num-1],c=chapters[p.chapterId-1],type=p.pageType,marked=marks().includes(num);
 const label=type==='year'?p.year+' 年　·　'+p.age+' 岁':type==='chapter'?'CHAPTER '+pad(c.id):type==='profile'?'PERSONAL DOSSIER':type==='oral'?'ORAL HISTORY':'OBJECT '+pad(c.id);
 return '<article class="leaf leaf-'+type+'" data-leaf="'+num+'"><div class="leaf-top"><span>'+types[type]+'</span>'+btn('bookmark',marked?'移除本页书签':'收藏本页','data-mark="'+num+'" aria-pressed="'+marked+'"')+'</div><div class="leaf-content">'+(type==='chapter'||type==='profile'?pic(p.image,p.imageDescription,'leaf-image',true):'')+'<span class="micro">'+label+'</span><h2>'+p.title+'</h2><p class="leaf-sub">'+p.subtitle+'</p>'+(type==='object'||type==='year'?pic(p.image,p.imageDescription,'leaf-image',true):'')+(type==='oral'?'<div class="quote-glyph" aria-hidden="true">“</div>':'')+'<div class="prose">'+para(p.content)+'</div>'+(type==='year'||type==='oral'?'<button class="inline-listen" data-act="listen" data-page="'+num+'">'+icon('phones',16)+'聆听'+(type==='year'?'这一年':'口述')+'</button>':'')+'</div><div class="folio"><span>人生回路 · 王建国</span><b>'+folio(num)+'</b></div></article>';
}
const leafHTML=n=>spread(n).map(leaf).join('');
export function reader(n){
 cursor=Math.min(150,Math.max(1,Math.floor(+n)||1));turning=false;generation++;
 store.put('last',cursor);
 const size=store.get('size',1),tone=store.get('tone','ivory');
 return '<section class="reader '+tone+'" style="--text-scale:'+size+'"><div class="reader-tools"><a class="exit-book" href="#home">'+icon('prev',16)+'<span>书籍总览</span></a><div class="tool-title">人生回路 <span>／ 王建国</span></div><div class="reader-buttons">'+btn('list','阅读目录','data-act="toc"')+btn('bookmark','书签','data-act="marks"')+btn('phones','本页叙事','data-act="read-sound"')+btn('settings','阅读设置','data-act="settings"')+btn('expand','全屏阅读','data-act="fullscreen"')+'</div></div><div class="reader-stage"><div class="book">'+leafHTML(cursor)+'</div></div><div class="page-nav">'+btn('prev','上一页','data-turn="-1"')+'<div class="position"></div>'+btn('next','下一页','data-turn="1"')+'</div></section>';
}
export function status(){
 const c=chapters[pages[cursor-1].chapterId-1],nums=spread(cursor),pct=Math.round(Math.max(...nums)/150*100);
 const el=document.querySelector('.position');if(!el)return;
 el.innerHTML='<div><small>'+c.stage+' · '+c.title+'</small><strong>'+nums.map(folio).join(' – ')+' / 150　·　'+pct+'%</strong></div><progress value="'+Math.max(...nums)+'" max="150">'+pct+'%</progress>';
 document.querySelector('[data-turn="-1"]').disabled=nums[0]===1;
 document.querySelector('[data-turn="1"]').disabled=nums.at(-1)===150;
}
export function mark(num){
 const old=marks();
 store.put('bookmarks',old.includes(num)?old.filter(n=>n!==num):[...old,num].sort((a,b)=>a-b));
 document.querySelectorAll('[data-mark="'+num+'"]').forEach(b=>{const v=!old.includes(num);b.setAttribute('aria-pressed',String(v));b.title=b.ariaLabel=v?'移除本页书签':'收藏本页'});
 return !old.includes(num);
}
export function resizeBook(){const b=document.querySelector('.book');if(b){generation++;turning=false;b.innerHTML=leafHTML(cursor);status()}}
mode.addEventListener('change',resizeBook);
export function pageSound(){
 const p=pages[cursor-1];return p.pageType==='year'?p.pageNumber:chapters[p.chapterId-1].oralPage;
}
export async function turn(dir){
 const book=document.querySelector('.book');if(!book||turning)return;
 const from=spread(cursor),next=dir>0?from.at(-1)+1:from[0]-1;
 if(next<1||next>150)return;
 const to=spread(next),forward=dir>0,single=mode.matches,old=book.innerHTML;
 const ticket=++generation;
 turning=true;
 // The stationary side remains in place while the leaf reveals the destination beneath.
 const visible=single?leaf(to[0]):forward?leaf(from[0])+leaf(to[1]):leaf(to[0])+leaf(from[1]);
 const front=forward?from.at(-1):from[0],back=forward?to[0]:to.at(-1);
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
  book.innerHTML=visible;
  try{await animateTurn(book,leaf(front),leaf(back),forward)}catch{book.innerHTML=old}
 }
 if(ticket!==generation||!book.isConnected)return;
 cursor=forward?to[0]:to.at(-1);store.put('last',cursor);
 history.replaceState(null,'','#read/'+cursor);
 book.innerHTML=leafHTML(cursor);turning=false;status();
}
export function settings(){return '<span class="micro">READING PREFERENCES</span><h2>阅读设置</h2><label class="setting">正文字号<select id="font-size">'+[[1,'标准'],[1.15,'较大'],[1.3,'大字']].map(([n,t])=>'<option value="'+n+'" '+(store.get('size',1)==n?'selected':'')+'>'+t+'</option>').join('')+'</select></label><label class="setting">纸张色调<select id="paper-tone">'+[['ivory','象牙白'],['parchment','暖羊皮'],['twilight','夜读']].map(([k,t])=>'<option value="'+k+'" '+(store.get('tone','ivory')===k?'selected':'')+'>'+t+'</option>').join('')+'</select></label><p class="hint">点击书页两侧或按左右方向键翻页。手机上可左右轻扫。每页右上角的书签可保存这一页。</p>'}
