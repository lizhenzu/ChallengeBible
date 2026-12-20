const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const i of [0,1,2,3]){const c=await b.newContext({viewport:{width:390,height:700},deviceScaleFactor:2});const p=await c.newPage();
await p.goto('file://'+process.cwd()+'/p'+i+'.html');await p.evaluate(()=>document.fonts.ready);
await p.screenshot({path:`s${i}.png`,fullPage:true});await c.close()}await b.close()})();
