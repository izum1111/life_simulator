import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {replay, roads, routes, talentOf, strongest, finishId, redistribute} from '../src/engine.ts'
import {scenes, bg, prop, avatar} from '../src/art.ts'
import {challenges} from '../content/challenges.ts'

const date='2026-12-16'
const basic={date,points:[25,25,25,25],choices:[]}
const complete=new Set(roads.flatMap(id=>routes[id].endings.flat().map((_,i)=>finishId(id,i>>1,i%2))))
function exists(path){assert.ok(existsSync('public/'+path),'missing '+path)}
test('all listed scene backgrounds, props and avatar stages exist',()=>{
  for(const spec of Object.values(scenes)){
    exists(bg(spec.image))
    for(const k of [spec.left,spec.right]) if(k)exists(prop(k))
  }
  for (const age of [1,3,7,16,23,45,68]) exists(avatar(age))
})
test('allocation stays integer and sums to 100, unlocked options respond to points',()=>{
  let points=basic.points
  for(let i=0;i<200;i++){
    points=redistribute(points,i%4,(i*73)%101)
    assert.equal(points.reduce((a,b)=>a+b),100)
    assert.ok(points.every(x=>Number.isInteger(x)&&x>=0&&x<=100))
    assert.equal(points[i%4],(i*73)%101)
  }
  assert.equal(strongest(basic.points,date),-1)
  for (let i=0;i<4;i++) {
    const start=redistribute(basic.points,i,50)
    assert.equal(strongest(start,date),i)
    assert.ok(replay({...basic,points:start,choices:['guitar','ticket','ledger','gift']}).current.options[3].special)
  }
})
test('bad input, a locked route, and extra actions are rejected',()=>{
  for(const spec of [{points:[100,10,0,0]}, {points:[-1,1,100,0]}, {choices:['cat']},
    {choices:['guitar','box','ledger','gift']},{choices:['guitar','box','ledger','bell','train']},
    {choices:['guitar','box','ledger','bell','food','extra']},
    {choices:['guitar','box','ledger','bell','food','a','a','a','first','a','a','a','give','a']}])
    assert.throws(()=>replay({...basic,...spec}))
})
test('each day and the same balanced opening permit all endings, with either result in the encounter',()=>{
  const gifts=new Set()
  for(let d=14;d<=17;d++){
    const date='2026-12-'+d
    gifts.add(talentOf(date))
    for(const road of roads) for(const first of [0,1]) for(const second of [0,1]) {
      for(const win of [false,true]) {
        const a=first?'b':'a',b=second?'b':'a'
        const choices=['guitar','ticket','tape','letter',road,a,a,'a',win?'first':'second',b,b,'a','give']
        if(win) choices.push('b','a')
        const s=replay({...basic,date,choices})
        assert.equal(s.ending.id,finishId(road,first,second))
        assert.equal(!!s.ending.epilogue,win)
        assert.deepEqual(s.past.map(p=>p.age),[1,7,12,16,18,23,27,32,35,39,48,57,68,...win?[72,86]:[]])
      }
    }
  }
  assert.equal(gifts.size,4)
})
test('all valid branches in one fixed high-stat opening terminate, including item and encounter variants',()=>{
  const data={...basic,points:[10,60,15,15],choices:[]}
  const outcomes=new Map()
  const issues=new Set()
  let leaves=0, extended=0, min=Infinity, max=0
  const samples=new Set()
  function walk(chars=0) {
    const {current:m,ending,road,past}=replay(data)
    if(!m){
      const longer=!!ending.epilogue
      if(![13,15].includes(past.length)||longer!==(past.length===15)||!scenes[ending.scene])throw Error(JSON.stringify(data))
      outcomes.set(ending.id,(outcomes.get(ending.id)||0)+1)
      leaves++
      if(longer)extended++
      chars+=ending.text.length+ending.quote.length+ending.epilogue.length
      min=Math.min(min,chars)
      max=Math.max(max,chars)
      return
    }
    if(!scenes[m.scene]||past.length>=15||(past.at(-1)?.age||0)>=m.age||m.options.filter(o=>!o.locked).length<2)throw Error(JSON.stringify(data))
    if(m.age===35){
      const issue=challenges[road].objection.findIndex(q=>m.prompt.endsWith(q))
      assert.notEqual(issue,-1)
      issues.add(road+issue)
      const [x,y,z]=past.slice(-3).map(m=>m.choice.side)
      if(x===y&&x!==z)assert.ok(m.prompt.startsWith(routes[road].pivot[x]))
      else assert.equal(m.prompt,challenges[road].objection[issue])
    }
    for(const o of m.options){
      if(o.locked)continue
      if(!o.result||!o.label||o.label.includes('undefined'))throw Error(o.id)
      if(o.prop&&!samples.has(o.prop)){exists(prop(o.prop));samples.add(o.prop)}
      data.choices.push(o.id)
      walk(chars+m.prompt.length+m.options.map(p=>p.label).join('').length+o.result.length)
      data.choices.pop()
    }
  }
  walk()
  assert.equal(issues.size,8)
  assert.deepEqual(new Set(outcomes.keys()),complete)
  assert.equal(new Set(roads.flatMap(r=>routes[r].endings.flat().map(e=>e.name))).size,complete.size)
  console.log({leaves,extended,regular:leaves-extended,min,max,endingCount:outcomes.size})
})

test('new stories: all choices, no artificial votes, every ending with both encounter outcomes',()=>{
  const days=['2026-12-14','2026-12-15','2026-12-16','2026-12-17']
  const starts=[basic.points,...[0,1,2,3].map(i=>redistribute(basic.points,i,60))]
  let paths=0,min=Infinity,max=0,short=Infinity,long=0
  const reached=new Set()
  const keys=new Set()
  for(const day of days) for(const points of starts) {
    const run={version:2,date:day,points,choices:[]}
    const byResult=[new Set(),new Set()]
    function visit(chars) {
      const {current,past,ending,road}=replay(run)
      assert.deepEqual(past.filter(m=>!m.auto).map(m=>m.choice.id),run.choices)
      if(current){
        assert.ok(current.options.length>=2)
        if(![1,18].includes(current.age))assert.equal(current.options.length,2)
        if(current.age===35){
          assert.equal(current.options.length,2)
          const index=challenges[road].objection.indexOf(current.prompt)
          reached.add(road+index)
          if(current.options.some(o=>o.id==='old'))keys.add(road)
        }
        for(const o of current.options) {
          assert.ok(!o.locked)
          if(o.prop)exists(prop(o.prop))
          run.choices.push(o.id)
          visit(chars+current.prompt.length+current.options.map(a=>a.label).join('').length)
          run.choices.pop()
        }
        return
      }
      const longer=!!ending.epilogue
      const ages=[1,7,18,23,35,48,...longer?[72]:[]]
      assert.deepEqual(past.filter(m=>!m.auto).map(m=>m.age),ages)
      assert.deepEqual(past.map(m=>m.age),[1,3,7,12,16,18,23,27,32,35,39,48,57,68,...longer?[72,86]:[]])
      assert.equal(past.filter(m=>m.age===35).length,1)
      assert.ok(past.every(m=>scenes[m.scene]&&m.choice.result&&!m.choice.result.includes('undefined')))
      const decisions=past.filter(m=>!m.auto)
      assert.equal(ending.id,finishId(road,decisions[3].choice.side,decisions[5].choice.side))
      const playtime=past.reduce((n,m)=>n+Math.min(11800,Math.max(5200,1500+m.choice.result.length*165)),0)
      chars+=past.reduce((n,m)=>n+m.choice.result.length,0)+ending.text.length+ending.epilogue.length+ending.quote.length
      min=Math.min(min,chars)
      max=Math.max(max,chars)
      short=Math.min(short,playtime)
      long=Math.max(long,playtime)
      byResult[Number(longer)].add(ending.id)
      paths++
    }
    visit(0)
    for (const endings of byResult)assert.deepEqual(endings,complete)
  }
  assert.equal(reached.size,8)
  assert.equal(keys.size,4)
  console.log({paths,min,max,minAutoSeconds:short/1000,maxAutoSeconds:long/1000})
})

test('versions: previous saves remain playable and a current save never silently chooses a locked train',()=>{
  const legacy={...basic,choices:['guitar','box']}
  assert.equal(replay(legacy).current.age,12)
  assert.equal(replay({...legacy,version:2}).current.age,18)
  assert.throws(()=>replay({...legacy,version:2,choices:['guitar','box','train']}))
  const picked={...basic,version:2,choices:['guitar','ticket','train','a','first','a','b']}
  assert.equal(replay(picked).ending.id,'train-00')
  assert.throws(()=>replay({...picked,choices:[...picked.choices,'b']}))
})
