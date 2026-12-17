import { replay, type Run } from './engine.ts'

export type Library = { run?: Run, collected: Record<string, Run>, sound: boolean }
const key = 'seaside.v1'
export function loadLibrary(): { data: Library, error: string } {
  const data: Library={collected:{},sound:false}
  let error=''
  try {
    const stored=JSON.parse(localStorage.getItem(key) || 'null')
    if(stored) {
      data.sound=stored.sound===true
      for(const [id,run] of Object.entries<Run>(stored.collected??{})) {
        try { if(replay(run).ending?.id===id)data.collected[id]=run }
        catch {error='部分旧记录无法读取'}
      }
      if(stored.run) {replay(stored.run); data.run=stored.run}
    }
  } catch {error='无法读取本机存档'}
  return {data,error}
}
export function saveLibrary(data:Library) {
  try {localStorage.setItem(key,JSON.stringify(data));return true}
  catch {return false}
}
let audio: AudioContext|undefined
export function playSound(notes: number[]) {
  try {
    audio??=new AudioContext()
    if(audio.state==='suspended')void audio.resume()
    const start=audio.currentTime
    notes.forEach((frequency,i)=>{
      const osc=audio!.createOscillator(), gain=audio!.createGain()
      osc.type='square'
      osc.frequency.value=frequency
      const t=start+i*.085
      gain.gain.setValueAtTime(.027,t)
      gain.gain.exponentialRampToValueAtTime(.0001,t+.16)
      osc.connect(gain).connect(audio!.destination)
      osc.start(t)
      osc.stop(t+.17)
    })
  } catch { /* Browsers without audio still support all choices. */ }
}
