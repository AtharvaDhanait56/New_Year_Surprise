import http from 'node:http'
import { promises as fs, createReadStream } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const dataDir = path.resolve(process.env.DATA_DIR || path.join(root, '.data'))
const peopleDir = path.join(dataDir, 'people')
const workspaceFile = path.join(dataDir, 'workspace.json')
const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.json':'application/json', '.svg':'image/svg+xml',
  '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp', '.ico':'image/x-icon' }

await fs.mkdir(peopleDir, { recursive:true })
try {
  await fs.access(workspaceFile)
} catch {
  let seed = { people:[], selectedId:'' }
  try { seed = JSON.parse(await fs.readFile(path.join(root, 'server', 'seed-workspace.json'), 'utf8')) }
  catch (error) { if (error.code !== 'ENOENT') throw error }
  await fs.writeFile(workspaceFile, JSON.stringify(seed))
  try {
    for (const name of await fs.readdir(path.join(root, 'public', 'people'))) {
      if (name.endsWith('.json') && idPattern.test(name.slice(0,-5)))
        await fs.copyFile(path.join(root,'public','people',name), path.join(peopleDir,name))
    }
  } catch (error) { if (error.code !== 'ENOENT') throw error }
}

function json(res, status, value) {
  res.writeHead(status, { 'Content-Type':'application/json', 'Cache-Control':'no-store' })
  res.end(JSON.stringify(value))
}
async function body(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > 300_000_000) throw Object.assign(new Error('Too large'), { status:413 })
    chunks.push(chunk)
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) }
  catch { throw Object.assign(new Error('Invalid JSON'), { status:400 }) }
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
      return json(res,200,JSON.parse(await fs.readFile(workspaceFile,'utf8')))
    }
    if ((route === '/api/workspace' && req.method === 'PUT') ||
      (['/api/publish-person','/api/delete-person'].includes(route) && req.method === 'POST')) {
      const data = await body(req)
      if (route === '/api/workspace') {
        if (!Array.isArray(data?.people)) return json(res,400,{error:'Invalid workspace'})
        await writeTask(()=>save(workspaceFile,data))
      } else if (route === '/api/publish-person') {
        if (!idPattern.test(data?.id || '') || typeof data?.surprise?.name !== 'string' ||
          !Array.isArray(data.surprise.photos)) return json(res,400,{error:'Invalid person'})
        await writeTask(()=>save(path.join(peopleDir,data.id+'.json'),data.surprise))
      } else {
        if (!idPattern.test(data?.id || '') || !Array.isArray(data?.workspace?.people) ||
          data.workspace.people.some(p=>p.id===data.id)) return json(res,400,{error:'Invalid workspace'})
        await writeTask(async()=>{
          await save(workspaceFile,data.workspace)
          await fs.rm(path.join(peopleDir,data.id+'.json'),{force:true})
        })
      }
      return json(res,200,{ok:true})
    }
    if (route.startsWith('/api/')) return json(res,404,{error:'Not found'})
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res,405,{error:'Method not allowed'})
    const person = route.match(/^\/people\/([^/]+)\.json$/)
    if (person) {
      if (!idPattern.test(person[1])) return json(res,404,{error:'Not found'})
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
