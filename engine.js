const day = d => new Date(d).toISOString().slice(0,10)
const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date())
const example = () => ({version:1,buy:[{a:20,op:'crosses above',b:50}],sell:[{a:20,op:'crosses below',b:50}],size:100,buyLogic:'AND',sellLogic:'AND'})
function demo(){
  let seed=31, price=25, rows=[]
  const noise=()=> (seed=seed*16807%2147483647)/2147483647-.5
  for(let t=Date.UTC(1990,0,1);day(t)<=today;t+=86400000){
    if([0,6].includes(new Date(t).getUTCDay())) continue
    const open=price*(1+noise()*.012)
    price=open*(1.00035+.003*Math.sin(rows.length/27)+noise()*.04)
    rows.push({date:day(t),open,close:price})
  }
  return rows
}
function check(ok,message){if(!ok) throw Error(message)}
const validDate=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&isFinite(Date.parse(d))&&day(d)===d
function parseCSV(text){
  const [header,...lines]=text.trim().split(/\r?\n/), keys=header.toLowerCase().split(',').map(k=>k.trim().replaceAll('_',' '))
  check(['date','open','close'].every(k=>keys.includes(k)) && new Set(keys).size===keys.length,'Expected unique Date, Open, Close columns.')
  check(!(keys.includes('adj close')&&keys.includes('adjusted close')),'Use only one adjusted close column.')
  const adj=keys.find(k=>['adj close','adjusted close'].includes(k))
  const rows=lines.map((line,i)=>{
    const fields=line.split(',').map(s=>s.trim()), get=k=>fields[keys.indexOf(k)]
    const date=get('date'), raw=Number(get('close')), close=adj?Number(get(adj)):raw, open=Number(get('open'))*(close/raw)
    check(fields.length===keys.length && validDate(date)&&date<=today&&![0,6].includes(new Date(date).getUTCDay())&&[raw,open,close].every(p=>isFinite(p)&&p>=1e-8&&p<=1e9),'Invalid date or price on row '+(i+2))
    return {date,open,close}
  }).sort((a,b)=>a.date.localeCompare(b.date))
  check(rows.length && rows.every((r,i)=>!i||r.date!==rows[i-1].date),'Empty file or duplicate dates.')
  Object.defineProperty(rows,'adjusted',{value:!!adj})
  return rows
}
const ops=['crosses above','crosses below','is above','is below']
function run(data,g,{start,end,capital,fee,bps}){
  check(validDate(start)&&validDate(end)&&start<=end&&start>='1990-01-01'&&start>=data[0].date&&end<=data.at(-1).date,'Choose ordered dates inside the available history.')
  check(capital>0&&capital<=1e7&&fee>=0&&fee<=1e7&&bps>=0&&bps<=1000&&[capital,fee,bps].every(Number.isFinite),'Check capital ($10M maximum), fees and slippage (0–1000 bps).')
  const periods=validateStrategy(g)
  const averages=new Map()
  for(const n of periods){
    let sum=0
    averages.set(n,data.map(({close},i)=>{
      sum+=close
      if(i>=n) sum-=data[i-n].close
      return i<n-1?NaN:sum/n
    }))
  }
  function signal(side,i){
    const matches=g[side].map(({a,b,op})=>{
      const x=averages.get(a),y=averages.get(b),sign=op.endsWith('above')?1:-1
      const above=j=>sign*(x[j]-y[j])>1e-12*Math.max(x[j],y[j])
      return above(i)&&(!op.startsWith('cross')||!above(i-1))
    })
    return g[side+'Logic']==='AND'?matches.every(Boolean):matches.some(Boolean)
  }
  let cash=capital, shares=0, cost=0, peak=capital, maxDD=0, pending='',hold=0, reserve=capital,wins=0,closed=0
  let skipped=0
  const points=[],trades=[], slip=bps/10000, warmup=Math.max(...periods)
  for(let i=0;i<data.length;i++){
    const {date,open,close}=data[i]
    if(date<start||date>end) continue
    const ask=open*(1+slip),bid=open*(1-slip)
    const quantity=budget=>{
      const units=(budget-fee)/ask
      const nearest=Math.round(units)
      // Correct division noise only at a whole-unit boundary.
      return Math.max(0,Math.abs(units-nearest)<=Number.EPSILON*units ? nearest : Math.floor(units))
    }
    if(!points.length){
      hold=quantity(capital)
      if(hold) reserve=Math.max(0,capital-hold*ask-fee)
    }
    let trade
    if(pending==='Buy'){
      shares=quantity(cash*(g.size/100))
      if(shares){
        cost=shares*ask+fee
        cash=Math.max(0,cash-cost)
        trade={qty:shares,price:ask}
      }
    }else if(pending==='Sell'&&cash+shares*bid>=fee){
      const profit=shares*bid-fee-cost
      cash=cash+shares*bid-fee
      closed++; if(profit>0) wins++
      trade={qty:shares,price:bid,profit}
      shares=0
    }
    if(pending&&!trade) skipped++
    if(trade) trades.push({...trade,date,signal:data[i-1].date,action:pending,fee,cash,shares})
    const equity=cash+shares*close
    peak=Math.max(peak,equity)
    const dd=1-equity/peak
    maxDD=Math.max(maxDD,dd)
    points.push({date,equity,benchmark:reserve+hold*close,close,dd,action:trade?pending:''})
    pending=''
    if(i>=warmup){
      const buy=signal('buy',i),sell=signal('sell',i)
      if(buy!==sell) pending=buy&&!shares?'Buy':sell&&shares?'Sell':''
    }
  }
  check(points.length,'No sessions in this interval.')
  return {points,trades,skipped,maxDD,winRate:closed?wins/closed:null,closed,warmup}
}

if(typeof module !== 'undefined') module.exports={demo,parseCSV,example,run,ops}

function validateStrategy(g){
  check(g?.version===1&&Number.isFinite(g.size)&&g.size>0&&g.size<=100,'Choose a purchase percentage above 0 and up to 100.')
  const periods=new Set()
  for(const side of ['buy','sell']){
    check(Array.isArray(g[side])&&g[side].length&&['AND','OR'].includes(g[side+'Logic']),'Connect at least one condition to each action.')
    for(const {a,b,op} of g[side]){
      check(ops.includes(op)&&[a,b].every(n=>Number.isInteger(n)&&n>=1&&n<=500)&&a!==b,'Use different whole periods from 1 to 500. Period 1 means closing price.')
      periods.add(a); periods.add(b)
    }
  }
  return periods
}
