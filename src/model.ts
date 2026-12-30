export type Photo = { id:string; title:string; caption:string; src:string; date?:string }
export type GroupCaption = { mode:'shared'|'individual'; caption:string }
export type RevealNote = { id:string; label:string; message:string }
export type QuizQuestion = { id:string; question:string; options:string[]; answer:number }
export type ActivityAvailability = 'always'|'chance'|'never'
export type ActivityConfig = {
  notes:RevealNote[]; quiz:QuizQuestion[]; wishRitual:boolean
  availability?:Record<'notes'|'quiz'|'wish',ActivityAvailability>
  chance?:number
}
export type Surprise = { name:string; nickname:string; welcome:string; letter:string; final:string; theme:string; photos:Photo[]; groupCaptions?:Record<string,GroupCaption>; activities?:ActivityConfig }
export const defaultActivities:ActivityConfig = {
  notes:[
    {id:'note-1',label:'A thank you',message:'Thank you for being part of my story.'},
    {id:'note-2',label:'A little reminder',message:'You make ordinary moments feel special.'},
    {id:'note-3',label:'For the future',message:'Here is to many more memories together.'}
  ],
  quiz:[
    {id:'quiz-1',question:'What makes a memory special?',options:['The people in it','The price of the moment','The number of photos'],answer:0},
    {id:'quiz-2',question:'What are we celebrating today?',options:['A perfect schedule','A new beginning','An early bedtime'],answer:1}
  ],
  wishRitual:true
}

export function selectActivities(config?:ActivityConfig,random:()=>number=Math.random):ActivityConfig {
  const source=config||defaultActivities
  const chance=Math.max(0,Math.min(100,source.chance??75))
  function include(key:'notes'|'quiz'|'wish'){
    const mode=source.availability?.[key]||'always'
    return mode==='always'||(mode==='chance'&&random()*100<chance)
  }
  return {...source,notes:include('notes')?source.notes:[],quiz:include('quiz')?source.quiz:[],
    wishRitual:source.wishRitual&&include('wish')}
}
export type Person = { id:string; surprise:Surprise; published?:boolean }
export type Workspace = { people:Person[]; selectedId:string; publicUrl?:string }
export const initial:Surprise = {
  name:'My Love', nickname:'', welcome:'A new year, a new chapter together.',
  letter:'Thank you for making this year so special. Every moment with you is a memory I will cherish.',
  final:"Here is to more adventures, laughter, and beautiful moments together. Happy New Year, my love!",
  theme:'rose', photos:[], groupCaptions:{}
}
export const themes:Record<string,string>={rose:'Rose & gold',violet:'Midnight violet',berry:'Burgundy'}

export function sortMemories(photos:Photo[]):Photo[] {
  return [...photos].sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'))
}

export type MemoryGroup = { date:string; photos:Photo[] }

export function groupMemories(photos:Photo[]):MemoryGroup[] {
  const groups=new Map<string,Photo[]>()
  for(const photo of sortMemories(photos)){
    const date=photo.date||''
    const group=groups.get(date)
    if(group)group.push(photo)
    else groups.set(date,[photo])
  }
  return Array.from(groups,([date,items])=>({date,photos:items}))
}

export function formatMemoryDate(date?:string):string {
  if(!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return 'A special moment'
  const parsed=new Date(date+'T12:00:00')
  return Number.isNaN(parsed.getTime())?'A special moment':new Intl.DateTimeFormat('en',{month:'long',day:'numeric',year:'numeric'}).format(parsed)
}
