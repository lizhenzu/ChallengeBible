const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const i of [0,1,2,3]){const c=await b.newContext({viewport:{width:390,height:700},deviceScaleFactor:2});const p=await c.newPage();
await p.goto('file://'+process.cwd()+'/pc'+i+'.html');await p.evaluate(()=>document.fonts.ready);
const bx=await (await p.$('.mh-grid')).boundingBox();
await p.screenshot({path:'k'+i+'.png',clip:{x:0,y:bx.y-60,width:390,height:bx.height+80}});await c.close()}await b.close()})();
