import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Pause, Play, RotateCcw, X } from 'lucide-react'
import { formatMemoryDate, type Photo } from './model'

type Props = {
  photos:Photo[]
  groupKey:string
  date:string
  nextDate?:string
  active:string|null
  onStart:(key:string)=>void
  onFinish:()=>void
  onCancel:()=>void
  onOpen:(id:string)=>void
  shared?:boolean
}

export function PhotoShow({photos,groupKey,date,nextDate,active,onStart,onFinish,onCancel,onOpen,shared=false}:Props){
  const reduced=useReducedMotion()
  const [index,setIndex]=useState(0)
  const [collage,setCollage]=useState(Boolean(reduced))
  const [settling,setSettling]=useState(false)
  const [playing,setPlaying]=useState(true)
  const isPlayingHere=active===groupKey

  useEffect(()=>{
    if(isPlayingHere){setIndex(0);setCollage(false);setSettling(false);setPlaying(true)}
  },[isPlayingHere])

  useEffect(()=>{
    if(!isPlayingHere||!playing||settling)return
    const timer=window.setTimeout(()=>{
      if(index===photos.length-1)setSettling(true)
      else setIndex(i=>i+1)
    },reduced?0:4200)
    return ()=>window.clearTimeout(timer)
  },[isPlayingHere,playing,settling,index,photos.length,reduced])

  useEffect(()=>{
    if(!isPlayingHere||!settling)return
    const timer=window.setTimeout(()=>{
      setCollage(true);setSettling(false);onFinish()
    },reduced?0:nextDate!==undefined?3500:2500)
    return ()=>window.clearTimeout(timer)
  },[isPlayingHere,settling,onFinish,reduced,nextDate])

  useEffect(()=>{
    if(!isPlayingHere)return
    const previous=document.body.style.overflow
    document.body.style.overflow='hidden'
    function onKey(e:KeyboardEvent){
      if(e.key==='Escape'){setCollage(true);onCancel()}
    }
    window.addEventListener('keydown',onKey)
    return ()=>{document.body.style.overflow=previous;window.removeEventListener('keydown',onKey)}
  },[isPlayingHere,onCancel])

  function replay(){
    setIndex(0);setPlaying(true);setSettling(false)
    if(reduced){setCollage(true);return}
    setCollage(false);onStart(groupKey)
  }
  function cancel(){setCollage(true);setSettling(false);onCancel()}

  return <div className="photoshow">
    {collage?<div className="collageview">
      <div className="collagegrid">
        {photos.map((p,i)=><motion.button key={p.id} className="collagephoto" onClick={()=>onOpen(p.id)}
          initial={reduced?false:{opacity:0,y:45,scale:.85,rotate:0}}
          animate={{opacity:1,y:0,scale:1,rotate:i%2===0?-4:4}}
          whileHover={reduced?undefined:{rotate:0,scale:1.06,zIndex:5}}
          transition={{type:'spring',stiffness:120,damping:15,delay:reduced?0:Math.min(i*.1,1)}}>
          <img src={p.src} alt={p.title||'Memory photo'}/>
          {p.title&&<span>{p.title}</span>}
          {!shared&&p.caption&&<small>{p.caption}</small>}
        </motion.button>)}
      </div>
      <button className="secondary replayshow" onClick={replay}><RotateCcw size={15}/> Replay slideshow</button>
    </div>:<div className="showposter">
      <img src={photos[0].src} alt="Memory group preview"/>
      <button className="primary" onClick={replay}><Play size={16}/> Play slideshow</button>
    </div>}
    {isPlayingHere&&createPortal(<div className="fullscreenplayer" role="dialog" aria-modal="true" aria-label="Memory slideshow">
      <div className="playerdate"><span>OUR MEMORY</span><h2>{formatMemoryDate(date)}</h2></div>
      <div className={'fullscreenimage '+(settling?'settling':'')}>
        <AnimatePresence mode="wait" initial={false}>
          {settling?<motion.div key="collection" className="settlingcollage"
            initial={reduced?false:{opacity:0,scale:1.08}} animate={{opacity:1,scale:.72}}
            transition={{duration:reduced?0:.85,ease:'easeInOut'}}>
            {photos.map((p,i)=><img key={p.id} src={p.src} alt="" style={{transform:'rotate('+(i%2?4:-4)+'deg)'}}/>)}
          </motion.div>:<motion.div key={photos[index].id} className="cinematicslide"
            initial={reduced?false:{opacity:0,scale:1.035,filter:'blur(5px)'}}
            animate={{opacity:1,scale:1,filter:'blur(0px)'}} exit={{opacity:0,scale:.99}}
            transition={{duration:reduced?0:.65}}>
            <img className={playing?'cinematiczoom':''} src={photos[index].src} alt={photos[index].title||'Memory photo'}/>
          </motion.div>}
        </AnimatePresence>
      </div>
      <button className="playerclose" onClick={cancel} aria-label="Close slideshow"><X size={22}/></button>
      <div className="playerbar">
        {settling?<><span className="nextdate">{nextDate!==undefined?'Next date · '+formatMemoryDate(nextDate):'Memory album complete'}</span>
          <button onClick={()=>{setCollage(true);setSettling(false);onFinish()}}>Continue now</button></>:
          <><button onClick={()=>setPlaying(p=>!p)} aria-label={playing?'Pause slideshow':'Play slideshow'}>{playing?<Pause size={18}/>:<Play size={18}/>}</button>
          <span>{index+1} / {photos.length}</span><button onClick={()=>setSettling(true)}>Finish date</button></>}
      </div>
      {settling&&<div className={'settleprogress '+(nextDate!==undefined?'long':'')} aria-hidden><i/></div>}
      {!shared&&photos[index].caption&&<p className="playercaption">{photos[index].caption}</p>}
    </div>,document.body)}
  </div>
}
