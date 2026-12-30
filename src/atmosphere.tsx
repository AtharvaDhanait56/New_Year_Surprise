import React from 'react'

function Botanical({corner}:{corner:string}){
  return <svg className={'botanical '+corner} viewBox="0 0 300 300" aria-hidden="true" fill="none">
    <g stroke="#d6a878" strokeWidth="1.35" strokeLinecap="round">
      <path d="M-8 298 C26 230 40 160 98 105 S183 47 274 24"/>
      <path d="M14 244 C13 175 28 120 65 69"/>
      <path d="M43 181 C83 157 113 153 150 156"/>
      <path d="M82 119 C97 74 118 48 149 28"/>
      <path d="M132 77 C176 84 208 72 237 51"/>
      {[
        'M22 224 Q-3 200 9 173 Q33 189 22 224',
        'M31 202 Q56 175 80 179 Q69 204 31 202',
        'M42 177 Q18 146 31 119 Q54 138 42 177',
        'M56 153 Q80 130 105 135 Q86 157 56 153',
        'M73 132 Q57 98 73 77 Q89 100 73 132',
        'M91 109 Q120 92 140 101 Q119 119 91 109',
        'M111 87 Q104 56 124 40 Q133 64 111 87',
        'M140 68 Q163 43 189 48 Q172 69 140 68',
        'M175 51 Q182 27 204 19 Q205 39 175 51',
        'M208 39 Q234 18 258 26 Q240 44 208 39',
        'M23 151 Q1 125 10 104 Q31 120 23 151',
        'M38 112 Q38 85 58 72 Q65 92 38 112',
        'M103 158 Q126 141 145 147 Q130 163 103 158',
      ].map((d,i)=><path key={i} d={d} fill="#bb8a6b" fillOpacity=".12"/>)}
    </g>
    <g transform="translate(75 72)" stroke="#e2ad8b" strokeWidth="1.4" fill="#6f384f" fillOpacity=".8">
      <path d="M0-26 C12-33 20-20 20-12 C34-8 31 8 20 13 C19 27 4 31-5 23 C-18 30-28 19-24 7 C-35-5-24-20-12-19 C-9-28-4-30 0-26Z"/>
      <path d="M-12-19 C-23-5-17 12-5 18 C7 24 23 11 22-2 C22-14 8-23-3-18 C-15-14-18-1-10 9 C-2 19 15 12 15 1 C14-10 2-15-7-9 C-15-2-8 10 2 8 C11 6 10-5 3-7 C-4-10-8-2-3 2 C1 5 6 1 3-2" fill="none"/>
    </g>
    <g fill="#ebc38c">
      <circle cx="145" cy="27" r="2.5"/><circle cx="152" cy="21" r="1.8"/>
      <circle cx="239" cy="50" r="2"/><circle cx="248" cy="47" r="2.8"/>
      <circle cx="64" cy="68" r="2"/><circle cx="58" cy="62" r="1.5"/>
    </g>
  </svg>
}

export function CherishedAtmosphere(){
  return <div className="cherishedambient" aria-hidden="true">
    <div className="ambientglow"/>
    <Botanical corner="top-left"/><Botanical corner="bottom-right"/>
    {Array.from({length:22},(_,i)=><i key={i} className="driftingpetal" style={{
      '--x':((i*43+9)%100)+'%',
      '--delay':(-((i*7)%19))+'s',
      '--duration':(13+(i%6)*2)+'s',
      '--size':(5+(i%4)*3)+'px',
      '--sway':((i%3)-1)*85+'px'
    } as React.CSSProperties}/>)}
  </div>
}

export function StoryProgress({step,total}:{step:number;total:number}){
  return <div className="storyprogress" role="progressbar" aria-label="Story progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={step+1}>
    {Array.from({length:total},(_,i)=><i key={i} className={i<=step?'read':''}/>)}
  </div>
}
