import {chronology} from './chronology.js';
import {stories} from './stories.js';
import {memories} from './memories.js';
import {family} from './family.js';
import {annualCaptions,chapterCaptions} from '../../assets/captions.js';

export const pad=n=>String(n).padStart(2,'0');
export const stages=['乡土童年','少年求学','青年立业','成家岁月','为人父母','退休时光'];
const stageFor=n=>stages[n<=4?0:n<=6?1:n<=8?2:n<=13?3:n<=20?4:5];
export const chapters=chronology.map((c,i)=>{
  const [object,note,intro,oralTitle,oral]=memories[i], id=pad(c.id);
  return {...c,range:c.start+' — '+c.end,stage:stageFor(c.id),object,note,intro,oralTitle,oral,
    image:'assets/scenes/'+id+'.jpg',objectImage:'assets/objects/'+id+'.jpg',audio:'assets/audio/chapter-'+id+'.mp3'};
});
export const pages=[];
function add(c,pageType,year,title,subtitle,content,image,imageDescription,audio=c.audio){
 const pageNumber=pages.length+1;
 pages.push({pageId:'p'+String(pageNumber).padStart(3,'0'),pageNumber,pageType,year,age:year-1953,
   chapterId:c.id,title,subtitle,content,image,imageDescription,audio,relatedMemory:c.object,layoutType:pageType});
}
add(chapters[0],'profile',2026,'王建国','WANG JIANGUO · 人物档案','我叫王建国，1953年4月18日生在江苏盐城乡下。如今七十三岁，和玉兰住在南京周边。我身高一米七二，这几年腰围倒比从前长了。认我容易，花白短头发，脸晒得黑，眼角和额头的纹也深。天一凉我就穿那件深蓝夹克，里面套灰毛衣，脚上还是黑布鞋。\n\n我这双手，手心粗，指关节大。年轻时在农机维修站做学徒，到县机械厂当维修技术员，后来还开过家电维修店。退了休，社区要修东西我就去搭把手。平常听听收音机，散步，给花松土。奕辰爱坐在我对面翻照片，有时问上一句，我才发现，一件搁了几十年的旧东西，我还有好些话没跟家里人说过。',family[3].image,'七十三岁的王建国');
for(const c of chapters){
 c.first=pages.length+1;
 add(c,'chapter',c.start,c.title,c.range,c.intro,c.image,chapterCaptions[c.id-1]);
 for(let y=c.start;y<=c.end;y++){
  const [title,body]=stories[y-1953];
  add(c,'year',y,title,c.events[y-c.start],body,'assets/years/'+y+'.jpg',annualCaptions[y-1953],'assets/audio/year-'+y+'.mp3');
 }
 c.objectPage=pages.length+1;
 add(c,'object',c.end,c.object,c.range,c.note,c.objectImage,c.object+' · 藏品细节');
 c.oralPage=pages.length+1;
 add(c,'oral',c.end,c.oralTitle,'王建国口述 · 文学重构',c.oral,c.image,chapterCaptions[c.id-1]);
}
