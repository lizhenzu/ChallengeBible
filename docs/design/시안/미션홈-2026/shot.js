const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const k of ['A','B','C']){
 for(const [n,w,s] of [['폰',390,2],['PC',760,1.5]]){
  const c=await b.newContext({viewport:{width:w,height:800},deviceScaleFactor:s});const p=await c.newPage();
  await p.goto('file://'+process.cwd()+'/'+k+'.html');await p.evaluate(()=>document.fonts.ready);
  await p.screenshot({path:`out_${k}_${n}.png`,fullPage:true});await c.close();}}
await b.close()})();
