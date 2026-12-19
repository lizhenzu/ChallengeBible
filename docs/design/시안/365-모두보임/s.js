const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
let p=await b.newPage({viewport:{width:390,height:700},deviceScaleFactor:2});await p.goto('file://'+process.cwd()+'/home4.html');await p.waitForTimeout(400);await p.screenshot({path:'home4.png',fullPage:true});
p=await b.newPage({viewport:{width:1100,height:800},deviceScaleFactor:2});await p.goto('file://'+process.cwd()+'/check.html');await p.waitForTimeout(400);await p.screenshot({path:'확인할곳_365모두보임.png',fullPage:true});await b.close();})();
