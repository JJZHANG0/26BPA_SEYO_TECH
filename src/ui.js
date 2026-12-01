import {chapters,pad} from './data/book.js';
const paths={
 book:'<path d="M3 4c3-1 6-.5 9 2 3-2.5 6-3 9-2v15c-3-1-6-.5-9 2-3-2.5-6-3-9-2zM12 6v15"/>',
 bookmark:'<path d="M6 4h12v17l-6-4-6 4z"/>', phones:'<path d="M3.5 15v-3a8.5 8.5 0 0 1 17 0v3"/><rect x="3" y="12" width="4.5" height="8" rx="1.5"/><rect x="16.5" y="12" width="4.5" height="8" rx="1.5"/>',
 list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1"/>',arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>', next:'<path d="m9 5 7 7-7 7"/>', prev:'<path d="m15 5-7 7 7 7"/>',
 expand:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>', location:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0z"/><circle cx="12" cy="10" r="2"/>',
 year:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v5m10-5v5M3 10h18"/>',
 sound:'<path d="M3 10v4m4-8v12m5-16v20m5-17v14m4-9v4"/>', play:'<path d="m7 4 13 8-13 8z"/>',pause:'<path d="M8 4v16m8-16v16"/>',close:'<path d="m5 5 14 14M19 5 5 19"/>',
 settings:'<path d="M3 7h8m5 0h5M3 17h3m5 0h10"/><circle cx="13" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>',map:'<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15"/>',
 box:'<path d="m3 7 9-5 9 5-9 5zm0 0v10l9 5 9-5V7M12 12v10"/>',family:'<circle cx="12" cy="6" r="3"/><path d="M12 9v5m-7 4v-4h14v4"/><circle cx="5" cy="20" r="2"/><circle cx="19" cy="20" r="2"/>',
 time:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',volume:'<path d="M3 9h4l5-4v14l-5-4H3zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3h.01"/>'
};
export const icon=(name,size=19)=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>';
export const btn=(ic,label,attrs='',cl='iconbtn')=>'<button class="'+cl+'" aria-label="'+label+'" title="'+label+'" '+attrs+'>'+icon(ic)+'</button>';
export const para=text=>text.split('\n\n').map(s=>'<p>'+s+'</p>').join('');
export const pic=(src,alt,cl='',eager=false)=>'<img class="'+cl+'" src="'+src+'" alt="'+alt+'" decoding="async" '+(eager?'':'loading="lazy"')+'>';
export const card=c=>'<a class="chapter-card" href="#read/'+c.first+'"><div class="card-photo">'+pic(c.image,c.title)+'<span class="photo-chip">CH. '+pad(c.id)+'</span></div><div class="card-line"><span>'+c.range+'</span><span>'+c.stage+'</span></div><h3>'+c.title+'</h3></a>';
export const sectionHead=(title,en,action='')=>'<div class="section-head"><div><span class="micro">'+en+'</span><h2>'+title+'</h2></div>'+action+'</div>';
export const navItems=[['home','书籍总览'],['chapters','人生章节'],['timeline','人生时间轴'],['archive','记忆档案']];
export function header(route){
 document.querySelector('#header').innerHTML='<div class="header-inner"><a class="brand" href="#home"><img src="assets/mark.svg" alt=""><span>岁语档案馆<small>SUIYU ARCHIVE</small></span></a><nav aria-label="主导航">'+navItems.map(([id,t])=>'<a '+(route===id?'aria-current="page"':'')+' href="#'+id+'">'+t+'</a>').join('')+'</nav><button class="bookmark-btn" data-act="marks">'+icon('bookmark',16)+'<span>我的书签</span></button></div>';
}
export function home(last){
 const read='#read/'+(last||1);
 return '<section class="hero wrap"><div class="cover-shot"><a href="'+read+'" aria-label="翻开人生回路">'+pic('assets/desk.jpg','木桌上的《人生回路》布面精装本','',true)+'</a><div class="plate-label"><i></i> 馆藏封面</div>'+btn('expand','放大封面','data-act="cover"','photo-expand')+'</div><div class="hero-copy"><div class="kicker"><b></b> 数字人生传记 <i>/</i> DIGITAL BIOGRAPHY</div><div class="hero-title"><h1>人生回路</h1><span class="seal">家藏<br>岁月</span></div><div class="english">A LIFE IN MEMORIES</div><h2>王建国：一个普通人的七十三年</h2><div class="metadata"><span>'+icon('year',15)+'1953 — 2026</span><i></i><span>'+icon('location',15)+'江苏 · 盐城至南京</span></div><p class="lede">我爹给我做的那辆木头车，我一直舍不得丢。<br class="wide-only">奕辰，把照片拿近点，咱们就从那儿讲起。</p><div class="hero-actions"><a class="primary" href="'+read+'">'+icon('book')+(last?'继续阅读':'翻开传记')+'</a><button class="secondary" data-act="listen" data-page="'+chapters[0].oralPage+'">'+icon('phones')+'聆听口述</button></div><div class="stats">'+[['73','年人生'],['25','个章节'],['150','页传记']].map(([n,t])=>'<div><strong>'+n+'</strong><span>'+t+'</span></div>').join('')+'</div></div></section><section class="selected"><div class="wrap">'+sectionHead('章节选读','SELECTED CHAPTERS','<a class="textlink" href="#chapters">查看全部 25 章 '+icon('next',14)+'</a>')+'<div class="cards">'+[0,7,24].map(i=>card(chapters[i])).join('')+'</div></div></section><section class="wrap archive-home">'+sectionHead('记忆档案','MEMORY ARCHIVE')+'<div class="archive-links">'+[['objects','box','人生物件','25 件私人收藏'],['family','family','家庭关系','四代人的家谱'],['sounds','phones','声音档案','25 段章节口述'],['map','map','人生地图','盐城至南京']].map(([id,ic,t,s])=>'<a href="#archive/'+id+'">'+icon(ic,25)+'<div><strong>'+t+'</strong><small>'+s+'</small></div>'+icon('next',15)+'</a>').join('')+'</div></section>';
}
export function heading(en,title,desc=''){
 return '<div class="page-heading"><span class="kicker"><b></b>'+en+'</span><h1>'+title+'</h1>'+(desc?'<p>'+desc+'</p>':'')+'</div>';
}
