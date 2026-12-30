import { ProChart } from './charts.js';
import { calcRiskPlan, calcDCA, calcZarArb, renderEquityCurve, renderDonut, exportJournalCSV } from './tools.js';
import { quotes, candles, fx } from './feeds.js';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const save=(key,val)=>{try{localStorage.setItem(key,JSON.stringify(val));}catch{}};
const initial=()=>({cash:25000,positions:{},history:[],equityCurve:[{t:Date.now(),v:25000}]});
let portfolio=read('nexus-preview-portfolio',initial());
let assets=[], rates={USD:1}, symbol='BTCUSDT', tf='1h', side='BUY', mode='table', filter='all', currency='USD', currentView='overview', requestId=0;
let alerts=read('nexus-preview-alerts',[]);
const chart=new ProChart($('candleCanvas'),$('chartStage'),$('ohlcBar'),$('chartHint'));
const money=(v,cur=currency)=>Number.isFinite(v)&&rates[cur] ? new Intl.NumberFormat('en-ZA',{style:'currency',currency:cur,maximumFractionDigits:2}).format(v*rates[cur]) : '—';
const asset=s=>assets.find(a=>a.sym===s||a.code===String(s).toUpperCase());
const change=a=>(a?.chg>=0?'+':'')+(a?.chg??0).toFixed(2)+'%';
const toast=msg=>{const e=document.createElement('div');e.className='toast blue';e.textContent=msg;$('toasts').append(e);setTimeout(()=>e.remove(),3500);};
function view(name){
  currentView=name;
  document.querySelectorAll('.view').forEach(e=>e.classList.toggle('active',e.id==='view-'+name));
  document.querySelectorAll('.nav-btn').forEach(e=>e.classList.toggle('active',e.dataset.view===name));
  if(name==='trade') {chart.render(); loadChart();}
  if(name==='tools') {calcRiskPlan();calcDCA();renderPortfolio();}
}
function open(s){const a=asset(s);if(!a){toast('Market data unavailable for that symbol.');return;}symbol=a.sym;view('trade');renderPairs();renderTicket();}
function spark(a){if(!a.spark.length)return '';const pts=a.spark.filter(Number.isFinite);if(pts.length<2)return '';const lo=Math.min(...pts),range=Math.max(...pts)-lo||1;return '<svg viewBox="0 0 100 24" width="90" height="24"><polyline fill="none" stroke="'+(a.chg>=0?'#00d68f':'#ff4d6d')+'" stroke-width="1.6" points="'+pts.map((v,i)=>[i*100/(pts.length-1),22-(v-lo)*20/range].join(',')).join(' ')+'"/></svg>';}
function renderPairs(){
 const q=$('pairSearch').value.toLowerCase();
 $('pairList').innerHTML=assets.filter(a=>(a.name+a.sym).toLowerCase().includes(q)).map(a=>'<button class="room-item '+(a.sym===symbol?'active':'')+'" data-pair="'+a.sym+'"><strong>'+esc(a.code)+'</strong><span class="mono">'+money(a.price)+'</span></button>').join('');
 const a=asset(symbol);if(!a)return;
 $('chSym').textContent=a.sym;$('chPrice').textContent=money(a.price);$('chChg').textContent=change(a);$('chChg').className=a.chg>=0?'up':'down';$('chBadge').textContent=a.code.slice(0,2);
}
function renderOverview(){
 const btc=asset('BTC');$('ovBtcPrice').textContent=btc?money(btc.price):'—';$('ovBtcChg').textContent=btc?change(btc):'—';
 $('ovBtcZar').textContent=btc&&rates.ZAR?money(btc.price,'ZAR'):'R —';$('ovBtcSrc').textContent=btc?'Public feed':'Unavailable';
 const cap=assets.reduce((s,a)=>s+(a.mcap||0),0);$('ovCap').textContent=cap?'$'+(cap/1e12).toFixed(2)+'T':'—';
 $('ovAvgChg').textContent=assets.length?change({chg:assets.reduce((s,a)=>s+a.chg,0)/assets.length}):'—';
 $('fgScore').textContent='—';$('fgLabel').textContent='Unavailable';
 $('spotlightCards').innerHTML=assets.slice(0,4).map(a=>'<article class="card"><div class="card-title">'+esc(a.name)+'</div><div class="kpi-val">'+money(a.price)+'</div><span class="'+(a.chg>=0?'up':'down')+'">'+change(a)+'</span>'+spark(a)+'</article>').join('');
 const list=assets.filter(a=>filter==='all'||a.cat===filter);
 $('watchlistBody').innerHTML=list.map(a=>'<tr><td><strong>'+esc(a.code)+'</strong> '+esc(a.name)+'</td><td>'+money(a.price)+'</td><td class="'+(a.chg>=0?'up':'down')+'">'+change(a)+'</td><td>$'+(a.vol/1e6).toFixed(1)+'M</td><td>'+spark(a)+'</td><td>—</td><td><button class="btn sm" data-pair="'+a.sym+'">Chart</button></td></tr>').join('')||'<tr><td colspan="7">No published data for this category.</td></tr>';
 $('heatmapGrid').innerHTML=list.map(a=>'<button data-pair="'+a.sym+'" class="card" style="background:'+(a.chg>=0?'#125d48':'#762b3b')+'"><strong>'+a.code+'</strong><br>'+change(a)+'</button>').join('');
 $('watchlistTableWrap').classList.toggle('hidden',mode!=='table');$('heatmapGrid').classList.toggle('hidden',mode!=='heatmap');
 $('tickerTrack').textContent=assets.map(a=>a.code+'  '+money(a.price)+'  '+change(a)).join('     ·     ');
 $('ovChatList').textContent='Live rooms require a connected Nexus server.';
 $('ovNewsList').textContent='Open News for publisher links.';
 $('obSpread').textContent='Unavailable';$('obMid').textContent='No order book';$('obAsks').replaceChildren();$('obBids').replaceChildren();
 $('scannerBody').innerHTML=assets.map(a=>'<tr><td>'+esc(a.code)+'</td><td>'+money(a.price)+'</td><td>'+change(a)+'</td><td><button class="btn sm" data-pair="'+a.sym+'">Chart</button></td></tr>').join('');
 renderPairs();renderPortfolio();
}
async function refresh(){
 $('feedStatusTxt').textContent='Loading public feeds';
 try{assets=await quotes();$('feedStatusTxt').textContent='Public prices';}
 catch{assets=[];$('feedStatusTxt').textContent='Feed unavailable';toast('Public market feed unavailable. Try Sync Feeds.');}
 try{rates=await fx();}catch{rates={USD:1};}
 renderOverview();if(currentView==='trade')loadChart();
}
async function loadChart(){
 const id=++requestId;
 try{const data=await candles(symbol,tf);if(id!==requestId)return;chart.setData(symbol,data);$('chartHint').textContent='Binance public candles · Scroll to zoom · Drag to pan';}
 catch{if(id!==requestId)return;chart.setData(symbol,[]);const c=$('candleCanvas').getContext('2d');c.clearRect(0,0,$('candleCanvas').width,$('candleCanvas').height);$('chartHint').textContent='Published candles unavailable for this market.';}
}
function equity(){return portfolio.cash+Object.entries(portfolio.positions).reduce((s,[k,q])=>s+(asset(k)?.price??0)*q,0);}
function renderTicket(){const a=asset(symbol);$('tkQty').textContent=a?(Number($('tkAmount').value||0)/a.price).toFixed(6):'—';$('tkSubmit').textContent=side+' '+symbol;$('tkSubmit').disabled=!a;}
function renderPortfolio(){
 const eq=equity(), pnl=eq-25000;
 $('ovEquity').textContent=money(eq);$('ovPnl').textContent=money(pnl);$('ovSyncTag').textContent='LOCAL DEMO';$('tbCash').textContent=money(portfolio.cash);
 $('pjEq').textContent=money(eq);$('pjCount').textContent=portfolio.history.length;$('pjRealPnl').textContent='—';$('pjWinRate').textContent='—';
 const rows=Object.entries(portfolio.positions).filter(([,q])=>q>0);
 $('portBody').innerHTML=rows.map(([s,q])=>'<tr><td>'+esc(s)+'</td><td>'+q.toFixed(6)+'</td><td>'+money(q*(asset(s)?.price??0))+'</td></tr>').join('')||'<tr><td colspan="4">No paper positions.</td></tr>';
 const history=portfolio.history;
 $('tradeBottomTable').innerHTML=bt==='hist'?'<tr><th>Time</th><th>Side</th><th>Asset</th><th>USD</th></tr>'+history.slice().reverse().map(h=>'<tr><td>'+esc(h.time)+'</td><td>'+h.action+'</td><td>'+h.sym+'</td><td>'+money(h.qty*h.price)+'</td></tr>').join(''):'<tr><th>Asset</th><th>Quantity</th><th>Value</th></tr>'+rows.map(([s,q])=>'<tr><td>'+s+'</td><td>'+q.toFixed(6)+'</td><td>'+money(q*(asset(s)?.price??0))+'</td></tr>').join('');
 renderEquityCurve($('eqCurveSvg'),portfolio.equityCurve);
 renderDonut($('allocDonut'),$('allocLegend'),[{label:'Cash',val:portfolio.cash,col:'#38bdf8'},...rows.map(([s,q],i)=>({label:s,val:q*(asset(s)?.price??0),col:['#a78bfa','#00d68f','#f59e0b'][i%3]}))]);
}
let bt='pos';
function trade(){
 const a=asset(symbol),amount=Number($('tkAmount').value);if(!a||!Number.isFinite(amount)||amount<10){toast('Enter a valid paper trade size.');return;}
 const q=amount/a.price,held=portfolio.positions[symbol]||0;
 if(side==='BUY'&&amount>portfolio.cash){toast('Insufficient paper cash.');return;}
 if(side==='SELL'&&q>held){toast('Insufficient paper position.');return;}
 portfolio.cash+=side==='BUY'?-amount:amount;portfolio.positions[symbol]=Math.max(0,held+(side==='BUY'?q:-q));
 portfolio.history.push({time:new Date().toISOString(),action:side,sym:symbol,side,qty:q,price:a.price,pnl:0});
 portfolio.equityCurve.push({t:Date.now(),v:equity()});save('nexus-preview-portfolio',portfolio);renderPortfolio();toast('Paper trade recorded locally.');
}
function tabs(container,attribute,fn){document.querySelectorAll(container+' ['+attribute+']').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll(container+' ['+attribute+']').forEach(x=>x.classList.toggle('active',x===b));fn(b.getAttribute(attribute));}));}
document.querySelectorAll('.nav-btn').forEach(b=>b.onclick=()=>view(b.dataset.view));
document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>view(b.dataset.jump));
document.addEventListener('click',e=>{const b=e.target.closest('[data-pair]');if(b)open(b.dataset.pair);});
$('ovTradeBtn').onclick=()=>open(symbol);$('refreshAllBtn').onclick=refresh;$('pairSearch').oninput=renderPairs;
tabs('#tfTabs','data-tf',v=>{tf=v;loadChart();});
tabs('#ovModeTabs','data-om',v=>{mode=v;renderOverview();});
tabs('#marketFilterTabs','data-cat',v=>{filter=v;renderOverview();});
tabs('#btTabs','data-bt',v=>{bt=v;renderPortfolio();});
tabs('#toolTabs','data-tool',v=>{document.querySelectorAll('[id^="tool-"]').forEach(e=>e.classList.toggle('hidden',e.id!=='tool-'+v));});
$('chartStyle').onchange=e=>{chart.style=e.target.value;chart.render();};
for(const [id,key] of [['togEma','ema'],['togBB','bb'],['togRsi','rsi'],['togMacd','macd']])$(id).onclick=()=>{chart.opts[key]=!chart.opts[key];$(id).classList.toggle('toggle-on',chart.opts[key]);chart.render();};
$('drawHLineBtn').onclick=()=>chart.setDrawMode('hline');$('drawTrendBtn').onclick=()=>chart.setDrawMode('trend');$('drawClearBtn').onclick=()=>chart.clearDrawings();
$('currencySelect').onchange=e=>{currency=e.target.value;renderOverview();renderTicket();};
$('themeBtn').onclick=()=>{const d=document.documentElement;d.dataset.theme=d.dataset.theme==='midnight'?'light':d.dataset.theme==='light'?'obsidian':'midnight';};
$('soundBtn').onclick=()=>toast('Audio alerts are disabled in this browser preview.');
document.querySelectorAll('[data-side]').forEach(b=>b.onclick=()=>{side=b.dataset.side;document.querySelectorAll('[data-side]').forEach(x=>x.classList.toggle('active',x===b));renderTicket();});
$('tkAmount').oninput=renderTicket;$('tkSubmit').onclick=trade;
document.querySelectorAll('[data-pct]').forEach(b=>b.onclick=()=>{$('tkAmount').value=Math.floor(portfolio.cash*Number(b.dataset.pct));renderTicket();});
$('rcCalcBtn').onclick=calcRiskPlan;$('dcaCalcBtn').onclick=calcDCA;$('arbBtn').onclick=()=>calcZarArb(rates.ZAR||NaN,asset('BTC')?.price||NaN);
$('exportCsvBtn').onclick=()=>exportJournalCSV(portfolio.history);$('resetPortBtn').onclick=()=>{if(confirm('Reset this browser’s paper portfolio and journal?')){portfolio=initial();save('nexus-preview-portfolio',portfolio);renderPortfolio();}};
$('cvFrom').innerHTML=$('cvTo').innerHTML=['USD','ZAR','EUR','GBP'].map(k=>'<option>'+k+'</option>').join('');
$('cvTo').value='ZAR';
function convert(){const a=$('cvFrom').value,b=$('cvTo').value,n=Number($('cvAmt').value);$('cvOut').textContent=rates[a]&&rates[b]?(n/rates[a]*rates[b]).toFixed(2):'Rate unavailable';$('cvLine').textContent='Published USD reference rates';}
for(const id of ['cvFrom','cvTo','cvAmt'])$(id).oninput=convert;
$('cvSwapBtn').onclick=()=>{const a=$('cvFrom').value;$('cvFrom').value=$('cvTo').value;$('cvTo').value=a;convert();};
$('addAlertBtn').onclick=()=>{const p=Number($('alPrice').value);if(p>0&&$('alSym').value){alerts.push({sym:$('alSym').value,cond:$('alCond').value,price:p});save('nexus-preview-alerts',alerts);showAlerts();}};
function showAlerts(){$('alertsList').textContent=alerts.length?alerts.map(a=>a.sym+' '+a.cond+' $'+a.price).join(' · '):'No local alerts.';}
function brief(){const a=asset(symbol);return a?a.name+' is '+money(a.price)+' with a published 24h change of '+change(a)+'. Market data can change rapidly.':'Market data is unavailable.';}
$('ovAiBtn').onclick=$('chartAiBtn').onclick=()=>{view('aihub');$('hubAiLog').textContent=brief();};
$('hubAiSend').onclick=()=>{$('hubAiLog').textContent=brief()+' Live AI providers require the server.';};
$('aiFab').onclick=()=>{$('aiDrawer').classList.toggle('hidden');$('drawerAiLog').textContent=brief();};
$('closeDrawerBtn').onclick=()=>$('aiDrawer').classList.add('hidden');$('drawerAiSend').onclick=()=>$('drawerAiLog').textContent=brief();
$('refreshCapsBtn').onclick=()=>toast('Server providers are unavailable in this static preview.');
$('providerStatusList').textContent='Local market summary available. Server AI providers are not connected.';
$('tregStatusPill').textContent='Server required';$('tregSendBtn').disabled=true;$('tregCurlBtn').disabled=true;
$('authChip').onclick=()=>toast('This is a browser-only preview. Account sign-in requires the Nexus server.');
$('userLabel').textContent='Browser demo';$('userAv').textContent='ND';
$('view-chats').innerHTML='<div class="card"><h2>Trader rooms</h2><p>Live multi-user chat requires the Nexus WebSocket server. This hosted preview does not connect to a chat server.</p></div>';
$('shareChartBtn').onclick=()=>{view('chats');toast('Sharing requires the Nexus server.');};
$('view-news').innerHTML='<div class="card"><h2>Market news</h2><p>Open a publisher for current headlines.</p><p><a href="https://www.reuters.com/markets/" target="_blank" rel="noopener noreferrer">Reuters Markets</a></p><p><a href="https://www.coindesk.com/" target="_blank" rel="noopener noreferrer">CoinDesk</a></p></div>';
const modal=$('cmdModal'),input=$('cmdInput');
function commands(){const q=input.value.toLowerCase();const items=[...['overview','trade','chats','news','tools','aihub'].map(n=>({label:n,fn:()=>view(n)})),...assets.map(a=>({label:a.sym,fn:()=>open(a.sym)}))].filter(x=>x.label.includes(q));$('cmdList').replaceChildren();for(const x of items){const b=document.createElement('button');b.className='btn ghost';b.textContent=x.label;b.onclick=()=>{modal.classList.add('hidden');x.fn();};$('cmdList').append(b);}}
function cmd(){modal.classList.remove('hidden');input.value='';commands();input.focus();}
$('openCmdBtn').onclick=cmd;input.oninput=commands;
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();cmd();}if(e.key==='Escape')modal.classList.add('hidden');});
modal.addEventListener('click',e=>{if(e.target===modal)modal.classList.add('hidden');});
$('alSym').innerHTML=['BTCUSDT','ETHUSDT','SOLUSDT','BNBUSDT','XRPUSDT'].map(s=>'<option>'+s+'</option>').join('');
showAlerts();calcRiskPlan();calcDCA();renderTicket();refresh();setInterval(refresh,120000);
window.addEventListener('resize',()=>chart.render());
setInterval(()=>$('liveClock').textContent=new Date().toLocaleTimeString(),1000);
