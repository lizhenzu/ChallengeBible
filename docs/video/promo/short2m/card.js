// 끝 초대 화면. 사용: node card.js <출력 폴더> <프레임 수>  (투명 배경 960x540, 30fps)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [out, n] = [process.argv[2], +process.argv[3]], P = path.resolve(__dirname, '..');
const url = f => 'data:' + (f.endsWith('png') ? 'image/png' : 'font/woff2') + ';base64,' + fs.readFileSync(path.join(P, f)).toString('base64');
const html = `<style>@font-face{font-family:P;src:url(${url('assets/fonts_libs/PretendardVariable.woff2')})}
body{margin:0;width:1920px;height:1080px;font-family:P;color:#fff;position:relative;overflow:hidden;background:transparent}
.f{position:absolute;width:230px;height:230px;border-radius:50%;border:7px solid #ffd257;overflow:hidden;top:205px}.f img{width:100%;height:100%;object-fit:cover}
.t{position:absolute;left:0;width:1920px;text-align:center;font-weight:800;white-space:nowrap}
#ln{position:absolute;top:319px;left:960px;height:6px;width:0;border-radius:3px;background:linear-gradient(90deg,transparent,#ff4fa3,#fff,#3ee0a0,transparent)}</style>
<div id="ln"></div><div class="f" id="a"><img src="${url('final/assets/아빠.png')}"></div><div class="f" id="b"><img src="${url('final/assets/유년부.png')}"></div>
<div class="t" id="t1" style="top:505px;font-size:78px">오늘 저녁, 자녀와</div>
<div class="t" id="t2" style="top:625px;font-size:150px"><span style="color:#ff4fa3">말씀 한 절</span>만</div>
<div class="t" id="t3" style="top:840px;font-size:78px">함께 읽어 보세요</div>
<script>
const c=x=>Math.max(0,Math.min(1,x)), e=x=>1-Math.pow(1-c(x),3), back=x=>{x=c(x);const s=1.7;return 1+(s+1)*Math.pow(x-1,3)+s*Math.pow(x-1,2)};
window.seek=t=>{
  const k=e(t/.9); a.style.left=(100+ (520-100)*k)+'px'; b.style.left=(1590-(1590-1170)*k)+'px'; a.style.opacity=b.style.opacity=e(t/.4);
  const w=420*e((t-.9)/.5); ln.style.width=w+'px'; ln.style.left=(960-w/2)+'px';
  for(const [el,s] of [[t1,.55],[t3,2.95]]){const p=e((t-s)/.45); el.style.opacity=p; el.style.transform='translateY('+(40*(1-p))+'px)';}
  const q=back((t-1.95)/.5); t2.style.opacity=c((t-1.95)/.2); t2.style.transform='scale('+(.6+.4*q)*(1+.02*c((t-2.5)/2.5))+')';
};
</script>`;
(async () => {
  const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: .5 });
  await pg.setContent(html); await pg.evaluate(() => Promise.all([document.fonts.load('800 78px P'), ...[...document.images].map(i => i.decode())]));
  fs.mkdirSync(out, { recursive: true });
  for (let i = 0; i < n; i++) { await pg.evaluate(t => seek(t), i / 30); await pg.screenshot({ path: `${out}/${String(i).padStart(4, '0')}.png`, omitBackground: true }); }
  await br.close();
})();
