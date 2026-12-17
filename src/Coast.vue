<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { bg } from './art.ts'

const canvas=ref<HTMLCanvasElement>()
const art=new Image()
function render() {
  const el=canvas.value
  if(!el || !art.naturalWidth || !el.clientHeight) return
  // The mobile scene has a palm on the left and lighthouse on the right.
  // Insert only open sky, water and the boardwalk between them on wider screens.
  const w=el.width=Math.max(540,Math.round(960*el.clientWidth/el.clientHeight))
  el.height=960
  const cx=el.getContext('2d')!
  cx.imageSmoothingEnabled=false
  if(w<640) {cx.drawImage(art,0,0,w,960);return}
  const scale=Math.min(1.4,w/640)
  const left=Math.round(270*scale),right=Math.round(213*scale)
  cx.drawImage(art,0,0,270,960,0,0,left,960)
  cx.drawImage(art,327,0,213,960,w-right,0,right,960)
  function span(sx:number,sw:number,y:number,h:number) {
    const length=w-left-right
    const count=Math.max(1,Math.round((length/(sw*scale)-1)/2)*2+1)
    for(let i=0;i<count;i++) {
      const a=left+Math.round(length*i/count),b=left+Math.round(length*(i+1)/count)
      cx.save()
      if (i%2) {cx.translate(a+b,0);cx.scale(-1,1)}
      cx.drawImage(art,sx,y,sw,h,a,y,b-a,h)
      cx.restore()
    }
  }
  span(270,57,0,481)
  span(226,101,481,207)
  span(172,155,688,272)
}
const observer=new ResizeObserver(render)
onMounted(()=>{art.onload=render;art.src=bg('seaside');observer.observe(canvas.value!)})
onBeforeUnmount(()=>observer.disconnect())
</script>
<template><canvas class="coast" ref="canvas" aria-hidden="true"></canvas></template>
