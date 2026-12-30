import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Experience } from './experience'
import type { Surprise } from './model'
import './style.css'
function View(){
  const [data,setData]=useState<Surprise|null>(null)
  const [error,setError]=useState(false)
  useEffect(()=>{
    const id=new URLSearchParams(location.search).get('person')
    if(id&&!/^[0-9a-f-]{36}$/i.test(id)){setError(true);return}
    const file=id?'./people/'+id+'.json':'./surprise.json'
    fetch(file,{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error();return r.json()}).then(setData).catch(()=>setError(true))
  },[])
  if(error)return <main className="experience"><p>This surprise could not be loaded. Please try again.</p></main>
  if(!data)return <main className="experience"><p>Opening your surprise…</p></main>
  return <Experience data={data}/>
}
createRoot(document.getElementById('root')!).render(<View/>)
