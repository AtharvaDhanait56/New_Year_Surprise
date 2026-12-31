import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Sparkles, Heart, Eye, Palette, Check, Globe, Plus, Copy, Users, Trash2, ExternalLink } from 'lucide-react'
import { Experience, Stars } from './experience'
import { MidnightClock } from './midnight-clock'
import { initial, themes, type Surprise, type Photo, type GroupCaption, type Workspace } from './model'
import { MemoryEditor } from './memory-editor'
import { ActivityEditor } from './activity-editor'
import './style.css'

function App(){
  const [workspace,setWorkspace]=useState<Workspace>({people:[],selectedId:''})
  const [loaded,setLoaded]=useState(false)
  const [preview,setPreview]=useState(false)
  const [busy,setBusy]=useState(false)
  const [notice,setNotice]=useState('')
  const [adding,setAdding]=useState(false)
  const [newName,setNewName]=useState('')
  const [copied,setCopied]=useState(false)
  const [saveStatus,setSaveStatus]=useState('')
  const dialog=useRef<HTMLDialogElement>(null)
  const importPicker=useRef<HTMLInputElement>(null)
  const writes=useRef<Promise<void>>(Promise.resolve())
  const person=workspace.people.find(p=>p.id===workspace.selectedId)
  const data=person?.surprise||initial
  let siteBase=location.href
  try{
    if(workspace.publicUrl){
      const url=new URL(workspace.publicUrl)
      if(url.protocol==='https:'||url.protocol==='http:')siteBase=url.href.replace(/\/?$/,'/')
    }
  }catch{}
  const link=new URL('view.html',siteBase)
  link.searchParams.set('person',person?.id||'')
  const send=useCallback((url:string,method:string,body:unknown)=>{
    const request=writes.current.catch(()=>{}).then(async()=>{
      const r=await fetch(url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
      if(!r.ok)throw new Error()
    })
    writes.current=request
    return request
  },[])

  useEffect(()=>{
    fetch('/api/workspace').then(r=>{if(!r.ok)throw new Error();return r.json()}).then((w:Workspace)=>{
      if(!w.selectedId&&w.people.length)w.selectedId=w.people[0].id
      setWorkspace(w);setLoaded(true)
    }).catch(()=>setNotice('Could not load the local workspace. Reload to retry.'))
  },[])
  useEffect(()=>{
    if(!loaded||busy)return
    setSaveStatus('Saving changes…')
    let current=true
    const timer=window.setTimeout(()=>{
      send('/api/workspace','PUT',workspace)
        .then(()=>{if(current)setSaveStatus('All changes saved')})
        .catch(()=>{if(current)setSaveStatus('Could not save changes. Edit a field to retry.')})
    },700)
    return ()=>{current=false;window.clearTimeout(timer)}
  },[workspace,loaded,busy,send])
  useEffect(()=>{if(adding)dialog.current?.showModal()},[adding])
  function select(id:string){setWorkspace(w=>({...w,selectedId:id}));setNotice('');setCopied(false)}
  function addPerson(e:React.FormEvent){
    e.preventDefault()
    const name=newName.trim()
    if(!name)return
    const id=crypto.randomUUID()
    const surprise:Surprise={...initial,name,nickname:'',welcome:'',letter:'',final:'',photos:[],groupCaptions:{}}
    setWorkspace(w=>({...w,people:[...w.people,{id,surprise}],selectedId:id}))
    setAdding(false);setNewName('');setNotice('New person added.')
  }
  function change(patch:Partial<Surprise>){
    setWorkspace(w=>({...w,people:w.people.map(p=>p.id===w.selectedId?{...p,surprise:{...p.surprise,...patch}}:p)}))
    setNotice('')
  }
  function update(key:keyof Omit<Surprise,'photos'|'groupCaptions'|'activities'>,value:string){change({[key]:value})}
  function memories(photos:Photo[],groupCaptions:Record<string,GroupCaption>){change({photos,groupCaptions})}
  async function publishPerson(){
    if(!person)return
    setBusy(true)
    try{
      await send('/api/workspace','PUT',workspace)
      await send('/api/publish-person','POST',{id:person.id,surprise:data})
      const next={...workspace,people:workspace.people.map(p=>p.id===person.id?{...p,published:true}:p)}
      await send('/api/workspace','PUT',next)
      setWorkspace(next)
      setNotice('')
    }catch{setNotice('Could not publish the page. Please try again.')}
    finally{setBusy(false)}
  }
  async function copyLink(){
    try{await navigator.clipboard.writeText(link.href);setCopied(true)}
    catch{setNotice('Could not copy the link. Please try again.')}
  }
  async function deletePerson(id:string){
    const target=workspace.people.find(p=>p.id===id)
    if(!target||busy)return
    if(!window.confirm('Delete '+(target.surprise.name||'this person')+' and their saved surprise? Their local published page will also be removed.'))return
    const people=workspace.people.filter(p=>p.id!==id)
    const next={...workspace,people,selectedId:workspace.selectedId===id?(people[0]?.id||''):workspace.selectedId}
    setBusy(true)
    try{
      await send('/api/delete-person','POST',{id,workspace:next})
      setWorkspace(next);setCopied(false)
      setNotice('')
    }catch{setNotice('Could not delete the person. Reload the workspace and try again.')}
    finally{setBusy(false)}
  }
  async function exportWorkspace(){
    try{
      const response=await fetch('/api/export-workspace',{method:'POST',
        headers:{'Content-Type':'application/json'},body:JSON.stringify(workspace)})
      if(!response.ok)throw new Error()
      const url=URL.createObjectURL(await response.blob())
      const a=document.createElement('a')
      a.href=url;a.download='midnight-studio-backup.json';a.click()
      window.setTimeout(()=>URL.revokeObjectURL(url),1000)
    }catch{setNotice('Could not export the backup. Please try again.')}
  }
  async function importWorkspace(file?:File){
    if(!file)return
    if(!window.confirm('Replace the current workspace with this backup?'))return
    setBusy(true)
    try{
      const backup=JSON.parse(await file.text()) as Workspace
      if(!Array.isArray(backup.people))throw new Error()
      await writes.current.catch(()=>{})
      const response=await fetch('/api/import-workspace',{method:'POST',
        headers:{'Content-Type':'application/json'},body:JSON.stringify(backup)})
      if(!response.ok)throw new Error()
      setWorkspace(await response.json() as Workspace)
      setNotice('Backup imported. Publish each person to update their viewing link.')
    }catch{setNotice('Could not import the backup. Check the file and try again.')}
    finally{setBusy(false);if(importPicker.current)importPicker.current.value=''}
  }
  async function cleanUnusedPhotos(){
    if(!window.confirm('Permanently delete unused photos from the bucket? Finish uploads in all open studio tabs first. Photos used in drafts or published pages will be kept.'))return
    setBusy(true)
    try{
      await send('/api/workspace','PUT',workspace)
      const response=await fetch('/api/clean-unused-photos',{method:'POST'})
      if(!response.ok)throw new Error()
      const result=await response.json() as {removed:number}
      setNotice('Removed '+result.removed+' unused photo'+(result.removed===1?'':'s')+'.')
    }catch{setNotice('Could not clean unused photos. Check your Supabase connection and try again.')}
    finally{setBusy(false)}
  }
  function peopleList(){
    return <div className="peoplelist">
      {workspace.people.map(p=><div key={p.id} className={'personrow '+(p.id===workspace.selectedId?'active':'')}>
        <button className={'personitem '+(p.id===workspace.selectedId?'active':'')}
          onClick={()=>select(p.id)} disabled={busy}><Heart size={16}/><span>{p.surprise.name||'Unnamed person'}</span></button>
        <button className="rowdelete" disabled={busy} onClick={()=>deletePerson(p.id)}
          aria-label={'Delete '+(p.surprise.name||'person')} title="Delete person"><Trash2 size={15}/></button>
      </div>)}
      <button className="addperson" disabled={!loaded||busy} onClick={()=>setAdding(true)}><Plus size={17}/> Add person</button>
    </div>
  }
  if(preview&&person)return <Experience data={data} onBack={()=>setPreview(false)}/>
  return <div className="shell editor"><Stars/><aside className="sidebar">
    <div className="brand"><div className="brandicon"><Sparkles size={23}/></div><div><strong>Midnight Studio</strong><small>NEW YEAR 2027</small></div></div>
    <div className="navlabel">YOUR PEOPLE</div>{peopleList()}
    <div className="sidebarfoot"><span className="dot"/> Creator Studio</div>
  </aside><main className="main">
    <div className="mobilepeople panel editorpanel"><div className="eyebrow"><Users size={15}/> YOUR PEOPLE</div>{peopleList()}</div>
    <div className="topline"><span>STUDIO / {person?.surprise.name.toUpperCase()||'PEOPLE'}</span><span className="yearpill"><Sparkles size={13}/> 2027</span></div>
    {loaded&&<div className="autosavestatus" role="status">{saveStatus}</div>}
    <div className="actions">
      <button className="secondary" disabled={!loaded||busy} onClick={exportWorkspace}>Export backup</button>
      <button className="secondary" disabled={!loaded||busy} onClick={()=>importPicker.current?.click()}>Import backup</button>
      <button className="secondary" disabled={!loaded||busy} onClick={()=>void cleanUnusedPhotos()}>Clean unused photos</button>
      <input ref={importPicker} type="file" accept=".json,application/json" hidden
        onChange={e=>{void importWorkspace(e.target.files?.[0]);e.target.value=''}}/>
    </div>
    {notice&&<div className="notice" role="status">{notice}</div>}
    {person?<>
      <div className="hero"><div className="herocopy"><div className="eyebrow"><span className="dot"/> PERSONAL SURPRISE</div><h1>Made for <em>{data.name||'someone special'}.</em></h1><p>Customize this person’s messages, memories, and New Year experience.</p>
      <div className="actions"><button className="primary" disabled={busy} onClick={publishPerson}><Globe size={17}/> Publish this person</button><button className="secondary" onClick={()=>setPreview(true)}><Eye size={16}/> Preview</button>
        {person.published&&<><button className="secondary" onClick={copyLink}><Copy size={16}/> {copied?'Copied':'Copy link'}</button>
        <a className="secondary" href={'/view.html?person='+person.id} target="_blank" rel="noreferrer"><ExternalLink size={16}/> Open view</a></>}
        </div></div><MidnightClock compact/></div>
      <div className="editgrid"><section className="panel editorpanel"><div className="eyebrow">01 / PERSONAL DETAILS</div><h2>Personal surprise</h2>
        {([['name','Person’s name'],['nickname','Nickname (optional)'],['welcome','Welcome wish'],['letter','Personal message'],['final','Final wish']] as const).map(([key,label])=><label key={key}>{label}{key==='letter'||key==='final'||key==='welcome'?<textarea maxLength={4000} value={data[key]} onChange={e=>update(key,e.target.value)}/>:<input maxLength={80} value={data[key]} onChange={e=>update(key,e.target.value)}/>}</label>)}
      </section><section className="panel editorpanel"><div className="eyebrow"><Palette size={14}/> 02 / APPEARANCE</div><h2>Choose a theme</h2>
        {Object.entries(themes).map(([key,label])=><button key={key} className={'themechoice '+(data.theme===key?'chosen':'')} onClick={()=>update('theme',key)}><span className={'swatch '+key}/>{label}{data.theme===key&&<Check size={16}/>}</button>)}
      </section></div>
      <MemoryEditor key={person.id} photos={data.photos} captions={data.groupCaptions||{}} onChange={memories} disabled={busy}/>
      <ActivityEditor key={'activities-'+person.id} value={data.activities} onChange={activities=>change({activities})}/>
    </>:<section className="panel editorpanel"><h2>Create your first surprise</h2><p className="muted">Add a person to write their wishes and memories.</p>
      <button className="primary" disabled={!loaded} onClick={()=>setAdding(true)}><Plus size={17}/> Add person</button></section>}
  </main>
  {adding&&<dialog ref={dialog} className="uploaddialog" onCancel={()=>setAdding(false)}>
    <form onSubmit={addPerson}><div className="eyebrow">NEW PERSON</div><h2>Add a recipient</h2>
      <label>Name<input autoFocus required maxLength={80} value={newName} onChange={e=>setNewName(e.target.value)}/></label>
      <div className="actions"><button className="primary">Create surprise</button><button type="button" className="secondary" onClick={()=>setAdding(false)}>Cancel</button></div>
    </form>
  </dialog>}
  </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
