import {actions,bindings,choices,keyName,label,mapKey} from '../config/bindings'
import {panel} from './lobby'
import {$,click} from './tools'

export function rebind(exit:()=>void){
  panel('CONTROLS','키 설정',`
  <p id="bind-status" role="status" style="margin:0 0 12px">변경한 키는 즉시 적용됩니다. 사용 중인 키를 선택하면 두 동작의 키가 서로 바뀝니다.</p>
  <div class="controls" id="bind-list" style="max-height:46dvh;overflow:auto;overscroll-behavior:contain"></div>
  <div style="display:flex;align-items:end;gap:14px">
    <button class="secondary" id="bind-reset">기본값 복원</button>
    <button class="primary" id="bind-done">확인</button>
  </div>`,exit,true)
  const status=$('bind-status')
  const selects=new Map<string,HTMLSelectElement>()
  const sync=()=>{
    for(const [action,input] of selects)input.value=bindings.physical(action)
  }
  for(const [action,name] of actions){
    const row=document.createElement('div')
    const input=document.createElement('select')
    input.id='bind-'+action
    input.setAttribute('aria-label',name)
    input.style.width='109px'
    for(const code of choices)input.add(new Option(keyName(code),code))
    input.onchange=()=>{
      const other=mapKey(input.value)
      if(!bindings.assign(action,input.value))return
      sync()
      const summary=[action]
      if(actions.has(other)&&action!==other)summary.push(other)
      status.textContent=summary.map(a=>actions.get(a)+'  [ '+label(a)+' ]').join('　·　')
    }
    selects.set(action,input)
    row.append(name,input)
    $('bind-list').append(row)
  }
  sync()
  click('bind-reset',()=>{
    bindings.reset()
    sync()
    status.textContent='모든 조작 키를 기본값으로 복원했습니다.'
  })
  click('bind-done',exit)
}
