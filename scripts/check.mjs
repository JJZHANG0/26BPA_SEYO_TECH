import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pages,chapters} from '../src/data/book.js';
import {family,relationships} from '../src/data/family.js';
const root=new URL('../',import.meta.url);
const counts={profile:1,chapter:25,year:74,object:25,oral:25};
assert.equal(pages.length,150);
for(const [type,n] of Object.entries(counts))assert.equal(pages.filter(p=>p.pageType===type).length,n,type);
assert.deepEqual(pages.filter(p=>p.pageType==='year').map(p=>p.year),Array.from({length:74},(_,i)=>i+1953));
assert.equal(new Set(pages.map(p=>p.content)).size,150);
assert.equal(new Set(pages.map(p=>p.pageId)).size,150);
assert.equal(new Set(chapters.map(c=>c.object)).size,25);
assert.equal(new Set(chapters.map(c=>c.audio)).size,25);
const tracks=JSON.parse(readFileSync(new URL('assets/audio/index.json',root)));
for(const [i,p] of pages.entries()){
 assert.equal(p.pageNumber,i+1);assert.equal(p.age,p.year-1953);
 for(const k of ['pageId','pageType','chapterId','title','subtitle','content','imageDescription','relatedMemory','layoutType'])assert.ok(p[k],p.pageId+' '+k);
 for(const path of [p.image,p.audio])assert.ok(statSync(new URL(path,root)).size>1000,path);
 if(['oral','year'].includes(p.pageType)){
  const track=tracks[p.audio.split('/').at(-1).replace('.mp3','')];
  assert.ok(track.duration>1);assert.equal(track.hash,createHash('sha256').update('Grandpa (Chinese (China mainland))155'+p.content).digest('hex'));
 }
}
for(const c of chapters){
 assert.equal(pages[c.first-1].pageType,'chapter');assert.equal(pages[c.objectPage-1].title,c.object);
 assert.equal(pages[c.oralPage-1].audio,c.audio);assert.equal(pages[c.oralPage-1].pageType,'oral');
 assert.equal(pages.filter(p=>p.chapterId===c.id&&p.pageType!=='profile').length,c.id===25?5:6);
}
assert.deepEqual(family.map(p=>[p.name,p.birth]),[['王长生',1927],['周淑英',1930],['王美兰',1949],['王建国',1953],['陈玉兰',1955],['王建平',1958],['王晓雨',1980],['周明',1979],['周奕辰',2010]]);
assert.equal(family[0].death,1987);assert.equal(family[1].death,2008);
const children={'王长生':'王美兰王建国王建平','周淑英':'王美兰王建国王建平','王建国':'王晓雨','陈玉兰':'王晓雨','王晓雨':'周奕辰','周明':'周奕辰'};
for(const [parent,kids] of Object.entries(children))assert.equal(relationships.filter(([a,b,t])=>a===parent&&t==='parent').map(r=>r[1]).join(''),kids);
assert.deepEqual(relationships.filter(r=>r[2]==='spouse').map(([a,b])=>a+b),['王长生周淑英','王建国陈玉兰','王晓雨周明']);
console.log('150 pages · 74 chronological years · 25 chapters and objects · 99 verified narrations · 9 family members');
