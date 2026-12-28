'use strict';
const $=id=>document.getElementById(id);
let saved={};try{saved=JSON.parse(localStorage.getItem('teymur-v1'))||{}}catch{}
const state={tab:'Обзор',symbol:'SPY',pairs:defaults[0].slice(),grid:defaults.map(g=>g.slice()),view:'D/W',preset:0,family:'EMA',periods:[10,20,50],bars:65,volume:true,period:20,tf:'D',years:3,group:'ETF',election:false,light:false,watch:'В фокусе',der:'Фьючерсы',...saved,tab:'Обзор',view:'D/W'};
const nav=['Обзор','Сканер','Секторы','Сезонность','Деривативы'],presets=['S&P 500','NASDAQ','Широты','Крипто'],date='11 дек 2026';
const fmt=(x,n=2)=>Number(x).toLocaleString('ru-RU',{minimumFractionDigits:n,maximumFractionDigits:n}),percent=(x,n=2)=>(x>0?'+':'')+fmt(x,n)+'%',tone=x=>x>=0?'up':'down',pct=x=>'<span class="chg '+tone(x)+'">'+percent(x)+'</span>';
const btn=(label,action,val='',cls='',title='')=>`<button class="${cls}" data-act="${action}" data-val="${val}" ${title?'title="'+title+'" aria-label="'+title+'"':''}>${label}</button>`;
const seg=(opts,act,current,cls='')=>`<div class="segment ${cls}">${opts.map((x,i)=>btn(x,act,i,current===x||current===i?'active':'')).join('')}</div>`;
const heading=(name,sub,extra='')=>`<section class="heading row wrap"><div><h1>${name}</h1><p>${sub}</p></div>${extra}</section>`;
const table=(heads,rows,cls='')=>`<div class="scroll"><table class="${cls}"><thead><tr>${heads.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${rows.map(cols=>'<tr>'+cols.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
const note=t=>'<p class="help">'+t+'</p>';
const metric=(name,value,sub='')=>`<div class="box pad"><small>${name}</small><div class="bold">${value}</div><small>${sub}</small></div>`;
function spark(s){
 const a=series(s).slice(-32).map(x=>x.c),lo=Math.min(...a),r=Math.max(...a)-lo||1,points=a.map((c,i)=>(i*2.7).toFixed(1)+','+(28-24*(c-lo)/r).toFixed(2)).join(' ');
 return `<svg aria-hidden="true" class="${tone(quote(s).change)}" viewBox="0 0 84 32" width="72" height="32" preserveAspectRatio="none"><polygon points="0,32 ${points} 84,32" fill="currentColor" opacity=".09"/><polyline points="${points}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/></svg>`;
}
function chart(s,tf,mini=false,full=false){
 let a=series(s,tf),q=quote(s,tf);
 return `<div class="chart ${full?'full':''}"><div class="row"><h3>${tf==='D'?'Дневной · D1':'Недельный · W1'}</h3><span class="times">ATR 14 &nbsp; <b class="tf">${fmt(atr(a).at(-1))}</b></span></div><div class="legend"><span>${state.family}</span>${state.periods.map(n=>`<span><i class="dot" style="color:${colors[maPeriods.indexOf(n)]}"></i>${n}${mini?'':' · '+fmt(ma(a,n,state.family).at(-1))}</span>`).join('')||'Скрыты'}</div><canvas aria-label="Свечной график ${s} ${tf}, синтетические данные" role="img" data-symbol="${s}" data-tf="${tf}"></canvas><div class="chartTip" hidden></div></div>`;
}
function rail(){
 const opts=['В фокусе','Акции','ETF'],symbols=state.watch===opts[0]?state.pairs:groups[state.watch];
 const adv=sectors.filter(s=>quote(s).change>0).length;
 return `<aside class="rail"><section class="box"><div class="row pad"><h2>Наблюдение</h2>${btn('＋','add','','outline mini','Добавить тикер в пары')}</div><div class="watch-nav sep">${opts.map(x=>btn(x,'watch',x,x===state.watch?'active':'')).join('')}</div><div class="ticker-list">${symbols.map(s=>{let q=quote(s);return btn(`<span><b>${s}</b><span class="small">${names[s]||'США'}</span></span>${spark(s)}<span><strong>${fmt(q.c)}</strong>${pct(q.change)}</span>`,'open',s,'watch '+(s===state.symbol?'active':''))}).join('')}</div></section><section class="box pad"><div class="row"><h3>Рынок по секторам</h3>${btn('11 ETF','nav','Секторы','mini quiet')}</div><div class="bars"><i style="width:${adv/11*100}%"></i><i style="flex:1"></i></div><div class="row small"><span class="up">${adv} в плюсе</span><span class="down">${11-adv} в минусе</span></div></section></aside>`;
}
function pair(s){
 const q=quote(s),r=stats(s,'D',state.period,state.family,state.years);
 return `<article class="box" id="pair-${s}"><div class="pair-head sep"><div class="pair-header"><div class="symbol"><span class="avatar">${s.slice(0,2)}</span><div>${btn(s,'detail',s)}<small>${names[s]||'США'}</small></div></div><div class="price"><b>${fmt(q.c)}${defaults[2].includes(s)?'%':''}</b>${pct(q.change)}</div></div><div class="flex">${btn('Сканер','scan',s,'outline mini')}${btn('•••','edit',s,'quiet mini','Настроить пару '+s)}</div></div><div class="chart-set">${chart(s,'D')}${chart(s,'W')}</div><div class="footline"><div class="statline"><span>${state.family}${state.period} · D1</span><span>Respect Rate <b>${rate(r)}</b></span><span>Серий <b>${r.events.length}</b></span><span>Активных <b>${r.open}</b></span></div>${btn('Касания · '+state.years+' г.','detail',s)}</div></article>`;
}
function rate(r){return r.rate===null?'Н/Д':fmt(r.rate,1)+'%'}
function chartControls(){return `<div class="controls">${btn('Индикаторы · '+state.family,'settings','','outline')}${seg(['40','65','130','260'],'bars',[40,65,130,260].indexOf(state.bars))}<small>свечей</small>${btn('Объём','volume','',state.volume?'pressed':'quiet')}${state.view==='D/W'?btn('＋ Инструмент','add','','outline right'):btn('Восстановить','reset','','outline right')}</div>`}

function overview(){
 const dw=state.view==='D/W';
 return heading('Обзор рынка','США · '+date+' · Синтетическая сессия',seg(['D/W','4 × 2'],'view',state.view,'mode'))+chartControls()+(dw?`<div class="pills mobile" style="margin-bottom:12px">${state.pairs.map(s=>btn(s,'focus',s,s===state.symbol?'active':'')).join('')}</div><div class="workspace"><div class="stack">${state.pairs.map(pair).join('')}</div>${rail()}</div>`:`<div class="controls">${seg(presets,'preset',state.preset)}<small>Выбери тикер, чтобы заменить его.</small></div><div class="grid8">${state.grid[state.preset].map((s,i)=>{const tf=state.preset===1?'W':'D',q=quote(s,tf);return `<article class="box"><div class="row pad sep">${btn(s+' ▾','replace',i)}<div class="flex"><b>${fmt(q.c)}</b>${pct(q.change)}</div></div>${chart(s,tf,true)}<div class="footline">${btn('Порядок','order',i)}${btn('Открыть D/W','open',s)}</div></article>`}).join('')}</div>`)
}
function scanControls(){return `<div class="controls">${seg(['D1','W1'],'tf',state.tf==='D'?0:1,'mode')}${seg(['EMA','SMA'],'family',state.family)}${seg(maPeriods.map(String),'period',maPeriods.indexOf(state.period))}${seg(['1 год','3 года','5 лет'],'years',[1,3,5].indexOf(state.years))}</div>`}
function scan(){
 let lst=[...new Set([state.symbol,...(state.group==='В фокусе'?state.pairs:groups[state.group])])];
 const rows=lst.map(s=>{let r=stats(s,state.tf,state.period,state.family,state.years);return {s,r}}).sort((a,b)=>a.s===state.symbol?-1:b.s===state.symbol?1:(b.r.rate??-1)-(a.r.rate??-1));
 return heading('Сканер касаний','Закрытые свечи · '+date+' · Демо',btn('Методика','method','','outline'))+scanControls()+`<div class="controls pills">${['В фокусе',...Object.keys(groups)].map(g=>btn(g,'group',g,g===state.group?'active':'')).join('')}</div><div class="box"><div class="row pad wrap sep"><h2>${state.family}${state.period} · ${state.tf}1</h2><small>${rows.filter(x=>x.r.hit).length} из ${rows.length} касаются сейчас · ${state.symbol} закреплён</small></div>${table(['Тикер','Цена','До MA','Касание','Серии','Плюс','Минус','Активны','Respect Rate','Последняя серия'],rows.map(({s,r})=>[btn(s,'detail',s),fmt(quote(s,state.tf).c),pct(r.dist),r.hit?'<span class="cal">Да</span>':'Нет',r.events.length,'<span class="up">'+r.yes+'</span>','<span class="down">'+r.no+'</span>',r.open,`<span class="track"><i style="width:${r.rate??0}%"></i></span><b>${rate(r)}</b>`,r.last??'—']))}</div>`+note('Выбери тикер, чтобы открыть журнал по сериям. В выборке учитываются только завершённые свечи. Уведомления о внутридневном касании пока не подключены. Данные не отражают фактическую доходность.')
}
function sectorView(){
 const values=sectors.map(s=>[s,quote(s,state.tf).change]).sort((a,b)=>b[1]-a[1]);
 return heading('Секторы и ширина','11 секторных ETF · '+date+' · Демо',seg(['D1','W1'],'tf',state.tf==='D'?0:1,'mode'))+`<div class="stack"><div class="heatmap">${values.map(([s,x])=>`<button data-act="open" data-val="${s}" class="sector ${tone(x)}" style="--c:${Math.min(42,8+Math.abs(x)*13)}%"><b>${s}</b><small>${names[s]}</small><strong>${percent(x)}</strong></button>`).join('')}</div><section class="box"><div class="pad sep"><h2>Ширина рынка</h2><small>Доля бумаг выше скользящей средней · демонстрационные ряды</small></div>${table(['Инструмент','Показатель','Уровень','К пред. свече, п.п.'],defaults[2].map(s=>{const q=quote(s,state.tf);return [btn(s,'open',s),names[s],`<span class="track"><i style="width:${q.c}%"></i></span>${fmt(q.c,1)}%`,fmt(q.delta,1)]}))}</section></div>`;
}
function season(){
 const list=seasonal(state.symbol,state.election),months=split('Янв Фев Мар Апр Май Июн Июл Авг Сен Окт Ноя Дек'),avg=months.map((x,i)=>list.reduce((v,r)=>v+r.months[i],0)/list.length),positive=months.map((x,i)=>list.filter(r=>r.months[i]>0).length/list.length*100);
 const cell=v=>`<td style="background:color-mix(in srgb,var(--${tone(v)}) ${Math.min(47,4+Math.abs(v)*4)}%,var(--card));color:var(--ink)">${percent(v,1)}</td>`;
 return heading('Сезонность','2006–2025 · Синтетическая история, включая периоды до выпуска инструментов',btn(state.symbol+' ▾','choose','','outline'))+`<div class="controls">${seg(['Все 20 лет','Годы выборов США'],'election',state.election?1:0,'mode')}<small>Наблюдений на месяц: ${list.length}</small></div><section class="box scroll"><table class="season"><thead><tr><th>Год</th>${months.map(m=>'<th>'+m+'</th>').join('')}</tr></thead><tbody><tr><td>Среднее</td>${avg.map(cell).join('')}</tr><tr><td>Рост</td>${positive.map(v=>'<td>'+fmt(v,0)+'%</td>').join('')}</tr>${list.reverse().map(r=>'<tr><td>'+r.y+'</td>'+r.months.map(cell).join('')+'</tr>').join('')}</tbody></table></section>`+note('Доходность месяца рассчитана между двумя соседними закрытиями месяца. Строка «Рост» показывает долю положительных месяцев. В выборке выборов только 2008, 2012, 2016, 2020 и 2024 годы.')
}
function derivatives(){
 const isF=state.der==='Фьючерсы',s=state.symbol,p=quote(s).c,step=p>1000?50:p>100?5:1,rng=random(s+'options');
 return heading('Деривативы','Панель наблюдения · Синтетические значения',seg(['Фьючерсы','Опционы'],'der',state.der,'mode'))+(isF?`<section class="box">${table(['Контракт','Базовый актив','Цена','Изм. D1','Объём, млн','ATR14','График'],futures.map(k=>[btn(k,'open',k),names[k],fmt(quote(k).c),pct(quote(k).change),fmt(quote(k).v/1e6,1),fmt(atr(series(k)).at(-1)),spark(k)]))}</section>`+note('Условные непрерывные ряды. Экспирации и роллирование реальных контрактов не подключены.'):`<div class="row wrap controls">${btn(s+' ▾','choose','','outline')}<span>Базовая цена <b>${fmt(p)}</b></span><small>Условная экспирация · 30 дней</small></div><section class="box">${table(['CALL · OI','Объём','IV','Страйк','IV','Объём','PUT · OI'],Array.from({length:11},(_,i)=>{let k=(Math.round(p/step)+i-5)*step,iv=17+Math.abs(i-5)*1.6+rng()*2;return [fmt(1000+rng()*8000,0),fmt(rng()*3000,0),fmt(iv,1)+'%',`<b class="${i===5?'up':''}">${fmt(k)}</b>`,fmt(iv+rng()*3,1)+'%',fmt(rng()*3000,0),fmt(1000+rng()*9000,0)]}))}</section>`+note('OI — открытые позиции, IV — подразумеваемая волатильность. Это иллюстрация структуры цепочки, не данные биржи. Наличие реальных опционов на выбранный актив не проверено.'))
}

function render(){
 document.documentElement.classList.toggle('light',state.light);
 try{localStorage.setItem('teymur-v1',JSON.stringify(state))}catch{}
 $('nav').innerHTML=btn('Top-Down Dashboard','topdown')+nav.map(x=>btn(x,'nav',x,x===state.tab?'active':'')).join('');
 $('tape').innerHTML=split('SPX IXIC DJI RUT VIX DXY').map(s=>{let q=quote(s);return btn(`<div><b>${s}</b>${pct(q.change)}<strong>${fmt(q.c)}</strong></div>${spark(s)}`,'open',s,'tape-item')}).join('');
 $('app').innerHTML=[overview,scan,sectorView,season,derivatives][nav.indexOf(state.tab)]();
 bindCharts();
}
function modal(title,body){$('modalTitle').textContent=title;$('modalBody').innerHTML=body;if(!$('dialog').open)$('dialog').showModal()}
function intro(){modal('О демонстрации',note('Это интерактивный прототип Teymur Analytics. Все цены, объёмы, уровни ширины рынка и опционная цепочка вымышлены. Биржевые данные, аккаунты и исполнение заявок не подключены.')+note('Дневные свечи моделируются по будним дням без биржевых праздников. Недельные собираются из этих свечей. Средние, ATR14, касания, Respect Rate и сезонность рассчитаны в браузере на тех же синтетических рядах.')+note('Раскладки и настройки сохраняются только в этом браузере. Персональные уведомления, полноценный Volume Profile и подключение котировок относятся к следующим этапам.')+btn('Методика сканера','method','','outline'))}
function method(){modal('Как считаем Respect Rate',note('Касание: Low ≤ MA ≤ High. Тень и точное равенство учитываются. Несколько последовательных касаний образуют одну серию. У каждой новой серии своё окно, даже если окна перекрываются.')+note('Стоп фиксируется на первом касании: MA − ATR14. В следующих 10 закрытых свечах Low на уровне стопа или ниже означает минус. Если стоп не задет и хотя бы одно закрытие строго выше своей MA, на десятой свече фиксируется плюс. Иначе минус.')+note('<strong>Respect Rate = плюсы / (плюсы + минусы) × 100%.</strong> Активные исключены. Если завершённых наблюдений нет, показатель не определён. Отбор за 1, 3 или 5 лет — по дате первой свечи серии. Эти демонстрационные расчёты не являются прогнозом.'))}
function detail(s){
 const r=stats(s,state.tf,state.period,state.family,state.years);
 modal(s+' · '+state.family+state.period+' · '+state.tf+'1',`<div class="row wrap" style="margin:15px 0"><div><small>Respect Rate · ${state.years} г.</small><div class="bold">${rate(r)}</div></div><div><span class="up">${r.yes} плюсов</span> · <span class="down">${r.no} минусов</span><br><small>Активных: ${r.open}</small></div></div>${table(['Начало','MA','Стоп','Итог'],r.events.map(e=>[e.d,fmt(e.level),fmt(e.stop),`<span class="${e.status==='Плюс'?'up':e.status==='Минус'?'down':'muted'}">${e.status}</span>`]))}${r.events.length?'':note('Нет серий касаний за период.')}${note('Демо · Даты относятся к началу серии.')}<div class="flex">${btn('Методика','method','','outline')}${btn('Открыть D/W','open',s,'primary')}</div>`)
}
function picker(kind,idx){
 modal(kind==='replace'?'Заменить тикер':kind==='add'?'Добавить пару D/W':'Поиск инструмента',`<input type="search" id="query" placeholder="Тикер или название" autocomplete="off" aria-label="Поиск по инструментам"><div id="results"></div>`);
 const query=$('query');function update(){const q=query.value.trim().toUpperCase(),ls=universe.filter(s=>(s+' '+(names[s]||'')).toUpperCase().includes(q));$('results').innerHTML=ls.map(s=>btn('<b>'+s+'</b><small>'+(names[s]||'')+'</small>',kind==='replace'?'pickGrid':kind==='choose'?'setSymbol':'open',(kind==='replace'?idx+':':'')+s)).join('')||'<p class="search-empty">Тикер не входит в демонстрационный каталог.</p>'}
 query.oninput=update;query.focus();update()
}
function settings(){modal('Индикаторы',note('Выбор применяется ко всем графикам. Повторное нажатие скрывает линию.')+seg(['EMA','SMA'],'setFam',state.family)+`<h3>Периоды</h3><div class="flex" style="margin:12px 0">${maPeriods.map((n,i)=>btn(`<i class="dot" style="color:${colors[i]}"></i>${n}`,'toggle',n,state.periods.includes(n)?'pressed':'outline')).join('')}</div>`+note('ATR14 отображается над каждым графиком. RSI, MACD, ATR × 1,5 и профиль объёма запланированы для следующей версии.')+btn('Готово','done','','primary'))}
function reorder(list,i,n){const j=n-1;if(j>=0&&j<list.length){const [s]=list.splice(i,1);list.splice(j,0,s)}}
function navigate(tab){state.tab=tab;window.scrollTo(0,0)}
function openSymbol(s){state.symbol=s;if(!state.pairs.includes(s))state.pairs.unshift(s);state.view='D/W';navigate('Обзор')}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-act]');if(!b)return;
 const {act,val:v}=b.dataset,i=Number(v);
 let focus=null;
 switch(act){
 case 'method':return method();
 case 'settings':return settings();
 case 'topdown':window.location.href='../top-down/';return;
 case 'nav':navigate(v);break;
 case 'watch':state.watch=v;break;
 case 'group':state.group=v;break;
 case 'view':state.view=['D/W','4 × 2'][i];break;
 case 'tf':state.tf=['D','W'][i];break;
 case 'period':state.period=maPeriods[i];break;
 case 'years':state.years=[1,3,5][i];break;
 case 'family':state.family=['EMA','SMA'][i];break;
 case 'der':state.der=['Фьючерсы','Опционы'][i];break;
 case 'election':state.election=!!i;break;
 case 'bars':state.bars=[40,65,130,260][i];break;
 case 'volume':state.volume=!state.volume;break;
 case 'preset':state.preset=i;break;
 case 'open':case 'focus':openSymbol(v);focus=v;break;
 case 'choose':case 'add':case 'replace':return picker(act,i);
 case 'setSymbol':state.symbol=v;break;
 case 'scan':state.symbol=v;state.group='В фокусе';state.tf='D';navigate('Сканер');break;
 case 'detail':if(state.tab==='Обзор')state.tf='D';return detail(v);
 case 'edit':return modal(v+' · Пара D/W',note('Переместить на позицию')+`<div class="flex">${state.pairs.map((s,k)=>btn(k+1,'move',v+':'+(k+1),s===v?'pressed':'outline')).join('')}</div>`+note('Настройка не затрагивает наборы 4 × 2.')+(state.pairs.length>1?btn('Удалить из списка','remove',v,'outline'):'')+btn('Добавить пару','add','','quiet'));
 case 'move':{const [s,n]=v.split(':');reorder(state.pairs,state.pairs.indexOf(s),Number(n));break}
 case 'remove':state.pairs=state.pairs.filter(s=>s!==v);if(state.symbol===v)state.symbol=state.pairs[0];break;
 case 'order':return modal('Переместить '+state.grid[state.preset][i],note('Выбери позицию в текущем наборе')+`<div class="flex">${state.grid[state.preset].map((s,k)=>btn(k+1,'moveGrid',i+':'+(k+1),i===k?'pressed':'outline')).join('')}</div>`);
 case 'moveGrid':{const [ix,n]=v.split(':').map(Number);reorder(state.grid[state.preset],ix,n);break}
 case 'pickGrid':{const [ix,s]=v.split(':'),g=state.grid[state.preset],j=g.indexOf(s);if(j>=0)g[j]=g[Number(ix)];g[Number(ix)]=s;break}
 case 'reset':return modal('Восстановить '+presets[state.preset]+'?',note('Сбросим только состав и порядок этого набора. Остальные настройки останутся прежними.')+btn('Восстановить','confirm','','primary')+btn('Отмена','done'));
 case 'confirm':state.grid[state.preset]=defaults[state.preset].slice();break;
 case 'setFam':state.family=['EMA','SMA'][i];render();return settings();
 case 'toggle':state.periods=state.periods.includes(i)?state.periods.filter(n=>n!==i):[...state.periods,i].sort((a,b)=>a-b);render();return settings();
 }
 $('dialog').close();render();if(focus){const el=$('pair-'+focus);if(el&&state.pairs[0]!==focus){el.scrollIntoView({block:'start'});window.scrollBy(0,innerWidth>1040?-86:-6)}}
});
$('theme').onclick=()=>{state.light=!state.light;render()};$('info').onclick=intro;$('search').onclick=()=>picker('open');$('close').onclick=()=>$('dialog').close();
document.onkeydown=e=>{if(e.key==='/'&&!$('dialog').open){e.preventDefault();picker('open')}};
render();

