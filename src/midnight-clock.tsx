import React, { useId } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

export function MidnightClock({compact=false}:{compact?:boolean}){
  const id=useId().replace(/[^a-zA-Z0-9_-]/g,'')
  const reduced=useReducedMotion()
  const gold='gold'+id
  const face='face'+id
  const glow='glow'+id
  const numerals=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
  return <div className={'clockart '+(compact?'clockcompact':'')} aria-hidden="true">
    <svg viewBox="0 0 440 440" fill="none" className="clockillustration">
      <defs>
        <linearGradient id={gold} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#fff2c8"/><stop offset=".28" stopColor="#d7a462"/>
          <stop offset=".52" stopColor="#f8dba0"/><stop offset=".8" stopColor="#a56a3d"/><stop offset="1" stopColor="#ffe5ae"/>
        </linearGradient>
        <radialGradient id={face} cx=".38" cy=".3" r=".8">
          <stop stopColor="#533452"/><stop offset=".58" stopColor="#28192f"/><stop offset="1" stopColor="#160f20"/>
        </radialGradient>
        <radialGradient id={glow}><stop stopColor="#edbb7755"/><stop offset="1" stopColor="#edbb7700"/></radialGradient>
      </defs>
      <circle cx="220" cy="220" r="218" fill={'url(#'+glow+')'}/>
      <g className="clockorbit" stroke={'url(#'+gold+')'} opacity=".6">
        <ellipse cx="220" cy="220" rx="205" ry="76" transform="rotate(-24 220 220)" strokeWidth="1"/>
        <ellipse cx="220" cy="220" rx="204" ry="79" transform="rotate(30 220 220)" strokeWidth=".7"/>
        <circle cx="220" cy="220" r="184" strokeDasharray="2 6" strokeWidth="1"/>
      </g>
      <circle cx="220" cy="220" r="163" fill={'url(#'+face+')'} stroke={'url(#'+gold+')'} strokeWidth="5"/>
      <circle cx="220" cy="220" r="155" stroke={'url(#'+gold+')'} strokeWidth="1.5"/>
      <circle cx="220" cy="220" r="119" stroke="#c99a66" strokeWidth=".8" opacity=".7"/>
      <circle cx="220" cy="220" r="112" stroke="#c99a66" strokeWidth=".6" opacity=".5"/>
      <g stroke={'url(#'+gold+')'}>
        {Array.from({length:60},(_,i)=><line key={i} x1="220" y1="69" x2="220" y2={i%5===0?'79':'74'}
          transform={'rotate('+(i*6)+' 220 220)'} strokeWidth={i%5===0?2:1}/>)}
      </g>
      {numerals.map((n,i)=>{
        const a=i*Math.PI/6-Math.PI/2
        return <text key={n} x={220+135*Math.cos(a)} y={220+135*Math.sin(a)+5}
          fill="#f2d8a0" fontFamily="Georgia, serif" fontSize="15" textAnchor="middle">{n}</text>
      })}
      <g opacity=".32" stroke="#dfb47b" strokeWidth=".7">
        {Array.from({length:24},(_,i)=><line key={i} x1="220" y1="115" x2="220" y2="128"
          transform={'rotate('+(i*15)+' 220 220)'}/>)}
        <circle cx="220" cy="220" r="92" strokeDasharray="1 5"/>
      </g>
      <g fill={'url(#'+gold+')'} stroke="#f4d6a0" strokeWidth=".7">
        <path d="M216 223 L216 159 L220 146 L224 159 L224 223 Z" transform="rotate(-6 220 220)"/>
        <path d="M217 224 L217 127 L220 113 L223 127 L223 224 Z" transform="rotate(3 220 220)"/>
        <circle cx="220" cy="220" r="7"/>
      </g>
      <g fill="#f8d69b">
        {[[49,139,5],[392,130,6],[66,302,4],[371,305,5],[216,25,4],[307,397,4]].map(([x,y,r],i)=>
          <path key={i} d={'M'+x+' '+(y-r)+' Q'+x+' '+y+' '+(x+r)+' '+y+' Q'+x+' '+y+' '+x+' '+(y+r)+' Q'+x+' '+y+' '+(x-r)+' '+y+' Q'+x+' '+y+' '+x+' '+(y-r)+'Z'}/>)}
      </g>
    </svg>
    {!compact&&<motion.div className="clockhalo" initial={false}
      animate={reduced?undefined:{opacity:[.35,.7,.35],scale:[1,1.04,1]}}
      transition={{duration:6,repeat:Infinity,ease:'easeInOut'}}/>}
  </div>
}
