const baseRanks=roster.map(b=>({id:b.id,s:b.s,tier:b.tier}));
const savedIds=new Map(baseRanks.filter(x=>x.s).map(x=>[x.s.label,x.id]))
let liveDate='',liveVer='19.2',liveCount='136,278',latestFeed=null,rankSort='score',inFlightUi=false;
const tzFormat=iso=>new Intl.DateTimeFormat('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Shanghai'}).format(new Date(iso))
const safeText=v=>String(v).replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]))
const rateVal=(x,k)=>Number.parseFloat(x[k])
function suggested(s){
 const top=rateVal(s,'top'),avg=+s.avg,win=rateVal(s,'win')
 return top>=53&&avg<=4.35?'P0':top>=49&&avg<=4.6?'P1':top>=41||win>=10?'P2':'P3'
}
const rateScore=s=>rateVal(s,'top')+rateVal(s,'win')*.30+(4.5-(+s.avg))*4
const powerSort=(a,b)=>a.s&&b.s?a.tier.localeCompare(b.tier)||rateScore(b.s)-rateScore(a.s):Number(!a.s)-Number(!b.s);
function dataStamp(b){return b.s?'国服 '+liveVer+' · '+liveCount+' 局总样本':'参考方案'}
function drawRanks(){
 const box=$('trendList'),s=latestFeed;if(!box||!s)return;
 const table=s.rows.slice().sort((a,b)=>rankSort==='score'?suggested(a).localeCompare(suggested(b))||rateScore(b)-rateScore(a):rankSort==='avg'?Number(a.avg)-Number(b.avg):rateVal(b,rankSort)-rateVal(a,rankSort));
 const registered=Number(s.season)===19;
 box.innerHTML=table.map((r,i)=>{
 const id=registered?savedIds.get(r.label):undefined,b=id===undefined?null:by(id),title=safeText(b?.name||r.label);
 return '<'+(b?'button data-go="'+id+'"':'div')+' class="powerRow"><span class="tier '+suggested(r)+'">'+suggested(r)+'</span><span class="cardName">'+(b?tile(b.gear[0][0]):'')+title+'</span><b>'+r.top+'</b><span>'+r.win+'</span><span>'+r.avg+'</span></'+(b?'button':'div')+'>'
 }).join('')
 const short=table.filter(x=>+x.use>=.2&&registered&&savedIds.has(x.label)).slice(0,3)
 $('shortlist').innerHTML=short.map(s=>{const b=by(savedIds.get(s.label));return '<button data-go="'+b.id+'">'+tile(b.gear[0][0])+'<span><b>'+b.name.replace(/海之歌赌/,'赌').replace('七五杀摇滚','五杀').replace('六护卫烈娜塔','护卫烈娜塔')+'</b><small>前四 '+s.top+'</small></span></button>'}).join('')
 $('shortlist').hidden=!short.length
}
function drawStatus(f,issue){
 liveDate=f.checked?tzFormat(f.checked):'12/23'
 const old=(Date.now()-new Date(f.checked).getTime())>36*3600e3;
 const stale=!!issue||!!f.status||old||f.static;
 $('dynVersion').textContent='国服 '+liveVer
 $('liveTag').textContent='S'+f.season+' · '+liveVer
 $('checkInfo').textContent=(stale?'上次成功 ':'已核对 ')+liveDate+' 北京时间'
 $('countInfo').textContent=liveCount+' 局 · '+f.rows.length+' 类阵容'
 $('freshNotice').textContent=[stale?'暂用最近一次可用数据。':'',Number(f.season)!==19?'已换赛季。下面的 S19 站位与转职仅作历史参考。':liveVer!=='19.2'?'强度榜更新到 '+liveVer+'，站位、装备和带转案例仍按 19.2，使用前请核对游戏内改动。':''].join('')
 $('freshNotice').hidden=!$('freshNotice').textContent
}
function useFeed(f){
 if(!f||!/^\d+\.\d+(?:\.\d+)?[a-z]?$/i.test(f.version)||!Number.isInteger(f.season)||!Number.isSafeInteger(f.samples)||!f.checked||!Array.isArray(f.rows)||f.rows.length<5)throw Error('bad ranking')
 for(const s of f.rows)if(!/^[\p{L}\p{N} +·&！!（）()\-。，、\/：]{1,48}$/u.test(s.label)||!/^(S\+?|[ABCDEF])$/.test(s.grade)||!/^\d+([.]\d+)?$/.test(s.avg)||!/^\d+([.]\d+)?$/.test(s.use)||![s.top,s.win].every(x=>/^\d+([.]\d+)?%$/.test(x)))throw Error('bad row')
 const same=Number(f.season)===19,dict=new Map(f.rows.map(x=>[x.label,x]));
 for(const x of baseRanks){const b=by(x.id),s=same&&x.s?dict.get(x.s.label):null;b.s=s||null;b.tier=s?suggested(s):x.tier}
 liveVer=f.version;liveCount=f.samples.toLocaleString('en-US');latestFeed=f;
 drawRanks();drawStatus(f);
 $('editionHint').textContent=liveVer==='19.2'?'站位与转职 · 19.2':'历史攻略 19.2 · 当期强度 '+liveVer
}
function freshPage(){
 const y=window.scrollY,old=$('results').scrollTop
 listing();show();$('results').scrollTop=old
 if(document.body.classList.contains('viewing'))window.scrollTo(0,y)
}
async function updateFeed(){
 if(inFlightUi)return;inFlightUi=true;
 const bt=$('getLatest');bt.disabled=true;bt.textContent='核对中'
 try{
  const r=await fetch('./rank.json?d='+Math.floor(Date.now()/600000),{cache:'no-store',signal:AbortSignal.timeout(16500)})
  if(!r.ok)throw Error('status');
  const f=await r.json(),before=JSON.stringify(latestFeed.rows),v=liveVer;useFeed(f)
  if(!f.status&&!f.static){try{localStorage.setItem('jcc-current-snapshot',JSON.stringify(f))}catch{}}
  if(v!==liveVer||before!==JSON.stringify(f.rows))freshPage()
 }catch{drawStatus(latestFeed,true)}
 finally{bt.disabled=false;bt.textContent='刷新';inFlightUi=false}
}
function fromAddress(){
 const url=new URL(location.href);const id=url.searchParams.get('comp');if(id===null||!/^\d+$/.test(id)||!by(+id))return;
 const em=url.searchParams.get('emblem');if(em&&byEm(em,+id))activateE(+id,em);
 const pos=stInfo(by(+id)),stage=url.searchParams.get('stage'),ix=all[+id].steps.findIndex(s=>s.label===stage)
 if(ix>=0)pos.at=ix
 go(+id,false,true);
}
function routeTo(id,replace=false){
 const url=new URL('./',location.href);url.searchParams.set('comp',id);
 const t=stInfo(by(id));url.searchParams.set('stage',all[id].steps[t.at].label);
 const e=eCurrent(by(id));if(e&&!originalE)url.searchParams.set('emblem',e.key);
 const method=replace||history.state?.board?'replaceState':'pushState'
 history[method]({board:true,back:method==='pushState'||!!history.state?.back},'',url)
}
function syncBoard(){if(history.state?.board||document.body.classList.contains('viewing'))routeTo(choice,true)}
async function shareBoard(){
 routeTo(choice,true);
 const txt=location.href,caption=by(choice).name+' · '+all[choice].steps[stInfo(by(choice)).at].label+' 人口';
 try{if(navigator.share){await navigator.share({title:caption,url:txt});return}
 await navigator.clipboard.writeText(txt);$('copyLink').textContent='已复制';setTimeout(()=>{if($('copyLink'))$('copyLink').textContent='分享'},2000)}
 catch(e){if(e.name!=='AbortError')window.prompt('复制阵容链接',txt)}
}
window.addEventListener('popstate',()=>{if(new URL(location.href).searchParams.has('comp'))fromAddress();else{document.body.classList.remove('viewing');window.scrollTo(0,previousY);listing()}})
document.addEventListener('click',e=>{
 const target=e.target.closest('button');if(!target)return;
 if(target.id==='getLatest')updateFeed();
 if(target.id==='copyLink')shareBoard();
 if(target.id==='powerToggle'){const p=$('moreRanks');p.hidden=!p.hidden;target.setAttribute('aria-expanded',String(!p.hidden));target.textContent=p.hidden?'查看全榜':'收起榜单'}
 if(target.dataset.rank){rankSort=target.dataset.rank;document.querySelectorAll('[data-rank]').forEach(t=>t.setAttribute('aria-pressed',String(t===target)));drawRanks()}
 if(target.id==='gearCtrl'){const el=$('emLocal');el.classList.toggle('hideExtra');target.setAttribute('aria-expanded',String(!el.classList.contains('hideExtra')))}
 if(target.id==='toTop'){window.scrollTo({top:0,behavior:'smooth'})}
 if(target.id==='jumpList')document.querySelector('.layout').scrollIntoView({behavior:'smooth'})
 if(['level','frame','boardAction','localem','comparem'].some(k=>target.dataset[k]!==undefined))syncBoard()
})
document.addEventListener('change',e=>{if(e.target.id==='emPer')syncBoard()})
let initRank={"version":"19.2","season":19,"samples":136278,"rows":[{"label":"爵士天使","grade":"B","avg":"4.48","use":"1.29","win":"11.8%","top":"50.1%"},{"label":"赌艾希","grade":"S","avg":"4.21","use":"1.14","win":"13.8%","top":"55.7%"},{"label":"6护卫","grade":"A","avg":"4.30","use":"1.10","win":"13.4%","top":"54.6%"},{"label":"永恩亚索","grade":"B","avg":"4.53","use":"0.87","win":"8.6%","top":"50.7%"},{"label":"五杀摇滚","grade":"A","avg":"4.31","use":"0.72","win":"16.3%","top":"53.1%"},{"label":"离子火花","grade":"B","avg":"4.40","use":"0.51","win":"10.7%","top":"51.6%"},{"label":"爵士金克丝","grade":"C","avg":"4.76","use":"0.35","win":"8.1%","top":"44.4%"},{"label":"高能流行","grade":"C","avg":"4.79","use":"0.27","win":"12.9%","top":"42.6%"},{"label":"主宰花射","grade":"D","avg":"4.93","use":"0.27","win":"7.2%","top":"41.4%"},{"label":"琴女17","grade":"S","avg":"3.88","use":"0.17","win":"40.8%","top":"57.4%"},{"label":"心之钢","grade":"D","avg":"4.95","use":"0.16","win":"10.9%","top":"42.0%"},{"label":"编舞永恩","grade":"D","avg":"4.88","use":"0.15","win":"13.9%","top":"42.1%"},{"label":"真实伤害","grade":"D","avg":"5.00","use":"0.07","win":"11.8%","top":"40.5%"},{"label":"国风95","grade":"B","avg":"4.40","use":"0.06","win":"12.8%","top":"50.5%"},{"label":"他是电 他是光","grade":"D","avg":"4.94","use":"0.05","win":"9.3%","top":"41.6%"},{"label":"赌死歌","grade":"D","avg":"4.96","use":"0.04","win":"4.5%","top":"44.0%"},{"label":"天才玛尔扎哈","grade":"D","avg":"5.15","use":"0.04","win":"4.9%","top":"36.3%"},{"label":"编舞阿狸","grade":"D","avg":"5.58","use":"0.03","win":"7.6%","top":"28.8%"},{"label":"泽丽95","grade":"D","avg":"4.89","use":"0.02","win":"14.2%","top":"41.4%"},{"label":"古典乐烬","grade":"D","avg":"5.17","use":"0.02","win":"7.2%","top":"37.6%"},{"label":"赌妮蔻","grade":"D","avg":"5.55","use":"0.02","win":"3.8%","top":"30.3%"},{"label":"举高点，提伯斯！我看不到舞台","grade":"D","avg":"5.05","use":"0.01","win":"5.9%","top":"37.5%"},{"label":"摇滚VN","grade":"D","avg":"5.31","use":"0.01","win":"2.0%","top":"33.6%"},{"label":"救生员值班中","grade":"D","avg":"5.41","use":"0.01","win":"3.4%","top":"29.7%"},{"label":"赌德莱文","grade":"D","avg":"6.00","use":"0.01","win":"4.7%","top":"18.6%"},{"label":"狂斧渐强音","grade":"D","avg":"5.06","use":"0.00","win":"2.0%","top":"42.0%"}],"checked":"2026-12-23T08:47:27.281Z","source":"https://www.dataj.cc/comp"};
try{const h=JSON.parse(localStorage.getItem('jcc-current-snapshot'));if(h?.checked>initRank.checked)useFeed(h)}catch{}
if(!latestFeed)useFeed(initRank)
choice=roster.filter(b=>b.s&&Number(b.s.use)>=0.2).sort(powerSort)[0]?.id??18;
refresh();fromAddress();updateFeed()
let lastFetch=Date.now()
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-lastFetch>600000){lastFetch=Date.now();updateFeed()}})
setInterval(()=>{if(!document.hidden){lastFetch=Date.now();updateFeed()}},1800000)
