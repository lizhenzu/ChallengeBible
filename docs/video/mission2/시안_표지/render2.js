const {chromium}=require('playwright');const {execSync}=require('child_process');const fs=require('fs');
(async()=>{const b=await chromium.launch();
for(const v of ["A","B"]){const p=await b.newPage({viewport:{width:960,height:540}});await p.goto('file://'+process.cwd()+'/anim2.html?v='+v);await p.waitForTimeout(300);
 const d=`/tmp/cg${v}`;fs.rmSync(d,{recursive:true,force:true});fs.mkdirSync(d);const N=4.5*30;
 for(let i=0;i<N;i++){await p.evaluate(([t,V])=>{master.seek(t,false);document.getElementById('ov').textContent='시안'+V+' · 0:0'+Math.floor(t)},[i/30,v]);await p.screenshot({path:`${d}/${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:80});}
 execSync(`ffmpeg -y -loglevel error -framerate 30 -i ${d}/%04d.jpg -c:v libx264 -pix_fmt yuv420p -crf 26 영상/표지새안${v}.mp4`);await p.close();}
await b.close()})()
