const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.route(/^https?:/,r=>r.abort());
await p.goto('file://'+process.cwd()+'/index.html#render');
await p.waitForFunction('window.READY',null,{timeout:20000});
console.log(await p.evaluate('JSON.stringify({T:TOTAL,S:SCENES.map(s=>[s.id,+s.start.toFixed(1),s.marks.length])})'));
await b.close()})();
