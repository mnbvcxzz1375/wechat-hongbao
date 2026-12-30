// Offline integration tests. Synthetic shapes stand in for model outputs.
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {unzipSync} from 'fflate';
import sharp from 'sharp';
import {idea,prepare,normalized,finish} from './auto.mjs';
import {photo} from './photo.mjs';
import {inspect} from './pack.mjs';
import {subjectGuides} from './object.mjs';
import {buildStudio} from './studio.mjs';

const root=await mkdtemp(join(tmpdir(),'hongbao-photo-'));
const path=(...args)=>join(root,...args);
const sample=await readFile(new URL('../assets/frames/sample.webp',import.meta.url));
const mock=(width,height,background='#c64931')=>sharp({create:{width,height,channels:4,background}})
  .extend({top:8,bottom:8,left:8,right:8,background:'#00000000'}).png().toBuffer();
const verify=async(files,n)=>{
  const keys=Object.keys(files).filter(k=>/\.(jpg|png)$/.test(k));
  assert.equal(keys.length,n);
  const kinds={'封面图.jpg':'cover','封面挂件.png':'pendant','气泡挂件.png':'bubble'};
  for(const k of keys){
    const type=kinds[k.split('/').pop()];
    assert.ok(type,'上传文件名应与微信一致 '+k);
    await inspect(files[k],type);
  }
};
try {
  const job=await idea(path('04'),{text:'只用蓝白两色，不画围巾，牛奶洒出银河',chat:'气泡只露杯子和爪子'});
  assert.equal(job.mode,'free');
  assert.ok(job.master.includes('只用蓝白两色，不画围巾，牛奶洒出银河'));
  assert.ok(job.peek.includes('只露杯子和爪子')&&!job.peek.includes('银河'));
  await assert.rejects(readFile(path('04','reference.png')),{code:'ENOENT'});
  await assert.rejects(idea(path('empty'),'   '),/一句话/);
  for(const [i,kind,features] of [
    [1,'pet','头顶橘子，红围巾'],[2,'pet','戴围巾的狗在追雪花'],[3,'pair','我们举着蛋糕'],
    [4,'art','像素风插画'],[5,'new-subject','一张会笑的车票']
  ]){
    const r=await prepare(sample,path('case'+i),kind,features);
    assert.equal(r.mode,'free');
    assert.equal(r.title,'自由创作');
    assert.ok(!/扑鱼灯|奶油小狗|像素存档|大吉一整袋/.test(r.master));
    for(const a of [r.master,r.peek])assert.ok(a.includes(features));
    assert.ok((await readFile(path('case'+i,'reference.png'))).length>0);
  }
  assert.equal((await prepare(sample,path('named'),'object','白色杯子','即影即有')).title.slice(0,2),'02');
  assert.equal((await prepare(sample,path('by-id'),'person','戴眼镜','18')).mode,'catalog');
  await assert.rejects(prepare(sample,path('04'),'pet','橘子'),{code:'EEXIST'});
  await assert.rejects(prepare(sample,path('bad'),'pet','橘子',49),/构图/);
  await assert.rejects(normalized(await mock(80,80,'#00000000')),/全透明/);
  const master=await mock(300,500),peek=await mock(250,99);
  await assert.rejects(finish(path('04'),peek,path('bad')),/比例/);
  await assert.rejects(finish(path('04'),sample,path('bad')),/透明 PNG/);
  for(const [w,h,lo,hi,cy] of [[903,1614,33,67,53.4],[301,506,30,71,50],[966,1577,15,65,43]]){
    const [a,b]=subjectGuides(w,h,1047,1738,[lo,hi,cy]);
    const rows=Math.round(h*hi/100)-Math.round(h*lo/100);
    const mapped=Math.round(1738*b[1]/100)-Math.round(1738*a[1]/100);
    assert.ok(Math.abs(mapped-rows*1047/w)<=.50001);
  }
  assert.throws(()=>subjectGuides(400,600,1047,1738,[66,33,51]),/越界/);
  assert.throws(()=>subjectGuides(300,900,1047,1738,[8,92,52]),/超出/);
  await assert.rejects(finish(path('04'),master,path('clash'),peek,{subjectBand:[31,69,50],guides:[[47,50]]}),/穿过等比主体/);
  const proof=await finish(path('04'),master,path('preview'),null,{},true);
  assert.ok(proof.report.cover&&proof.report.pendant&&!proof.report.bubble&&!proof.report.optional);
  await assert.rejects(readFile(path('preview','hongbao.zip')),{code:'ENOENT'});
  const result=await finish(path('04'),master,path('custom'),peek);
  assert.equal(result.report.bubble.forbiddenPixels,0);
  assert.deepEqual(JSON.parse(await readFile(path('custom','plan.json'))).subjectBand,[31,69,50]);
  const custom=unzipSync(await readFile(path('custom','hongbao.zip')));
  assert.ok(custom['preview.html']&&!custom['reference.png']&&!custom['request.json']);
  await verify(custom,3);
  const jpeg=await sharp(sample).flatten().jpeg().withExif({IFD0:{Artist:'SampleArtist'}}).toBuffer();
  assert.equal((await sharp((await normalized(jpeg)).data).metadata()).exif,undefined);
  const all=await photo(jpeg,path('four'));
  assert.deepEqual(Object.keys(all),['lion','apple','camera','cake']);
  await verify(unzipSync(await readFile(path('four','hongbao.zip'))),12);
  await photo(master,path('one'),'camera');
  await verify(unzipSync(await readFile(path('one','hongbao.zip'))),3);
  await buildStudio(path('page.html'));
  assert.ok((await readFile(path('page.html'))).equals(await readFile(new URL('../assets/photo.html',import.meta.url))));
  console.log('OK • language, explicit catalog, proof, identity, metadata, custom and photo ZIPs, standalone studio');
}finally{await rm(root,{recursive:true,force:true})}
