const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const WWW='wt/src/ChallengeBible.Web/wwwroot', OUT='poster';
// [파일, 출력이름, 스크롤 기준 선택자, 숨길 CSS, 글자 바꾸기]
const J=[
 ['screens2/06z-미션홈-오늘완료.html','pp_m','.mh-grid','.mh-pts{display:none!important}',null],
 ['screens2/r02-통독-읽기.html','pp_r',null,'',null],
 ['screens2/r04-필사-쓰기.html','pp_w',null,'',null],
 ['screens2/r05-365축복기도.html','pp_p',null,'',[['(샘플) ',''],['(샘플 말씀) ',''],['(샘플 기도문 · 1월 5일) ','']]],
 ['screens2/r06-가족팀.html','pp_f',null,'',null]];
(async()=>{const b=await chromium.launch();
for(const [f,o,sel,css,rep] of J){
 let html=fs.readFileSync(f,'utf8'); if(rep) for(const [a,c] of rep) html=html.split(a).join(c);
 html=html.replace('</head>','<style>'+css+'</style></head>');
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:3});
 await p.route('http://app.local/**',r=>{const u=new URL(r.request().url());if(u.pathname==='/page')return r.fulfill({contentType:'text/html; charset=utf-8',body:html});let g=path.join(WWW,decodeURIComponent(u.pathname));if(!fs.existsSync(g))g=g.replace(/\.[a-z0-9]{8,12}(\.\w+)$/,'$1');if(fs.existsSync(g))return r.fulfill({body:fs.readFileSync(g),contentType:{'.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'}[path.extname(g)]||'application/octet-stream'});r.abort();});
 await p.goto('http://app.local/page');await p.waitForTimeout(500);
 if(sel) await p.evaluate(s=>{const y=document.querySelector(s).getBoundingClientRect().y+scrollY;scrollTo(0,y-140)},sel);
 if(o==='pp_r') await p.evaluate(()=>{document.querySelectorAll('.rv-cg a').forEach(a=>{const n=+a.textContent;if(n<24)a.classList.add('done')})});
 if(o==='pp_w') await p.evaluate(()=>{document.querySelectorAll('.rv-cg a').forEach(a=>{const n=+a.textContent;if(n<3)a.classList.add('done')});const b=document.querySelector('[data-bc-bar]');if(b)b.style.width='69%';const c=document.querySelector('[data-bc-count]');if(c){c.textContent='25';c.parentElement.innerHTML='<span data-bc-count>25</span> / 36절'}const q=document.querySelector('[data-bc-pct]');if(q)q.textContent='69%'});
 await p.waitForTimeout(250);
 await p.screenshot({path:`${OUT}/shot_${o}.png`});await p.close();
 const d=await b.newPage({viewport:{width:520,height:1020},deviceScaleFactor:2});
 fs.writeFileSync(`${OUT}/dev_${o}.html`,`<meta charset=utf-8><style>*{margin:0;box-sizing:border-box}body{background:transparent;width:520px;height:1020px;position:relative}.iphone{position:absolute;left:22px;top:20px;width:476px;height:980px;border-radius:84px;background:linear-gradient(145deg,#d5d8dd,#8b9098 45%,#c3c6cc);padding:7px;box-shadow:0 22px 44px #11182740}.bz{width:100%;height:100%;border-radius:78px;background:#0b0d11;padding:11px;position:relative}.sc{width:440px;height:944px;border-radius:68px;overflow:hidden;background:#fff;position:relative}.sc img{width:440px;display:block}.island{position:absolute;left:50%;top:22px;width:122px;height:36px;margin-left:-61px;border-radius:30px;background:#000;z-index:4}.hbar{position:absolute;left:50%;bottom:10px;width:150px;height:6px;margin-left:-75px;border-radius:5px;background:#111827cc;z-index:4}</style><div class=iphone><div class=bz><div class=sc><div class=island></div><img src="shot_${o}.png"><div class=hbar></div></div></div></div>`);
 await d.goto(`file://${process.cwd()}/${OUT}/dev_${o}.html`);await d.waitForTimeout(300);await d.screenshot({path:`${OUT}/${o}.png`,omitBackground:true});await d.close();}
await b.close();})();
