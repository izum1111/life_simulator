<script setup lang="ts">
import {computed} from 'vue'
import {bg,prop,avatar,scenes} from './art.ts'
import type { Scene } from '../content/shape.ts'
const props=defineProps<{scene:Scene,age:number}>()
const stage=computed(()=>scenes[props.scene])
</script>
<template>
  <div class="stage" :class="stage.image" aria-hidden="true">
    <div class="artboard" :style="{'--floor':stage.floor+'%'}">
      <img class="scene" :key="stage.image" :src="bg(stage.image)" alt="">
      <img v-if="stage.left" class="sprite left" :class="{cart:stage.left==='milktea_cart'}" :src="prop(stage.left)" alt="">
      <img v-if="stage.right" class="sprite right" :src="prop(stage.right)" alt="">
      <img class="actor sprite" :class="{small:age===1,toddler:age===3}" :key="age" :src="avatar(age)" alt="">
    </div>
  </div>
</template>
