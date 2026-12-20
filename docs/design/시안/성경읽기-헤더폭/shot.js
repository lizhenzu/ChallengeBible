const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [n,w] of [['pc',760],['ph',390]])for(const i of [0,1]){const c=await b.newContext({viewport:{width:w,height:520},deviceScaleFactor:n=='pc'?1.5:2});const p=await c.newPage();
await p.goto('file://'+process.cwd()+'/r'+i+'.html');await p.evaluate(()=>document.fonts.ready);
await p.screenshot({path:`${n}${i}.png`});await c.close()}await b.close()})();
