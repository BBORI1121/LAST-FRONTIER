import './ui/style.css'
import './ui/game.css'
import { init, panel, close } from './ui/lobby'
import { $ } from './ui/tools'
import {soundSettings} from './audio/sound'
let game:import('./core/game').Game|undefined
async function start(){
  close()
  $('loading').hidden=false
  soundSettings(false)
  try{
    if(!game){
      const {createGame}=await import('./core/game')
      game=await createGame()
    }
    $('game').hidden=false;$('home').hidden=true
    game.start()
  }catch(e){
    console.error(e);soundSettings(true)
    $('home').hidden=false;$('game').hidden=true
    panel('SYSTEM','실행 오류','<p>WebGL 2를 지원하는 최신 PC 브라우저에서 하드웨어 가속을 켜고 새로고침해 주세요.</p>')
  }finally{$('loading').hidden=true}
}
init(start)
