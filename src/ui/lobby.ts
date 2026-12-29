import { $, click, icon, icons } from './tools'
import { profile as p, level, save, levels, difficulties, clock } from '../config/profile'
import { fx, soundSettings, unlock } from '../audio/sound'

const base=import.meta.env.BASE_URL
$('app').innerHTML=`<main id="home">
<div id="art"></div><div class="shade"></div><div id="sparks"></div>
<header>
<img class="logo" src="${base}mark.svg" alt="LF"><span class="divider"></span>
<nav>
<button id="lobby" class="active">로비</button>
<button id="character">캐릭터</button>
<button id="armory">무기 도감</button>
<button id="stats">전적</button>
</nav>
<div class="personal">
<button id="profile" aria-label="닉네임 변경"><span class="rank"><svg viewBox="0 0 40 44" fill="none"><path d="M20 1 38 9V31L20 43 2 31V9Z" stroke="#ff9947" stroke-width="1.6" fill="#402918"/><path fill="#ff882e" d="m8 19 12-7 12 7v5L20 17 8 24zm2 8 10-6 10 6-10 7z"/></svg></span><span class="who"><b id="name"></b><small id="level"></small></span>${icon("pencil")}</button>
<span class="divider"></span>
<button id="mute" class="square" aria-label="사운드 전환"></button>
<button id="config" class="square" aria-label="설정">${icon("settings")}</button>
</div></header>
<section class="hero">
<div class="kicker">BATTLE ROYALE</div>
<h1>LAST<span class="slashes"><i></i><i></i><i></i></span><br>FRONTIER</h1>
<div class="actions">
<button id="mode"><span class="thumb"></span><span class="mode-copy"><strong id="mode-title">베일 섬</strong><small id="mode-desc">자유 탐색</small></span>${icon('chevron-right')}</button>
<button id="start"><span>게임 시작</span>${icon("chevrons-right")}</button>
</div>
</section>
<footer><div class="status"><i></i><span>시스템 준비 완료</span><b></b> V${__VERSION__}</div>
<div><button id="keys">${icon('keyboard')} 조작법</button><span class="divider"></span><button id="screen">${icon("maximize")} 전체 화면</button></div>
</footer></main>
<section id="game" hidden><canvas id="view" tabindex="0"></canvas><section id="hud"></section><div id="perf" hidden></div></section>
<div id="overlay" hidden></div><div id="loading" hidden><div>LAST FRONTIER</div><progress></progress>베일 섬에 진입하는 중</div>`
const mode=$('mode-desc')
const sparks=$('sparks')
for(let i=0;i<43;i++){
  const e=document.createElement('i')
  e.style.cssText=`left:${100*Math.random()}%;bottom:${Math.random()*28-8}%;animation-delay:-${Math.random()*12}s;animation-duration:${4+Math.random()*9}s;width:${1+Math.random()*4}px`
  sparks.append(e)
}
// 로고의 마모는 글자 내부의 알파 채널에만 적용한다.
const plate=document.createElement('canvas')
plate.width=720; plate.height=440
const brush=plate.getContext('2d')!
brush.fillStyle='white'; brush.fillRect(0,0,720,440)
brush.globalCompositeOperation='destination-out'
for(let i=0;i<19800;i++){
  brush.globalAlpha=Math.random()**2
  brush.fillRect(Math.random()*720,Math.random()*440,Math.random()**6*4+.5,Math.random()*2)
}
document.querySelector('h1')!.style.maskImage=`url(${plate.toDataURL()})`
const overlay=$('overlay')
let cleanup:undefined|(()=>void)
export function close(){
  cleanup?.();cleanup=undefined
  overlay.hidden=true;overlay.replaceChildren()
}
export function panel(label:string,title:string,html:string,exit=close,wide=false){
  close()
  overlay.hidden=false
  overlay.innerHTML=`<section role="dialog" aria-modal="true" aria-label="${title}" class="panel ${wide?'wide':''}">
  <div class="panel-head"><div><small>${label}</small><h2>${title}</h2></div><button aria-label="닫기" id="close" class="square">${icon('x')}</button></div>
  <div class="body">${html}</div></section>`
  click('close',exit)
  overlay.onmousedown=e=>{if(e.target===overlay)exit()}
  icons()
}
export function refresh(){
  $('name').textContent=p.name
  $('level').textContent='LV. '+String(level()).padStart(2,'0')
  $('mute').innerHTML=icon(p.sound?'volume-2':'volume-x')
  $('mute').title=p.sound?'소리 끄기':'소리 켜기'
  icons()
}
export function controls(exit=close){
  const keys=[['W A S D','이동'],['마우스','시점 회전'],['Shift','달리기'],['Space','점프'],['C / Z','앉기 / 엎드리기'],['V','시점 전환'],['Q / E','기울이기'],['F','문 열기 / 닫기'],['우클릭','조준'],['Esc','일시정지']]
  panel('CONTROLS','조작법',`<div class="controls">${keys.map(([key,title])=>`<div>${title}<kbd>${key}</kbd></div>`).join('')}</div><p>PC의 키보드와 마우스로 플레이하세요. 마우스가 잠기지 않으면 화면을 드래그해 시점을 돌릴 수 있습니다.</p>`,exit,true)
}
export function settings(exit=close){
  const rows=[
    ['quality','그래픽 품질',levels],['monitor','FPS · 메모리 표시',false],
    ['volume','효과음',100],['music','로비 음악',100],['sense','마우스 감도',100],['invert','상하 반전',false]
  ] as const
  panel('SETTINGS','설정',rows.map(([key,title,options])=>`<label class="field">${title}${
    typeof options==='boolean'?`<input id="${key}" type="checkbox" ${p[key]?'checked':''}>`:
    typeof options==='number'?`<input id="${key}" type="range" min="0" max="100" value="${p[key]}"><output>${p[key]}</output>`:
    `<select id="${key}">${options.map((v,i)=>`<option value="${i}" ${p[key]===i?'selected':''}>${v}</option>`).join('')}</select>`}</label>`).join('')+`<button class="primary" id="done">확인</button>`,exit)
  rows.forEach(([key])=>{
    const el=$<HTMLInputElement>(key)
    el.oninput=()=>{
      Object.assign(p,{[key]:el.type==='checkbox'?el.checked:+el.value})
      if(el.nextElementSibling)el.nextElementSibling.textContent=el.value
      if(['music','volume'].includes(key)){p.sound=true;soundSettings();refresh()}
      save()
    }
  })
  click('done',exit)
}
function nickname(){
  panel('ID CARD','닉네임 변경',`<form><input id="nick" maxlength="14" required autocomplete="off" aria-label="닉네임"><button class="primary">저장</button></form>`)
  const box=$<HTMLInputElement>('nick')
  box.value=p.name;box.select()
  box.form!.onsubmit=e=>{
    e.preventDefault()
    if(!box.value.trim())return
    p.name=box.value.trim();save();refresh();close()
  }
}
export const colors=['#ff7021','#d5dfe1','#89ab65','#22b9dd','#ed4141']
async function studio(){
  panel('OPERATOR   /   01','캐릭터',`<div class="studio"><canvas id="model"></canvas><div><small>RECON</small><h3>정찰병</h3><p>장비 포인트 색상</p><div class="swatches">${colors.map(c=>`<button style="background:${c}" data-color="${c}" aria-label="장비 ${c}" class="${p.accent===c?'chosen':''}"></button>`).join('')}</div><p>${icon("rotate-3d")} 드래그해서 회전</p></div></div>`, close,true)
  const canvas=$<HTMLCanvasElement>('model')
  const {preview}=await import('./preview')
  if(!canvas.isConnected)return
  const view=preview(canvas)
  cleanup=view.stop
  document.querySelectorAll<HTMLButtonElement>('[data-color]').forEach(el=>el.onclick=()=>{
    p.accent=el.dataset.color!;save();view.paint()
    document.querySelector('.chosen')?.classList.remove('chosen');el.classList.add('chosen')
  })
}
function stats(){
  panel('SERVICE RECORD','전적',`<div class="numbers">${[['경기',p.matches],['승리',p.wins],['최고 순위',p.best?'#'+p.best:'—'],['처치',p.kills],['최장 생존',clock(p.survival)],['경험치',p.xp]].map(([k,v])=>`<div>${k}<strong>${v}</strong></div>`).join('')}</div><p>기록은 이 기기의 현재 브라우저에 저장됩니다.</p>`)
}
function arsenal(){
  panel('FIELD MANUAL','무기 도감',`<div class="banner"></div><h3>VX-4 &nbsp; | &nbsp; 돌격소총</h3><p>기본 지급 장비 · 중거리용 전자동 소총입니다.</p>`)
}
function options(){
  panel('VALE ISLAND','베일 섬',`<div class="banner"></div><h3>자유 탐색</h3><p>1 km × 1 km · 제약 없이 지형과 건물을 탐색하세요.</p><button class="primary" id="done">확인</button>`)
  click('done',close)
}
export function init(start:()=>void){
  click('lobby',()=>{close();$('home').animate([{opacity:.72},{opacity:1}],300)})
  click('character',studio);click('armory',arsenal);click('stats',stats)
  click('profile',nickname);click('keys',()=>controls());click('config',()=>settings())
  click('mode',options);click('start',start)
  click('mute',()=>{p.sound=!p.sound;save();soundSettings();refresh()})
  if(!document.fullscreenEnabled)$('screen').hidden=true
  click('screen',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('screen').hidden=true}})
  document.onfullscreenchange=()=>{$('screen').innerHTML=document.fullscreenElement?icon('minimize')+' 화면 축소':icon('maximize')+' 전체 화면';icons()}
  document.addEventListener('pointerdown',unlock,{once:true})
  document.addEventListener('click',e=>{if((e.target as Element).closest('button'))fx('click')},true)
  document.addEventListener('keydown',e=>{
    if(e.code==='Escape'&&!$('home').hidden)close()
  })
  refresh()
}
