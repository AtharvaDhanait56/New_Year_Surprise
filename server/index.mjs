import http from 'node:http'
import { promises as fs, createReadStream } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { createSupabaseStore } from './supabase-store.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const dataDir = path.resolve(process.env.DATA_DIR || path.join(root, '.data'))
const peopleDir = path.join(dataDir, 'people')
const workspaceFile = path.join(dataDir, 'workspace.json')
const store = createSupabaseStore()
if (process.env.RENDER && !store) {
  throw new Error('Set SUPABASE_URL and SUPABASE_SECRET_KEY in Render to enable persistent storage.')
}
const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.json':'application/json', '.svg':'image/svg+xml',
  '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp', '.ico':'image/x-icon' }

if (!store) await fs.mkdir(peopleDir, { recursive:true })
const initialized = store ? await store.get('workspace') : await fs.access(workspaceFile).then(()=>true,()=>false)
if (!initialized) {
  let seed = { people:[], selectedId:'' }
  try { seed = JSON.parse(await fs.readFile(path.join(root, 'server', 'seed-workspace.json'), 'utf8')) }
  catch (error) { if (error.code !== 'ENOENT') throw error }
  const migratedSeed = store ? await store.migratePhotos(seed) : seed
  try {
    for (const name of await fs.readdir(path.join(root, 'public', 'people'))) {
      if (name.endsWith('.json') && idPattern.test(name.slice(0,-5))) {
        if (store) {
          const content = JSON.parse(await fs.readFile(path.join(root,'public','people',name),'utf8'))
          await store.put('person:'+name.slice(0,-5),await store.migratePhotos(content))
        } else await fs.copyFile(path.join(root,'public','people',name), path.join(peopleDir,name))
      }
    }
  } catch (error) { if (error.code !== 'ENOENT') throw error }
  if (store) await store.put('workspace',migratedSeed)
  else await fs.writeFile(workspaceFile,JSON.stringify(migratedSeed))
}

function json(res, status, value) {
  res.writeHead(status, { 'Content-Type':'application/json', 'Cache-Control':'no-store' })
  res.end(JSON.stringify(value))
}
async function bytes(req,limit) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw Object.assign(new Error('Too large'), { status:413 })
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}
async function body(req) {
  try { return JSON.parse((await bytes(req,300_000_000)).toString('utf8')) }
  catch (error) {
    if (error.status) throw error
    throw Object.assign(new Error('Invalid JSON'), { status:400 })
  }
}
let writes = Promise.resolve()
function writeTask(fn) {
  const task = writes.catch(()=>{}).then(fn)
  writes = task
  return task
}
async function save(file, value) {
  await fs.writeFile(file + '.tmp', JSON.stringify(value))
  await fs.rename(file + '.tmp', file)
}
async function readWorkspace() {
  return store ? await store.get('workspace') : JSON.parse(await fs.readFile(workspaceFile,'utf8'))
}
async function saveWorkspace(data) {
  if (store) await store.put('workspace',data)
  else await save(workspaceFile,data)
}
async function prunePhotos(candidates) {
  if (!store || !candidates.size) return 0
  const used = store.photoNames(await readWorkspace())
  for (const row of await store.listPublished()) store.photoNames(row.payload,used)
  const unused = [...candidates].filter(name=>!used.has(name))
  await store.removePhotos(unused)
  return unused.length
}
async function cleanAfterChange(candidates) {
  try { await prunePhotos(candidates) }
  catch (error) { console.error('Photo cleanup failed:',error.message) }
}
async function serveFile(res, file, noStore=false) {
  let stat
  try { stat = await fs.stat(file) } catch { return json(res,404,{error:'Not found'}) }
  if (!stat.isFile()) return json(res,404,{error:'Not found'})
  res.writeHead(200, { 'Content-Type':mime[path.extname(file)] || 'application/octet-stream',
    ...(noStore ? {'Cache-Control':'no-store'} : {}) })
  createReadStream(file).pipe(res)
}
const server = http.createServer(async (req,res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    const route = url.pathname
    if (route === '/api/workspace' && req.method === 'GET') {
      await writes.catch(()=>{})
      return json(res,200,await readWorkspace())
    }
    if (route === '/api/photos' && req.method === 'POST') {
      const type = req.headers['content-type']?.split(';')[0]
      if (type !== 'image/jpeg') return json(res,400,{error:'Expected JPEG'})
      const image = await bytes(req,8_000_000)
      if (!image.length) return json(res,400,{error:'Empty photo'})
      if (store) return json(res,200,{src:await store.upload(image,type)})
      const name = createHash('sha256').update(image).digest('hex')+'.jpg'
      const dir = path.join(dataDir,'uploads')
      await fs.mkdir(dir,{recursive:true})
      await fs.writeFile(path.join(dir,name),image)
      return json(res,200,{src:'/uploads/'+name})
    }
    if (route === '/api/clean-unused-photos' && req.method === 'POST') {
      if (!store) return json(res,400,{error:'Supabase Storage is not configured'})
      const count = await writeTask(async()=>prunePhotos(await store.listManagedPhotos()))
      return json(res,200,{removed:count})
    }
    if (route === '/api/import-workspace' && req.method === 'POST') {
      const data = await body(req)
      if (!Array.isArray(data?.people) || data.people.some(p=>
        !idPattern.test(p?.id || '') || typeof p?.surprise?.name !== 'string' ||
        !Array.isArray(p?.surprise?.photos))) return json(res,400,{error:'Invalid workspace'})
      const imported = store ? await store.migratePhotos(data) : data
      await writeTask(()=>saveWorkspace(imported))
      return json(res,200,imported)
    }
    if (route === '/api/export-workspace' && req.method === 'POST') {
      const data = await body(req)
      if (!Array.isArray(data?.people)) return json(res,400,{error:'Invalid workspace'})
      if (!store) {
        for (const person of data.people) {
          for (const photo of person.surprise?.photos || []) {
            const match = typeof photo.src === 'string' && photo.src.match(/^\/uploads\/([a-f0-9]{64}\.jpg)$/)
            if (match) {
              const image = await fs.readFile(path.join(dataDir,'uploads',match[1]))
              photo.src = 'data:image/jpeg;base64,'+image.toString('base64')
            }
          }
        }
      }
      return json(res,200,data)
    }
    if ((route === '/api/workspace' && req.method === 'PUT') ||
      (['/api/publish-person','/api/delete-person'].includes(route) && req.method === 'POST')) {
      const data = await body(req)
      if (route === '/api/workspace') {
        if (!Array.isArray(data?.people)) return json(res,400,{error:'Invalid workspace'})
        await writeTask(()=>saveWorkspace(data))
      } else if (route === '/api/publish-person') {
        if (!idPattern.test(data?.id || '') || typeof data?.surprise?.name !== 'string' ||
          !Array.isArray(data.surprise.photos)) return json(res,400,{error:'Invalid person'})
        await writeTask(async()=>{
          if (store) {
            const previous = await store.get('person:'+data.id)
            await store.put('person:'+data.id,data.surprise)
            await cleanAfterChange(store.photoNames(previous))
          } else await save(path.join(peopleDir,data.id+'.json'),data.surprise)
        })
      } else {
        if (!idPattern.test(data?.id || '') || !Array.isArray(data?.workspace?.people) ||
          data.workspace.people.some(p=>p.id===data.id)) return json(res,400,{error:'Invalid workspace'})
        await writeTask(async()=>{
          const candidates = new Set()
          if (store) {
            const previous = await readWorkspace()
            store.photoNames(previous?.people?.find(p=>p.id===data.id)?.surprise,candidates)
            store.photoNames(await store.get('person:'+data.id),candidates)
          }
          await saveWorkspace(data.workspace)
          if (store) await store.remove('person:'+data.id)
          else await fs.rm(path.join(peopleDir,data.id+'.json'),{force:true})
          if (store) await cleanAfterChange(candidates)
        })
      }
      return json(res,200,{ok:true})
    }
    if (route.startsWith('/api/')) return json(res,404,{error:'Not found'})
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res,405,{error:'Method not allowed'})
    const upload = route.match(/^\/uploads\/([a-f0-9]{64}\.jpg)$/)
    if (upload) return serveFile(res,path.join(dataDir,'uploads',upload[1]))
    const person = route.match(/^\/people\/([^/]+)\.json$/)
    if (person) {
      if (!idPattern.test(person[1])) return json(res,404,{error:'Not found'})
      if (store) {
        const data = await store.get('person:'+person[1])
        return json(res,data ? 200 : 404,data || {error:'Not found'})
      }
      return serveFile(res,path.join(peopleDir,person[1]+'.json'),true)
    }
    const relative = decodeURIComponent(route === '/' ? '/index.html' : route)
    const file = path.resolve(dist, '.' + relative)
    if (!file.startsWith(dist + path.sep)) return json(res,404,{error:'Not found'})
    return serveFile(res,file)
  } catch (error) {
    if (!res.headersSent) json(res,error.status || 500,{error:error.status ? error.message : 'Could not complete request'})
    else res.end()
  }
})
server.listen(Number(process.env.PORT || 3000), '0.0.0.0', ()=>{
  console.log('Midnight Studio listening on port '+server.address().port)
})
