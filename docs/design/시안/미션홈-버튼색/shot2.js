const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [f,o] of [['p0','n0'],['pb2','n1'],['pb3','n2']]){const c=await b.newContext({viewport:{width:390,height:700},deviceScaleFactor:2});const p=await c.newPage();
await p.goto('file://'+process.cwd()+'/'+f+'.html');await p.evaluate(()=>document.fonts.ready);
const el=await p.$('.mh-promo');const bx=await el.boundingBox();
await p.screenshot({path:o+'.png',clip:{x:0,y:0,width:390,height:bx.y+bx.height+14}});await c.close()}await b.close()})();
