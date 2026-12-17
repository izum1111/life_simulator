export type Side = 0 | 1
export type Scene = 'home' | 'platform' | 'school' | 'desk' | 'band' | 'food' | 'light' | 'train' | 'festival' | 'market' | 'tower' | 'seat'
export type Beat = {
  title: string
  scene: Scene
  prompt: string
  // label and consequence, ordered by the two directions for this act
  options: [[string, string], [string, string]]
  extra?: { requires: string, label: string, result: string, side: Side }
}
type Act = [Beat, Beat, Beat]
export type Ending = { name: string, text: string, quote: string, clue: string, scene: Scene }
export type Route = {
  name: string
  depart: [string, string]
  directions: [[string, string], [string, string]]
  pivot: [string, string]
  young: Act
  mature: [Act, Act]
  endings: [[Ending, Ending], [Ending, Ending]]
}
