// 연결 화면("그래서 프로그램을 만들었다"). 사용: node bridge.js <출력 폴더> <프레임 수>  (투명 배경 960x540, 30fps)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [out, n] = [process.argv[2], +process.argv[3]], P = path.resolve(__dirname, '..');
const font = 'data:font/woff2;base64,' + fs.readFileSync(path.join(P, 'assets/fonts_libs/PretendardVariable.woff2')).toString('base64');
const html = `<style>@font-face{font-family:P;src:url(${font})}
body{margin:0;width:1920px;height:1080px;font-family:P;color:#fff;position:relative;overflow:hidden;background:transparent}
.t{position:absolute;left:0;width:1920px;text-align:center;font-weight:700;white-space:nowrap;color:#aab1bd;font-size:66px}
#m{top:455px;font-size:170px;font-weight:900;color:#fff}i{font-style:normal}
#ln{position:absolute;top:700px;left:960px;height:6px;width:0;border-radius:3px;background:linear-gradient(90deg,transparent,#22b455,#3b7ff0,#ff4fa3,transparent)}</style>
<div class="t" id="t1" style="top:325px">그래서, 함께 갈 수 있도록 돕는</div>
<div class="t" id="m">도전<i style="color:#22b455">!</i><i style="color:#3b7ff0">!</i><i style="color:#ff4fa3">!</i>성경말씀</div>
<div id="ln"></div><div class="t" id="t3" style="top:755px">새로운 프로그램을 만들었습니다</div>
<script>
const c=x=>Math.max(0,Math.min(1,x)), e=x=>1-Math.pow(1-c(x),3), back=x=>{x=c(x);const s=1.7;return 1+(s+1)*Math.pow(x-1,3)+s*Math.pow(x-1,2)};
window.seek=t=>{
  for(const [el,s] of [[t1,-.45],[t3,2.35]]){const p=e((t-s)/.45); el.style.opacity=p; el.style.transform='translateY('+(40*(1-p))+'px)';}
  const q=back((t-1.5)/.6); m.style.opacity=c((t-1.5)/.25); m.style.transform='scale('+(.6+.4*q)*(1+.025*c((t-2.1)/2.9))+')';
  const w=1100*e((t-1.9)/.6); ln.style.width=w+'px'; ln.style.left=(960-w/2)+'px';
};
</script>`;
(async () => {
  const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: .5 });
  await pg.setContent(html); await pg.evaluate(() => Promise.all([700, 900].map(w => document.fonts.load(w + ' 78px P'))));
  fs.mkdirSync(out, { recursive: true });
  for (let i = 0; i < n; i++) { await pg.evaluate(t => seek(t), i / 30); await pg.screenshot({ path: `${out}/${String(i).padStart(4, '0')}.png`, omitBackground: true }); }
  await br.close();
})();
