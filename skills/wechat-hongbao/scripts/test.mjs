// node scripts/test.mjs
import {strict as assert} from 'node:assert';
import {mkdtemp,rm,writeFile,readFile,copyFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import sharp from 'sharp';
import {inspect,run} from './pack.mjs';

const dir=await mkdtemp(join(tmpdir(),'hongbao-'));
try{
  const make=(w,h,channels=4,background='#cc4400')=>sharp({create:{width:w,height:h,channels,background}}).png().toBuffer();
  const raw={width:480,height:384,channels:4};
  const mask=Buffer.alloc(480*384*4);
  const asPng=()=>sharp(mask,{raw}).png().toBuffer();
  await assert.rejects(inspect(await make(480,384,3),'bubble'),/透明通道/);
  await assert.rejects(inspect(await make(480,384),'bubble'),/完全透明/);
  await assert.rejects(inspect(await asPng(),'bubble'),/可见图案/);
  for(const y of [95,312])mask[4*480*y+3]=255;
  assert.equal((await inspect(await asPng(),'bubble')).forbiddenPixels,0);
  for(const y of [96,311]){
    mask[4*480*y+3]=1;
    await assert.rejects(inspect(await asPng(),'bubble'),/1 个非透明像素/);
    mask[4*480*y+3]=0;
  }
  await assert.rejects(inspect(await asPng(),'pendant'),/画布/);
  await assert.rejects(inspect(await asPng(),'bubble',1),/超出/);
  const config=join(dir,'plan.json'),out=join(dir,'v1');
  await writeFile(join(dir,'art.png'),await make(800,1300,3));
  await writeFile(join(dir,'top.png'),await asPng());
  await writeFile(config,JSON.stringify({cover:'art.png',bubble:[{image:'top.png',trim:false,box:[0,0,480,384]}]}));
  const r=await run(['build',config,out]);assert.equal(r.bubble.forbiddenPixels,0);assert.ok(!r.pendant);
  await assert.rejects(run(['build',config,out]),/非空/);
  await assert.rejects(inspect(await readFile(join(out,'preview.html')),'cover'));
  const obj=await sharp(await make(300,500,4,'#d62219')).extend({top:8,bottom:8,left:8,right:8,background:'#00000000'}).png().toBuffer();
  await writeFile(join(dir,'master.png'),obj);
  const plan={master:'master.png',guides:[[20,18],[32,38],[65,66]],waistStart:1160,
    bubble:[{image:'top.png',trim:false,box:[0,0,480,384]}]};
  const build=async (change,path='v2')=>{
    await writeFile(config,JSON.stringify({...plan,...change}));
    return run(['build',config,join(dir,path)]);
  };
  await assert.rejects(build({guides:[[21,21],[20,32]]}),/递增/);
  await assert.rejects(build({guides:[[10,18],[20,16]]}),/递增/);
  await assert.rejects(build({guides:[[10,60]]}),/缩放过大/);
  await assert.rejects(build({guides:[[18,'a']]}),/百分比/);
  await assert.rejects(build({waistStart:1000}),/waistStart/);
  await assert.rejects(build({cover:'art.png'}),/不能再提供/);
  const hybrid=await build({});
  assert.equal(hybrid.optional,undefined);
  assert.equal(hybrid.bubble.forbiddenPixels,0);
  assert.equal(hybrid.pendant.waistBoxPixels,0);
  // Default Full-Permission PSD check: pack.mjs build must automatically emit a valid Adobe PSD v1 file!
  const psdBuf=await readFile(join(dir,'v2','proof','分层源文件.psd'));
  assert.equal(psdBuf.subarray(0,4).toString('ascii'),'8BPS');
  assert.equal(psdBuf.readUInt16BE(4),1);
  assert.equal(psdBuf.readUInt32BE(14),1746);
  assert.equal(psdBuf.readUInt32BE(18),1053);
  const mini=await build({bubble:undefined},'v3');
  assert.equal(mini.optional.width,720);
  assert.equal(mini.bubble.forbiddenPixels,0);
  const old=join(dir,'legacy');
  await mkdir(old);
  for(const [name,legacy] of [['封面图.jpg','cover.jpg'],['封面挂件.png','pendant.png'],['气泡挂件.png','bubble.png']]){
    await copyFile(join(dir,'v2/upload',name),join(old,legacy));
  }
  assert.deepEqual(await run(['verify',old]),hybrid);
  const red=await sharp(join(dir,'v2/upload/封面图.jpg')).extract({left:450,top:1230,width:1,height:1}).raw().toBuffer();
  [244,86,68].forEach((c,i)=>assert.ok(Math.abs(red[i]-c)<5));
  const src=join(dir,'frames');await mkdir(src);
  await assert.rejects(run(['frames',src,join(dir,'out.zip'),'pendant']),/24/);
  for(let i=1;i<=24;i++)await copyFile(join(dir,'top.png'),join(src,String(i+1).padStart(5,'0')+'.png'));
  await assert.rejects(run(['frames',src,join(dir,'out.zip'),'pendant']),/连续命名/);
  console.log('静态检查、分段构图、腰封、独立气泡、Alpha 边界、错误输入、输出保护和帧序号测试通过');
} finally {await rm(dir,{recursive:true,force:true})}
