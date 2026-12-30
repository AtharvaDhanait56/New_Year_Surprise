import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { Sparkles, Heart, ArrowRight, ArrowLeft, RotateCcw } from 'lucide-react'
import { MemoryTimeline } from './timeline'
import { ActivityExperience, hasActivities } from './activities'
import { CherishedAtmosphere, StoryProgress } from './atmosphere'
import { MidnightClock } from './midnight-clock'
import { selectActivities, type Surprise } from './model'

export function GiftArt(){
  return <div className="art" aria-hidden>
    <div className="halo"/><div className="orbit orbit1"/><div className="orbit orbit2"/>
    <div className="giftbox"><div className="bow left"/><div className="bow right"/><div className="lid"/><div className="ribbon"/></div>
    <Sparkles className="artstar s2"/><Heart className="artstar s1"/>
  </div>
}
export function Stars(){
  return <div className="atmosphere" aria-hidden>{Array.from({length:44},(_,i)=>
    <i key={i} style={{left:((i*37+11)%100)+'%',top:((i*23+7)%100)+'%',animationDelay:(i%7)+'s'}}/>)}</div>
}
function Celebration(){
  return <div className="celebration" aria-hidden>{Array.from({length:32},(_,i)=>
    <i key={i} style={{left:((i*37+7)%100)+'%',animationDelay:(i%8)*.09+'s',
      '--drift':((i%5)-2)*30+'px','--turn':((i%2)?360:-360)+'deg'} as React.CSSProperties}/>)}</div>
}
function Fireworks(){
  const reduced=useReducedMotion()
  if(reduced)return null
  return <div className="fireworks" aria-hidden>
    {Array.from({length:5},(_,i)=><div className={'firework burst'+i} key={i}>
      {Array.from({length:24},(_,j)=><i key={j} style={{
        '--angle':j*15+'deg','--burst-delay':(i*.6+j%3*.025)+'s'
      } as React.CSSProperties}/>)}
    </div>)}
  </div>
}
export function Experience({data,onBack}:{data:Surprise;onBack?:()=>void}){
  const [stage,setStage]=useState(0)
  const [activities,setActivities]=useState(()=>selectActivities(data.activities))
  const reduced=useReducedMotion()
  const sections=['Opening','Welcome',...(data.photos.length?['Memories']:[]),
    ...(hasActivities(activities)?['Activities']:[]),'Letter','Final surprise','New Year']
  const current=sections[stage]
  const lastStage=sections.length-1
  const wide=current==='Memories'||current==='Activities'
  useEffect(()=>{window.scrollTo({top:0,behavior:'instant'})},[stage])
  const finale=current==='New Year'
  return <main className={'experience theme-'+data.theme+(wide?' timelineexperience':'')+(finale?' finalexperience':'')}>
    <Stars/><CherishedAtmosphere/><StoryProgress step={stage} total={sections.length}/>
    {(current==='Welcome'||current==='Final surprise'||finale)&&!reduced&&<Celebration key={stage}/>}
    {finale&&<Fireworks/>}
    {onBack&&<button className="back" onClick={onBack}><ArrowLeft size={16}/> Back to editor</button>}
    <AnimatePresence mode="wait">
      <motion.div key={stage} className={wide?'timelinewrap':finale?'cover finalecover':current==='Opening'?'cover openingcover':'cover'}
        initial={reduced?false:{opacity:0,y:24,filter:'blur(5px)'}} animate={{opacity:1,y:0,filter:'blur(0px)'}}
        exit={reduced?{opacity:0}:{opacity:0,y:-14,filter:'blur(4px)'}} transition={{duration:reduced?0:.7,ease:'easeOut'}}>
        <div className="chaptermark">CHAPTER {String(stage+1).padStart(2,'0')} <span>·</span> {String(sections.length).padStart(2,'0')}</div>
        {current==='Opening'?<>
          <div className="invitationcopy"><div className="eyebrow">A NEW YEAR SURPRISE · 2027</div>
            <h1>Hey {data.nickname||data.name} <span aria-label="love">♥</span></h1>
            <p>I have something special for you...</p>
            <button className="primary" onClick={()=>setStage(1)}>Open your surprise <ArrowRight size={16}/></button>
          </div><MidnightClock/>
        </>:
        current==='Welcome'?<><div className="celebrate">✦ 2027 ✦</div><div className="eyebrow">HAPPY NEW YEAR</div>
          <h1>Happy New Year, {data.name}!</h1><p>{data.welcome}</p></>:
        current==='Memories'?<><div className="timelineheading"><div className="eyebrow">OUR STORY THROUGH TIME</div>
          <h1>Our memories</h1><p>Every date, a moment worth keeping.</p></div>
          <MemoryTimeline photos={data.photos} captions={data.groupCaptions}/></>:
        current==='Activities'?<ActivityExperience config={activities} name={data.nickname||data.name}/>:
        current==='Letter'?<><div className="lettericon"><Heart/></div><div className="eyebrow">A LETTER FOR YOU</div>
          <h1>My words to you</h1><p className="lettertext">{data.letter}</p></>:
        current==='New Year'?<div className="finaletitle">
          <div className="finaleeyebrow">✦ &nbsp; A NEW CHAPTER BEGINS &nbsp; ✦</div>
          <h1>Happy New Year <span>2027</span></h1>
          <p>Wishing you a beautiful year ahead, {data.nickname||data.name}.</p>
        </div>:
        <><div className="lettericon"><Sparkles/></div><div className="eyebrow">WITH LOVE</div>
          <h1>For our next chapter</h1><p className="lettertext">{data.final}</p></>}
        {stage>0&&<div className="viewnavigation">
          <nav className="viewsteps" aria-label="Surprise sections">
            {sections.map((label,i)=><button key={label} className={i===stage?'current':''}
              aria-current={i===stage?'step':undefined} onClick={()=>setStage(i)}>{label}</button>)}
          </nav>
          <div className="viewactions">
            <button className="secondary" onClick={()=>setStage(stage-1)}><ArrowLeft size={16}/> Back</button>
            {stage<lastStage?<button className="primary" onClick={()=>setStage(stage+1)}>
              {sections[stage+1]==='Memories'?'Explore memories':sections[stage+1]==='Activities'?'Explore activities':
                sections[stage+1]==='Final surprise'?'Final surprise':sections[stage+1]==='New Year'?'Celebrate':'Next'} <ArrowRight size={16}/>
            </button>:<button className="primary" onClick={()=>{setActivities(selectActivities(data.activities));setStage(0)}}><RotateCcw size={16}/> Replay</button>}
          </div>
        </div>}
      </motion.div>
    </AnimatePresence>
  </main>
}
