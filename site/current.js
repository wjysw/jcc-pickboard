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

let initRank={"version":"19.2","season":19,"samples":136278,"rows":[{"label":"爵士天使","grade":"B","avg":"4.48","use":"1.29","win":"11.8%","top":"50.1%"},{"label":"赌艾希","grade":"S","avg":"4.21","use":"1.14","win":"13.8%","top":"55.7%"},{"label":"6护卫","grade":"A","avg":"4.30","use":"1.10","win":"13.4%","top":"54.6%"},{"label":"永恩亚索","grade":"B","avg":"4.53","use":"0.87","win":"8.6%","top":"50.7%"},{"label":"五杀摇滚","grade":"A","avg":"4.31","use":"0.72","win":"16.3%","top":"53.1%"},{"label":"离子火花","grade":"B","avg":"4.40","use":"0.51","win":"10.7%","top":"51.6%"},{"label":"爵士金克丝","grade":"C","avg":"4.76","use":"0.35","win":"8.1%","top":"44.4%"},{"label":"高能流行","grade":"C","avg":"4.79","use":"0.27","win":"12.9%","top":"42.6%"},{"label":"主宰花射","grade":"D","avg":"4.93","use":"0.27","win":"7.2%","top":"41.4%"},{"label":"琴女17","grade":"S","avg":"3.88","use":"0.17","win":"40.8%","top":"57.4%"},{"label":"心之钢","grade":"D","avg":"4.95","use":"0.16","win":"10.9%","top":"42.0%"},{"label":"编舞永恩","grade":"D","avg":"4.88","use":"0.15","win":"13.9%","top":"42.1%"},{"label":"真实伤害","grade":"D","avg":"5.00","use":"0.07","win":"11.8%","top":"40.5%"},{"label":"国风95","grade":"B","avg":"4.40","use":"0.06","win":"12.8%","top":"50.5%"},{"label":"他是电 他是光","grade":"D","avg":"4.94","use":"0.05","win":"9.3%","top":"41.6%"},{"label":"赌死歌","grade":"D","avg":"4.96","use":"0.04","win":"4.5%","top":"44.0%"},{"label":"天才玛尔扎哈","grade":"D","avg":"5.15","use":"0.04","win":"4.9%","top":"36.3%"},{"label":"编舞阿狸","grade":"D","avg":"5.58","use":"0.03","win":"7.6%","top":"28.8%"},{"label":"泽丽95","grade":"D","avg":"4.89","use":"0.02","win":"14.2%","top":"41.4%"},{"label":"古典乐烬","grade":"D","avg":"5.17","use":"0.02","win":"7.2%","top":"37.6%"},{"label":"赌妮蔻","grade":"D","avg":"5.55","use":"0.02","win":"3.8%","top":"30.3%"},{"label":"举高点，提伯斯！我看不到舞台","grade":"D","avg":"5.05","use":"0.01","win":"5.9%","top":"37.5%"},{"label":"摇滚VN","grade":"D","avg":"5.31","use":"0.01","win":"2.0%","top":"33.6%"},{"label":"救生员值班中","grade":"D","avg":"5.41","use":"0.01","win":"3.4%","top":"29.7%"},{"label":"赌德莱文","grade":"D","avg":"6.00","use":"0.01","win":"4.7%","top":"18.6%"},{"label":"狂斧渐强音","grade":"D","avg":"5.06","use":"0.00","win":"2.0%","top":"42.0%"}],"checked":"2026-12-23T08:47:27.281Z","source":"https://www.dataj.cc/comp"};

const icon=k=>'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+vector[k]+'</svg>'
const pages=['library','ranking','recipes','artifacts']
const sections={board:'站位',gear:'出装',artifact:'神器',augment:'海克斯',traits:'羁绊',flow:'运营',emblem:'转职'}
let currentPage='library',panel='board',tierFilter='',isDetail=false,toastTimer,openEm=''
const modes=['全部','追三','八级','上9/10','专属']
const modeTitle={'全部':'全部','追三':'追三星','八级':'八级','上9/10':'九五+','专属':'专属'}
const groupName=b=>b.kind==='专属'?'专属强化':b.lv<=7?b.lv+' 级慢搜':b.lv===8?'8 级启动':b.lv===9?'9 级运营':'10 级收尾'
function textNotice(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2400)}
const setVisible=(id,show)=>$(id).hidden=!show
const press=(test)=>' aria-pressed="'+!!test+'"'
const rankNum=(b,key)=>b.s?b.s[key]:'—'
const ratePair=(b,p)=>{const s=emEvidence(p);return p?(s?[s.t+'%',s.w+'%']:['—','—']):[rankNum(b,'top'),rankNum(b,'win')]}
const flag=(name,key,label,selected)=>'<button data-'+name+'="'+key+'"'+press(selected)+'>'+label+'</button>'
function controls(){
 $('path').innerHTML=modes.map(x=>flag('path',x,modeTitle[x],path===x)).join('')
 $('tierFlags').innerHTML=['P0','P1','P2','P3'].map(x=>flag('tier',x,x,tierFilter===x)).join('')
 $('parts').innerHTML=Object.entries(parts).map(([k,x])=>flag('part',k,x,part===k)).join('')
 $('emPick').innerHTML=allOptions()
 $('favs').setAttribute('aria-pressed',only)
 $('sort').querySelector('option[value="avg"]').disabled=!!filterEm
 const picked=[tierFilter,parts[part],filterEm?emShort(filterEm)+'转':''].filter(Boolean)
 $('dots').textContent=picked.length||''
 $('chips').hidden=!picked.length
 $('chips').innerHTML=picked.map(x=>'<span>'+x+'</span>').join('')+'<button data-unfilter>清除条件</button>'
}
function rankRow(b){
 const p=byEm(filterEm,b.id),[top,win]=ratePair(b,p),sort=$('sort').value
 const secondary=p?emShort(p.key)+'转给'+abbr(p.holder):groupName(b)+' · '+abbr(b.gear[0][0])+' 主C'
 let [label,value]=sort==='avg'?['均排',rankNum(b,'avg')]:sort==='win'?['登顶',win]:['前四',top]
 const chip=only||favorites.has(b.id)?'<span class="smallStar">'+icon('star')+'</span>':''
 return '<button class="entry'+(choice===b.id&&!mobile.matches?' chosen':'')+'" data-go="'+b.id+'">'+tile(b.gear[0][0],'leadPic')+
 '<span class="listTitle"><span class="entryName"><strong>'+b.name+'</strong>'+tag(b)+chip+'</span><small>'+secondary+'</small></span>'+
 '<span class="listData">'+(value==='—'?'<small>参考</small>':'<b>'+value+'</b><small>'+label+(p?' · 带转':'')+'</small>')+'</span></button>'
}
function matchesSearch(b,words){
 const index=searchStr(activeRoster(b))
 return words.every(w=>index.includes(w))
}
function listing(){
 const words=$('q').value.toLowerCase().trim().split(/[\s，、,]+/).filter(Boolean)
 shown=roster.filter(b=>(!filterEm||byEm(filterEm,b.id))&&(!tierFilter||tierFilter===b.tier)&&(!only||favorites.has(b.id))&&(!part||b.parts.includes(part))&&(path==='全部'||path===b.kind)&&(!words.length||matchesSearch(b,words)))
 const order=$('sort').value
 if(order==='lv')shown.sort((a,b)=>a.lv-b.lv)
 else if(filterEm){
  if(order==='default')shown.sort((a,b)=>emRank(b)-emRank(a))
  else{let k=order==='top'?'t':'w';shown.sort((a,b)=>Number(emDb[filterEm].stats[b.id]?.[k]??-1)-Number(emDb[filterEm].stats[a.id]?.[k]??-1))}
 }else if(order==='default')shown.sort(powerSort)
 else shown.sort((a,b)=>!a.s||!b.s?Number(!a.s)-Number(!b.s):(parseFloat(a.s[order])-parseFloat(b.s[order]))*(order==='avg'?1:-1))
 if(shown.length&&!shown.some(x=>x.id===choice)){choice=shown[0].id;panel='board'}
 $('total').textContent=shown.length+' 套阵容'
 $('finishFilters').textContent='查看 '+shown.length+' 套'
 $('results').innerHTML=shown.map(rankRow).join('')||'<div class="none">'+(only&&!favorites.size?'暂时没有收藏。点阵容页右上角的星标即可收藏。':'没有匹配的阵容，试试减少筛选条件。')+'<button class="outline" data-clear>查看全部</button></div>'
}
function filters(open){
 $('toggleFilters').setAttribute('aria-expanded',String(open));$('refine').hidden=!open
}
function restoreRoute(){
 if(!originalE)return
 for(const id of Object.keys(routesE)){
   const p=eCurrent(by(id));if(p&&all[id]===cleanLine[id])activateE(+id,p.key,false,false)
 }
 originalE=false
}
function defaults(){clearEm();$('q').value='';path='全部';tierFilter='';part='';only=false;$('sort').value='default'}
function refresh(){
 restoreRoute();controls();listing();show();$('results').scrollTop=0;
 if(isDetail&&!mobile.matches)syncBoard()
}
function itemRow(b){
 return b.gear.map(([n,...items],i)=>'<div class="gear"><span>'+tile(n)+'<b>'+abbr(n)+'</b></span><div class="packs">'+items.map(x=>'<span title="'+x+'">'+tile(x)+'<span>'+x+'</span></span>').join('')+'</div></div>').join('')
}
function lockPanel(b){
 const t=b.swap;
 return '<div class="sectionHead" id="lockPanel"><h3>解锁条件</h3>'+(t?'<button data-task>看九级任务图</button>':'')+'</div>'+
 '<dl class="locks">'+b.locks.map(([x,y])=>'<div><dt>'+x+'</dt><dd>'+y+'</dd></div>').join('')+'</dl>'+
 (t?'<details class="simple"><summary>史密奇解锁用的 9 张牌</summary>'+units(t.list)+'<p>可开 '+t.traits.length+' 种　'+t.traits.join('、')+'。'+(t.after||'解锁后留 7 金币买史密奇，再换回主力。')+'</p></details>':'')+
 (b.id===9?'<a class="moreLink" href="./collab.html">查询本局的合奏组合</a>':'')
}
function detailFooter(b){
 const s=b.s
 return '<div class="sectionHead"><h3>可以转成</h3></div><div class="related">'+b.next.map(id=>'<button data-go="'+id+'" data-pivot>'+tile(by(id).gear[0][0])+by(id).name+'</button>').join('')+'</div>'+
 '<details class="simple source"><summary>数据与来源</summary><p>'+(s?'原阵容分类「'+safeText(s.label)+'」，原榜评级 '+s.grade+'，'+dataStamp(b)+'。统计包含带转和不带转的对局。':'暂无同期独立数据，P 档仅供参考。')+'</p><div class="ref">'+link(statURL,'强度榜')+link(lockURL,'解锁总表')+b.links.map((u,i)=>link(u,/mobalytics|tftez|tftnotes/.test(u)?'云顶对照':/dataj.cc/.test(u)?'阵容数据':/weibo.com/.test(u)?'官方机制':'相关攻略 '+(i+1))).join('')+'</div></details>'
}
function ownedEmblem(b){
 const p=eCurrent(b),opts=emOptions(b.id).sort((a,z)=>(emEvidence(z)?.min||0)-(emEvidence(a)?.min||0))
 return '<div class="sectionHead"><h3>适配纹章 · '+opts.length+' 种</h3><button data-view="recipes">全部配方</button></div>'+
 (p?emDescription(b,p):'<p class="micro">选一个方案，直接查看转职后的站位和羁绊。</p>')+
 '<div class="planRows">'+opts.filter(x=>x!==p).map(x=>{
 const s=emEvidence(x)
 return '<button data-localem="'+x.key+'">'+emIcon(x.key)+'<span><b>'+emShort(x.key)+'转给'+x.holder+'</b><small>'+swapLine(x)+'</small></span><small>'+(s?s.t+'% 前四':'构筑参考')+'</small>'+icon('right')+'</button>'
 }).join('')+'</div><p class="micro">仅模拟单个转职，按 19.2 方案计算。带转数据按阵容分类统计，不限定具体携带者。</p>'
}
function swapLine(p){return p.out.length?'下 '+p.out.map(abbr).join('、')+'，上 '+p.add.map(abbr).join('、'):'直接佩戴，无需换人'}
function emDescription(b,p){
 const e=emDb[p.key],d=dropGear(by(b.id),p)
 return '<div class="featureCard"><div class="between"><b>'+emShort(p.key)+'转给'+p.holder+'</b><span class="recipe">'+miniRecipe(e)+'</span></div><p class="gain">'+swapLine(p)+'</p><p>'+p.note+'</p><p class="micro">'+(d?'腾出「'+d+'」的装备格。':'预留一个装备格。')+e.tip+'</p>'+emStats(p)+'<div class="emActions"><button data-detail="board" class="apply">看联动站位</button><button data-localem="">撤下纹章</button></div></div>'
}
function tabBody(b){
 const p=eCurrent(b)
 if(panel==='board')return tactical(b)
 if(panel==='traits')return stageSwitch(b)+'<div id="syPanel">'+traitsPanel(b)+'</div>'
 if(panel==='gear')return '<div class="sectionHead"><h3>出装优先级</h3><button data-detail="artifact">有神器怎么换 '+icon('right')+'</button></div><div class="equip">'+itemRow(b)+'</div>'+(b.id===0?'<p class="tip">八级先做天使和约里克的装备。九级史密奇吃剩余战士装，有饮血和保命装再换成双舞者。对面爆发高，泰坦可以换夜刃。</p>':'')+'<div class="sectionHead"><h3>开局散件</h3></div><div class="items">'+[...b.parts].map(a=>emIc(({剑:1001,弓:1002,棒:1003,泪:1004,拳:1009,肉:1007})[a])+parts[a]).join('')+'</div><div class="sectionHead"><h3>装备过渡</h3></div><p>'+b.early+'</p>'+(p&&!originalE?'<p class="micro">'+p.note+'</p>':'')+'<p class="micro">前排先做一件能稳血的坦装。装备不够时先保主C的启动和输出。</p>'
 if(panel==='artifact')return artifactPanel(b)
 if(panel==='augment')return augPanel(b)
 if(panel==='flow')return lockPanel(b)+'<div class="sectionHead"><h3>运营路线</h3></div><dl class="steps">'+[['开局',b.early],['搜牌',b.mid],['调整',b.tips]].map(([n,x])=>'<div><dt>'+n+'</dt><dd>'+x+'</dd></div>').join('')+'</dl>'+(reasons[b.id]?'<p class="tip">'+reasons[b.id]+'</p>':'')+detailFooter(b)
 return ownedEmblem(b)
}
function stageSwitch(b){
 const f=all[b.id].steps[stInfo(b).at]
 return '<div class="stageSwitch"><b>当前人口</b><select id="stagePick" aria-label="切换羁绊阶段">'+all[b.id].steps.map((s,i)=>'<option value="'+i+'" '+(s===f?'selected':'')+'>'+parseInt(s.label)+' 人口 · '+stamp(s,b)+'</option>').join('')+'</select></div>'
}
function summaryTraits(b,f){
 const cur=traitsAt(b,f),shownTraits=cur.active.length?cur.active:cur.near
 return '<div class="sectionHead"><h3>当前羁绊</h3><button data-detail="traits">查看说明</button></div><div class="syPills">'+shownTraits.map(y=>traitPill(y,'',stInfo(b).selected)).join('')+'</div>'
}
function tactical(b){
 const p=all[b.id],{at,flip,selected}=stInfo(b),f=p.steps[at],lv=parseInt(f.label),view=stamp(f,b),back=adjacentStep(p.steps,at,-1),forward=adjacentStep(p.steps,at,1),before=p.steps[back]?.board||{},prev=Object.values(before),now=Object.values(f.board);
 const inc=now.filter(x=>!prev.includes(x)),out=prev.filter(x=>!now.includes(x));
 const levels=[...new Set(p.steps.map(x=>parseInt(x.label)))],same=p.steps.filter(x=>parseInt(x.label)===lv);
 const levelsHtml=levels.map(l=>{let main=b.slots===l,more=p.steps.filter(x=>parseInt(x.label)===l).length>1;return '<button class="'+(main?'main ':'')+(more?'hasMore':'')+'" aria-pressed="'+(l===lv)+'" data-level="'+l+'" aria-label="'+l+' 人口'+(main?'成型':'')+(more?'，多张站位':'')+'">'+l+'</button>'}).join('');
 const modes=same.length>1?'<div class="phaseOptions'+(f.tab?' splitPaths':'')+'">'+same.map(s=>'<button data-frame="'+p.steps.indexOf(s)+'" aria-pressed="'+(s===f)+'">'+(s.tab||(stamp(s,b)==='单顶'?'吸血鬼单顶':s.label==='9解锁'?'开史密奇':s.label.endsWith('任务')?'解锁任务':s.label.endsWith('解锁')?'临时解锁':s.label.endsWith('过渡')?'过渡图':s.label==b.slots?'成型图':'作战图'))+'</button>').join('')+(f.tab?'':'<span>先做任务，再切回作战图</span>')+'</div>':'';
 let cells='',peek='';
 for(let r=1;r<=4;r++)for(let c=1;c<=7;c++){
  let coord=r*10+(flip?8-c:c),n=f.board[coord],sty='grid-area:'+r+' / '+(c*2-(r%2))+' / span 1 / span 2';
  if(!n){cells+='<div class="cell r'+r+'" aria-hidden="true" style="'+sty+'"></div>';continue}
  const t=n+' · '+costs[n]+' 费 · 第 '+r+' 排第 '+c+' 格 · '+unitSpecial(b,n,lv)+(f.em?.holder===n?' · '+f.em.key+'转职':'');
  if(selected===n)peek=t+' · '+traitsAt(b,f).list.filter(x=>x.units.includes(n)).map(x=>x.key).join(' / ');
  cells+='<button type="button" class="cell placed r'+r+' c'+costs[n]+'" data-person="'+n+'" title="'+t+'" aria-label="'+t+'" aria-pressed="'+(selected===n)+'" style="'+sty+'">'+tile(n,'face')+'<span class="pieceName'+(abbr(n).length>3?' long':'')+'">'+abbr(n)+'</span>'+mark(b,n,f)+badgeE(f,n)+'</button>';
 }
 const cur=traitsAt(b,f),e=eCurrent(b),isMain=f.label===String(b.slots),late=view==='加人口'
 const delta=(inc.length?'<span><b>上</b>'+inc.map(abbr).join('、')+'</span>':'')+(out.length?'<span class="out"><b>下</b>'+out.map(abbr).join('、')+'</span>':'')
 const text=f.stageTitle|| (isMain?'成型':late?'可选补强':f.label.endsWith('解锁')?'解锁任务':f.label.endsWith('单顶')?'临时单顶':view)
 const mainNote=isMain?(e&&!originalE?planStanding(b,e):p.plan):f.msg
 return '<div class="stageTop"><div class="together"><h3>'+lv+' 人口</h3><span class="stageBadge">'+text+'</span></div><div class="together"><button data-board-action="flip" '+press(flip)+'>'+icon('flip')+'换边</button><button data-board-action="last" '+press(isMain)+'>成型</button></div></div>'+
 '<div class="lvs" role="group" aria-label="选择人口">'+levelsHtml+'</div>'+modes+
 '<div class="battleLayout"><div class="plane"><div class="damark">敌方</div><div class="battlefield" aria-label="四排七列站位">'+cells+'</div><div class="legend"><span><b>C</b> 主输出</span><span><b>T</b> 主坦</span>'+(roleC[b.id]&&now.includes(roleC[b.id])?'<span><b>副</b> 副输出</span>':'')+'<span class="touchHint">点头像看详情</span></div></div>'+
 '<div class="boardAside">'+(peek?'<div class="peek">'+peek+'</div>':'')+
 (isSmeechTask(f)?'<div class="taskHint">史密奇任务　'+cur.on.length+' / 9'+(f.tab?'　·　'+(cur.on.length>9?'多开 '+(cur.on.length-9)+' 种':'看游戏内提示'):'')+'</div>':'')+
 (e&&!originalE?emAt(b,f):'')+
 '<div class="moveNote"><div class="between"><b>'+(isMain?'成型对位':'这步怎么走')+'</b><button data-detail="flow">'+icon('lock')+'解锁</button></div><p>'+mainNote+'</p>'+
 (isMain?'<details class="moveMore"><summary>上一步怎么换</summary><div class="delta">'+delta+'</div><p>'+f.msg+'</p></details>':(at&&delta?'<div class="delta">'+delta+'</div>':''))+'</div>'+
 '<div class="stepNav"><button data-frame="'+back+'" '+(at===0?'disabled':'')+'>'+icon('back')+'上一步</button><button data-frame="'+forward+'" '+(at===p.steps.length-1?'disabled':'')+'>下一步'+icon('right')+'</button></div></div></div>'+
 summaryTraits(b,f)+'<details class="simple"><summary>本阶段棋子与费用</summary>'+units(now)+'</details>'+
 (b.id===9?'<a class="moreLink" href="./collab.html">按本局合奏查过渡</a>':'')
}
function show(){
 const box=$('detail')
 if(!shown.length){box.innerHTML='<div class="none">没有匹配结果，请调整筛选。</div>';return}
 const b=activeRoster(by(choice)),e=eCurrent(b),saved=favorites.has(choice),s=b.s
 const userButton='<button id="star" aria-label="'+(saved?'取消收藏':'收藏阵容')+'" '+press(saved)+'>'+icon('star')+'</button><button id="copyLink" aria-label="分享阵容">'+icon('share')+'</button>'
 const variant=e&&!originalE?emEvidence(e):null
 const nums=e&&!originalE?(variant?'<span>带转前四 <b>'+variant.t+'%</b></span><span>登顶 <b>'+variant.w+'%</b></span><span>样本 ≥'+variant.min+'</span>':'<span>带转方案 · 暂无独立统计</span>'):s?'<span>前四 <b>'+s.top+'</b></span><span>登顶 <b>'+s.win+'</b></span><span>均排 <b>'+s.avg+'</b></span>':'<span>暂无独立统计</span>'
 const tabs=Object.entries(sections).map(([id,label])=>flag('detail',id,label,id===panel)).join('')
 box.innerHTML='<div class="detailHead"><div class="headline"><button class="mobileOnly" id="back" aria-label="返回列表">'+icon('back')+'</button>'+tile(b.gear[0][0],'profile')+'<h1>'+b.name+'</h1>'+tag(b)+'<div class="toolBtns">'+userButton+'</div></div>'+
 '<div class="dataStrip"><span>'+groupName(b)+'</span>'+nums+'</div>'+
 '<nav class="sectionNav" aria-label="阵容详情">'+tabs+'</nav></div>'+
 '<div id="panelBody">'+(panel==='board'?'<div class="when"><b>开局</b><span>'+b.entry+'</span></div>':'')+
 (e&&panel!=='emblem'?'<div class="ribbon">'+emIcon(e.key)+'<button data-detail="emblem">'+emShort(e.key)+'转 · '+(originalE?'查看原阵':e.holder)+'</button><button data-comparem>'+(originalE?'切回转职':'原阵对照')+'</button><button data-localem="" aria-label="撤下纹章">'+icon('close')+'</button></div>':'')+
 '<div id="tabContent">'+tabBody(b)+'</div></div>'
}
function redrawTab(){
 $('tabContent').innerHTML=tabBody(activeRoster(by(choice)))
}
function beginDetail(){
 $('detail').scrollTop=0
 if(mobile.matches)window.scrollTo(0,0)
}
function selectPanel(k){
 panel=k;show();beginDetail();syncBoard()
}
function setBoard(d){
 const b=by(choice),conf=stInfo(b),steps=all[choice].steps
 if(d.level!==undefined){const n=Number(d.level);if(n!==parseInt(steps[conf.at].label))conf.at=steps.findIndex(s=>parseInt(s.label)===n)}
 if(d.frame!==undefined)conf.at=Math.max(0,Math.min(steps.length-1,Number(d.frame)))
 if(d.boardAction==='flip')conf.flip=!conf.flip
 if(d.boardAction==='last')conf.at=steps.findIndex(s=>s.label===String(b.slots))
 conf.selected=d.person&&conf.selected!==d.person?d.person:''
 const prefs=bandPrefs(b);prefs.focus='';prefs.waiting=false;prefs.config=false
 redrawTab()
 if(!d.person&&d.boardAction!=='flip')beginDetail()
 syncBoard()
}
function changeEm(k){
 const b=by(choice)
 if(filterEm&&filterEm!==k){defaults();controls();listing()}
 originalE=false;activateE(choice,k)
 panel='board';show();beginDetail();syncBoard()
}
function switchEm(){
 const b=by(choice),p=eCurrent(b);if(!p)return
 originalE=!originalE;activateE(choice,p.key,originalE,false);show();syncBoard()
}
function recipes(){
 const base=trayE||'1008',group=Object.values(emDb).filter(x=>x.a===base)
 const menu=orderE.map(g=>flag('etray',g,(g==='0'?'':emIc(g))+modesE[g],g===base)).join('')
 const selected=group.find(x=>x.key===openEm)
 const emRows=group.map(x=>'<button data-recipe="'+x.key+'" '+press(x===selected)+'>'+emIcon(x.key)+'<span><b>'+emShort(x.key)+'</b><small>'+(x.a==='0'?byTitle(x.key):partsE[x.c])+'</small></span></button>').join('')
 const choices=selected?emList(selected.key).sort((a,b)=>Number(b.id===leadE[selected.key])-Number(a.id===leadE[selected.key])||(emEvidence(b)?.min||0)-(emEvidence(a)?.min||0)):[]
 const chosen=selected?'<div class="between"><h3>'+emIcon(selected.key)+emShort(selected.key)+' · '+choices.length+' 套</h3><span class="recipe">'+miniRecipe(selected)+'</span></div><p>'+selected.tip+'</p><div class="micro">'+(selected.n?'跨阵容共 '+selected.n.toLocaleString('en-US')+' 条 · 前四 '+selected.top+'% · 登顶 '+selected.win+'%':'未取得有效样本，仅展示模拟构筑')+'</div>':'<h3>优先考虑</h3>'
 const content=selected?choices.map(p=>{const s=emEvidence(p);return '<button data-fastem="'+p.key+'" data-eid="'+p.id+'">'+tile(by(p.id).gear[0][0])+'<span><b>'+by(p.id).name+'</b><small>给'+p.holder+' · '+swapLine(p)+'</small></span><small>'+(s?s.t+'% 前四':'参考')+'</small>'+icon('right')+'</button>'}).join(''):
 emFeatures[base].map(([key,id,note])=>{
  const s=emDb[key].stats[id]
  return '<button data-fastem="'+key+'" data-eid="'+id+'">'+tile(by(id).gear[0][0])+'<span><b>'+by(id).name+' · '+emShort(key)+'转</b><small>'+note+'</small></span><small>'+(s?s.t+'% 前四':'参考')+'</small>'+icon('right')+'</button>'
 }).join('')
 $('emStart').innerHTML='<div class="recipeTabs">'+menu+'</div><div class="recipeGrid">'+emRows+'</div><div id="recipeCard" class="featureCard">'+chosen+'<div class="planRows">'+content+'</div><p class="micro">按阵容与纹章同时出现统计，携带者不限。点阵容查看带转站位。</p></div>'+emOpeningGuide()
}
function setScene(){
 setVisible('lineups',currentPage==='library')
 setVisible('ranking',currentPage==='ranking')
 setVisible('recipes',currentPage==='recipes')
 setVisible('artifacts',currentPage==='artifacts')
 if(currentPage==='artifacts'&&!$('artifactList').innerHTML)relicDirectory()
 document.body.classList.toggle('viewing',isDetail&&mobile.matches)
 document.body.classList.toggle('inLibrary',currentPage==='library')
 document.querySelectorAll('[data-view]').forEach(t=>{
  if(t.dataset.view===currentPage)t.setAttribute('aria-current','page');else t.removeAttribute('aria-current')
 })
 if(currentPage==='recipes')recipes()
}
function changePage(page,replace=false){
 if(!pages.includes(page))return;
 restoreRoute();currentPage=page;isDetail=false;setScene();window.scrollTo(0,0);
 if(!replace)history.pushState({view:page},'',page==='library'?'./':'./?view='+page)
}
function chooseFromEm(key,id){
 defaults();filterEm=key;
 for(let p of emList(key))activateE(p.id,key)
 choice=+id;controls();listing();go(+id)
}
function go(id,reset=false,fromUrl=false,match=''){
 if(!by(id))return
 restoreRoute()
 if(!isDetail){previousY=window.scrollY}
 if(!fromUrl&&(reset||!shown.some(b=>b.id===id)))defaults()
 currentPage='library';isDetail=true;choice=id;panel='board'
 const q=new URL(location.href).searchParams
 relicFocus=fromUrl?q.get('item')||'':match
 if(!fromUrl&&!reset&&$('q').value.trim()){
  const word=$('q').value.trim().toLowerCase(),r=buildsFor(activeRoster(by(id))).find(r=>itemWords(r.artifact).includes(word))
  if(r&&word!=='飞升')relicFocus=relicCode(r)
  else if(all[id].picks.some(g=>g.names.some(n=>n.toLowerCase().includes(word))))panel='augment'
 }
 if(relicFocus)panel='artifact'
 if(fromUrl&&Object.hasOwn(sections,q.get('tab')))panel=q.get('tab')
 filters(false);setScene();controls();listing();show();beginDetail()
 if(!fromUrl)routeTo(id)
 if(!mobile.matches)window.scrollTo(0,0)
 const el=$('results').querySelector('.chosen')
 if(el&&!mobile.matches){
  const r=el.getBoundingClientRect(),p=$('results').getBoundingClientRect()
  if(r.bottom>p.bottom||r.top<p.top)$('results').scrollTop+=r.top-p.top-5
 }
}
function routeTo(id,replace=false){
 const url=new URL('./',location.href),st=stInfo(by(id))
 url.searchParams.set('comp',id);url.searchParams.set('stage',all[id].steps[st.at].label)
 if(panel!=='board')url.searchParams.set('tab',panel)
 if(panel==='artifact'&&relicFocus&&buildsFor(activeRoster(by(id))).some(r=>relicCode(r)===relicFocus))url.searchParams.set('item',relicFocus)
 const e=eCurrent(by(id));if(e&&!originalE)url.searchParams.set('emblem',e.key)
 const method=replace||history.state?.board?'replaceState':'pushState'
 history[method]({board:true,back:method==='pushState'||!!history.state?.back},'',url)
}
function syncBoard(){if(isDetail||history.state?.board)routeTo(choice,true)}
function fromAddress(){
 restoreRoute();
 const u=new URL(location.href),raw=u.searchParams.get('comp'),v=u.searchParams.get('view')
 if(raw!==null&&/^\d+$/.test(raw)&&by(+raw)){
  if(!shown.some(b=>b.id===+raw))defaults()
  const id=+raw,em=u.searchParams.get('emblem')
  restoreRoute();activateE(id,byEm(em,id)?em:'')
  const at=all[id].steps.findIndex(f=>f.label===u.searchParams.get('stage'))
  if(at>=0)stInfo(by(id)).at=at
  go(id,false,true);return
 }
 isDetail=false;currentPage=pages.includes(v)?v:'library';setScene();listing();show()
}
function returnList(){
 if(history.state?.board&&history.state?.back){history.back();return}
 history.replaceState(null,'','./');fromAddress();window.scrollTo(0,previousY)
}
window.addEventListener('popstate',()=>{fromAddress();if(!isDetail)requestAnimationFrame(()=>window.scrollTo(0,previousY))})
async function shareBoard(){
 routeTo(choice,true)
 const url=location.href,title=by(choice).name+' · '+all[choice].steps[stInfo(by(choice)).at].label+' 人口'
 try{
  if(navigator.share)await navigator.share({title,url})
  else {await navigator.clipboard.writeText(url);textNotice('阵容链接已复制')}
 }catch(e){if(e.name!=='AbortError')window.prompt('复制阵容链接',url)}
}
function freshPage(){const y=$('detail').scrollTop,scroll=$('results').scrollTop;listing();show();$('detail').scrollTop=y;$('results').scrollTop=scroll}
function toggleEmFilter(key){
 clearEm();filterEm=key
 if(key)for(let p of emList(key))activateE(p.id,key)
 if(key&&$('sort').value==='avg')$('sort').value='default'
 choice=-1;refresh()
}
document.addEventListener('click',e=>{
 const el=e.target.closest('button');if(!el)return;const d=el.dataset
 if(d.view)return changePage(d.view)
 if(d.recipeKey){trayE=emDb[d.recipeKey].a;openEm=d.recipeKey;changePage('recipes');$('recipeCard').scrollIntoView({block:'start'});return}
 if(d.relgroup){relicGroup=d.relgroup;relicDirectory();return}
 if(d.relreset!==undefined){relicGroup='全部';$('relicQuery').value='';relicDirectory();return}
 if(d.relicgo!==undefined)return go(+d.relicgo,true,false,d.match)
 if(el.id==='toggleAugs'){
  const items=[...document.querySelectorAll('.augChoice')],open=items.some(x=>!x.open)
  for(const item of items)item.open=open
  syncAugToggle();return
 }
 if(d.rank){
  rankSort=d.rank;document.querySelectorAll('[data-rank]').forEach(t=>t.setAttribute('aria-pressed',String(t===el)));drawRanks();return
 }
 if(d.etray!==undefined){trayE=d.etray;openEm='';recipes();return}
 if(d.recipe!==undefined){openEm=openEm===d.recipe?'':d.recipe;recipes();return}
 if(d.fastem!==undefined)return chooseFromEm(d.fastem,+d.eid)
 if(d.go!==undefined)return go(+d.go,d.pivot!==undefined)
 if(d.detail)return selectPanel(d.detail)
 if(d.task!==undefined){panel='board';stInfo(by(choice)).at=all[choice].steps.findIndex(s=>s.label==='9解锁');if(stInfo(by(choice)).at<0)stInfo(by(choice)).at=0;show();beginDetail();syncBoard();return}
 if(d.localem!==undefined)return changeEm(d.localem)
 if(d.comparem!==undefined)return switchEm()
 if(d.trait!==undefined&&panel==='board'){const p=bandPrefs(by(choice));p.expanded=false;p.focus=d.trait;return selectPanel('traits')}
 if(d.trait!==undefined||d.syAction!==undefined)return changeTrait(d,el)
 if(d.level!==undefined||d.frame!==undefined||d.person||d.boardAction)return setBoard(d)
 if(el.id==='back')return returnList()
 if(el.id==='getLatest')return updateFeed()
 if(el.id==='copyLink')return shareBoard()
 if(el.id==='guide')return $('dataDialog').showModal()
 if(el.id==='closeNotes')return $('dataDialog').close()
 if(el.id==='toggleFilters')return filters($('refine').hidden)
 if(el.id==='finishFilters')return filters(false)
 if(el.id==='star'){
  if(favorites.has(choice))favorites.delete(choice);else favorites.add(choice)
  try{localStorage.setItem(saveKey,JSON.stringify([...favorites]))}catch{}
  if(only&&!favorites.has(choice))only=false
  const dy=$('detail').scrollTop,ly=$('results').scrollTop;controls();listing();show();$('detail').scrollTop=dy;$('results').scrollTop=ly;return
 }
 if(d.path!==undefined)path=d.path
 else if(d.part!==undefined)part=part===d.part?'':d.part
 else if(d.tier!==undefined)tierFilter=tierFilter===d.tier?'':d.tier
 else if(d.unfilter!==undefined){part='';tierFilter='';return toggleEmFilter('')}
 else if(el.id==='favs')only=!only
 else if(el.id==='reset'||d.clear!==undefined){defaults();filters(false);choice=firstPick()}
 else return
 refresh()
})
function syncAugToggle(){
 const bt=$('toggleAugs');if(!bt)return
 const expanded=[...document.querySelectorAll('.augChoice')].every(x=>x.open)
 bt.textContent=expanded?'收起全部介绍':'展开全部介绍'
 bt.setAttribute('aria-expanded',String(expanded))
}
document.addEventListener('toggle',e=>{if(e.target.classList.contains('augChoice'))syncAugToggle()},true)
$('relicQuery').addEventListener('input',relicDirectory)
$('q').addEventListener('input',refresh)
$('sort').addEventListener('change',()=>{choice=-1;refresh()})
$('emPick').addEventListener('change',e=>toggleEmFilter(e.target.value))
document.addEventListener('change',e=>{if(e.target.id==='stagePick')setBoard({frame:e.target.value})})
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||$('dataDialog').open)return
 if(!$('refine').hidden)filters(false);else if(mobile.matches&&isDetail)returnList()
})
mobile.addEventListener('change',()=>{setScene();listing();show()})
const firstPick=()=>roster.filter(b=>b.s&&Number(b.s.use)>=.2).sort(powerSort)[0]?.id??18
try{const cached=JSON.parse(localStorage.getItem('jcc-current-snapshot'));if(cached?.checked>initRank.checked)useFeed(cached)}catch{}
if(!latestFeed)useFeed(initRank)
choice=firstPick();trayE='1008';refresh();fromAddress();updateFeed()
let lastFetch=Date.now()
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-lastFetch>600000){lastFetch=Date.now();updateFeed()}})
setInterval(()=>{if(!document.hidden){lastFetch=Date.now();updateFeed()}},1800000)
