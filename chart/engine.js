// チャート分析エンジン：価格の配列から指標を計算し、チャートに描く「解説ステップ」を作る
(function(root){
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
const sma=(a,n)=>a.map((_,i)=>i<n-1?null:avg(a.slice(i-n+1,i+1)));
function ema(a,n){const r=Array(a.length).fill(null);let s=a.findIndex(x=>x!=null);if(s<0||a.length<s+n)return r;
  let p=avg(a.slice(s,s+n));r[s+n-1]=p;for(let i=s+n;i<a.length;i++)r[i]=p=p+(a[i]-p)*2/(n+1);return r}
function rsi(c,n=14){const r=Array(c.length).fill(null);if(c.length<=n)return r;let g=0,l=0;
  for(let i=1;i<=n;i++){const d=c[i]-c[i-1];d>0?g+=d:l-=d}g/=n;l/=n;const f=()=>g+l===0?50:100*g/(g+l);r[n]=f();
  for(let i=n+1;i<c.length;i++){const d=c[i]-c[i-1];g=(g*(n-1)+Math.max(d,0))/n;l=(l*(n-1)+Math.max(-d,0))/n;r[i]=f()}return r}
const NUM=x=>{const s=String(x).replace(/[,，円¥$\s]/g,''),n=parseFloat(s),k={K:1e3,M:1e6,B:1e9}[s.slice(-1).toUpperCase()]||1;return isFinite(n)?n*k:NaN};
const p2=x=>String(x).padStart(2,'0');
const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
const DRE=/(\d{4})\s*[\/\-年.]\s*(\d{1,2})\s*[\/\-月.]\s*(\d{1,2})\s*日?|(?<!\d)(\d{2})\/(\d{1,2})\/(\d{1,2})(?!\d)|(?<![\d.,])(20\d{2})(\d{2})(\d{2})(?![\d.,]*\d)|(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? (\d{1,2}), (\d{4})|(?<![\d\/])(\d{1,2})\/(\d{1,2})\/(20\d{2}|19\d{2})(?!\d)/gi;
function mkd(m){let y,mo,d;if(m[1])[y,mo,d]=[m[1],m[2],m[3]];else if(m[4])[y,mo,d]=[2000+ +m[4],m[5],m[6]];else if(m[7])[y,mo,d]=[m[7],m[8],m[9]];else if(m[13])[y,mo,d]=[m[15],m[13],m[14]];else [y,mo,d]=[m[12],MON[m[10].toLowerCase()],m[11]];
  return +mo>=1&&+mo<=12&&+d>=1&&+d<=31?`${y}-${p2(+mo)}-${p2(+d)}`:null}
const toDate=s=>{DRE.lastIndex=0;const m=DRE.exec(String(s));return m?mkd(m):null};
const KEY=h=>{h=String(h).replace(/[\s*＊"]/g,'').toLowerCase();
  if(/^(日付|日時|date|年月日)/.test(h))return'd';if(/^(始値|open|o$)/.test(h))return'o';if(/^(高値|high|h$)/.test(h))return'h';if(/^(安値|low|l$)/.test(h))return'l';
  if(/^(終値|close|price|c$)/.test(h))return'c';if(/^(出来高|売買高|volume|vol|vo?$)/.test(h))return'v';return null};
function csv(line,q){const r=[];let s='',on=false;for(const ch of line){if(ch==='"')on=!on;else if(ch===q&&!on){r.push(s);s=''}else s+=ch}r.push(s);return r.map(x=>x.trim())}
function parse(text){
  text=String(text).replace(/^\uFEFF/,'').replace(/[０-９．，／－]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0));
  let rows=[],name='',code='';
  const add=(d,o,h,l,c,v)=>rows.push({d,o:NUM(o),h:NUM(h),l:NUM(l),c:NUM(c),v:isFinite(NUM(v))?NUM(v):0});
  const t=text.trim();
  if(t[0]==='{'||t[0]==='['){try{const j=JSON.parse(t),r=j.chart?.result?.[0];
    if(r){const q=r.indicators.quote[0],z=r.meta.gmtoffset||0;name=r.meta.longName||'';code=r.meta.symbol||'';
      r.timestamp.forEach((s,i)=>add(new Date((s+z)*1e3).toISOString().slice(0,10),q.open[i],q.high[i],q.low[i],q.close[i],q.volume[i]))}
    else{const f=x=>Array.isArray(x)?x:Object.values(x).find(Array.isArray),a=f(j)||[];
      for(const x of a){const m={};for(const k in x){const y=KEY(k);if(y&&m[y]==null)m[y]=x[k]}const d=toDate(m.d);if(d)add(d,m.o,m.h,m.l,m.c,m.v)}}
  }catch(e){}}
  if(!rows.length){const L=text.split(/\r?\n/).filter(x=>x.trim());
    for(const q of['\t',',']){const hi=L.findIndex(x=>{const k=csv(x,q).map(KEY);return k.includes('o')&&k.includes('l')&&k.includes('c')});if(hi<0)continue;
      const m={};csv(L[hi],q).forEach((h,i)=>{const k=KEY(h);if(k&&m[k]==null)m[k]=i});
      for(const x of L.slice(hi+1)){const a=csv(x,q),d=toDate(a[m.d??0]);if(d&&a.length>m.c)add(d,a[m.o],a[m.h],a[m.l],a[m.c],a[m.v])}
      if(rows.length)break;rows=[]}}
  if(!rows.length){DRE.lastIndex=0;const M=[];let m;while(m=DRE.exec(text)){const d=mkd(m);if(d)M.push([m.index,m.index+m[0].length,d])}
    const names=M.length?[...text.slice(0,M[0][0]).matchAll(/日付|日時|調整後終値|始値|高値|安値|終値|前日比\s*[％%]?|出来高|売買高|売買代金|Adj Close|Date|Open|High|Low|Close|Volume/gi)].map(x=>/^(調整|adj)/i.test(x[0])?'x':KEY(x[0])||'x'):[];
    const a=names.lastIndexOf('d'),hd=a>=0?names.slice(a+1):[],ok='ohlc'.split('').every(k=>hd.includes(k));
    M.forEach((x,i)=>{const seg=text.slice(x[1],M[i+1]?.[0]).replace(/\d{1,2}:\d{2}(:\d{2})?/g,' '),n=(seg.match(/[-+]?\d[\d,]*\.?\d*/g)||[]);if(n.length<4)return;
      const g=k=>n[hd.indexOf(k)];ok?add(x[2],g('o'),g('h'),g('l'),g('c'),hd.includes('v')?g('v'):0):add(x[2],n[0],n[1],n[2],n[3],n.length>4?Math.max(...n.slice(4).map(NUM)):0)})}
  const all=rows.length,by=new Map();let bad=0;
  for(const r of rows){const e=1e-6*r.h;if(r.l>0&&r.h+e>=Math.max(r.o,r.c)&&r.l-e<=Math.min(r.o,r.c))by.set(r.d,r);else bad++}
  const out=[...by.values()].sort((a,b)=>a.d<b.d?-1:1);
  return{rows:out,bad,dup:all-bad-out.length,name,code}}
const weekly=rows=>{const m=new Map();for(const r of rows){const t=new Date(r.d+'T00:00:00Z');t.setUTCDate(t.getUTCDate()-(t.getUTCDay()+6)%7);const k=t.toISOString().slice(0,10),w=m.get(k);
  if(!w)m.set(k,{...r,d:k});else{w.h=Math.max(w.h,r.h);w.l=Math.min(w.l,r.l);w.c=r.c;w.v+=r.v}}return[...m.values()]};
const isWeekly=rows=>{if(rows.length<4)return false;const g=rows.slice(1).map((r,i)=>(new Date(r.d)-new Date(rows[i].d))/864e5).sort((a,b)=>a-b);return g[g.length>>1]>=5};
let CUR=0;const axis=x=>CUR?x.toLocaleString('en-US',{minimumFractionDigits:x<1000?2:0,maximumFractionDigits:x<1000?2:0}):fmt(x);
const fmt=x=>x==null?'―':CUR?(x<0?'-$':'$')+Math.abs(x).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):x.toLocaleString('ja-JP',{maximumFractionDigits:x<1000?1:x<5000&&x%1?1:0});
const pc=(x,s=true)=>(s&&x>0?'+':'')+x.toFixed(1)+'%';
const big=v=>v>=1e8?(v/1e8).toFixed(1)+'億':v>=1e4?Math.round(v/1e4).toLocaleString()+'万':v.toLocaleString();
const md=d=>{const a=d.split('-');return`${+a[1]}/${+a[2]}`};
const ymd=d=>{const a=d.split('-');return`${a[0]}年${+a[1]}月${+a[2]}日`};
function calc(rows,w){const g=k=>rows.map(r=>r[k]),c=g('c'),P=w?[5,13,26]:[5,25,75];
  const ma=P.map(n=>sma(c,n)),m20=sma(c,20),sd=c.map((_,i)=>i<19?null:Math.sqrt(avg(c.slice(i-19,i+1).map(x=>(x-m20[i])**2))));
  const e1=ema(c,12),e2=ema(c,26),macd=c.map((_,i)=>e2[i]==null?null:e1[i]-e2[i]);
  const up=k=>m20.map((m,i)=>m==null?null:m+k*sd[i]);
  return{d:g('d'),o:g('o'),h:g('h'),l:g('l'),c,v:g('v'),n:c.length,w,u:w?'週':'日',P,ma,bb:[up(2),up(-2)],m20,sd,rsi:rsi(c),macd,sig:ema(macd,9),v20:sma(g('v'),20)}}
function pivots(S,k){const H=[],L=[];for(let i=k;i<S.n-k;i++){const a=S.h.slice(i-k,i+k+1),b=S.l.slice(i-k,i+k+1);
  if(S.h[i]===Math.max(...a)&&a.indexOf(S.h[i])===k)H.push({i,p:S.h[i]});if(S.l[i]===Math.min(...b)&&b.indexOf(S.l[i])===k)L.push({i,p:S.l[i]})}return{H,L}}
function zones(pv,tol){const a=[...pv.H,...pv.L].sort((x,y)=>x.p-y.p),z=[];let g=[];
  for(const x of a){if(g.length&&x.p>g[0].p*(1+tol)){z.push(g);g=[]}g.push(x)}if(g.length)z.push(g);
  return z.filter(g=>g.length>1).map(g=>({p0:g[0].p,p1:g[g.length-1].p,m:avg(g.map(x=>x.p)),t:[...g].sort((a,b)=>a.i-b.i)}))}
function cross(a,b){let r=null;for(let i=1;i<a.length;i++)if(a[i]!=null&&b[i]!=null&&a[i-1]!=null&&b[i-1]!=null){const x=a[i-1]-b[i-1],y=a[i]-b[i];if(x<=0&&y>0)r={i,up:true};else if(x>=0&&y<0)r={i,up:false}}return r}
// 1本のローソク足を言葉にする
function candle(S,i){const o=S.o[i],h=S.h[i],l=S.l[i],c=S.c[i],R=h-l||1e-9,B=Math.abs(c-o),U=h-Math.max(o,c),D=Math.min(o,c)-l;
  const j=Math.max(0,i-20),ab=i>j?avg(S.o.slice(j,i).map((x,k)=>Math.abs(S.c[j+k]-x))):B,yo=c>o;let t,m;
  if(h===l){t='一本線（4値同値）';m='始値・高値・安値・終値が同じ値段です。値幅制限いっぱいまで動いて張り付いたときや、商いがごく少ないときに出ます。'}
  else if(B<=R*.1){t='十字線';m='始値と終値がほぼ同じで、買いと売りの力が釣り合った形です。上昇や下落が続いたあとに出ると、流れが変わる前触れとして注目されます。'}
  else if(D>=B*2&&U<=B){t='下ヒゲの長い'+(yo?'陽線':'陰線');m='一度大きく売られたあと、安い値段で買いが入って戻した形です。安値圏で出ると下げ止まりのサインとされます。'}
  else if(U>=B*2&&D<=B){t='上ヒゲの長い'+(yo?'陽線':'陰線');m='一度は高く買われたものの、売りに押されて戻された形です。高値圏で出ると上値の重さを示すとされます。'}
  else if(B>=ab*1.5&&B>=R*.6){t=yo?'大陽線':'大陰線';m=yo?'始値から大きく上げて終えた形です。買いの勢いが終日続いたことを示します。':'始値から大きく下げて終えた形です。売りの勢いが終日続いたことを示します。'}
  else{t=yo?'陽線':'陰線';m=yo?'始値より高く終わった足です。その'+S.u+'は買いが優勢でした。':'始値より安く終わった足です。その'+S.u+'は売りが優勢でした。'}
  return{t,m,chg:i?(c/S.c[i-1]-1)*100:null,vr:i>=20&&S.v20[i-1]?S.v[i]/S.v20[i-1]:null}}
function pattern(S){const n=S.n;for(let i=n-1;i>Math.max(2,n-16);i--){const o=S.o,c=S.c,y=k=>c[k]>o[k],B=k=>Math.abs(c[k]-o[k]);
  if(y(i)&&!y(i-1)&&B(i-1)>0&&o[i]<=c[i-1]&&c[i]>=o[i-1])return{i,j:i-1,up:1,t:'陽の包み足',m:'前の陰線の実体を、次の陽線がすっぽり包んだ形です。売りの分を1本で買い戻したことになり、下落のあとに出ると反転のサインとされます。'};
  if(!y(i)&&y(i-1)&&B(i)>0&&o[i]>=c[i-1]&&c[i]<=o[i-1])return{i,j:i-1,up:-1,t:'陰の包み足',m:'前の陽線の実体を、次の陰線がすっぽり包んだ形です。買いの分を1本で打ち消したことになり、上昇のあとに出ると天井のサインとされます。'};
  const three=s=>[0,1,2].every(k=>s*(c[i-k]-o[i-k])>0&&(k===2||(s*(c[i-k]-c[i-k-1])>0&&s*(o[i-k]-o[i-k-1])>0&&s*(o[i-k]-c[i-k-1])<=0)));
  if(three(1))return{i,j:i-2,up:1,t:'赤三兵',m:'陽線が3本続き、終値が1本ごとに切り上がった形です。買いが続いていることを示し、安値圏やもみ合いのあとに出ると上昇の始まりとされます。'};
  if(three(-1))return{i,j:i-2,up:-1,t:'黒三兵（三羽烏）',m:'陰線が3本続き、終値が1本ごとに切り下がった形です。売りが続いていることを示し、高値圏で出ると下落の始まりとされます。'}}
  const i=n-1,k=candle(S,i);return{i,j:i,up:0,t:k.t,m:k.m}}
function lessons(S){const n=S.n,e=n-1,c=S.c[e],u=S.u,A=[],ago=i=>i===e?'直近の足':`${e-i}本前`,back=k=>Math.max(0,n-k);
  const add=x=>A.push(x);if(n<2)return A;
  const hi=Math.max(...S.h),lo=Math.min(...S.l),ih=S.h.indexOf(hi),il=S.l.indexOf(lo),pos=hi>lo?(c-lo)/(hi-lo)*100:50,ch=(c/S.c[0]-1)*100;
  add({id:'pos',chip:'全体の位置',v:`${pos.toFixed(0)}%の高さ`,title:`いまは安値から${pos.toFixed(0)}%の高さ`,sub:`安値 ${fmt(lo)} ／ 高値 ${fmt(hi)}`,view:[0,e],at:[e,c],
    draw:[{t:'h',p:hi,label:`期間高値 ${fmt(hi)}`},{t:'h',p:lo,label:`期間安値 ${fmt(lo)}`,below:1},{t:'dot',i:ih,p:hi},{t:'dot',i:il,p:lo},{t:'dot',i:e,p:c}],
    look:`上下の点線が、表示中のデータの最高値（${ymd(S.d[ih])}）と最安値（${ymd(S.d[il])}）です。`,
    read:`終値${fmt(c)}は、この値幅の下から${pos.toFixed(0)}%の位置です。期間の最初の終値からは${pc(ch)}動いています。`,
    what:'最初に全体の高い所と安い所を押さえると、いまの値段が割高圏か割安圏かではなく「どの高さにいるか」が分かります。',note:'高さは過去の値幅との比較です。企業価値に対して割安かどうかは、PERなど別の資料で確認します。'});
  const [a,b,d]=S.ma.map(x=>x[e]),[pa,pb,pd]=S.P.map(x=>`${x}${u}線`);
  if(b!=null){const s=S.ma[1][e-5]!=null?b-S.ma[1][e-5]:0,po=d!=null&&a>b&&b>d,no=d!=null&&a<b&&b<d,dir=s>0?'上向き':s<0?'下向き':'横ばい';
    const T=po&&s>0?'上昇の並び（パーフェクトオーダー）':no&&s<0?'下落の並び（逆パーフェクトオーダー）':`方向は混在、${pb}は${dir}`;
    add({id:'ma',chip:'移動平均線',v:`${pb} ${dir}`,title:T,sub:`終値は${pb}の${c>=b?'上':'下'}`,view:[back(S.w?52:90),e],at:[e,b],ma:1,draw:[{t:'dot',i:e,p:b}],
      look:`3本の線の上からの順番と、${pb}の傾きを見ます。`,
      read:`${pa}${fmt(a)}、${pb}${fmt(b)}${d!=null?`、${pd}${fmt(d)}`:''}です。${pb}は5本前と比べて${dir}で、終値はその${c>=b?'上':'下'}にあります。`+(po?'短い線ほど上にあり、短・中・長期のどの平均で見ても上昇基調の形です。':no?'短い線ほど下にあり、短・中・長期のどの平均で見ても下落基調の形です。':'線の順番がそろっておらず、はっきりした方向は出ていません。'),
      what:`移動平均線は、直近${S.P[1]}本の終値の平均を結んだ線です。その期間に買った人の平均的な値段に近く、線が上向きで株価が上にあれば上昇基調と見ます。`,note:'平均なので、株価の動きより遅れて向きが変わります。'});
    const k=(c/b-1)*100,ds=S.c.map((x,i)=>S.ma[1][i]==null?null:(x/S.ma[1][i]-1)*100).filter(x=>x!=null);
    add({id:'dev',chip:'かい離率',v:pc(k),title:`${pb}から${pc(k)}離れている`,sub:`期間中の範囲 ${pc(Math.min(...ds))}〜${pc(Math.max(...ds))}`,view:[back(S.w?40:60),e],at:[e,(c+b)/2],ma:1,draw:[{t:'gap',i:e,p0:b,p1:c}],
      look:`右端の株価と${pb}の間の距離です。`,read:`終値${fmt(c)}と${pb}${fmt(b)}の差は${pc(k)}です。表示中のデータでは${pc(Math.min(...ds))}から${pc(Math.max(...ds))}の範囲で動いてきました。`,
      what:'かい離率は、株価が平均線からどれだけ離れたかの割合です。離れすぎると平均に引き戻されやすいとされ、過熱や売られすぎの目安に使います。',note:'何%で行きすぎかは銘柄ごとに違うため、その銘柄自身の過去の範囲と比べます。'})}
  const cr=cross(S.ma[1],S.ma[2]);
  if(cr){const p=S.ma[1][cr.i],r=(c/S.c[cr.i]-1)*100;add({id:'cross',chip:cr.up?'ゴールデンクロス':'デッドクロス',v:md(S.d[cr.i]),title:cr.up?'ゴールデンクロス':'デッドクロス',sub:`${S.d[cr.i].replace(/-/g,'/')}　${pb}と${pd}が交差`,view:[Math.max(0,cr.i-35),e],at:[cr.i,p],ma:1,draw:[{t:'ring',i:cr.i,p}],
    look:`${pb}が${pd}を${cr.up?'下から上':'上から下'}に抜けた、丸印の場所です。`,read:`${ymd(S.d[cr.i])}（${ago(cr.i)}）に交差しました。その${u}の終値${fmt(S.c[cr.i])}から、いまは${pc(r)}です。`,
    what:cr.up?'短い期間の平均が長い期間の平均を上回った点です。最近買った人の値段が以前より高くなり、流れが上に変わったサインとされます。':'短い期間の平均が長い期間の平均を下回った点です。流れが下に変わったサインとされます。',note:'もみ合いの中では交差が何度も起き、サインが外れやすくなります（だまし）。'})}
  const K=S.w?3:5,pv=pivots(S,K),H=pv.H.slice(-2),L=pv.L.slice(-2);
  if(H.length>1&&L.length>1){const hu=H[1].p>H[0].p,lu=L[1].p>L[0].p,T=hu&&lu?'高値も安値も切り上げ':!hu&&!lu?'高値も安値も切り下げ':hu?'値幅が広がる動き':'値幅が縮む動き（三角もち合い）',i0=Math.min(H[0].i,L[0].i);
    add({id:'dow',chip:'高値と安値',v:hu&&lu?'切り上げ':!hu&&!lu?'切り下げ':'方向混在',title:T,sub:`高値 ${fmt(H[0].p)}→${fmt(H[1].p)} ／ 安値 ${fmt(L[0].p)}→${fmt(L[1].p)}`,view:[Math.max(0,i0-8),e],at:[H[1].i,H[1].p],
      draw:[{t:'seg',a:H[0],b:H[1],ext:e},{t:'seg',a:L[0],b:L[1],ext:e},...H.map((x,k)=>({t:'dot',i:x.i,p:x.p,label:`高値${k+1}`})),...L.map((x,k)=>({t:'dot',i:x.i,p:x.p,label:`安値${k+1}`,below:1}))],
      look:'直近2つの山（高値）どうし、谷（安値）どうしを結んだ線の向きです。右の点線はその線をまっすぐ延ばしたものです。',
      read:`山は${fmt(H[0].p)}から${fmt(H[1].p)}へ${hu?'切り上がり':'切り下がり'}、谷は${fmt(L[0].p)}から${fmt(L[1].p)}へ${lu?'切り上がり':'切り下がり'}ました。${hu&&lu?'ダウ理論では上昇トレンドの形です。':!hu&&!lu?'ダウ理論では下降トレンドの形です。':'上昇とも下降とも決まっていない形です。'}`,
      what:'ダウ理論では、高値と安値がともに切り上がる間は上昇トレンド、ともに切り下がる間は下降トレンドと考えます。',note:`山と谷は「前後${K}本の中で最も高い（安い）足」で判定しています。そのため直近${K}本は、まだ判定に入りません。`})}
  const Z=zones(pv,S.w?.02:.015),R=Z.filter(z=>z.p0>c).sort((x,y)=>x.p0-y.p0),U=Z.filter(z=>z.p1<c).sort((x,y)=>y.p1-x.p1),IN=Z.find(z=>z.p0<=c&&z.p1>=c);
  const one=(a,p,k)=>{const i=a.lastIndexOf(p);return{p0:p,p1:p,t:[{i,p}],k}},b0=back(20),h20=Math.max(...S.h.slice(b0)),l20=Math.min(...S.l.slice(b0));
  if(h20>c*1.003)R.push(one(S.h,h20,'直近20本の最高値'));if(hi>c*1.003&&hi!==h20)R.push(one(S.h,hi,'期間の最高値'));if(l20<c*.997)U.push(one(S.l,l20,'直近20本の最安値'));if(lo<c*.997&&lo!==l20)U.push(one(S.l,lo,'期間の最安値'));
  R.sort((x,y)=>x.p0-y.p0);U.sort((x,y)=>y.p1-x.p1);const res=R[0],sup=U[0],rg=z=>z.p0===z.p1?fmt(z.p0):`${fmt(z.p0)}〜${fmt(z.p1)}`,ds=z=>z.t.map(x=>md(S.d[x.i])).join('、');
  const zl=(z,r)=>{const k=z.t.length,q=((r?z.p0:z.p1)/c-1)*100;add({id:r?'res':'sup',chip:r?'上値の壁':'下値の支え',v:rg(z),title:`${r?'上値抵抗線':'下値支持線'} ${rg(z)}`,sub:k>1?`${k}回、反転した価格帯`:z.k,view:[Math.max(0,Math.min(...z.t.map(x=>x.i))-5),e],at:[z.t[k-1].i,z.t[k-1].p],
    draw:[{t:'band',p0:z.p0,p1:z.p1,i0:z.t[0].i},...z.t.map(x=>({t:'dot',i:x.i,p:x.p}))],look:`色を付けた横の帯です。丸印（${ds(z)}）で値動きが折り返しています。`,
    read:`いまの終値${fmt(c)}から${pc(q)}の位置にあります。${r?'ここを終値で上に抜けると、上値の重さが取れたと見ます。':'ここを終値で下に割ると、支えが崩れたと見ます。'}`,
    what:r?'以前その値段で買って損をした人の「やれやれ売り」や利益確定の売りが出やすく、上昇が止まりやすい価格帯です。':'「この値段なら買いたい」という注文が集まりやすく、下落が止まりやすい価格帯です。',
    note:`山と谷が${S.w?2:1.5}%以内に2つ以上集まった帯、直近20本の高値・安値、期間の高値・安値のうち、いまの株価に最も近いものを表示しています。抜けたあとは、抵抗線が支持線に、支持線が抵抗線に役割が入れ替わることがあります。`})};
  if(res)zl(res,true);if(sup)zl(sup,false);
  let G=null;for(let i=e;i>Math.max(0,n-(S.w?52:120));i--){const up=S.l[i]>S.h[i-1],dn=S.h[i]<S.l[i-1];if(!up&&!dn)continue;const a0=up?S.h[i-1]:S.h[i],b0=up?S.l[i]:S.l[i-1],w=(b0/a0-1)*100;
    let f=false;for(let j=i+1;j<n;j++)if(up?S.l[j]<=a0:S.h[j]>=b0){f=j;break}if(!G||(!f&&G.f)||(!!f===!!G.f&&w>G.w))G={i,up,a:a0,b:b0,w,f}}
  if(G)add({id:'gap',chip:'窓',v:`${md(S.d[G.i])} ${G.f?'埋めた':'未埋め'}`,title:`${G.up?'上':'下'}に窓が開いた（${G.f?'埋まり済み':'まだ埋めていない'}）`,sub:`${S.d[G.i].replace(/-/g,'/')}　${fmt(G.a)}〜${fmt(G.b)}`,view:[Math.max(0,G.i-20),Math.min(e,Math.max(G.i+30,G.f||e))],at:[G.i,G.b],
    draw:[{t:'band',p0:G.a,p1:G.b,i0:G.i-1,i1:G.f||e}],look:'前の足の高値・安値と、次の足の間にできたすき間です。',
    read:`${ymd(S.d[G.i])}に${G.w.toFixed(1)}%分のすき間ができました。${G.f?`その後${ymd(S.d[G.f])}に、この価格帯まで戻って窓を埋めています。`:'その後この価格帯をすべて戻る動きはなく、窓は残っています。'}`,
    what:'窓は、取引時間外のニュースなどで売買が一方に傾き、値段が飛んだ跡です。「窓埋め」といって、あとでその価格帯まで戻る動きがよく意識されます。',note:'なぜ窓が開いたかはチャートだけでは分かりません。その日の決算やニュースを確認してください。'});
  if(S.v20[e]!=null&&S.v.some(x=>x>0)){let q=null;for(let i=Math.max(20,n-(S.w?52:120));i<n;i++){const r=S.v20[i-1]?S.v[i]/S.v20[i-1]:0;if(!q||r>q.r)q={i,r}}
    const k=candle(S,q.i),now=S.v20[e-1]?S.v[e]/S.v20[e-1]:null;add({id:'vol',chip:'出来高',v:`最大 ${q.r.toFixed(1)}倍`,title:`出来高が普段の${q.r.toFixed(1)}倍`,sub:`${S.d[q.i].replace(/-/g,'/')}　${k.t} ${pc(k.chg)}`,view:[Math.max(0,q.i-30),Math.min(e,q.i+45)],at:[q.i,S.h[q.i]],draw:[{t:'col',i:q.i}],
      look:'下段の棒グラフが出来高です。色を付けた足が、直近で最も商いが膨らんだ所です。',read:`${ymd(S.d[q.i])}は${big(S.v[q.i])}株で、それまで20本の平均の${q.r.toFixed(1)}倍でした。株価は${pc(k.chg)}動いています。${now!=null?`直近の足は平均の${now.toFixed(1)}倍です。`:''}`,
      what:'出来高は売買が成立した株数です。多くの人が参加した値動きほど信頼度が高いとされ、「出来高は株価に先行する」という言葉もあります。',note:'急増した理由（決算、指数の入れ替え、大口の売買など）は、チャートからは特定できません。'})}
  const q=pattern(S);add({id:'pat',chip:'ローソク足',v:`${md(S.d[q.i])} ${q.t}`,title:q.t,sub:`${S.d[q.i].replace(/-/g,'/')}（${ago(q.i)}）`,view:[back(28),e],at:[q.i,S.h[q.i]],draw:[{t:'box',i0:q.j,i1:q.i,p0:Math.min(...S.l.slice(q.j,q.i+1)),p1:Math.max(...S.h.slice(q.j,q.i+1))}],
    look:'枠で囲んだ足の形です。太い部分（実体）が始値と終値の差、細い線（ヒゲ）が高値と安値です。',read:`始値${fmt(S.o[q.i])}、高値${fmt(S.h[q.i])}、安値${fmt(S.l[q.i])}、終値${fmt(S.c[q.i])}でした。`,what:q.m,note:'1〜3本の形だけで判断せず、どの高さで出たか、次の足がどう動いたかと合わせて見ます。'});
  if(S.sd[e]!=null){const s=S.sd[e]?(c-S.m20[e])/S.sd[e]:0,W=S.m20.map((m,i)=>m==null?null:4*S.sd[i]/m*100),f=W.filter(x=>x!=null),rk=f.filter(x=>x<W[e]).length/f.length*100;
    add({id:'bb',chip:'ボリンジャー',v:`${s>0?'+':''}${s.toFixed(1)}σ`,title:`平均から${s>0?'+':''}${s.toFixed(1)}σの位置`,sub:rk<20?'帯が狭い＝値動きが小さい時期':rk>80?'帯が広い＝値動きが大きい時期':'帯の幅はふだん並み',view:[back(S.w?40:70),e],at:[e,c],bb:1,draw:[{t:'dot',i:e,p:c}],
      look:'株価を上下から挟む帯です。上の線が+2σ、下の線が−2σ、中央が20本の平均です。',read:`+2σは${fmt(S.bb[0][e])}、−2σは${fmt(S.bb[1][e])}で、終値は${s>0?'+':''}${s.toFixed(1)}σです。帯の幅は、表示中のデータの中で狭い方から${rk.toFixed(0)}%の位置です。`,
      what:'σ（シグマ）は値動きのばらつきの大きさです。帯が狭まる「スクイーズ」は力をためている状態、広がる「エクスパンション」は動き出した状態と見ます。',note:'統計で言う「約95%が±2σに収まる」は正規分布の場合です。株価はそこまできれいに従わず、帯に沿って動き続けることもあります。'})}
  const r=S.rsi[e];if(r!=null)add({id:'rsi',chip:'RSI',v:r.toFixed(0),title:`RSI ${r.toFixed(0)}　${r>=70?'買われすぎの水準':r<=30?'売られすぎの水準':'中立の水準'}`,sub:'70以上で過熱、30以下で売られすぎの目安',view:[back(S.w?40:90),e],panel:'rsi',at:[e,r],draw:[],
    look:'下段の線グラフです。70と30の点線を超えているかを見ます。',read:`直近は${r.toFixed(1)}です。${r>=70?'上昇の勢いが強く、短期的に買いが行きすぎている目安に入っています。':r<=30?'下落の勢いが強く、短期的に売りが行きすぎている目安に入っています。':r>=50?'50を上回り、上げの力がやや勝っています。':'50を下回り、下げの力がやや勝っています。'}`,
    what:'RSIは、直近14本の値動きのうち上げ幅が占める割合です。0から100で表し、相場の過熱感を測ります。',note:'強いトレンドの間は、70以上や30以下に長くとどまることがあります。'});
  const m=S.macd[e],g=S.sig[e];if(g!=null){const x=cross(S.macd,S.sig),up=m>g;add({id:'macd',chip:'MACD',v:up?'シグナルの上':'シグナルの下',title:`MACDはシグナルの${up?'上':'下'}`,sub:x?`${S.d[x.i].replace(/-/g,'/')}に${x.up?'上抜け':'下抜け'}`:'交差なし',view:[back(S.w?40:90),e],panel:'macd',at:x?[x.i,S.macd[x.i]]:[e,m],draw:[],
    look:'下段の2本の線の上下と、交差した場所です。棒は2本の差を表します。',read:`MACDは${m.toFixed(CUR?2:1)}、シグナルは${g.toFixed(CUR?2:1)}です。${x?`最後の交差は${ymd(S.d[x.i])}で、${x.up?'買い':'売り'}のサインとされる向きでした。`:''}0の線より${m>0?'上':'下'}にあり、中期の流れは${m>0?'上':'下'}向きです。`,
    what:'MACDは、短期（12本）と中期（26本）の平均の差です。単純な移動平均より早く向きの変化が出るとされ、9本平均の「シグナル」との交差を見ます。',note:'値動きの小さいもみ合いでは、交差が増えてサインが外れやすくなります。'})}
  if(res&&sup){const r2=R.find(z=>z.p0>res.p1)?.p0||(hi>res.p1?hi:null),s2=U.find(z=>z.p1<sup.p0)?.p1||(lo<sup.p0?lo:null);
    add({id:'next',chip:'今後の分かれ目',v:`${fmt(sup.p0)} ／ ${fmt(res.p1)}`,title:`分かれ目は${fmt(res.p1)}と${fmt(sup.p0)}`,sub:'上抜け・もみ合い・下抜けの3通り',view:[back(S.w?30:50),e],fut:1,at:[e,c],draw:[{t:'h',p:res.p1,label:`上抜けの目安 ${fmt(res.p1)}`},{t:'h',p:sup.p0,label:`下抜けの目安 ${fmt(sup.p0)}`,below:1},{t:'fork',i:e,p:c,up:r2||res.p1*1.02,mid:(res.p0+sup.p1)/2,dn:s2||sup.p0*.98}],
      look:'右側の3本の矢印です。上下の点線を終値で抜けるかどうかで、次に意識される場所が変わります。',
      read:`上抜け：${fmt(res.p1)}を超えると、${r2?`次は${fmt(r2)}が意識されます。`:'表示中のデータに上の節目はありません。'}\nもみ合い：${fmt(sup.p0)}〜${fmt(res.p1)}の間が続けば、方向待ちです。\n下抜け：${fmt(sup.p0)}を割ると、${s2?`次は${fmt(s2)}が意識されます。`:'表示中のデータに下の節目はありません。'}`,
      what:'売買の判断を「上がるか下がるか」の予想ではなく、「どこを抜けたら見方を変えるか」で整理する方法です。',note:'矢印は株価の予想でも、到達時期や確率を示すものでもありません。過去に値動きが折り返した節目を並べたものです。'})}
  return A}
root.CE={axis,setCur:x=>{CUR=x?1:0},getCur:()=>CUR,parse,weekly,isWeekly,calc,candle,lessons,fmt,pc,big,md,ymd,toDate};
})(typeof window==='undefined'?globalThis:window);
