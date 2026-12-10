const {chromium}=require('playwright');const {execSync}=require('child_process');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:960,height:540}});
await p.goto('file://'+process.cwd()+'/anim3.html');await p.waitForTimeout(300);
const d='/tmp/ch';fs.rmSync(d,{recursive:true,force:true});fs.mkdirSync(d);const N=5.5*30;
for(let i=0;i<N;i++){await p.evaluate(t=>{master.seek(t,false);document.getElementById('ov').textContent='표지 · 0:0'+Math.floor(t)},i/30);
 await p.screenshot({path:`${d}/${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:80});}
execSync(`ffmpeg -y -loglevel error -framerate 30 -i ${d}/%04d.jpg -c:v libx264 -pix_fmt yuv420p -crf 24 영상/표지신안.mp4`);await b.close()})()
