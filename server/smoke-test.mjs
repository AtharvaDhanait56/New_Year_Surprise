import { spawn } from 'node:child_process'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'

const dir = await fs.mkdtemp(path.join(os.tmpdir(),'midnight-test-'))
let child
async function start() {
  child = spawn(process.execPath,['server/index.mjs'],{
    env:{...process.env,PORT:'0',DATA_DIR:dir},stdio:['ignore','pipe','pipe']
  })
  return await new Promise((resolve,reject)=>{
    let output = ''
    child.stdout.on('data',chunk=>{
      output += chunk
      const match = output.match(/listening on port (\d+)/)
      if (match) resolve('http://127.0.0.1:'+match[1])
    })
    child.once('exit',code=>reject(new Error('Server exited '+code)))
    child.stderr.on('data',chunk=>process.stderr.write(chunk))
  })
}
async function stop() {
  if (!child || child.exitCode !== null) return
  await new Promise(resolve=>{child.once('exit',resolve);child.kill()})
}
try {
  let base = await start()
  for (const route of ['/','/view.html']) assert.equal((await fetch(base+route)).status,200)
  const photoResponse = await fetch(base+'/api/photos',{
    method:'POST',headers:{'Content-Type':'image/jpeg'},body:Buffer.from([255,216,255,217])
  })
  assert.equal(photoResponse.status,200)
  const {src} = await photoResponse.json()
  assert.equal((await fetch(base+src)).status,200)
  const id = randomUUID()
  const surprise = {name:'Test',photos:[]}
  const workspace = {people:[{id,surprise}],selectedId:id}
  async function send(route,method,data) {
    const response = await fetch(base+route,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
    assert.equal(response.status,200)
  }
  await send('/api/workspace','PUT',workspace)
  await send('/api/publish-person','POST',{id,surprise})
  await stop()
  base = await start()
  assert.equal((await (await fetch(base+'/api/workspace')).json()).selectedId,id)
  assert.equal((await (await fetch(base+'/people/'+id+'.json')).json()).name,'Test')
  await send('/api/delete-person','POST',{id,workspace:{people:[],selectedId:''}})
  assert.equal((await fetch(base+'/people/'+id+'.json')).status,404)
  console.log('Production smoke test passed')
} finally {
  await stop()
  await fs.rm(dir,{recursive:true,force:true})
}
