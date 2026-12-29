import {strict as assert} from 'node:assert'
import test from 'node:test'
import {actions,Bindings,choices,keyName} from '../src/config/bindings'

test('이동 키를 바꿀 때 이전 키와 새 키에 같은 동작이 중복되지 않는다',()=>{
  const b=new Bindings()
  for(const code of choices)assert.equal(b.resolve(code),code)
  assert.ok(b.assign('KeyW','ArrowUp'))
  assert.equal(b.resolve('ArrowUp'),'KeyW')
  assert.equal(keyName(b.physical('KeyW')),'↑')
  assert.equal(actions.has(b.resolve('KeyW')),false)
  assert.equal(b.assign('KeyS','Escape'),false)
  assert.equal(b.assign('Escape','KeyS'),false)
  assert.equal(b.resolve('Escape'),'Escape')
})
test('사용 중인 키는 맞교환하고 새로 불러오거나 복원해도 전체 키가 일대일 대응을 이룬다',()=>{
  let saved=''
  const store={getItem:()=>saved,setItem:(_key:string,value:string)=>{saved=value}}
  const b=new Bindings(store)
  b.assign('Tab','KeyM')
  b.assign('KeyF','KeyM')
  const loaded=new Bindings(store)
  assert.equal(loaded.resolve('KeyM'),'KeyF')
  assert.equal(loaded.resolve('Tab'),'KeyM')
  assert.equal(loaded.resolve('KeyF'),'Tab')
  for(const code of actions.keys())assert.equal(loaded.resolve(loaded.physical(code)),code)
  loaded.reset()
  const fresh=new Bindings(store)
  for(const code of choices)assert.equal(fresh.resolve(code),code)
})
test('손상된 설정과 저장 거부가 있어도 현재 세션에서 변경할 수 있다',()=>{
  const b=new Bindings({getItem:()=>JSON.stringify(choices.map(()=>'Escape')),setItem(){throw Error()}})
  assert.equal(b.resolve('KeyW'),'KeyW')
  assert.ok(b.assign('Digit1','KeyQ'))
  assert.equal(b.resolve('KeyQ'),'Digit1')
})
