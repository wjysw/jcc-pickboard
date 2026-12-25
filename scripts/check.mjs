import fs from 'node:fs'
import assert from 'node:assert/strict'
const site=new URL('../site/',import.meta.url),read=p=>fs.readFileSync(new URL(p,site),'utf8')
let data=JSON.parse(read('rank.json'))
assert(data.rows.length>=5&&data.samples>=50)
for(const f of ['current.js','guide.js','relics.js'])new Function(read(f))
const css=read('guide.css')+read('relics.css'),list=[...css.matchAll(/url\("([.a-zA-Z0-9\/-]+)"\)/g)]
assert.equal(list.length,267)
for(let [,p]of list)assert(fs.statSync(new URL(p,site)).size>32)
for(let p of ['index.html','collab.html','guide.js','current.js','guide.css','layout.css','mobile.css','relics.css','relics.js','app.webmanifest','icon.svg']){
 let s=read(p)
 assert(!/(?:src=|href=|url\()["']\/|\/Users\/|127\.0\.0\.1|localhost:|chatgpt\.site|\.openai\/hosting|file:\/\//.test(s),p)
}
assert(read('index.html').includes('href="./collab.html"')&&read('current.js').includes("fetch('./rank.json"))
console.log('Site validated',data.version,data.samples,data.rows.length,list.length)

// Validate the links between lineups, the local icon set, artifacts, and augment rounds before publishing.
const guide=new Function('matchMedia','document','localStorage',read('guide.js')+'\n'+read('relics.js')+
 '\nreturn {roster,all,ids,artifacts,augmentHelp,allBuilds,standouts,plansE,activateE,activeRoster,by,buildsFor,traitsAt,adjacentStep,isSmeechTask}')
const g=guide(()=>({matches:false}),{addEventListener(){}},{getItem(){return null}})
const recommended=new Set(g.roster.flatMap(b=>g.all[b.id].picks.flatMap(p=>p.names)))
for(const name of recommended){
 const help=g.augmentHelp[name]
 assert(help?.[0]&&help[1]&&help[2]&&g.ids[name],name)
}
for(const x of g.artifacts){
 assert(css.includes('.ic_'+g.ids[x.name]+'{'),x.name)
 for(const hero of g.standouts[x.key].split(' ')){
  assert(g.allBuilds.some(row=>row.hero===hero&&row.artifact===x),x.name+' · '+hero)
 }
}
function checkBuilds(b){
 const rows=g.buildsFor(b)
 assert(rows.length&&rows.some(r=>r.hero===b.gear[0][0]),b.name)
 for(const r of rows){
  const old=b.gear.find(([hero])=>hero===r.hero).slice(1)
  assert(b.team.includes(r.hero)&&r.why&&r.combo.length===3&&r.combo.every(x=>g.ids[x]),b.name+' · '+r.hero)
  assert(!r.drop||(old.includes(r.drop)&&!r.drop.endsWith('纹章')),b.name+' · '+r.drop)
  assert(old.filter(x=>x.endsWith('纹章')).every(x=>r.combo.includes(x)),b.name)
 }
}
function checkJazz(){
 const b=g.by(0),steps=g.all[b.id].steps
 const at=label=>steps.findIndex(s=>s.label===label)
 const tiers=f=>Object.fromEntries(g.traitsAt(b,f).on.map(x=>[x.key,x.tier]))
 const tasks=steps.filter(g.isSmeechTask)
 assert.equal(tasks.length,2)
 for(const f of steps){
  const members=Object.values(f.board)
  assert.equal(new Set(members).size,parseInt(f.label))
  assert(members.every(n=>g.ids[n]))
  if(f.em)assert(members.includes(f.em.holder))
  if(!g.isSmeechTask(f))continue
  assert(!members.includes('史密奇'))
  const counts=tiers(f),next=steps[g.adjacentStep(steps,at(f.label),1)]
  assert.equal(Object.keys(counts).length,f.label==='9解锁'?9:10)
  assert(counts.心之钢&&Object.values(next.board).includes('史密奇'))
  assert(tiers(next).爵士乐>=3)
  assert.equal(g.adjacentStep(steps,at(next.label),-1),at(f.label))
 }
 assert(tiers(steps[at('9双舞')]).舞者>=2)
 assert(tiers(steps[at('10')]).舞者>=2)
}
checkJazz()
g.roster.forEach(checkBuilds)
for(const plan of g.plansE){
 g.activateE(plan.id,plan.key)
 if(plan.id===0)checkJazz()
 checkBuilds(g.activeRoster(g.by(plan.id)))
 g.activateE(plan.id,'')
}
console.log('Checked',g.artifacts.length,'artifacts,',g.allBuilds.length,'builds,',recommended.size,'augments,',g.plansE.length,'emblem plans')
