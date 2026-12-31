import React, { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, CalendarDays, ImagePlus, Trash2, X } from 'lucide-react'
import { formatMemoryDate, groupMemories, type Photo, type GroupCaption } from './model'

async function readPhoto(file:File,date:string):Promise<Photo>{
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Choose JPG, PNG, or WebP images.')
  if(file.size>15*1024*1024)throw new Error('Each photo must be under 15 MB.')
  const bitmap=await createImageBitmap(file)
  const scale=Math.min(1,1400/Math.max(bitmap.width,bitmap.height))
  const canvas=document.createElement('canvas')
  canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale)
  const ctx=canvas.getContext('2d');if(!ctx){bitmap.close();throw new Error('Image processing unavailable.')}
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close()
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(
    value=>value?resolve(value):reject(new Error('Could not process photo.')),'image/jpeg',.82))
  const response=await fetch('/api/photos',{method:'POST',headers:{'Content-Type':'image/jpeg'},body:blob})
  if(!response.ok)throw new Error('Photo upload failed. Please try again.')
  const {src}=await response.json() as {src:string}
  return {id:crypto.randomUUID(),date,title:'',caption:'',src}
}

function UploadDialog({date,onClose,onAdd,remaining}:{date:string;onClose:()=>void;onAdd:(p:Photo[])=>void;remaining:number}){
  const dialog=useRef<HTMLDialogElement>(null)
  const picker=useRef<HTMLInputElement>(null)
  const [chosen,setChosen]=useState(date||new Date().toLocaleDateString('sv-SE'))
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [progress,setProgress]=useState({done:0,total:0})
  useEffect(()=>{dialog.current?.showModal()},[])
  async function importFiles(files:FileList|null){
    if(!files?.length)return
    setError('')
    if(files.length>remaining){setError('You can add '+remaining+' more photos.');return}
    setBusy(true);setProgress({done:0,total:files.length})
    try{
      const added:Photo[]=[]
      const list=Array.from(files)
      for(let i=0;i<list.length;i+=3){
        const batch=await Promise.all(list.slice(i,i+3).map(file=>readPhoto(file,chosen)))
        added.push(...batch);setProgress({done:added.length,total:list.length})
      }
      onAdd(added);onClose()
    }catch(e){setError(e instanceof Error?e.message:'Could not add photos.')}
    finally{setBusy(false)}
  }
  return <dialog ref={dialog} className="uploaddialog" onCancel={e=>{e.preventDefault();if(!busy)onClose()}}>
    <form onSubmit={e=>{e.preventDefault();picker.current?.click()}}>
      <button type="button" className="dialogclose" onClick={onClose} disabled={busy} aria-label="Close"><X size={18}/></button>
      <div className="eyebrow"><CalendarDays size={15}/> NEW MEMORY GROUP</div>
      <h2>Choose a date</h2>
      <p>All photos selected next will belong to this date.</p>
      <label>Memory date<input type="date" required value={chosen} disabled={busy} onChange={e=>setChosen(e.target.value)}/></label>
      <input ref={picker} type="file" hidden multiple accept="image/jpeg,image/png,image/webp"
        onChange={e=>{void importFiles(e.target.files);e.target.value=''}}/>
      <button className="primary" disabled={busy||!chosen}><ImagePlus size={17}/> {busy?'Adding photos…':'Choose photos'}</button>
      {busy&&<p role="status">Uploaded {progress.done} of {progress.total} photos</p>}
      {error&&<p className="notice" role="alert">{error}</p>}
    </form>
  </dialog>
}

export function MemoryEditor({photos,captions,onChange,disabled}:{photos:Photo[];captions:Record<string,GroupCaption>;onChange:(p:Photo[],c:Record<string,GroupCaption>)=>void;disabled:boolean}){
  const [upload,setUpload]=useState<string|null>(null)
  const groups=groupMemories(photos)
  function setPhotos(next:Photo[]){
    const dates=new Set(next.map(p=>p.date||''))
    onChange(next,Object.fromEntries(Object.entries(captions).filter(([date])=>dates.has(date))))
  }
  function setCaption(date:string,setting:GroupCaption){onChange(photos,{...captions,[date]:setting})}
  function changeDate(from:string,to:string){
    if(!to||from===to)return
    const next={...captions}
    if(next[from]&&!next[to])next[to]=next[from]
    delete next[from]
    onChange(photos.map(p=>(p.date||'')===from?{...p,date:to}:p),next)
  }
  function updatePhoto(id:string,key:'caption',value:string){
    setPhotos(photos.map(p=>p.id===id?{...p,[key]:value}:p))
  }
  function move(id:string,other:string){
    const next=[...photos],a=next.findIndex(p=>p.id===id),b=next.findIndex(p=>p.id===other)
    if(a<0||b<0)return
    ;[next[a],next[b]]=[next[b],next[a]]
    setPhotos(next)
  }
  return <section className="panel editorpanel memories">
    <div className="eyebrow">03 / OUR MEMORIES</div><h2>Memory timeline</h2>
    <p className="muted">Choose a date first, then select one or more photos. Photos with the same date stay together.</p>
    <div className="actions"><button className="primary" disabled={disabled} onClick={()=>setUpload('')}><ImagePlus size={18}/> Add dated photos</button></div>
    {groups.map(group=>{
      const setting=captions[group.date]||{mode:'individual' as const,caption:''}
      return <section className="editgroup" key={group.date||'undated'}>
      <div className="editgrouphead">
        <div><div className="eyebrow"><CalendarDays size={14}/> MEMORY GROUP</div><h3>{formatMemoryDate(group.date)}</h3></div>
        <button className="secondary" disabled={disabled} onClick={()=>setUpload(group.date)}><ImagePlus size={16}/> Add to date</button>
      </div>
      <label className="groupdate">Change group date<input type="date" value={group.date}
        onChange={e=>changeDate(group.date,e.target.value)}/></label>
      <fieldset className="captionoptions">
        <legend>Caption style for this date</legend>
        <label><input type="radio" name={'caption-'+group.date} checked={setting.mode==='individual'}
          onChange={()=>setCaption(group.date,{...setting,mode:'individual'})}/> Different captions per photo</label>
        <label><input type="radio" name={'caption-'+group.date} checked={setting.mode==='shared'}
          onChange={()=>setCaption(group.date,{...setting,mode:'shared'})}/> One caption for this group</label>
        {setting.mode==='shared'&&<label>Shared caption<textarea value={setting.caption}
          onChange={e=>setCaption(group.date,{...setting,caption:e.target.value})}/></label>}
      </fieldset>
      <div className="photoeditgrid">{group.photos.map((p,i)=><article className="photoedit" key={p.id}>
        <img src={p.src} alt={p.title}/>
        {setting.mode==='individual'&&<label>Caption<textarea value={p.caption} onChange={e=>updatePhoto(p.id,'caption',e.target.value)}/></label>}
        <div className="actions">
          <button className="secondary" disabled={i===0} onClick={()=>move(p.id,group.photos[i-1].id)} aria-label="Move photo earlier"><ArrowUp size={16}/></button>
          <button className="secondary" disabled={i===group.photos.length-1} onClick={()=>move(p.id,group.photos[i+1].id)} aria-label="Move photo later"><ArrowDown size={16}/></button>
          <button className="secondary" onClick={()=>setPhotos(photos.filter(item=>item.id!==p.id))} aria-label="Remove photo"><Trash2 size={16}/></button>
        </div>
      </article>)}</div>
    </section>})}
    {upload!==null&&<UploadDialog date={upload} remaining={Infinity} onClose={()=>setUpload(null)} onAdd={added=>setPhotos([...photos,...added])}/>}
  </section>
}
