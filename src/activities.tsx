import React, { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Heart, HelpCircle, Sparkles, Star, Check, RotateCcw } from 'lucide-react'
import { defaultActivities, type ActivityConfig } from './model'

export function hasActivities(config?:ActivityConfig){
  const a=config||defaultActivities
  return Boolean(a.notes.length||a.quiz.length||a.wishRitual)
}

export function ActivityExperience({config,name}:{config?:ActivityConfig;name:string}){
  const a=config||defaultActivities
  const [revealed,setRevealed]=useState<string[]>([])
  const [question,setQuestion]=useState(0)
  const [answer,setAnswer]=useState<number|null>(null)
  const [quizDone,setQuizDone]=useState(false)
  const [wish,setWish]=useState('')
  const [wishMade,setWishMade]=useState(false)
  const reduced=useReducedMotion()
  const q=a.quiz[question]
  const entrance=reduced?false:{opacity:0,y:22}
  return <section className="activityexperience">
    <div className="eyebrow">A LITTLE MORE MAGIC</div><h1>Our little activities</h1>
    <p>Take your time, {name}. Explore each surprise at your own pace.</p>
    {a.notes.length>0&&<motion.section className="activitypanel" initial={entrance} whileInView={{opacity:1,y:0}}
      viewport={{once:true,amount:.12}} transition={{duration:reduced?0:.6}}>
      <div className="activitypanelhead"><Heart size={21}/><div><div className="eyebrow">01 / DISCOVER</div><h2>Reveal cards</h2></div></div>
      <div className="activitycounter">{revealed.length} of {a.notes.length} cards opened</div>
      <div className="notecards">{a.notes.map((note,i)=><button key={note.id}
        className={'revealcard '+(revealed.includes(note.id)?'revealed':'')}
        onClick={()=>setRevealed(r=>r.includes(note.id)?r.filter(id=>id!==note.id):[...r,note.id])}>
        <motion.div initial={false} animate={{rotateX:revealed.includes(note.id)?360:0}} transition={{duration:reduced?0:.5}}>
          {revealed.includes(note.id)?<><Heart size={22}/><strong>{note.label}</strong><span>{note.message}</span></>:
            <><Sparkles size={24}/><strong>{note.label||'Card '+(i+1)}</strong><span>Tap to reveal</span></>}
        </motion.div>
      </button>)}</div>
    </motion.section>}
    {a.quiz.length>0&&<motion.section className="activitypanel" initial={entrance} whileInView={{opacity:1,y:0}}
      viewport={{once:true,amount:.12}} transition={{duration:reduced?0:.6}}>
      <div className="activitypanelhead"><HelpCircle size={21}/><div><div className="eyebrow">02 / PLAY</div><h2>Personal quiz</h2></div></div>
      {quizDone?<div className="quizcomplete"><Check size={34}/><h3>Quiz complete!</h3>
        <button className="secondary" onClick={()=>{setQuestion(0);setAnswer(null);setQuizDone(false)}}><RotateCcw size={16}/> Try again</button></div>:
        q&&<div className="quizcard"><div className="activitycounter">Question {question+1} of {a.quiz.length}</div>
          <h3>{q.question||'A personal question'}</h3>
          <div className="quizoptions">{q.options.map((option,i)=><button key={i}
            className={answer===i?(i===q.answer?'correct':'incorrect'):''} onClick={()=>setAnswer(i)}>{option||'Option '+(i+1)}</button>)}</div>
          {answer!==null&&<p role="status">{answer===q.answer?'That’s right!':'Try another answer.'}</p>}
          {answer===q.answer&&<button className="primary" onClick={()=>{if(question===a.quiz.length-1)setQuizDone(true);else{setQuestion(question+1);setAnswer(null)}}}>
            {question===a.quiz.length-1?'Finish quiz':'Next question'}</button>}
        </div>}
    </motion.section>}
    {a.wishRitual&&<motion.section className="activitypanel" initial={entrance} whileInView={{opacity:1,y:0}}
      viewport={{once:true,amount:.12}} transition={{duration:reduced?0:.6}}>
      <div className="activitypanelhead"><Star size={21}/><div><div className="eyebrow">03 / WISH</div><h2>New Year wish</h2></div></div>
      <div className="wishritual">{wishMade?<><div className="wishstar"><Star size={38} fill="currentColor"/></div>
        <h3>Your wish is yours to keep.</h3><p className="wishquote">“{wish}”</p>
        <button className="secondary" onClick={()=>{setWishMade(false);setWish('')}}>Make another wish</button></>:
        <form onSubmit={e=>{e.preventDefault();if(wish.trim())setWishMade(true)}}>
          <p>Write a wish for the year ahead and send it into the stars.</p>
          <textarea value={wish} maxLength={300} onChange={e=>setWish(e.target.value)} placeholder="Your wish…" required/>
          <button className="primary" disabled={!wish.trim()}>Send to the stars <Sparkles size={16}/></button>
          <small>This wish stays in this viewing session.</small>
        </form>}</div>
    </motion.section>}
  </section>
}
