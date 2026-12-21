const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const k of ['A','B']){const c=await b.newContext({viewport:{width:760,height:560},deviceScaleFactor:1.5});const p=await c.newPage();
await p.goto('file://'+process.cwd()+'/rf'+k+'.html');await p.evaluate(()=>document.fonts.ready);
await p.screenshot({path:`f${k}.png`});await c.close()}await b.close()})();
