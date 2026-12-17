<script setup lang="ts">
import { computed, nextTick, ref, watch, onUnmounted } from 'vue'
import { icon, prop, avatar } from './art.ts'
import { finishId, redistribute, replay, roads, routes, strongest, talentOf, talents, today, type Option, type Run } from './engine.ts'
import { loadLibrary, playSound, saveLibrary } from './save.ts'
import Coast from './Coast.vue'
import Logo from './Logo.vue'
import Stage from './Stage.vue'

const loaded=loadLibrary()
const library=ref(loaded.data)
const warning=ref(loaded.error)
const view=ref<'home'|'create'|'play'>('home')
const modal=ref<'help'|'book'|'diary'|'restart'|''>('')
const dialog=ref<HTMLDialogElement>()
const page=ref<HTMLElement>()
const diary=ref<Run>()
const day=ref(today())
const points=ref([25,25,25,25])
const gift=computed(()=>talentOf(day.value))
const best=computed(()=>strongest(points.value,day.value))
const game=computed(()=>library.value.run ? replay(library.value.run):undefined)
const frame=computed(()=>game.value?.past[library.value.run?.frame??-1])
const current=computed(()=>frame.value?undefined:game.value?.current)
const ending=computed(()=>frame.value?undefined:game.value?.ending)
const previous=computed(()=>game.value?.past.at(-1))
const record=computed(()=>{
  if(!diary.value)return
  const result=replay(diary.value)
  if(diary.value.frame!==undefined) {
    result.past=result.past.slice(0,diary.value.frame+1)
    result.ending=undefined
  }
  return result
})
const playing=computed(()=>view.value==='play' && !ending.value)
const moment=computed(()=>frame.value??current.value)
const paused=ref(false)
const hidden=ref(document.hidden)
function visibility(){hidden.value=document.hidden}
document.addEventListener('visibilitychange',visibility)
onUnmounted(()=>document.removeEventListener('visibilitychange',visibility))
const progress=ref(0)
const active=computed(()=>!!frame.value && playing.value && !paused.value && !hidden.value && !modal.value)
watch(frame,()=>{progress.value=0;paused.value=false})
watch([frame,active],([scene,enabled],_,clear)=>{
  if(!enabled||!scene)return
  const duration=Math.min(11800,Math.max(5200,1500+scene.choice.result.length*165))
  let last=performance.now()
  const timer=setInterval(()=>{
    const now=performance.now()
    progress.value+=(now-last)/duration
    last=now
    if(progress.value>=1) advance(false)
  },60)
  clear(()=>clearInterval(timer))
})
const total=roads.reduce((n,r)=>n+routes[r].endings.flat().length,0)
const count=computed(()=>Object.keys(library.value.collected).length)
const seen=ref(false)
const chapter=computed(()=>{
  const road=game.value?.road
  return road ? routes[road].name : (moment.value?.age??0)<12 ? '海边童年' : '少年时光'
})
const screenName=computed(()=>view.value==='create'?'人生起点':ending.value?'人生回望':chapter.value)
function save() {
  if(!saveLibrary(library.value)) warning.value='本机存档不可用，本次进度仅在当前页面保留'
}
function beep(...notes:number[]) { if(library.value.sound)playSound(notes) }
function toggleSound(){ library.value.sound=!library.value.sound; save(); beep(523,784) }
function open(key:typeof modal.value, run?:Run) {
  diary.value=run
  modal.value=key
  if(!dialog.value?.open)dialog.value?.showModal()
  nextTick(()=>{if(dialog.value) dialog.value.scrollTop=0})
}
function close() {dialog.value?.close();modal.value=''}
function resetScroll() {
  window.scrollTo(0,0)
  if(page.value) page.value.scrollTop=0
}
watch([view,moment],()=>nextTick(resetScroll))
function create() {
  close()
  points.value=[25,25,25,25]
  day.value=today()
  view.value='create'
  beep(392,523,659)
}
function start() {
  if(today()!==day.value){day.value=today();return}
  library.value.run={date:day.value,points:[...points.value],choices:[],version:2}
  save()
  view.value='play'
  beep(523,659,784,1046)
}
let lastChoice=-Infinity
function choose(option: Option) {
  if (option.locked || !library.value.run || !current.value?.options.includes(option) || performance.now()-lastChoice<220) return
  lastChoice=performance.now()
  const run=library.value.run
  const startAt=game.value!.past.length
  run.choices.push(option.id)
  if(run.version===2)run.frame=startAt
  commit(run)
}
function advance(skip:boolean) {
  const run=library.value.run
  if(!run || run.frame===undefined || !frame.value)return
  if(skip||run.frame+1>=game.value!.past.length)delete run.frame
  else run.frame++
  if(run.frame===undefined)commit(run)
  else save()
}
function commit(run:Run){
  const end=ending.value
  if(end){
    seen.value=!!library.value.collected[end.id]
    library.value.collected[end.id]={...run,choices:[...run.choices]}
    beep(523,659,784,1046,1318)
  } else if(current.value?.age===35) beep(392,330,262)
  else if(frame.value||!run.version) beep(523,659)
  save()
}
function goHome() {view.value='home'; beep(440,330)}
function move(index:number,event:Event) {
  const input=event.target as HTMLInputElement
  points.value=redistribute(points.value,index,input.valueAsNumber)
}
</script>

<template>
  <div class="game" :class="view">
    <Coast v-if="view==='home'"/>
    <nav>
      <button v-if="view!=='home'" aria-label="回到首页" class="square" @click="goHome">
        <svg viewBox="0 0 16 16"><path d="M7 1h2v2h2v2h2v2h2v2h-2v6H9v-5H7v5H3V9H1V7h2V5h2V3h2z"/></svg>
      </button>
      <strong v-if="view!=='home'" class="navtitle">{{screenName}}</strong>
      <div class="tools">
        <button v-if="view==='play'" class="square" aria-label="人生足迹" @click="open('diary',library.run)"><img :src="icon('book')" alt=""></button>
        <button v-else class="square help" aria-label="玩法说明" @click="open('help')">?</button>
        <button class="square" :aria-pressed="library.sound" :aria-label="library.sound?'关闭音效':'开启音效'" @click="toggleSound">
          <svg viewBox="0 0 18 16"><path d="M1 5h3V4h1V3h2V1h2v14H7v-2H5v-1H4v-1H1z"/><path v-if="library.sound" d="M11 5h2v6h-2zM14 2h2v2h1v8h-1v2h-2v-2h1V4h-1z"/><path v-else d="M11 5h2v2h2V5h2v2h-2v2h2v2h-2V9h-2v2h-2V9h2V7h-2z"/></svg>
        </button>
      </div>
    </nav>
    <p v-if="warning" class="warning" role="alert">{{warning}}</p>
    <main v-if="view==='home'" class="title-screen">
      <Logo/>
      <div class="travelers" aria-hidden="true">
        <img class="case" :src="prop('suitcase')" alt="">
        <img class="child" :src="avatar(7)" alt="">
        <img class="cat" :src="prop('orange_cat')" alt="">
      </div>
      <div class="menu">
        <button class="pixel yellow start" @click="moment ? view='play' : create()"><i class="arrow"></i>{{moment?'继续人生':'开始人生'}}</button>
        <button class="pixel book" @click="open('book')"><img :src="icon('book')" alt="">结局图鉴 <span>{{count}} / {{total}}</span></button>
        <button v-if="moment" class="link" @click="open('restart')">重新开局</button>
        <button v-else-if="ending" class="link" @click="view='play'">回看上一次人生</button>
      </div>
    </main>

    <main v-else class="desk" :class="{creation:view==='create',playing,watching:!!frame&&playing,legacy:playing&&!library.run?.version}">
      <Stage :scene="view==='create'?'platform':(moment?.scene||ending!.scene)" :age="view==='create'?7:(moment?.age||86)"/>
      <div v-if="playing && moment" class="age"><b>{{moment.age}}</b> 岁</div>
      <article class="paper" ref="page">
        <div v-if="view==='create'" class="inside setup">
          <div class="talent">
            <img :src="icon('chest_gold')" alt="">
            <div><small>今日天赋</small><h2>{{talents[gift].name}} <em>{{talents[gift].stat}} +10</em></h2></div>
          </div>
          <p>{{talents[gift].desc}}</p>
          <div class="row"><b>分配 100 点</b><button class="quiet" @click="points=[25,25,25,25]">恢复均衡</button></div>
          <label v-for="(attr,i) in talents" :key="i" class="stat">
            <img :src="icon(attr.icon)" alt=""><span>{{attr.stat}}</span>
            <input type="range" min="0" max="100" step="1" :value="points[i]" :aria-label="attr.stat" @input="move(i,$event)">
            <b>{{points[i]}}<em v-if="i===gift">+10</em></b>
          </label>
          <p class="caption">点数自动平衡。{{best>=0?'少年特长 · '+talents[best].stat:'最高项满 40 解锁特长。'}}</p>
          <button class="pixel yellow full" @click="start">就这样出生 <i class="arrow"></i></button>
        </div>
        <div v-else-if="frame" :key="'scene-'+frame.age" class="inside passage" aria-live="polite">
          <h2>{{frame.auto?frame.title:frame.age===18?chapter:frame.title}}</h2>
          <p>{{frame.choice.result}}</p>
          <div class="flow">
            <div class="meter"><i :style="{transform:'scaleX('+Math.min(progress,1)+')'}"></i></div>
            <div class="row">
              <button class="quiet" @click="paused=!paused">{{paused?'▶ 播放':'Ⅱ 暂停'}}</button>
              <button class="quiet" @click="advance(false)">下一幕 ›</button>
              <button class="quiet jump" @click="advance(true)">{{game?.current?'跳到选择':'看结局'}} »</button>
            </div>
          </div>
        </div>
        <div v-else-if="current" :key="current.age" class="inside story" aria-live="polite">
          <div v-if="previous && !library.run?.version" class="last"><span>{{previous.age}} 岁</span>{{previous.choice.result}}</div>
          <h2><em v-if="current.age===35" class="clash">交锋</em>{{current.title}}</h2>
          <p>{{current.prompt}}</p>
          <div class="answers" :class="{'object-picks':current.options.every(o=>o.prop),departure:current.age===18}">
            <button v-for="o of current.options" :key="o.id" class="choice" :class="{special:o.special}" :disabled="!!o.locked" @click="choose(o)">
              <img v-if="o.prop" :src="prop(o.prop)" alt="">
              <span>{{o.locked||o.label}}</span>
              <em v-if="o.special">{{o.special}}</em>
              <i v-if="!o.locked" class="arrow"></i>
            </button>
          </div>
        </div>
        <div v-else-if="ending" class="inside ending">
          <div class="talent"><img :src="icon('gold_medal')" alt=""><div><small>{{seen?'再次抵达':'解锁新结局'}} · {{count}} / {{total}}</small><h2>{{ending.name}}</h2></div></div>
          <p class="summary">{{ending.summary}}</p>
          <p v-if="ending.epilogue">{{ending.text}}</p>
          <p v-if="!library.run?.version" class="last"><span>{{previous?.age}} 岁</span>{{previous?.choice.result}}</p>
          <p>{{ending.epilogue||ending.text}}</p>
          <p class="quote">{{ending.quote}}</p>
          <p class="caption">下一次 · {{ending.hint}}</p>
          <div class="row"><button class="pixel book" @click="open('book')">结局图鉴</button><button class="pixel yellow" @click="create">再来一生</button></div>
        </div>
      </article>
    </main>

    <dialog ref="dialog" class="paper modal" @cancel="modal=''" @click.self="close">
      <div class="inside">
        <header><button v-if="modal==='diary' && diary!==library.run" class="quiet" @click="open('book')">‹ 图鉴</button>
          <h2>{{({book:'结局图鉴',help:'怎么玩',restart:'重新开局',diary:'人生足迹','':''})[modal]}}</h2>
          <button class="square close" aria-label="关闭" @click="close">×</button>
        </header>
        <template v-if="modal==='help'">
          <p>在海风站长大。新的一生只要做六次决定，有时还会多一次。故事自己往前走，遇到选择会停下来。随时可以暂停，或跳到下一次选择。</p>
          <h3>同一天赋，不同人生</h3>
          <p>天赋每天按北京时间更新。拖动属性可以改变擅长的事，也可以直接用默认分配出发。少年时留意不寻常的声音和小动物。</p>
          <h3>有些事要争一争</h3>
          <p>遇到交锋，仔细听对方担心什么。输赢都有后文。游戏没有倒计时，可以随时打开书本回看足迹。</p>
          <h3>想再试一条路？</h3>
          <p>每局自动保存在当前浏览器，本地试玩不限次数。图鉴里能查看每个结局最近一次的经历。清除浏览器数据会丢失记录。</p>
          <button class="pixel yellow full" @click="close">知道了</button>
        </template>
        <template v-if="modal==='restart'">
          <p>开始新人生后，当前 {{moment?.age}} 岁的进度会被替换，已经解锁的结局会保留。</p>
          <div class="row"><button class="pixel book" @click="close">保留进度</button><button class="pixel yellow" @click="create">重新开局</button></div>
        </template>
        <template v-if="modal==='book'">
          <p class="caption">已收集 {{count}} / {{total}}　点亮的结局可以回看。</p>
          <section v-for="road of roads" :key="road">
            <h3>{{road==='train' && !Object.keys(library.collected).some(k=>k.startsWith('train'))?'神秘去向 · 留意橘猫和广播':routes[road].name}}</h3>
            <div class="shelf">
              <template v-for="(e,i) in routes[road].endings.flat()" :key="i">
                <button v-if="library.collected[finishId(road,i>>1,i%2)]" class="entry" @click="open('diary',library.collected[finishId(road,i>>1,i%2)])">
                  <img :src="icon('gold_medal')" alt="">{{e.name}}
                </button>
                <div v-else class="entry missing"><img :src="icon('chest_iron')" alt="未解锁">{{e.clue}}</div>
              </template>
            </div>
          </section>
        </template>
        <template v-if="modal==='diary' && diary && record">
          <p class="caption">{{diary.date}} · {{talents[talentOf(diary.date)].name}}</p>
          <div class="row mini"><span v-for="(t,i) in talents" :key="i">{{t.stat}} {{diary.points[i]+(i===talentOf(diary.date)?10:0)}}</span></div>
          <template v-if="record.ending"><h3>{{record.ending.name}}</h3><p>{{record.ending.text}}{{record.ending.epilogue}}</p><p class="quote">{{record.ending.quote}}</p></template>
          <p v-if="!record.past.length">人生刚刚开始，抓周后会留下第一条足迹。</p>
          <section v-for="m in record.past" :key="m.age"><h3>{{m.age}} 岁　{{m.title}}</h3><strong>{{m.choice.label}}</strong><p>{{m.choice.result}}</p></section>
        </template>
      </div>
    </dialog>
  </div>
</template>
