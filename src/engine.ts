import { band } from '../content/band.ts'
import { food } from '../content/food.ts'
import { light } from '../content/light.ts'
import { train } from '../content/train.ts'
import { challenges } from '../content/challenges.ts'
import { openings, passages } from '../content/interludes.ts'
import type { Beat, Ending, Scene, Side } from '../content/shape.ts'

export const routes = { band, food, light, train }
export type Road = keyof typeof routes
export const roads = Object.keys(routes) as Road[]
export const talents = [
  { name: '自来熟', stat: '魅力', icon: 'mirror', desc: '列车还没开，你已经认了两个干妈。' },
  { name: '过目不忘', stat: '智力', icon: 'book', desc: '出生第一天，你记住了护士的工号。' },
  { name: '精力过剩', stat: '体质', icon: 'heart_full', desc: '全家轮流哄睡。你赢了。' },
  { name: '小有家底', stat: '家境', icon: 'coin', desc: '压岁钱有人保管，竟然真的还你了。' },
]
export const toys = {
  guitar: { name: '小吉他', prop: 'acoustic_guitar', result: '你一屁股坐上琴弦，弹出了人生第一个和弦。外婆坚持说是大调。', return: '琴箱里还夹着外婆写的三个字，“会弹了”。落款是你满周岁那天。' },
  flask: { name: '保温壶', prop: 'thermos', result: '你两只手抱住空壶不放。外婆笑得直拍桌子，说这孩子出远门也记得喝口热的。', return: '你摇了摇壶，里面叮当响。原来外婆把你第一颗掉下来的乳牙藏在壶盖里。' },
  radio: { name: '收音机', prop: 'vintage_radio', result: '你抱住收音机，旋钮拧到两台之间。外婆凑过来，跟你一起听了十分钟的海浪声。', return: '旋钮还卡在两个台中间。你终于听懂了，外婆以前说的海浪声，就是收音机的沙沙声。' },
}
type Toy = keyof typeof toys
export type Run = { date: string, points: number[], choices: string[], version?: 2, frame?: number }
export type Option = { id: string, label: string, result: string, locked?: string, special?: string, prop?: string, side?: Side }
export type Moment = { age: number, title: string, scene: Scene, prompt: string, options: Option[] }
export type Memory = { age: number, title: string, choice: Option, scene: Scene, auto?: boolean }
export type Finish = Ending & { id: string, summary: string, epilogue: string, hint: string }
export type State = { current?: Moment, past: Memory[], road?: Road, ending?: Finish }
const gifts = [
  ['邀请老站长来讲怪事','老站长喝了两杯茶才松口。他的值班表里，每年都有一趟零点车。'],
  ['破解旧时刻表的暗号','你把每页空着的那一格重叠起来，透光一看，正是零点的站钟。'],
  ['挪开铁柜，找找背后的暗格','柜子后面有张发黄的合照。零点的钟下，橘猫戴着一顶站长帽。'],
  ['买下旧钟，请师傅修好','师傅说这钟有十三个报时齿轮。多出来那个，只在生日的零点转一圈。'],
]
export function today() {
  return new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Shanghai'}).format(new Date())
}
export function talentOf(date: string) {
  return Math.floor(Date.parse(date) / 86400000) % 4
}
export function strongest(points: number[], date: string) {
  const values = points.map((n,i)=> n + (i === talentOf(date) ? 10 : 0))
  return Math.max(...values) >= 40 ? values.indexOf(Math.max(...values)) : -1
}
export function redistribute(points: number[], i: number, value: number) {
  const next = points.slice()
  next[i] = Math.min(100, Math.max(0, Math.round(value)))
  let delta = next[i] - points[i]
  // Move points one at a time, protecting other investments from abrupt jumps.
  while (delta) {
    const indices = [0,1,2,3].filter(k=>k!==i)
    const k = indices.sort((a,b)=>Math.sign(delta)*(next[b]-next[a]))[0]
    next[k] -= Math.sign(delta)
    delta -= Math.sign(delta)
  }
  return next
}
function childhood(run: Run): Moment[] {
  const best = strongest(run.points,run.date)
  return [
    {age: 1, title:'抓周那一天', scene:'home', prompt:'你在海风站旁的老房子里长大。今天满周岁，管失物招领的外婆把三件旧宝贝排在你面前。亲戚们悄悄押起了宝。', options:
      Object.entries(toys).map(([id,t])=>({id,label:'抓住'+t.name,prop:t.prop,result:t.result}))},
    {age: 7, title:'不肯让座的猫', scene:'platform', prompt:'放学后，你和阿满来站前等外婆。一只橘猫独占了整条长椅，爪下压着半张发亮的车票。阿满却盯着椅子底下的铁盒。', options:[
      {id:'ticket',label:'用半根烤肠换那张票',result:'橘猫连竹签也想拿走。半张票上写着你的生日，发车时间是零点。'},
      {id:'box',label:'跟阿满一起探探铁盒',result:'盒里是历年的寻物启事。阿满找到一张自己丢的，上面画着一颗门牙。你们把铁盒交给外婆。'},
    ]},
    {age:12,title:'多出来的一声报站',scene:'school',prompt:'最后一节自习，学校广播忽然串进车站的声音。“零点列车，请……”滋啦一声，又断了。阿满把录音机推过来。',options:[
      {id:'tape',label:'倒回磁带，听完那句话',result:'把带速调慢，听见一句“请于生日当天候车”。广播室老师借你保管这盘带子。'},
      {id:'ledger',label:'回家问外婆，翻旧登记册',result:run.choices.includes('box')?'你们找回当年的铁盒，里面多了本登记册。外婆说，寄存和取走都要签名。她把本子交给了你。':'外婆没接话，只把一本登记册交给你。扉页写着，再小的失物，也要见到签名才准带走。'},
    ]},
    {age:16,title:'旧站清仓',scene:'desk',prompt:'暑假，你来帮外婆整理失物招领室。明天旧柜就要搬走，阿满问你，最后一个下午，最想弄明白哪件事？',options:[
      {id:'letter',label:'找到那封没寄出去的信的主人',result:'查了一下午，收信人是外婆。她看完信，说年轻时的自己写字真好看。'},
      {id:'bell',label:'修好柜台上那只哑铃铛',result:'叮的一声，门口有人习惯性掏出了票。外婆把铃铛装进你书包，说以后回家就摇这个。'},
      ...(best>=0?[{id:'gift',label:gifts[best][0],result:gifts[best][1],special:talents[best].stat+' 40+'}]:[]),
    ]},
  ]
}

function departure(ids: string[]): Moment {
  const clues = ['ticket','tape','gift'].filter(c=>ids.includes(c)).length
  return {age:18,title:'今天，往哪儿去？',scene:'platform',
    prompt:'十八岁生日，阿满帮你把箱子提到站前。外婆照例问，要去哪儿？'+(clues>=2?'你终于对上了那班车的时间。站钟下面，橘猫朝你眨了眨眼。':'你翻了两遍时刻表，没找到传说里的零点列车。'),
    options: roads.map(id=>({id,label:routes[id].depart[0],result:routes[id].depart[1],
      ...(id==='train'?(clues>=2?{special:'奇遇'}:{locked:'零点列车线索 '+clues+'/2 · 留意橘猫和广播'}):{})}))}
}
function chapter(age: number, beat: Beat, ids: string[]): Moment {
  const options: Option[] = beat.options.map(([label,result],i)=>({id:i?'b':'a',label,result,side:i as Side}))
  const extra=beat.extra
  if (extra && ids.includes(extra.requires)) options.push({id:'extra',label:extra.label,result:extra.result,side:extra.side,special:'旧物'})
  return {age, title:beat.title,scene:beat.scene,prompt:beat.prompt,options}
}
function challenge(road: Road, variant: Side, ids: string[]): Moment {
  const c=challenges[road]
  const options:Option[]=c.tactics.map((label,i)=>({id:i?'second':'first',label,result:i===variant?c.win[variant]:c.lose[variant]}))
  const alt=c.alternative
  if(ids.includes(alt.need)) options.push({id:'old',label:alt.label,result:alt.result,special:'旧物'})
  return {age:35,title:c.title,scene:c.scene,prompt:c.objection[variant],options}
}
function oldAge(toy: Toy, ids:string[]): Moment {
  const item=toys[toy]
  return {age:68,scene:'home',title:'柜子最底下一层',prompt:(ids.includes('bell')?'你摇了摇当年修好的铃铛。':'阿满陪你回老房子收拾旧物。')+'你翻出周岁时抓到的'+item.name+'。'+item.return,options:[
    {id:'give',label:'摆回红布上，等下一个孩子来选',result:'满周岁的邻家小孩也一把抓住了'+item.name+'。你听见自己说出了当年外婆挂在嘴边的那句，“有眼光！”'},
    {id:'keep',label:'留在身边，和外婆的照片放在一起',result:'你把'+item.name+'和外婆的老照片摆在一起，按下快门。玻璃映出了你的笑，眼角跟她一模一样。'},
  ]}
}

function majority(act: Memory[]): Side {
  return act.filter(m=>m.choice.side===1).length>=2?1:0
}
export function finishId(road: Road, i: number, j: number) { return road+'-'+i+j }

// Content is evaluated only up to the next unresolved choice. Replay never trusts
// cached flags, outcomes or an ending submitted by the UI.
export function replay(run: Run): State {
  const {points,date,choices}=run
  if(!/^20\d\d-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
     points.length!==4 || points.some(x=>!Number.isInteger(x)||x<0) || points.reduce((x,y)=>x+y,0)!==100 ||
     !Array.isArray(choices)) throw Error('存档开局数据错误')
  if(run.version === 2) return story(run)
  // Existing saves keep the exact rules under which those choices were made.
  const state: State={past:[]}
  const past=state.past
  const ids:string[]=[]
  function play(m:Moment) {
    if(ids.length===choices.length) {state.current=m;return false}
    const choice=m.options.find(o=>o.id===choices[ids.length] && !o.locked)
    if(!choice) throw Error('存档选择与剧情不符，年龄 '+m.age)
    ids.push(choice.id)
    past.push({age:m.age,title:m.title,choice,scene:m.scene})
    return true
  }
  for(const m of childhood(run)) if(!play(m)) return state
  if(!play(departure(ids))) return state
  const road=state.road=ids.at(-1) as Road
  const route=routes[road]
  const toy=ids[0] as Toy
  for(const [i,beat] of route.young.entries()) if(!play(chapter([23,27,32][i],beat,ids))) return state
  const first=majority(past.slice(-3))
  const issue: Side = ids.includes('letter') ? 0 : ids.includes('bell') ? 1 : (talentOf(date)%2) as Side
  const encounter=challenge(road,issue,ids)
  if(past.at(-1)!.choice.side!==first) encounter.prompt=route.pivot[first]+encounter.prompt
  if(!play(encounter)) return state
  const response=ids.at(-1)
  const won=response==='old'||response===(issue?'second':'first')
  for(const [i,beat] of route.mature[first].entries()) if(!play(chapter([39,48,57][i],beat,ids))) return state
  const second=majority(past.slice(-3))
  if(!play(oldAge(toy,ids))) return state
  let epilogue=''
  if(won) {
    const c=challenges[road]
    if(!play(chapter(72,c.reunion,ids))) return state
    const reunion=past.at(-1)!.choice.side!
    if(!play(chapter(86,c.farewell[reunion],ids))) return state
    epilogue=c.epilogue[reunion]
  }
  if(ids.length!==choices.length) throw Error('存档包含结局之后的选择')
  state.ending={...route.endings[first][second],id:finishId(road,first,second),epilogue,
    summary:route.directions[0][first]+' → '+route.directions[1][second],
    hint:road!=='train'&&!ids.includes('ticket')?'七岁那年，拿半根烤肠跟猫换张票试试。':route.endings[first][second?0:1].clue}
  return state
}

/** One memory is one visible scene. Only deliberate decisions consume an input. */
function story(run: Run): State {
  const state: State={past:[]}
  const ids:string[]=[]
  function show(age:number,scene:Scene,title:string,result:string) {
    state.past.push({age,scene,title,choice:{id:'scene',label:'',result},auto:true})
  }
  function ask(m:Moment):Option|undefined {
    if(ids.length===run.choices.length) {
      state.current=m
      return
    }
    const choice=m.options.find(o=>o.id===run.choices[ids.length] && !o.locked)
    if(!choice)throw Error('无效选择，年龄 '+m.age)
    ids.push(choice.id)
    state.past.push({age:m.age,scene:m.scene,title:m.title,choice})
    return choice
  }

  const [grab,cat]=childhood(run)
  grab.prompt='海风站旁，外婆把三件旧宝贝摆在红布上。你先伸手去够哪一件？'
  grab.options.forEach(o=>o.label=toys[o.id as Toy].name)
  const toy=ask(grab)?.id as Toy|undefined
  if(!toy)return state
  show(3,'desk','外婆的工作','外婆管着海风站的失物招领室。你也想帮忙，头一天就把自己的'+toys[toy].name+'交了上去，第二天又郑重地领了回来。')
  const friend=ask(cat)
  if(!friend)return state
  const ticket=friend.id==='ticket'
  const best=strongest(run.points,run.date)
  const ledger=ticket ? best>=0 : toy!=='radio'
  if(ledger) {
    show(12,'school','登记册上的空白','学校广播串进一声“零点列车”。你跑去问外婆，她递来一本旧登记册。每年你生日那天，最后一行都空着。')
  } else {
    show(12,'school','多出来的一声报站','校广播里混进了一声汽笛。你倒回磁带，调慢带速。杂音里有人说，“零点列车，请于生日当天候车。”老师把磁带留给了你。')
  }
  const clues=[...ids,ledger?'ledger':'tape']
  if(best>=0) {
    show(16,'desk',gifts[best][0],gifts[best][1])
    clues.push('gift')
  } else if(ticket) {
    show(16,'platform','那半张票','暑假去车站帮忙，你把儿时的半张票贴在站钟底下。票上的时间和那盘磁带对上了。橘猫伸了个懒腰，竟然朝你点了点头。')
  } else {
    show(16,'desk','铁盒里的信','帮外婆清理旧柜，你又见到阿满发现的那只铁盒。里面有一封外婆写给自己的信。“有空坐趟车，去看看海的另一边。”')
  }
  const departureScene=departure(clues)
  departureScene.options=departureScene.options.filter(o=>!o.locked)
  const tickets:Record<Road,[string,string]>={band:['加入乐队','acoustic_guitar'],food:['面馆学徒','thermos'],light:['去修灯塔','vintage_radio'],train:['零点列车','orange_cat']}
  for(const o of departureScene.options) [o.label,o.prop]=tickets[o.id as Road]
  const destination=ask(departureScene)
  if(!destination)return state
  const road=state.road=destination.id as Road
  const route=routes[road]
  const c=challenges[road]
  state.past.at(-1)!.scene=road

  const job=chapter(23,route.young[0],clues)
  // A keepsake enriches the corresponding action without adding another row.
  const extra=job.options[2]
  if(extra){job.options=job.options.slice(0,2);job.options[extra.side!]=extra}
  const early=ask(job)
  if(!early)return state
  const first=early.side!
  const arc=passages[road][first]
  show(27,...arc.early[0])
  show(32,...arc.early[1])

  const issue:Side=ticket?0:1
  const encounter=challenge(road,issue,clues)
  const keepsake=encounter.options[2]
  if(keepsake){
    encounter.options=encounter.options.slice(0,2)
    encounter.options[issue]=keepsake
  }
  const reply=ask(encounter)
  if(!reply)return state
  const won=reply.id==='old'||reply.id===(issue?'second':'first')
  const later=route.mature[first]
  show(39,later[0].scene,later[0].title,openings[road][first])
  const turn=ask(chapter(48,later[1],clues))
  if(!turn)return state
  const second=turn.side!
  show(57,...arc.later[second])
  show(68,'home','柜子最底下一层','阿满陪你收拾老房子。你翻出周岁时抓到的'+toys[toy].name+'。'+toys[toy].return)
  let epilogue=''
  if(won) {
    const reunion=ask(chapter(72,c.reunion,clues))
    if(!reunion)return state
    const branch=reunion.side!
    const memory=c.farewell[branch]
    // Resolve the reunion as a written coda without another question.
    show(86,memory.scene,memory.title,laterLife[road][branch])
    epilogue=c.epilogue[branch]
  }
  if(ids.length!==run.choices.length)throw Error('结局之后还有选择')
  state.ending={...route.endings[first][second],id:finishId(road,first,second),epilogue,
    summary:route.directions[0][first]+' → '+route.directions[1][second],
    hint:road!=='train'&&!ticket?'七岁那年，拿半根烤肠跟猫换张票试试。':route.endings[first][second?0:1].clue}
  return state
}

const laterLife:Record<Road,[string,string]>={
  band:['矮凳上的小姑娘长大了，办了一场只卖儿童票的演出。她牵你进门，仔细叮嘱你，走丢了就在这里等。','老鼓手约你一起从缓坡上台。你们用了一整首歌走到台中央，观众也拍了一整首歌。'],
  food:['摊位上的小伙子带出了一帮徒弟。你故意点了碗没有面条的面。徒弟端来汤，附了双筷子，说万一捞得到呢。','阿婆请你看露天电影。片子放到一半，周围的人都闻到了花生香。你俩还是没忍住出摊。'],
  light:['那个答话的小姑娘当上了船长。首航经过海风站，特意给你放了一段现场的浪声。有人听完说，这就是小时候家门口的声音。','老台长捎来一盘磁带，B 面写着“不许笑”。里面是他试唱片头曲的十七次尝试。你听到第三次就破了功。'],
  train:['每个生日，你只舍得放出几颗流星。最后两颗你和橘猫一人一颗。猫许了两条鱼，发现少许了好几条，懊悔得满车厢打滚。','你带着小鱼干上车。包裹里跳出一声轻轻的猫叫。原来是初遇那年，它没好意思打的招呼。你认认真真回了一声喵。'],
}

