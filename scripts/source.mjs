export const provider='https://www.dataj.cc/comp';
export const cycle=now=>new Date(now-3600000).toISOString().slice(0,10);
function readable(s){
 return s.replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/g,' ').replace(/\s+/g,' ').trim()
}
export function parseRank(html){
 if(typeof html!=='string'||html.length>3500000)throw Error('size');
 const visible=readable(html), m=visible.match(/版本\s*(\d{1,2}\.\d{1,2}(?:\.\d+)?[a-zA-Z]?)\s*[(（]([0-9,]+)\s*局[)）]/);
 if(!m)throw Error('version')
 const season=visible.match(/S\s*(\d{1,2})\s*[\u4e00-\u9fff]+\s*s\d{1,2}/i)?.[1]||m[1].split('.')[0];
 let samples=Number(m[2].replaceAll(',',''));
 if(samples<50||!Number.isSafeInteger(samples))throw Error('sample')
 let rows=[],seen=new Set();
 for(const chunk of html.split('aria-label="查看阵容：').slice(1,161)){
  const label=chunk.split('"',1)[0].replaceAll('&amp;','&').trim();
  if(!/^[\p{L}\p{N} +·&！!（）()\-。，、\/：]{1,48}$/u.test(label)||seen.has(label))continue;
  let raw=readable(chunk.slice(label.length+1).split('<script')[0].slice(0,120000));
  const stats=raw.match(/\b(S\+?|A|B|C|D|E|F)\s+.*?平均排名\s*(\d+(?:\.\d+)?)\s*出场率\s*(\d+(?:\.\d+)?)\s*登顶率\s*(\d+(?:\.\d+)?)%\s*前四率\s*(\d+(?:\.\d+)?)%/);
  if(!stats)continue;
  let [,grade,avg,use,win,top]=stats;
  if(+avg<1||+avg>8||+top>100||+top<+win||+use>8)continue;
  rows.push({label,grade,avg,use,win:win+'%',top:top+'%'});seen.add(label)
 }
 if(rows.length<5||rows.length<html.split('aria-label="查看阵容：').length*.68)throw Error('incomplete')
 return {version:m[1],season:Number(season),samples,rows}
}
