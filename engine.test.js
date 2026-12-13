const test=require('node:test')
const assert=require('node:assert/strict')
const {run,example,demo,parseCSV}=require('./engine.js')
const data=[100,90,100,90,110].map((close,i)=>({date:'2024-01-0'+(i+1),open:i===4?110:100,close}))
const graph=example()
for(const rule of [...graph.buy,...graph.sell]) Object.assign(rule,{a:1,b:2})
const settings={start:data[0].date,end:data[4].date,capital:10000,fee:0,bps:0}
const simulate=(opts={},rows=data,g=graph)=>run(rows,g,{...settings,...opts})
test('hand calculation and benchmark',()=>{
  const r=simulate()
  assert.deepEqual(r.points.map(p=>p.equity),[10000,10000,10000,9000,11000])
  assert.equal(r.points.at(-1).benchmark,11000)
  assert.equal(r.trades[0].qty,100)
  assert.equal(r.trades[1].profit,1000)
  assert.equal(r.winRate,1)
  assert.ok(Math.abs(r.maxDD-.1)<1e-10)
})
test('next open gap',()=>{
  const rows=structuredClone(data)
  rows[3].open=120
  assert.equal(simulate({},rows).trades[0].qty,83)
})
test('fees constrain size and reduce profit',()=>{
  const r=simulate({fee:1})
  assert.equal(r.trades[0].cash,99)
  assert.equal(r.trades[1].profit,988)
})
test('slippage both ways',()=>assert.deepEqual(simulate({bps:100}).trades.map(t=>t.price),[101,108.9]))
test('warmup and no fill past end',()=>assert.equal(simulate({start:data[2].date,end:data[2].date}).trades.length,0))
test('open holding',()=>assert.equal(simulate({end:data[3].date}).winRate,null))
test('future changes preserve prefix',()=>{
  const rows=structuredClone(data)
  rows[4].open=10
  assert.deepEqual(simulate({},rows).points.slice(0,4),simulate().points.slice(0,4))
})
test('invalid range',()=>assert.throws(()=>simulate({start:'2024-01-06'})))
test('missing condition',()=>assert.throws(()=>simulate({},data,{...graph,buy:[]})))
test('conflict',()=>assert.equal(simulate({},data,{...graph,sell:graph.buy}).trades.length,0))
test('split adjustment',()=>assert.deepEqual(parseCSV('date,open,close,adjusted_close\n2024-01-02,100,100,50\n2024-01-03,50,50,50').map(r=>r.open),[50,50]))
test('bad rows',()=>{
  for(const row of ['2024-02-30,1,1','2024-01-02,0,2','2024-01-03,1,1\n2024-01-03,2,2'])
    assert.throws(()=>parseCSV('Date,Open,Close\n'+row))
})
test('full demo repeatability and nonnegative ledger',()=>{
  const rows=demo(),opts={start:rows[0].date,end:rows.at(-1).date}
  const r=simulate(opts,rows,example())
  assert.ok(r.trades.length>0&&r.trades.every(t=>t.cash>=0&&t.shares>=0))
  assert.deepEqual(r,simulate(opts,rows,example()))
})
test('equal averages do not cross',()=>{
  const rows=data.map((r,i)=>({...r,close:[100,99.99,99.99,120,130][i]}))
  assert.deepEqual(simulate({},rows).trades.map(t=>t.date),['2024-01-05'])
})
test('exact budget buys whole units for both series',()=>{
  const rows=data.map(r=>({...r,open:10.13}))
  const r=simulate({capital:1013},rows)
  assert.equal(r.trades[0].qty,100)
  assert.equal(r.points[0].benchmark,10000)
  assert.equal(simulate({capital:1012.999},rows).trades[0].qty,99)
})
test('ambiguous adjustments rejected',()=>{
  assert.throws(()=>parseCSV('Date,Open,Close,Adj Close,adjusted_close\n2024-01-02,100,100,50,25'),/adjusted/i)
})
test('combined costs on entry, exit and held benchmark',()=>{
  const r=simulate({fee:1.25,bps:100})
  // 98 shares at $101, then sold at $108.90. Benchmark stays invested.
  assert.equal(r.trades[0].qty,98)
  assert.equal(r.points.at(-1).benchmark,10880.75)
  assert.ok(Math.abs(r.points.at(-1).equity-10771.7)<1e-8)
  assert.equal(simulate({fee:10000}).skipped,1)
})
