import {openCover} from './page-turn.js';
import {chapters,pages} from './data/book.js';
import {family,places} from './data/family.js';
import {header,home,icon,btn,pic,para} from './ui.js';
import {archive,directory,chapterList,timeline,timeDetail,placeDetail,objectDetail,soundList} from './collections.js';
import {reader,status,turn,mark,settings,cursor,store,pageSound} from './reader.js';
import {audioManager as audio,trackForPage} from './audio.js';
const $=s=>document.querySelector(s);
const dialog=$('#dialog'),main=$('#main'),player=$('#player');
let route='',lastYear=1953,timer,returnFocus,touch=null,suppressClick=0;
function toast(msg){$('#notice').textContent=msg;$('#notice').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('#notice').classList.remove('show'),1800)}
function modal(body,cls=''){
 if(!dialog.open)returnFocus=document.activeElement;
 dialog.className=cls;dialog.innerHTML=btn('close','关闭','data-act="close"','dialog-close')+'<div class="dialog-body">'+body+'</div>';
 dialog.setAttribute('aria-label',dialog.querySelector('h2')?.textContent||'封面大图');
 if(!dialog.open)dialog.showModal();dialog.querySelector('button').focus();
}
dialog.addEventListener('close',()=>{if(dialog.open)return;dialog.replaceChildren();if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true})});
dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}});
function render(){
 if(dialog.open)dialog.close();
 const previousRoute=route;
 const [key,param]=location.hash.slice(1).split('/');route=['chapters','read','timeline','archive'].includes(key)?key:'home';
 if(audio.state.track)audio.stop();
 if(route!=='read'){if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});immersive(false)}
 header(route);document.body.classList.toggle('reading',route==='read');
 main.innerHTML=route==='home'?home(store.get('last')):route==='chapters'?directory():route==='timeline'?timeline(lastYear):route==='archive'?archive(param||'objects'):reader(param);
 if(route==='timeline')showYear(lastYear);
 if(route==='read'){status();if(previousRoute==='home')openCover()}
 $('#footer').innerHTML='<div class="wrap"><span>岁语档案馆　<i>/</i>　人生回路 · 王建国</span><button data-act="about">关于本书</button></div>';
 window.scrollTo(0,0);main.focus({preventScroll:true});
}
function showYear(y){
 lastYear=Math.min(2026,Math.max(1953,Number(y)));$('#yearrange').value=lastYear;$('#time-detail').innerHTML=timeDetail(lastYear);
 document.querySelectorAll('[data-year]').forEach(b=>b.classList.toggle('active',+b.dataset.year===lastYear));
 document.querySelector('[data-year-step="-1"]').disabled=lastYear===1953;
 document.querySelector('[data-year-step="1"]').disabled=lastYear===2026;
}
function listen(num){
 const p=pages[Number(num)-1];if(!p)return;audio.toggle(trackForPage(p));
}
function clock(n){return Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')}
player.innerHTML='<div class="player-inner">'+btn('pause','暂停朗读','data-act="audio-toggle"','player-play')+'<div class="track-title"><small></small><strong></strong></div><div class="audio-seek"><input aria-label="播放进度" id="seek" type="range" min="0" max="1000"><small id="audio-time"></small></div><label class="volume">'+icon('volume',17)+'<input aria-label="音量" id="volume" type="range" min="0" max="100" value="85"></label><select id="rate" aria-label="播放速度">'+[.75,1,1.25,1.5,2].map(v=>'<option value="'+v+'" '+(v===1?'selected':'')+'>'+v+'×</option>').join('')+'</select>'+btn('close','关闭播放器','data-act="audio-stop"')+'</div>';
audio.subscribe(s=>{
 player.hidden=!s.track;document.body.classList.toggle('audio-open',!!s.track);if(!s.track)return;
 const ch=chapters[s.track.chapterId-1],on=['loading','playing'].includes(s.status);
 $('.track-title small').textContent=ch.title+' · '+(s.source==='speech'?'设备朗读':'合成朗读');$('.track-title strong').textContent=s.error||s.track.title;
 const toggle=$('[data-act="audio-toggle"]');toggle.innerHTML=icon(on?'pause':'play');toggle.ariaLabel=on?'暂停朗读':'播放朗读';
 $('#seek').value=Math.round(s.progress*1000);$('#seek').disabled=s.source!=='file'||!s.duration;
 $('#volume').value=Math.round(s.volume*100);$('#rate').value=s.rate;$('#audio-time').textContent=clock(s.elapsed)+(s.duration?' / '+clock(s.duration):'');
});
function immersive(on){
 document.body.classList.toggle('immersive',on);
 const b=document.querySelector('[data-act="fullscreen"]');
 if(b){b.ariaLabel=b.title=on?'退出沉浸阅读':'全屏阅读';b.setAttribute('aria-pressed',String(on))}
}
document.addEventListener('fullscreenchange',()=>immersive(!!document.fullscreenElement));
async function toggleFullscreen(){
 if(document.fullscreenElement){await document.exitFullscreen();return}
 if(document.body.classList.contains('immersive')){immersive(false);return}
 try{
  await document.documentElement.requestFullscreen();
 }catch{
  immersive(true);toast('已展开至浏览器窗口，按 Esc 或右上角按钮退出');
 }
}
function showMarks(){
 const ids=store.get('bookmarks',[]);modal('<span class="micro">BOOKMARKS</span><h2>我的书签</h2>'+(ids.length?ids.map(n=>'<div class="mark-row"><a href="#read/'+n+'"><small>第 '+n+' 页</small><strong>'+pages[n-1].title+'</strong></a>'+btn('close','移除书签','data-remove="'+n+'"')+'</div>').join(''):'<p>还没有收藏的书页。阅读时，点书页右上角的书签，即可在这里重读。</p>'));
}
document.addEventListener('click',e=>{
 const target=e.target.closest('button,a,[data-place]');if(!target)return;const d=target.dataset;
 if(target.matches('a[href^="#"]')&&target.hash===location.hash&&dialog.open){dialog.close();return}
 if(d.turn){audio.stop();turn(Number(d.turn));return}
 if(d.mark){toast(mark(+d.mark)?'已收藏第 '+d.mark+' 页':'已移除书签');return}
 if(d.remove){mark(+d.remove);showMarks();return}
 if(d.stage!==undefined){document.querySelectorAll('[data-stage]').forEach(b=>b.classList.toggle('active',b===target));$('#chlist').innerHTML=chapterList(d.stage);return}
 if(d.year||d.yearStep){showYear(d.year||lastYear+Number(d.yearStep));return}
 if(d.place!==undefined){$('#place-detail').innerHTML=placeDetail(+d.place);document.querySelectorAll('[data-place]').forEach(b=>b.classList.toggle('active',b.dataset.place===d.place));return}
 if(d.portrait){
  const [id,at]=d.portrait.split('/').map(Number),p=family[id],[age,file]=p.portraits[at];
  const image=dialog.querySelector('.person-portrait');image.src='assets/portraits/'+file+'.jpg';image.alt=p.name+'，'+age+'岁';
  dialog.querySelectorAll('[data-portrait]').forEach(b=>b.setAttribute('aria-pressed',String(b===target)));return;
 }
 if(d.person!==undefined){
  const id=+d.person,p=family[id],portraits=p.portraits||[];
  const chooser=portraits.length?'<div class="age-gallery" aria-label="分龄肖像">'+portraits.map(([age],i)=>'<button data-portrait="'+id+'/'+i+'" aria-pressed="'+(i===portraits.length-1)+'">'+age+' 岁</button>').join('')+'</div>':'';
  modal((p.image?pic(p.image,p.name,'person-portrait',true)+chooser:'')+'<span class="micro">FAMILY ARCHIVE　/　'+p.role+'</span><h2>'+p.name+'</h2><small>'+ (p.date||p.birth)+(p.death?' — '+p.death:' 出生')+'</small>'+para(p.text));return
 }
 if(d.zoomObject){const c=chapters[+d.zoomObject-1];modal(pic(c.objectImage,c.object,'full-object',true)+'<div class="jacket-caption"><h2>'+c.object+'</h2><p>'+c.range+'</p></div>','lightbox');return}
 if(d.object){modal(objectDetail(+d.object));return}
 switch(d.act){
 case 'close':dialog.close();break;
 case 'cover':modal(pic('assets/cover.jpg','人生回路精装本封面','full-cover',true)+'<div class="jacket-caption"><h2>人生回路</h2><p>王建国：一个普通人的七十三年　·　1953—2026</p></div>','lightbox');break;
 case 'listen':listen(d.page);break;
 case 'read-sound':listen(pageSound());break;
 case 'audio-toggle':audio.toggle();break;
 case 'audio-stop':audio.stop();break;
 case 'marks':showMarks();break;
 case 'settings':modal(settings());break;
 case 'toc':modal('<span class="micro">CONTENTS</span><h2>阅读目录</h2><a href="#read/1" class="textlink">001 · 人物档案</a>'+chapterList('',true),'toc');break;
 case 'fullscreen':toggleFullscreen();break;
 case 'about':modal('<span class="micro">ABOUT THE BOOK</span><h2>关于《人生回路》</h2><p>A LIFE IN MEMORIES — WANG JIANGUO</p><p>这是一部依据既定人物年表创作的虚构家庭传记。人物、场景和物件图像均为艺术重构，口述文字采用第一人称文学叙事，由普通话合成声音朗读。</p><p>全书收录一页人物档案、25 章扉页、74 篇年度故事、25 件物件和 25 篇家庭口述。书签与阅读进度保存在当前浏览器。</p>');break;
 }
});
document.addEventListener('input',e=>{
 const el=e.target;if(el.id==='yearrange')showYear(el.value);
 if(el.id==='seek')audio.seek(+el.value/1000);if(el.id==='volume')audio.setVolume(+el.value/100);
});
document.addEventListener('change',e=>{
 const el=e.target;if(el.id==='rate')audio.setRate(+el.value);
 if(el.id==='soundfilter')$('#sound-list').innerHTML=soundList(el.value);
 if(el.id==='font-size'){store.put('size',+el.value);$('.reader').style.setProperty('--text-scale',el.value)}
 if(el.id==='paper-tone'){store.put('tone',el.value);$('.reader').className='reader '+el.value}
});
document.addEventListener('keydown',e=>{
 if(e.target.matches('g[data-place]')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));return}
 if(!dialog.open&&e.key==='Escape'&&document.body.classList.contains('immersive')&&!document.fullscreenElement){immersive(false);return}
 if(dialog.open||route!=='read'||e.target.closest('input,select,textarea'))return;
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();audio.stop();turn(e.key==='ArrowRight'?1:-1)}
});
main.addEventListener('touchstart',e=>{if(e.touches.length===1&&e.target.closest('.book'))touch=[e.touches[0].clientX,e.touches[0].clientY]}, {passive:true});
main.addEventListener('touchend',e=>{if(!touch)return;const dx=e.changedTouches[0].clientX-touch[0],dy=e.changedTouches[0].clientY-touch[1];touch=null;if(Math.abs(dx)>55&&Math.abs(dx)>1.4*Math.abs(dy)){suppressClick=Date.now()+500;audio.stop();turn(dx<0?1:-1)}},{passive:true});
main.addEventListener('touchcancel',()=>{touch=null});
main.addEventListener('click',e=>{
 const book=e.target.closest('.book');if(!book||Date.now()<suppressClick||e.target.closest('a,button,input')||window.getSelection()?.toString())return;
 const b=book.getBoundingClientRect(),x=(e.clientX-b.left)/b.width;if(x<.22||x>.78){audio.stop();turn(x<.22?-1:1)}
});
document.addEventListener('error',e=>{const img=e.target;if(img.tagName!=='IMG'||img.dataset.failed)return;img.dataset.failed='true';img.classList.add('missing-image');img.alt='影像说明 · '+img.alt;img.removeAttribute('src')},true);
window.addEventListener('hashchange',render);render();
