import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { formatMemoryDate, groupMemories, type Photo, type GroupCaption } from './model'
import { PhotoShow } from './photo-show'

export function MemoryTimeline({photos,captions={}}:{photos:Photo[];captions?:Record<string,GroupCaption>}){
  const groups=useMemo(()=>groupMemories(photos),[photos])
  const keys=useMemo(()=>groups.map(g=>g.date||'undated'),[groups])
  const memories=groups.flatMap(group=>group.photos)
  const [selected,setSelected]=useState<number|null>(null)
  const [activeShow,setActiveShow]=useState<string|null>(null)
  const [featured,setFeatured]=useState(keys[0]||'')
  const timelineRef=useRef<HTMLDivElement>(null)
  const tabsRef=useRef<HTMLDivElement>(null)
  const started=useRef(false)
  const visible=useInView(timelineRef,{once:true,amount:'some'})
  const reduced=useReducedMotion()
  const startShow=useCallback((key:string)=>{started.current=true;setFeatured(key);setActiveShow(key)},[])
  const finishShow=useCallback(()=>{
    const index=activeShow===null?-1:keys.indexOf(activeShow)
    const next=index>=0?keys[index+1]:undefined
    if(next)setFeatured(next)
    setActiveShow(next||null)
  },[activeShow,keys])
  const cancelShow=useCallback(()=>setActiveShow(null),[])
  useEffect(()=>{
    if(visible&&!started.current&&!reduced&&keys.length)startShow(keys[0])
  },[visible,reduced,keys,startShow])
  useEffect(()=>{
    const strip=tabsRef.current
    const tab=strip?.querySelector<HTMLElement>('.selecteddate')
    if(!strip||!tab)return
    const left=tab.getBoundingClientRect().left-strip.getBoundingClientRect().left+strip.scrollLeft
    strip.scrollTo({left:Math.max(0,left-(strip.clientWidth-tab.clientWidth)/2),behavior:reduced?'instant':'smooth'})
  },[featured,reduced])
  useEffect(()=>{
    if(selected===null)return
    function onKey(e:KeyboardEvent){
      if(e.key==='Escape')setSelected(null)
      if(e.key==='ArrowRight')setSelected(i=>i===null?null:(i+1)%memories.length)
      if(e.key==='ArrowLeft')setSelected(i=>i===null?null:(i-1+memories.length)%memories.length)
    }
    window.addEventListener('keydown',onKey)
    return ()=>window.removeEventListener('keydown',onKey)
  },[selected,memories.length])
  const position=keys.indexOf(featured)
  function showGroup(key:string){started.current=true;setFeatured(key)}
  return <>
    <div className="datebrowser" ref={timelineRef}>
      <div className="datebrowserhead"><div><div className="eyebrow">MEMORY ALBUM</div><h2>Browse by date</h2></div>
        <span>{Math.max(position+1,1)} / {keys.length}</span></div>
      <div className="datetabs" ref={tabsRef} aria-label="Memory dates">
        {groups.map((group,i)=><button key={keys[i]} className={'datetab '+(featured===keys[i]?'selecteddate':'')}
          aria-pressed={featured===keys[i]} onClick={()=>showGroup(keys[i])}>
          <img src={group.photos[0].src} alt=""/>
          <span><strong>{formatMemoryDate(group.date)}</strong><small>{group.photos.length} {group.photos.length===1?'photo':'photos'}</small></span>
        </button>)}
      </div>
      {groups.map((group,i)=><article key={keys[i]} className="featuredgroup" hidden={featured!==keys[i]}>
        <motion.div key={featured===keys[i]?'visible':'hidden'} initial={reduced?false:{opacity:0,y:12}}
          animate={{opacity:1,y:0}} transition={{duration:.4}}>
          <div className="groupheading"><time dateTime={group.date||undefined}>{formatMemoryDate(group.date)}</time>
            <span>{group.photos.length} {group.photos.length===1?'photo':'photos'}</span></div>
          {captions[group.date]?.mode==='shared'&&captions[group.date].caption&&
            <p className="sharedcaption">{captions[group.date].caption}</p>}
          <PhotoShow photos={group.photos} groupKey={keys[i]} date={group.date} nextDate={groups[i+1]?.date} active={activeShow}
            onStart={startShow} onFinish={finishShow} onCancel={cancelShow} shared={captions[group.date]?.mode==='shared'}
            onOpen={id=>setSelected(memories.findIndex(m=>m.id===id))}/>
        </motion.div>
      </article>)}
      <div className="dateactions">
        <button className="secondary" disabled={position<=0} onClick={()=>showGroup(keys[position-1])}><ChevronLeft size={16}/> Previous date</button>
        <button className="secondary" disabled={position>=keys.length-1} onClick={()=>showGroup(keys[position+1])}>Next date <ChevronRight size={16}/></button>
      </div>
    </div>
    {selected!==null&&memories[selected]&&<div className="lightbox" role="dialog" aria-modal="true" aria-label="Memory photo" onClick={()=>setSelected(null)}>
      <button className="back closezoom" onClick={()=>setSelected(null)} aria-label="Close photo"><X size={20}/></button>
      <button className="lightnav prev" onClick={e=>{e.stopPropagation();setSelected((selected-1+memories.length)%memories.length)}} aria-label="Previous memory"><ChevronLeft/></button>
      <figure onClick={e=>e.stopPropagation()}><img src={memories[selected].src} alt={memories[selected].title}/>
        <figcaption>{formatMemoryDate(memories[selected].date)}
          <p>{captions[memories[selected].date||'']?.mode==='shared'?captions[memories[selected].date||''].caption:memories[selected].caption}</p>
        </figcaption></figure>
      <button className="lightnav next" onClick={e=>{e.stopPropagation();setSelected((selected+1)%memories.length)}} aria-label="Next memory"><ChevronRight/></button>
    </div>}
  </>
}
