(()=>{
const $=id=>document.getElementById(id)
let g=example(),data,result
const sides=['buy','sell']
const templates=[
  ['Classic crossover',20,50,'Compare the 20-session average with the slower 50-session trend.'],
  ['Fast crossover',5,20,'Use shorter averages to respond sooner to price changes.'],
  ['Slow crossover',50,200,'Follow longer trends. Include at least 202 rows for a possible fill.'],
  ['Price trend',1,50,'Buy when the close crosses above its 50-session average. Sell on the reverse crossing.'],
  ['Mean reversion',1,20,'Buy when the close crosses below its 20-session average. Sell when it crosses back above.']
]
function selectButton(group,active){
  for(const btn of $(group).children)btn.setAttribute('aria-pressed',btn===active)
}
function identify(){
  const index=templates.findIndex(([,a,b],i)=>g.size===100&&sides.every((side,j)=>{
    const [rule]=g[side]
    return g[side].length===1&&rule.a===a&&rule.b===b&&rule.op===ops[i===4?1-j:j]
  }))
  selectButton('examples',$('examples').children[index])
  $('description').textContent=templates[index]?.[3]??'Custom rules · Choosing an example replaces the current editor contents.'
  $('strategyName').textContent=templates[index]?.[0]??'Custom strategy'
}
templates.forEach(([name,a,b],i)=>{
  const btn=document.createElement('button')
  const line=['M0 30L16 26L28 31L42 15L54 18L72 4','M0 32L11 17L22 26L32 6L45 21L57 10L65 16L72 3','M0 33Q30 34 42 18T72 5','M0 27L13 32L25 19L34 23L47 6L58 12L72 2','M0 8L12 14L24 30L36 34L50 20L60 7L72 14'][i]
  btn.innerHTML=`<svg aria-hidden="true" viewBox="0 0 72 38" fill="none" stroke-width="2"><path stroke="#998add" d="M0 20 Q35 26 72 14"/><path stroke="currentColor" d="${line}"/></svg><b>${name}</b><span>${a===1?'Close':'SMA '+a} / SMA ${b}</span>`
  btn.onclick=()=>{
    g=example()
    for(const side of sides)Object.assign(g[side][0],{a,b})
    if(i===4)[g.buy,g.sell]=[g.sell,g.buy]
    draw()
  }
  $('examples').append(btn)
})
function invalidate(){
  identify()
  $('prompt').hidden=false
  $('report').hidden=true
  $('error').textContent=$('status').textContent=''
}
function attempt(fn){
  try{$("error").textContent=$("status").textContent="";fn()}catch(e){$('error').textContent=e.message}
}
function source(rows,name){
  invalidate()
  data=rows
  $('asset').textContent=name
  const first=rows[0].date,last=rows.at(-1).date,min=first<'1990-01-01'?'1990-01-01':first
  $('range').textContent=first+' — '+last+' · '+rows.length+' rows'
  for(const id of ['start','end']){
    $(id).min=min; $(id).max=last
  }
  $('start').value=min<'2021-01-01'&&last>'2021-01-01'?'2021-01-01':min
  $('end').value=last
}
$('sample').onclick=()=>source(demo(),'DEMO · Synthetic prices')
$('sample').click()
$('load').onclick=()=>$('file').click()
$('file').onchange=async()=>{
  const file=$('file').files[0]
  if(!file)return
  $('file').value=''
  try{source(parseCSV(await file.text()),file.name+' · Imported · Coverage unverified')}catch(e){invalidate();$('error').textContent='Import failed. Previous source retained. '+e.message}
}
function page(test){
  $('build').setAttribute('aria-pressed',!test)
  $('test').setAttribute('aria-pressed',test)
  $('editor').hidden=test
  $('results').hidden=!test
  $('build').classList.toggle('active',!test)
  $('test').classList.toggle('active',test)
  if(test&&!$('report').hidden)chart()
  $('heading').textContent=test?'Backtester':'Strategy Builder'
}
$('build').onclick=()=>page(false)
$('test').onclick=()=>page(true)
$('build').click()
function add(side,op){
  g[side].push({a:20,b:50,op})
  draw()
}
for(const op of ops){
  const btn=document.createElement('button')
  btn.textContent='⠿  '+op
  btn.draggable=true
  btn.ondragstart=e=>e.dataTransfer.setData('text/plain',op)
  btn.onclick=()=>add($('target').value,op)
  $('library').append(btn)
}
const options=(list,v)=>list.map(k=>'<option '+(k===v?'selected':'')+'>'+k+'</option>').join('')
function draw(){
  invalidate()
  $('canvas').replaceChildren()
  for(const side of sides){
    const box=document.createElement('div')
    box.className='branch '+side
    for(const [i,r] of g[side].entries()){
      const card=document.createElement('div')
      card.className='rule'
      card.innerHTML=`<div class="row"><button class="grip" draggable="true" title="Click to switch branch or drag to move">⠿ SMA</button><button aria-label="Remove condition">×</button></div>
      <label>Fast / left <input type="number" min="1" max="500"></label>
      <select aria-label="Comparison">${options(ops,r.op)}</select>
      <label>Slow / right <input type="number" min="1" max="500"></label>`
      card.querySelectorAll('input').forEach((el,j)=>{
        const k=j?'b':'a'
        el.value=r[k]
        el.oninput=()=>{r[k]=el.valueAsNumber;invalidate()}
      })
      card.querySelector('select').onchange=e=>{r.op=e.target.value;invalidate()}
      card.querySelectorAll('button')[1].onclick=()=>{g[side].splice(i,1);draw()}
      const grip=card.querySelector('button')
      grip.ondragstart=e=>e.dataTransfer.setData('text/plain',side+'-'+i)
      grip.onclick=()=>{g[side==='buy'?'sell':'buy'].push(...g[side].splice(i,1));draw()}
      box.append(card)
    }
    const bottom=document.createElement('div')
    bottom.className='rule drop'
    bottom.innerHTML=`<b>${side==='buy'?'Buy':'Sell'} if</b> <select aria-label="Combine ${side} rules">${options(['AND','OR'],g[side+'Logic'])}</select><p>Drop a condition here</p>`
    bottom.querySelector('select').onchange=e=>{g[side+'Logic']=e.target.value;invalidate()}
    const action=document.createElement('div')
    action.className='action'
    action.innerHTML=side==='buy'?'Buy <input aria-label="Buy percentage" type="number" min="1" max="100"> % of cash':'Sell all holdings'
    if(side==='buy'){
      const input=action.querySelector('input')
      input.value=g.size
      input.oninput=()=>{g.size=input.valueAsNumber;invalidate()}
    }
    box.append(bottom,action)
    box.ondragover=e=>{e.preventDefault();box.classList.add('over')}
    box.ondragleave=()=>box.classList.remove('over')
    box.ondrop=e=>{
      e.preventDefault()
      box.classList.remove('over')
      const v=e.dataTransfer.getData('text/plain')
      if(ops.includes(v))return add(side,v)
      const [from,i]=v.split('-')
      if(sides.includes(from)&&Number.isInteger(+i)&&g[from][+i]){
        g[side].push(...g[from].splice(+i,1));draw()
      }
    }
    $('canvas').append(box)
  }
}
draw()
$('reset').onclick=()=>{g=example();draw()}
$('clear').onclick=()=>{g={...example(),buy:[],sell:[]};draw()}
$('save').onclick=()=>attempt(()=>{
  validateStrategy(g)
  localStorage.setItem('ruleline-v1',JSON.stringify(g))
  $('status').textContent='Saved in this browser.'
})
$('restore').onclick=()=>attempt(()=>{
  const saved=JSON.parse(localStorage.getItem('ruleline-v1'))
  if(saved?.version!==1)throw Error('No saved strategy yet.')
  validateStrategy(saved)
  g=saved;draw()
  $('status').textContent='Saved strategy loaded.'
})
const scenarios=[['Zero',0,0],['Low',0,1],['Medium',1,5],['High',5,20],['Custom']]
function costChanged(btn){
  invalidate()
  selectButton('costs',btn)
  const fee=$('fee').valueAsNumber,bps=$('bps').valueAsNumber
  $('estimate').textContent=!(fee>=0&&fee<=1e7&&bps>=0&&bps<=1000)?'Check the cost inputs.':
    fee+bps===0?'Trading costs excluded.':usd(fee+bps)+' per $10,000 traded.'
}
for(const [name,fee,bps] of scenarios){
  const btn=document.createElement('button')
  btn.innerHTML=name+'<span>'+(fee===undefined?'Edit below':'$'+fee+' · '+bps+(bps===1?' bp':' bps'))+'</span>'
  btn.onclick=()=>{
    if(fee===undefined)$('fee').focus()
    else{$('fee').value=fee;$('bps').value=bps}
    costChanged(btn)
  }
  $('costs').append(btn)
}
document.querySelector('.settings').oninput=e=>{
  if(['fee','bps'].includes(e.target.id))costChanged($('costs').lastElementChild)
  else invalidate()
}
const usd=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD'})
costChanged($('costs').firstElementChild)
const pct=n=>n===null?'N/A':(100*n).toFixed(2)+'%'
$('go').onclick=()=>attempt(()=>{
  invalidate()
  const capital=$('capital').valueAsNumber
  result=run(data,g,{start:$('start').value,end:$('end').value,capital,fee:$('fee').valueAsNumber,bps:$('bps').valueAsNumber})
  const {points,trades,closed,maxDD,winRate,warmup}=result,last=points.at(-1)
  page(true)
  $('prompt').hidden=true
  $('report').hidden=false
  $('metrics').innerHTML=[['Final value',usd(last.equity)],['Total return',pct(last.equity/capital-1)],['Buy & hold',pct(last.benchmark/capital-1)],['Excess return',((last.equity-last.benchmark)*100/capital).toFixed(2)+' pp'],['Max drawdown (close)',pct(maxDD)],['Win rate',pct(winRate)]].map(([title,value])=>`<div>${title}<b>${value}</b></div>`).join('')
  const short=data.findIndex(r=>r.date===last.date)<=warmup
  $('summary').textContent=[
    points.length+' sessions',closed+' completed trades',
    trades.at(-1)?.shares?'Position open':'No open position',
    usd(trades.reduce((sum,t)=>sum+t.fee,0))+' in fees',
    result.skipped?result.skipped+' orders skipped for insufficient funds. Check position size and fees.':'',
    short?'Include at least '+(warmup+2)+' rows through the end date for a possible fill.':''
  ].filter(Boolean).join(' · ')
  $('filter').value=''
  ledger()
  chart()
})
function ledger(){
  const side=$('filter').value
  const fills=result.trades.filter(t=>!side||t.action===side)
  $('count').textContent='Trade history · '+fills.length+' fills'
  $('empty').textContent=fills.length?'':side?'No matching fills.':'No orders filled. Check your rules, capital and date range.'
  document.querySelector('tbody').innerHTML=fills.map(t=>{
    const tone=t.profit>0?'gain':t.profit<0?'loss':''
    return `<tr><td>${t.signal}</td><td><button data-date="${t.date}" title="Inspect on chart">${t.date}</button></td>
      <td class="${t.action}">${t.action}</td><td>${t.qty}</td><td>${usd(t.price)}</td>
      <td>${usd(t.fee)}</td><td>${usd(t.cash)}</td><td class="${tone}">${t.profit==null?'—':usd(t.profit)}</td></tr>`
  }).join('')
}
$('filter').onchange=ledger
document.querySelector('tbody').onclick=e=>{
  if(!e.target.dataset.date)return
  chart(result.points.findIndex(r=>r.date===e.target.dataset.date))
  $('plot').focus()
  $('plot').scrollIntoView({block:'center'})
}
function chart(selected=result.points.length-1){
  const p=result.points,m=$('mode').selectedIndex,plot=$('plot')
  const keys=[['equity','benchmark'],['close'],['dd']][m]
  $('legend').innerHTML=['<b style="color:#08785a">━ Portfolio</b>　<b style="color:#6655bd">━ Buy & hold</b>',data.adjusted?'Adjusted close':'Close','Drawdown from peak'][m]+(result.trades.length?'　<span class="Buy">● Buy</span>　<span class="Sell">● Sell</span>':'')
  const values=p.flatMap(r=>keys.map(k=>m===2?-r[k]:r[k]))
  const min=Math.min(...values),max=Math.max(...values),width=Math.max(220,plot.clientWidth)
  const x=i=>80+(width-100)*(p.length===1?.5:i/(p.length-1))
  const y=v=>max===min?140:260-240*(v-min)/(max-min)
  const value=(r,k)=>m===2?-r[k]:r[k]
  const fmt=m===2?pct:usd
  let svg=''
  for(let i=0;i<=4;i++){
    const v=min+(max-min)*i/4
    if(i&&min===max)break
    svg+=`<path d="M80 ${y(v)}H${width}" stroke="#e5ebe8"/><text y="${y(v)+4}">${m===2?pct(v):v.toLocaleString('en-US',{maximumFractionDigits:2,notation:'compact'})}</text>`
  }
  keys.forEach((k,j)=>svg+=`<polyline fill="none" stroke="${j?'#6655bd':'#08785a'}" stroke-width="2" points="${p.map((r,i)=>x(i)+','+y(m===2?-r[k]:r[k])).join(' ')}"/>`)
  p.forEach((r,i)=>{if(r.action||p.length===1)svg+=`<circle cx="${x(i)}" cy="${y(value(r,keys[0]))}" r="4" stroke="white" fill="${!r.action?'#64748b':r.action==='Sell'?'#ef7236':'#049972'}"/>`})
  const intervals=Math.min(p.length-1,Math.max(1,Math.floor((width-110)/145)))
  for(let j=0;j<=intervals;j++){
    const i=intervals?Math.round(j*(p.length-1)/intervals):0
    const anchor=!intervals?'middle':!j?'start':j===intervals?'end':'middle'
    svg+=`<text x="${x(i)}" text-anchor="${anchor}" y="290">${p[i].date}</text>`
  }
  plot.innerHTML=`<svg viewBox="0 0 ${width} 300" font-size="11" fill="#516560">${svg}<path id="cursor" stroke="#789" stroke-dasharray="4"/></svg>`
  function show(index){
    selected=Math.max(0,Math.min(p.length-1,index))
    const r=p[selected]
    $('cursor').setAttribute('d','M'+x(selected)+' 10V265')
    $('readout').textContent=[r.date,...keys.map(k=>fmt(value(r,k))),r.action].filter(Boolean).join(' · ')
  }
  show(selected)
  plot.onpointerdown=plot.onpointermove=e=>show(Math.round(((e.clientX-plot.getBoundingClientRect().left)*width/plot.clientWidth-80)/(width-100)*(p.length-1)))
  plot.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault()
      show(selected+(e.key==='ArrowLeft'?-1:1))
    }
  }
}
$('mode').onchange=()=>chart()
window.onresize=()=>{if(!$('results').hidden&&!$('report').hidden)chart()}

})()
