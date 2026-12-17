import type { Scene } from '../content/shape.ts'

export const img = (what: string) => './pack/'+what+'.png'
export const icon = (key: string) => img('icons/icon_'+key)
export const prop = (key: string) => img('props/prop_'+key)
export const bg = (key: string) => img('scenes_hd/'+key)
const figures=['01_baby','02_toddler','03_child','04_teen','05_young_adult','06_middle_aged','07_elder']
export function avatar(age: number) {
  const stage = [1,5,12,18,38,59].filter(max=>age>max).length
  return img('avatars/avatar_'+figures[stage])
}

// Use measured foot positions. The pack's shared 80% anchor misses some floors.
export const scenes: Record<Scene,{ image: string, floor: number, left?: string, right?: string, dark?: boolean }> = {
  home: {image:'home_old_apt',floor:75,left:'birthday_cake'},
  platform: {image:'station_day',floor:79,left:'orange_cat',right:'suitcase'},
  desk: {image:'home_old_apt',floor:75,left:'suitcase',right:'moving_box'},
  school: {image:'middle_classroom',floor:66,right:'boombox'},
  band: {image:'livehouse',floor:78,right:'acoustic_guitar'},
  festival: {image:'livehouse',floor:78,left:'boombox'},
  food: {image:'noodle_shop',floor:78},
  market: {image:'old_street',floor:78,left:'milktea_cart'},
  light: {image:'seaside',floor:81,right:'signpost'},
  tower: {image:'seaside',floor:81,right:'vintage_radio',left:'desk_globe'},
  train: {image:'station_midnight',floor:79,left:'orange_cat',right:'suitcase'},
  seat: {image:'station_midnight',floor:79,left:'suitcase',right:'orange_cat'},
}
