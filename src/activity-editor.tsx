import React from 'react'
import { Plus, Trash2, Sparkles } from 'lucide-react'
import { defaultActivities, type ActivityConfig, type ActivityAvailability } from './model'

export function ActivityEditor({value,onChange}:{value?:ActivityConfig;onChange:(v:ActivityConfig)=>void}){
  const config=value||defaultActivities
  function update(patch:Partial<ActivityConfig>){onChange({...config,...patch})}
  return <section className="panel editorpanel activityeditor">
    <div className="eyebrow"><Sparkles size={14}/> 04 / INTERACTIVE MOMENTS</div>
    <h2>Surprise activities</h2>
    <p className="muted">Personalize the extra activities in this person’s viewing experience. Remove all notes or questions to hide that activity.</p>
    <div className="activityfield">
      <h3>When activities appear</h3>
      <p className="muted">Chance is rolled independently for each activity when the surprise opens.</p>
      {([['notes','Reveal cards'],['quiz','Personal quiz'],['wish','Wish ritual']] as const).map(([key,label])=>
        <label key={key}>{label}<select value={config.availability?.[key]||'always'}
          onChange={e=>update({availability:{notes:'always',quiz:'always',wish:'always',...config.availability,[key]:e.target.value as ActivityAvailability}})}>
          <option value="chance">Show by chance</option><option value="always">Always show</option><option value="never">Never show</option>
        </select></label>)}
      <label>Chance of showing · {config.chance??75}%<input type="range" min={0} max={100} step={5}
        value={config.chance??75} onChange={e=>update({chance:Number(e.target.value)})}/></label>
    </div>
    <details open><summary>Reveal cards · {config.notes.length}</summary>
      <div className="activityfields">
        {config.notes.map((note,i)=><div className="activityfield" key={note.id}>
          <label>Card label<input value={note.label} onChange={e=>update({notes:config.notes.map((n,j)=>j===i?{...n,label:e.target.value}:n)})}/></label>
          <label>Hidden message<textarea value={note.message} onChange={e=>update({notes:config.notes.map((n,j)=>j===i?{...n,message:e.target.value}:n)})}/></label>
          <button className="secondary" onClick={()=>update({notes:config.notes.filter((_,j)=>j!==i)})}><Trash2 size={15}/> Remove card</button>
        </div>)}
        <button className="secondary" disabled={config.notes.length>=10} onClick={()=>update({notes:[...config.notes,{id:crypto.randomUUID(),label:'New card',message:''}]})}><Plus size={16}/> Add card</button>
      </div>
    </details>
    <details><summary>Personal quiz · {config.quiz.length}</summary>
      <div className="activityfields">
        {config.quiz.map((q,i)=><div className="activityfield" key={q.id}>
          <label>Question<input value={q.question} onChange={e=>update({quiz:config.quiz.map((n,j)=>j===i?{...n,question:e.target.value}:n)})}/></label>
          {q.options.map((option,k)=><label key={k}>Option {k+1}<input value={option}
            onChange={e=>update({quiz:config.quiz.map((n,j)=>j===i?{...n,options:n.options.map((o,m)=>m===k?e.target.value:o)}:n)})}/></label>)}
          <label>Correct option<select value={q.answer} onChange={e=>update({quiz:config.quiz.map((n,j)=>j===i?{...n,answer:Number(e.target.value)}:n)})}>
            {q.options.map((_,k)=><option key={k} value={k}>Option {k+1}</option>)}</select></label>
          <button className="secondary" onClick={()=>update({quiz:config.quiz.filter((_,j)=>j!==i)})}><Trash2 size={15}/> Remove question</button>
        </div>)}
        <button className="secondary" disabled={config.quiz.length>=8} onClick={()=>update({quiz:[...config.quiz,{id:crypto.randomUUID(),question:'',options:['','',''],answer:0}]})}><Plus size={16}/> Add question</button>
      </div>
    </details>
    <label className="activitycheck"><input type="checkbox" checked={config.wishRitual} onChange={e=>update({wishRitual:e.target.checked})}/> Include the interactive New Year wish ritual</label>
  </section>
}
