const {chromium}=require('playwright'); const fs=require('fs');
const A=2.0, B=3.3;   // 전환 구간(초, 클립 기준). 앞뒤는 v4 실제 화면
const html=`<style>@font-face{font-family:P;src:url(PretendardVariable.woff2);font-weight:100 900}
body{margin:0;width:960px;height:540px;overflow:hidden;font-family:P;color:#fff}
div,img{position:absolute;box-sizing:border-box;white-space:nowrap}
.t{left:0;width:960px;top:62px;text-align:center;font-weight:800;font-size:55px;letter-spacing:-1px}
.box{left:35px;top:161px;width:891px;height:323px;border-radius:26px;border:3px solid}
.av{width:189px;height:189px;border-radius:50%;border:5px solid;object-fit:cover;background:#fbfaf7;top:206px}
.lab{left:383px;top:249px;width:195px;height:105px;border-radius:22px;font-weight:800;font-size:38px;text-align:center;line-height:105px}
.line{top:299px;height:4px}
.pill{top:418px;width:170px;height:42px;border-radius:21px;background:#c43377;font-weight:700;font-size:23px;line-height:42px;text-align:center}
</style><body>
<div id=fam></div><div id=fr></div></body>`;
const PINK='#e5438b', BLUE='#387aee', GOLD='#ffd45c';
(async()=>{
 const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:960,height:540}});
 fs.writeFileSync('s.html','<!doctype html><meta charset=utf-8>'+html); await pg.goto('file://'+process.cwd()+'/s.html');
 await pg.evaluate(()=>document.fonts.load('800 40px P'));
 // 바탕: 실제 화면에서 머리글과 교회 이름은 그대로 두고 가운데만 덮는다
 const bgd=fs.readFileSync('f0000.png').toString('base64');
 const n=fs.readdirSync('.').filter(f=>/^f\d+\.png$/.test(f)).length;
 for(const k of [1,2,3]){
  fs.mkdirSync('o'+k,{recursive:true});
  for(let i=0;i<n;i++){
   const t=i/30, out=`o${k}/f${String(i).padStart(4,'0')}.png`;
   const p=Math.max(0,Math.min(1,(t-A)/(B-A)));
   await pg.evaluate(([k,p,bgd,PINK,BLUE,GOLD])=>{
    const e=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2, c=(a,b)=>Math.max(0,Math.min(1,(p-a)/(b-a)));
    const mix=(a,b,m)=>{const h=s=>[1,3,5].map(j=>parseInt(s.slice(j,j+2),16));const A=h(a),B=h(b);return 'rgb('+A.map((v,j)=>Math.round(v+(B[j]-v)*m)).join(',')+')'};
    const title=(fr,o)=>`<div class=t style="opacity:${o}">${fr?`다음은 <span style="color:${BLUE}">친구팀</span>`:`한 <span style="color:${PINK}">가족팀</span>이 돼요`}</div>`;
    const box=(col,m,dx,o)=>`<div class=box style="left:${35+dx}px;opacity:${o};border-color:${col};background:linear-gradient(${mix('#2a1532','#14284a',m)},${mix('#160d1f','#0c1529',m)})"></div>`;
    const av=(img,cx,col,dx,o)=>`<img class=av src="${img}" style="left:${cx-94+dx}px;border-color:${col};opacity:${o}">`;
    const line=(x,col,dashed,o,dx)=>`<div class=line style="left:${x+dx}px;width:70px;opacity:${o};border-top:4px ${dashed?'dashed':'solid'} ${col}"></div>`;
    const lab=(txt,col,dx,o)=>`<div class=lab style="left:${383+dx}px;background:${col};opacity:${o}">${txt}</div>`;
    const pill=(txt,x,dx,o)=>`<div class=pill style="left:${x+dx}px;opacity:${o}">${txt}</div>`;
    const fam=(dx,o,to)=>title(0,to)+box(PINK,0,dx,o)+line(314,PINK,0,o,dx)+line(577,PINK,0,o,dx)+lab('가족팀',PINK,dx,o)+av('엄마.png',219,PINK,dx,o)+av('유년부.png',742,PINK,dx,o)+pill('장년부 엄마',134,dx,o)+pill('유년부 아이',657,dx,o);
    const frd=(dx,o,to)=>title(1,to)+box(BLUE,1,dx,o)+line(314,BLUE,1,o,dx)+line(577,BLUE,1,o,dx)+lab('친구팀',BLUE,dx,o)+av('나.png',219,GOLD,dx,o)+av('유년부.png',742,BLUE,dx,o);
    let h;
    if(k===1){ const m=e(c(.15,.85)), col=mix(PINK,BLUE,m), out=e(c(0,.5)), inn=e(c(.25,.9));
     h=title(0,1-c(.1,.55))+title(1,c(.45,.9))+box(col,m,0,1)+line(314,col,m>.5,1,0)+line(577,col,m>.5,1,0)
      +lab('',col,0,1)+`<div class=lab style="opacity:${1-c(.25,.6)}">가족팀</div><div class=lab style="opacity:${c(.4,.75)}">친구팀</div>`
      +av('엄마.png',219,col,-85*out,1-out)+pill('장년부 엄마',134,-85*out,1-out)+av('나.png',219,GOLD,-85*(1-inn),inn)
      +av('유년부.png',742,col,0,1)+pill('유년부 아이',657,0,1-c(0,.35));
    } else if(k===2){ const m=e(c(.05,.95)); h=fam(-960*m,1,1-c(0,.3))+frd(960*(1-m),1,c(.7,1));
    } else { const m=e(p); h=fam(0,m<1?1:0,0)+frd(0,m,0)+title(0,1-c(0,.45))+title(1,c(.55,1)); }
    document.body.style.background='radial-gradient(ellipse at 50% 38%, #0a0d12 0%, #05080c 60%, #020406 100%)';
    let head=document.getElementById('hd');
    if(!head){head=document.createElement('div');head.id='hd';document.body.appendChild(head);
     head.innerHTML=[[0,0,300,55],[780,505,180,35]].map(([x,y,w,h])=>`<div style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;mix-blend-mode:lighten;background:url(data:image/png;base64,${bgd}) -${x}px -${y}px"></div>`).join('');}
    document.getElementById('fam').innerHTML=h;
   },[k,p,bgd,PINK,BLUE,GOLD]);
   await pg.evaluate(()=>Promise.all([...document.images].map(i=>i.decode().catch(()=>{}))));
   await pg.screenshot({path:out});
  }
 }
 await br.close();
})();
