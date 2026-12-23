'use strict';
function draw(el,hover){
 const s=el.dataset.symbol,tf=el.dataset.tf,a=series(s,tf),ctx=el.getContext('2d'),w=el.clientWidth,h=el.clientHeight;
 if(!w||!h)return;
 const scale=Math.min(devicePixelRatio||1,2),cs=getComputedStyle(document.documentElement),color=n=>cs.getPropertyValue('--'+n).trim();
 el.width=Math.round(w*scale);el.height=Math.round(h*scale);ctx.scale(scale,scale);
 const lines=state.periods.map(n=>({v:ma(a,n,state.family),n,col:colors[maPeriods.indexOf(n)]})),count=Math.min(state.bars,Math.round((w-52)/2.5),a.length),start=a.length-count,data=a.slice(start),values=lines.flatMap(l=>l.v.slice(start));
 let hi=Math.max(...data.map(x=>x.h),...values),lo=Math.min(...data.map(x=>x.l),...values);
 const span=hi-lo||1;hi+=span*.075;lo-=span*.075;
 const left=10,right=w-(hi>=10000?65:54),top=10,bottom=h-27,pH=(bottom-top)*(state.volume?.81:1),dx=(right-left)/count,X=i=>left+dx*(i+.5),Y=v=>top+pH*(hi-v)/(hi-lo);
 const line=(x,y,j,k,c,width=1)=>{ctx.beginPath();ctx.strokeStyle=c;ctx.lineWidth=width;ctx.moveTo(x,y);ctx.lineTo(j,k);ctx.stroke()};
 const label=(t,x,y,c,align='left')=>{ctx.fillStyle=c;ctx.textAlign=align;ctx.fillText(t,x,y)};
 ctx.font='12px system-ui, sans-serif';ctx.textBaseline='middle';
 for(let i=0;i<5;i++){let p=hi-(hi-lo)*i/4,y=Y(p);line(left,y,right,y,color('grid'));label(p.toFixed(hi>=1000?0:2),w-6,y,color('mute'),'right')}
 const steps=w>470?5:3;
 for(let j=0;j<=steps;j++){let i=Math.floor((count-1)*j/steps),x=X(i);line(x,top,x,bottom,color('grid'));let d=data[i].d;label(tf==='W'||state.bars>=130?d.slice(5,7)+'.'+d.slice(2,4):d.slice(8)+'.'+d.slice(5,7),x,h-12,color('mute'),j===0?'left':j===steps?'right':'center')}
 const vol=Math.max(...data.map(x=>x.v));
 data.forEach((v,i)=>{const c=color(v.c>=v.o?'up':'down'),bw=Math.max(1.3,dx*.65),x=X(i);line(x,Y(v.h),x,Y(v.l),c);ctx.fillStyle=c;ctx.fillRect(x-bw/2,Math.min(Y(v.c),Y(v.o)),bw,Math.max(1.5,Math.abs(Y(v.c)-Y(v.o))));if(state.volume){ctx.globalAlpha=.38;const vh=(bottom-top)*.15*v.v/vol;ctx.fillRect(x-bw/2,bottom-vh,bw,vh);ctx.globalAlpha=1}});
 for(const l of lines){ctx.beginPath();ctx.strokeStyle=l.col;ctx.lineWidth=1.5;ctx.globalAlpha=.89;l.v.slice(start).forEach((v,i)=>{if(!i)ctx.moveTo(X(i),Y(v));else ctx.lineTo(X(i),Y(v))});ctx.stroke();ctx.globalAlpha=1}
 const price=data.at(-1).c,py=Y(price),pcol=color(price>=data.at(-1).o?'up':'down');ctx.setLineDash([3,3]);line(left,py,right,py,pcol);ctx.setLineDash([]);ctx.fillStyle=pcol;ctx.beginPath();ctx.roundRect(right,py-10,w-right-2,20,3);ctx.fill();ctx.font='bold 11px system-ui';label(price.toFixed(hi>=10000?0:2),w-6,py,'#081219','right');
 if(hover!=null){let i=Math.max(0,Math.min(count-1,Math.floor((hover-left)/dx))),v=data[i];ctx.setLineDash([4,3]);line(X(i),top,X(i),bottom,color('mute'));line(left,Y(v.c),right,Y(v.c),color('mute'));let b=el.nextElementSibling;b.hidden=false;b.innerHTML='<b>'+v.d+'</b> · O '+fmt(v.o)+' &nbsp; H '+fmt(v.h)+'<br>L '+fmt(v.l)+' &nbsp; C '+fmt(v.c)+' · V '+fmt(v.v/1e6,1)+' млн';}
}
const ro=new ResizeObserver(items=>items.forEach(it=>draw(it.target)));
function bindCharts(){ro.disconnect();document.querySelectorAll('canvas').forEach(el=>{ro.observe(el);el.onpointermove=e=>draw(el,e.clientX-el.getBoundingClientRect().left);el.onclick=el.onpointermove;el.onpointerleave=()=>{el.nextElementSibling.hidden=true;draw(el)}})}

