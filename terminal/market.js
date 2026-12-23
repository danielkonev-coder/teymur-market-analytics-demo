'use strict';
const names={SPY:'SPDR S&P 500',QQQ:'Invesco QQQ',SMH:'VanEck Semiconductor',XLG:'S&P 500 Top 50',VIX:'Индекс волатильности',IXIC:'Nasdaq Composite',NDQ:'Nasdaq 100',XLK:'Технологии',MAGS:'Magnificent Seven',SPX:'S&P 500',DJI:'Dow Jones',SOX:'Филадельфия · чипы',RUT:'Russell 2000',DXY:'Индекс доллара',VXN:'Волатильность Nasdaq',XLC:'Коммуникации',XLY:'Циклический спрос',XLP:'Базовый спрос',XLE:'Энергетика',XLF:'Финансы',XLV:'Здравоохранение',XLI:'Промышленность',XLB:'Материалы',XLRE:'Недвижимость',XLU:'Коммунальные услуги',AAPL:'Apple',NVDA:'NVIDIA',MSFT:'Microsoft',AMZN:'Amazon',GOOG:'Alphabet',AVGO:'Broadcom',WMT:'Walmart',TSLA:'Tesla',MSTR:'Strategy',ES:'E-mini S&P 500',NQ:'E-mini Nasdaq 100',RTY:'E-mini Russell',CL:'WTI',GC:'Золото',ZB:'US T-Bond',ZN:'10Y T-Note',UB:'Ultra T-Bond',BTCUSDT:'Bitcoin / Tether',GLD:'Золото',IBIT:'Bitcoin Trust',RSP:'S&P 500 Equal Weight',IWM:'Russell 2000 ETF',DIA:'Dow Jones ETF',S5FD:'S&P 500 > MA5',S5TW:'S&P 500 > MA20',S5FI:'S&P 500 > MA50',S5OH:'S&P 500 > MA100',NDFD:'Nasdaq > MA5',NDTW:'Nasdaq > MA20',NDFI:'Nasdaq > MA50',NDOH:'Nasdaq > MA100'};
const split=s=>s.split(' '),defaults=['SPY QQQ SMH XLG VIX IXIC XLK MAGS','NDQ IXIC QQQ TQQQ MAGS XLK VXN SQQQ','S5FD S5TW S5FI S5OH NDFD NDTW NDFI NDOH','BTCUSDT MSTR COIN HUT RIOT CLSK MARA CRCL'].map(split);
const sectors=split('XLK XLC XLY XLP XLE XLF XLV XLI XLB XLRE XLU'),futures=split('ES NQ RTY CL GC ZB ZN UB');
const groups={'Индексы':split('SPX IXIC DJI SOX RUT DXY VIX NDQ VXN'),'ETF':split('SPY QQQ DIA IWM SMH SOXX SOXL GLD RSP XLK XLG MAGS IBIT TQQQ SQQQ'),'Акции':split('AAPL NVDA TSLA GOOG AMZN WMT MSFT AVGO MSTR COIN HUT RIOT CLSK MARA CRCL'),'Секторы':sectors,'Ширина':defaults[2],'Фьючерсы':futures,'Крипто':['BTCUSDT']};
const universe=[...new Set(Object.values(groups).flat())],maPeriods=[10,20,50,100,200],colors=['#ccf563','#6ecaff','#f8ae55','#b49aff','#f977aa'],base={SPY:637.82,QQQ:543.91,SMH:282.43,XLG:51.74,VIX:17.41,IXIC:21375.12,XLK:142.05,MAGS:67.2,NDQ:22081,SPX:6392.38,DJI:44654.18,SOX:5631.7,RUT:2267.45,DXY:98.52,VXN:23.1,BTCUSDT:93623.3,ES:6403.25,NQ:22145,RTY:2266.3,GC:3375,CL:77.12,ZN:112.25,ZB:124,UB:134,AAPL:242.8,NVDA:154.21,MSFT:491.24,TSLA:342.79};
function random(s){let k=[...s].reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0)|0,17);return ()=>{k=Math.imul(k,1664525)+1013904223|0;return (k>>>0)/4294967296}}
const dates=[];for(let t=Date.UTC(2005,0,1);t<=Date.UTC(2026,11,11);t+=86400000){let d=new Date(t);if(d.getUTCDay()%6)dates.push(d.toISOString().slice(0,10))}
const cache=new Map();
function series(s,tf='D'){
 const key=s+tf;if(cache.has(key))return cache.get(key);
 const a=[];
 if(tf==='D'){
 let rng=random(s),breadth=defaults[2].includes(s),b=base[s]||Math.round(30+rng()*28000)/100+25,p=100;
 for(let i=0;i<dates.length;i++){
 const o=p*(1+(rng()-.5)*.006),c=o*(1+(rng()-.49)*.028+.0014*Math.sin(i/14)),h=Math.max(o,c)*(1+rng()*.007),l=Math.min(o,c)*(1-rng()*.007);
 a.push({d:dates[i],o,c,h,l,v:Math.floor(4e6+rng()*23e6)});p=c}
 if(s==='SPY'){let y=a.at(-2),x=a.at(-1);x.c=y.c*1.0082;x.h=Math.max(x.h,x.c*1.003)}
 const scale=b/a.at(-1).c;
 for(const x of a)for(const k of ['o','c','l','h'])x[k]=breadth?50+44*Math.tanh(Math.log(x[k]*scale/b)*6+(b%11-5)/8):x[k]*scale;
 }else{
 for(const x of series(s,'D')){let y=a.at(-1);if(!y||new Date(x.d).getUTCDay()===1)a.push({...x});else{y.h=Math.max(y.h,x.h);y.l=Math.min(y.l,x.l);y.c=x.c;y.d=x.d;y.v+=x.v}}
 }
 cache.set(key,a);return a;
}
function ma(a,n=20,f='EMA'){
 const key=f+n;if(a[key])return a[key];let sum=0,p=0,coef=2/(n+1),v=[];
 for(let i=0;i<a.length;i++){sum+=a[i].c;if(i>=n)sum-=a[i-n].c;if(i<n-1)v.push(null);else{p=(f==='SMA'||i===n-1)?sum/n:p+(a[i].c-p)*coef;v.push(p)}}
 return a[key]=v;
}
function atr(a){
 if(a.atr)return a.atr;let avg=0;return a.atr=a.map((x,i)=>{const prev=a[i-1]?.c??x.o,t=Math.max(x.h-x.l,Math.abs(x.h-prev),Math.abs(x.l-prev));avg=i<14?(avg*i+t)/(i+1):(avg*13+t)/14;return i>=13?avg:null})
}
function stats(s,tf='D',n=20,f='EMA',yrs=3){
 let a=series(s,tf),key='r'+n+f+yrs;if(a[key])return a[key];
 const m=ma(a,n,f),tr=atr(a),from=String(2026-yrs)+'-12-11',touch=i=>a[i].l<=m[i]&&m[i]<=a[i].h;
 let yes=0,no=0,open=0,last=null,events=[];
 for(let i=a.length-1;i>n&&a[i].d>=from;i--){
 if(!touch(i)||touch(i-1))continue;
 const stop=m[i]-tr[i];let win=false,status='В работе';
 for(let j=1;j<=10&&i+j<a.length;j++){
 const bar=a[i+j];if(bar.l<=stop){status='Минус';break}
 if(bar.c>m[i+j])win=true;if(j===10)status=win?'Плюс':'Минус'
 }
 if(status==='Плюс')yes++;else if(status==='Минус')no++;else open++;
 last??=a[i].d;events.push({i,d:a[i].d,status,stop,level:m[i]})
 }
 const rate=yes+no?yes*100/(yes+no):null;
 return a[key]={yes,no,open,rate,last,events,dist:(a.at(-1).c/m.at(-1)-1)*100,hit:touch(a.length-1),value:m.at(-1)};
}
function quote(s,tf='D'){let a=series(s,tf),x=a.at(-1),y=a.at(-2);return {...x,change:(x.c/y.c-1)*100,delta:x.c-y.c}}
function seasonal(s,el){const hits={};let p=null;for(const x of series(s)){const key=x.d.slice(0,7);if(!hits[key])hits[key]=[p,x.c];else hits[key][1]=x.c;p=x.c}
 return Array.from({length:20},(_,i)=>2006+i).filter(y=>!el||y%4===0).map(y=>({y,months:Array.from({length:12},(_,i)=>{const [p,q]=hits[y+'-'+String(i+1).padStart(2,'0')];return (q/p-1)*100})}))}

