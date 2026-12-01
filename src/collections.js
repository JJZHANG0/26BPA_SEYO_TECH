import {chapters,pages,stages,pad} from './data/book.js';
import {family,places} from './data/family.js';
import {icon,heading,pic,btn,para} from './ui.js';
export const chapterList=(stage='',compact=false)=>chapters.filter(c=>!stage||c.stage===stage).map(c=>'<a class="chapter-row" href="#read/'+c.first+'"><span class="chno">'+pad(c.id)+'</span>'+(!compact?pic(c.image,c.title):'')+'<div><small>'+c.range+'　·　'+c.stage+'</small><h3>'+c.title+'</h3><span>藏品 · '+c.object+'</span></div>'+icon('next',17)+'</a>').join('');
export function directory(){
 return '<section class="wrap collection">'+heading('TABLE OF CONTENTS','人生章节','从一间盐城乡村的木工房，读到七十三岁生日的那张餐桌。')+'<div class="filters"><button class="active" data-stage="">全部章节</button>'+stages.map(s=>'<button data-stage="'+s+'">'+s+'</button>').join('')+'</div><div class="chapter-list" id="chlist">'+chapterList()+'</div></section>';
}
export function timeDetail(y){
 const p=pages.find(p=>p.pageType==='year'&&p.year===Number(y)),c=chapters[p.chapterId-1];
 return '<div class="time-pic">'+pic(p.image,p.imageDescription,'',true)+'</div><div class="time-story"><span class="micro">CHAPTER '+pad(c.id)+'　 /　'+c.stage+'</span><div class="year-large">'+y+'<small>'+p.age+' 岁</small></div><h2>'+p.title+'</h2><p>'+p.subtitle+'</p><a class="primary" href="#read/'+p.pageNumber+'">'+icon('book')+'阅读这一年</a></div>';
}
export function timeline(year){
 return '<section class="wrap collection">'+heading('LIFE TIMELINE','人生时间轴','拖动年份，回到记忆发生的那一年。')+'<div class="time-detail" id="time-detail">'+timeDetail(year)+'</div><div class="time-control">'+btn('prev','上一年','data-year-step="-1"')+'<label class="sr" for="yearrange">选择年份</label><div><input id="yearrange" type="range" min="1953" max="2026" value="'+year+'"><div class="ticks">'+[1953,1965,1977,1989,2001,2013,2026].map(y=>'<button data-year="'+y+'">'+y+'</button>').join('')+'</div></div>'+btn('next','下一年','data-year-step="1"')+'</div><h2 class="subhead">人生节点</h2><div class="milestones">'+[1953,1960,1971,1975,1977,1980,1993,2000,2010,2013,2026].map(y=>'<button data-year="'+y+'"><span>'+y+'</span>'+pages.find(p=>p.pageType==='year'&&p.year===y).title+'</button>').join('')+'</div></section>';
}
const tabs=[['objects','box','人生物件'],['family','family','家庭关系'],['sounds','phones','声音档案'],['map','map','人生地图']];
export function soundList(stage=''){
 return chapters.filter(c=>!stage||c.stage===stage).map(c=>'<article class="sound-row">'+btn('play','播放'+c.oralTitle,'data-act="listen" data-page="'+c.oralPage+'"','sound-play')+'<div><small>'+c.range+'　·　'+c.title+'</small><h3>'+c.oralTitle+'</h3></div><a class="textlink" href="#read/'+c.oralPage+'">文字稿 '+icon('next',14)+'</a></article>').join('');
}
const member=i=>'<button data-person="'+i+'" class="person '+(i===3?'main-person':'')+'">'+(family[i].image?pic(family[i].image,family[i].name):'')+'<strong>'+family[i].name+'</strong><small>'+family[i].role+' · '+family[i].birth+'</small></button>';
function tree(){
 return '<div class="tree"><div class="pair">'+member(0)+member(1)+'</div><div class="desc stem"></div><div class="siblings"><div>'+member(2)+'</div><div class="pair">'+member(3)+member(4)+'</div><div>'+member(5)+'</div></div><div class="stem"></div><div class="pair">'+member(6)+member(7)+'</div><div class="stem"></div>'+member(8)+'</div>';
}
export function placeDetail(i){
 const [title,sub,year,story]=places[i],p=pages.find(x=>x.pageType==='year'&&x.year===year);
 return '<span class="micro">'+year+'　/　'+sub+'</span><h2>'+title+'</h2><p>'+story+'</p><a class="textlink" href="#read/'+p.pageNumber+'">阅读相关书页 '+icon('next',14)+'</a>';
}
const coords=[[70,55],[164,72],[255,55],[337,96],[292,166],[208,173],[135,221],[68,258]];
function map(){
 return '<div class="map-layout"><div class="map-canvas"><svg viewBox="0 0 420 305" aria-label="从盐城乡村到南京周边的八处人生地点示意图"><defs><pattern id="grid" width="15" height="15" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="0.7" fill="#a6997d"/></pattern></defs><rect width="100%" height="100%" fill="url(#grid)"/><path d="M410 8Q289 111 356 133T253 230Q180 245 140 300" fill="none" stroke="#c4d4d0" stroke-width="17"/><polyline points="'+coords.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="#8a513a" stroke-width="2" stroke-dasharray="4 4"/>'+coords.map(([x,y],i)=>'<g tabindex="0" role="button" aria-label="'+places[i][0]+'" data-place="'+i+'" transform="translate('+x+' '+y+')"><circle r="10" fill="#7b4030"/><text text-anchor="middle" y="4" fill="#fff" font-size="11">'+(i+1)+'</text><text text-anchor="middle" y="26" fill="#392e24" font-size="11">'+places[i][0]+'</text></g>').join('')+'</svg><small>江苏 · 生活轨迹示意</small></div><article id="place-detail">'+placeDetail(0)+'</article></div><div class="filters place-list">'+places.map((p,i)=>'<button data-place="'+i+'">'+(i+1)+' · '+p[0]+'</button>').join('')+'</div>';
}
export function archive(tab){
 if(!tabs.some(x=>x[0]===tab))tab='objects';
 const body=tab==='family'?tree():tab==='map'?map():tab==='sounds'?'<label class="select-label">按人生阶段 <select id="soundfilter"><option value="">全部年代</option>'+stages.map(s=>'<option>'+s+'</option>').join('')+'</select></label><div id="sound-list">'+soundList()+'</div>':'<div class="objects">'+chapters.map(c=>'<button class="object-card" data-object="'+c.id+'"><figure>'+pic(c.objectImage,c.object)+'</figure><small>'+c.range+'</small><h3>'+c.object+'</h3></button>').join('')+'</div>';
 return '<section class="wrap collection">'+heading('MEMORY ARCHIVE','记忆档案','沿着旧物、家人、声音和地点，寻找书页之间的联系。')+'<div class="archive-tabs">'+tabs.map(([id,ic,name])=>'<a '+(tab===id?'aria-current="page"':'')+' href="#archive/'+id+'">'+icon(ic)+name+'</a>').join('')+'</div>'+body+'</section>';
}
export function objectDetail(id){
 const c=chapters[id-1];
 return '<button class="object-zoom" aria-label="放大'+c.object+'" data-zoom-object="'+id+'">'+pic(c.objectImage,c.object,'detail-image',true)+'<span>'+icon('expand',15)+'</span></button>'+'<span class="micro">PRIVATE COLLECTION　/　'+c.range+'</span><h2>'+c.object+'</h2>'+para(c.note)+'<a class="textlink" href="#read/'+c.objectPage+'">在传记中阅读 · '+c.title+' '+icon('next',14)+'</a>';
}
