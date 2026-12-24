import fs from 'node:fs'
import assert from 'node:assert/strict'
const site=new URL('../site/',import.meta.url),read=p=>fs.readFileSync(new URL(p,site),'utf8')
let data=JSON.parse(read('rank.json'))
assert(data.rows.length>=5&&data.samples>=50)
for(const f of ['current.js','guide.js'])new Function(read(f))
const css=read('guide.css'),list=[...css.matchAll(/url\("([.a-zA-Z0-9\/-]+)"\)/g)]
assert.equal(list.length,236)
for(let [,p]of list)assert(fs.statSync(new URL(p,site)).size>32)
for(let p of ['index.html','collab.html','guide.js','current.js','guide.css','layout.css','mobile.css','app.webmanifest','icon.svg']){
 let s=read(p)
 assert(!/(?:src=|href=|url\()["']\/|\/Users\/|127\.0\.0\.1|localhost:|chatgpt\.site|\.openai\/hosting|file:\/\//.test(s),p)
}
assert(read('index.html').includes('href="./collab.html"')&&read('current.js').includes("fetch('./rank.json"))
console.log('Site validated',data.version,data.samples,data.rows.length,list.length)
