export const levels = ['매우 낮음','낮음','보통','높음','매우 높음']
export const difficulties = ['쉬움','보통','어려움']
const defaults = {name:'Ranger', accent:'#ff7021', battle:true, difficulty:1, quality:2, sound:true, volume:45, music:28,
  sense:45, invert:false, monitor:false, matches:0, wins:0, kills:0, best:0, xp:0, survival:0}
const key = 'lf.profile.v1'
export const profile = {...defaults}
try {
  const data=JSON.parse(localStorage.getItem(key) || '{}')
  for(const k of Object.keys(defaults) as (keyof typeof defaults)[])
    if(typeof data[k]===typeof defaults[k]) Object.assign(profile,{[k]:data[k]})
} catch { /* 저장 권한이 없는 경우 현재 세션에서만 사용 */ }
export function save() {
  try{localStorage.setItem(key,JSON.stringify(profile))}catch{ /* 세션 유지 */ }
}
export const level=()=>1+Math.floor(profile.xp/500)
export function clock(t:number){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
