import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { promises as fs } from 'node:fs'
import path from 'node:path'

const workspace=path.resolve('.local/workspace.json')
const published=path.resolve('public/people')

async function readOptional(file:string){
  try{return JSON.parse(await fs.readFile(file,'utf8'))}
  catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return null;throw e}
}
async function writeProject(file:string,data:unknown){
  await fs.mkdir(path.dirname(file),{recursive:true})
  await fs.writeFile(file,JSON.stringify(data),'utf8')
}

export default defineConfig({
  server:{watch:{ignored:['**/.local/**','**/public/people/**']}},
  plugins:[react(),{
    name:'local-project-files',
    configureServer(server){
      server.middlewares.use(async (req,res,next)=>{
        const route=req.url?.split('?')[0]
        if(route==='/api/photos'&&req.method==='POST'){
          try{
            const chunks:Buffer[]=[];let size=0
            for await(const chunk of req){
              size+=chunk.length
              if(size>8_000_000)throw new Error('Photo too large')
              chunks.push(Buffer.from(chunk))
            }
            res.setHeader('Content-Type','application/json')
            res.end(JSON.stringify({src:'data:image/jpeg;base64,'+Buffer.concat(chunks).toString('base64')}))
          }catch{res.statusCode=400;res.end('{}')}
          return
        }
        const personFile=route?.match(/^\/people\/([0-9a-f-]{36})\.json$/i)
        if(personFile&&req.method==='GET'){
          try{
            const data=await readOptional(path.join(published,personFile[1]+'.json'))
            res.statusCode=data?200:404
            res.setHeader('Content-Type','application/json')
            res.setHeader('Cache-Control','no-store')
            res.end(JSON.stringify(data))
          }catch{res.statusCode=500;res.end('{}')}
          return
        }
        if(!['/api/workspace','/api/publish-person','/api/delete-person','/api/import-workspace','/api/export-workspace'].includes(route||''))return next()
        res.setHeader('Content-Type','application/json')
        res.setHeader('Cache-Control','no-store')
        try{
          if(route==='/api/workspace'&&req.method==='GET'){
            let data=await readOptional(workspace)
            if(!data){
              data={people:[],selectedId:''}
              await writeProject(workspace,data)
            }
            res.end(JSON.stringify(data));return
          }
          if((route==='/api/workspace'&&req.method==='PUT')||
            (['/api/publish-person','/api/delete-person','/api/import-workspace','/api/export-workspace'].includes(route||'')&&req.method==='POST')){
            const chunks:Buffer[]=[];let size=0
            for await(const chunk of req){
              chunks.push(Buffer.from(chunk));size+=Buffer.byteLength(chunk)
              if(size>300_000_000){res.statusCode=413;res.end('{"error":"Workspace too large"}');return}
            }
            const data=JSON.parse(Buffer.concat(chunks).toString('utf8'))
            if(route==='/api/export-workspace'){
              res.end(JSON.stringify(data));return
            }else if(route==='/api/import-workspace'){
              if(!Array.isArray(data.people))throw new Error('Invalid workspace')
              await writeProject(workspace,data)
              res.end(JSON.stringify(data));return
            }else if(route==='/api/workspace'){
              if(!Array.isArray(data.people))throw new Error('Invalid workspace')
              await writeProject(workspace,data)
            }else if(route==='/api/delete-person'){
              if(typeof data.id!=='string'||!/^[0-9a-f-]{36}$/i.test(data.id)||
                !Array.isArray(data.workspace?.people)||data.workspace.people.some((p:{id:string})=>p.id===data.id))throw new Error('Invalid workspace')
              await writeProject(workspace,data.workspace)
              await fs.rm(path.join(published,data.id+'.json'),{force:true})
            }else{
              if(typeof data.id!=='string'||!/^[0-9a-f-]{36}$/i.test(data.id)||
                typeof data.surprise?.name!=='string'||!Array.isArray(data.surprise?.photos))throw new Error('Invalid person')
              await writeProject(path.join(published,data.id+'.json'),data.surprise)
            }
            res.end('{"ok":true}');return
          }
          res.statusCode=405;res.end('{"error":"Method not allowed"}')
        }catch{res.statusCode=500;res.end('{"error":"Could not save project file"}')}
      })
    }
  }],
  build:{rollupOptions:{input:{studio:'index.html',view:'view.html'}}}
})
