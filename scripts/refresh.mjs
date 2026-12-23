import fs from 'node:fs';
import {parseRank,provider} from './source.mjs';
const file=new URL('../site/rank.json',import.meta.url);
const previous=JSON.parse(fs.readFileSync(file,'utf8'))
async function get(url){
 const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(18000),headers:{accept:'text/html,application/json','accept-language':'zh-CN,zh;q=0.9'}})
 if(!r.ok)throw Error('HTTP '+r.status)
 return await r.text()
}
let data
for(let n=1;n<=3;n++){
 try{data=parseRank(await get(provider)); break}
 catch(e){console.error('榜单校验未通过，第 '+n+' 次',e.message);if(n<3)await new Promise(r=>setTimeout(r,2500*n))}
}
if(!data){
 if(process.env.GITHUB_EVENT_NAME!=='workflow_dispatch')throw Error('保留已经上线的版本')
 console.warn('本次使用打包时校验过的榜单');process.exit(0)
}
const cmp=v=>v.toLowerCase().split(/\./).map(t=>String(parseInt(t)).padStart(4,'0')+t.replace(/^\d+/, '')).join('.');
let old=previous
try{
 const r=JSON.parse(await get('https://wjysw.github.io/jcc-pickboard/rank.json'))
 if(r?.rows?.length>=5&&r.checked>previous.checked)old=r
}catch{}
if(data.season<old.season||cmp(data.version)<cmp(old.version))throw Error('源站版本回退，保留上一次发布')
if(data.version===old.version&&(data.samples<old.samples*.92||data.rows.length<old.rows.length*.65))throw Error('返回的数据可能不完整，保留上一次发布')
fs.writeFileSync(file,JSON.stringify({...data,checked:new Date().toISOString(),source:provider}))
console.log(data.version,data.samples,data.rows.length)
