'use strict';
// The catalog and token postings live off the main thread. Images and history never enter the index.
let meta, prices, old, before, info, widths, active=0;
const buckets=new Map();
const normalize = s=>s.toLowerCase().replaceAll('ё','е').replaceAll('à','a').match(/[\p{L}\d]+/gu)||[];
async function read(path,json=true){
  const response=await fetch('feed/'+meta.build+'/'+path+'.gz');
  if(!response.ok) throw Error(path);
  const buf=await response.arrayBuffer();
  const raw=new Uint8Array(buf);
  const payload=raw[0]===31 && raw[1]===139 ?
    new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))) : new Response(buf);
  return json ? payload.json() : payload.arrayBuffer();
}
async function init(){
  const t=new Uint32Array(await read('index',false));
  const size=meta.totals.all;
  if(t.length!==size*4)throw Error('Index changed');
  prices=t.subarray(0,size);
  old=t.subarray(size,2*size);
  before=t.subarray(2*size,3*size);
  info=t.subarray(3*size);
  const low=new Uint32Array(meta.groups+1), high=new Uint32Array(meta.groups+1);
  for(let i=0;i<size;i++){
    const g=info[i]>>>8,price=prices[i];
    if(!g) continue;
    if(!low[g]||price<low[g]) low[g]=price;
    if(price>high[g]) high[g]=price;
  }
  widths=high.map((n,i)=>n-low[i]);
}
async function hits(word){
  const key=word.codePointAt(0);
  const matches=new Uint8Array(meta.totals.all), groups=new Uint8Array(meta.groups+1);
  if(!meta.search.includes(key)) return {matches,groups};
  if(!buckets.has(key)){
    if(buckets.size>=12)buckets.delete(buckets.keys().next().value);
    buckets.set(key,read('search/'+key).catch(e=>{buckets.delete(key);throw e}));
  }
  const [terms]=await Promise.all([buckets.get(key),ready]);
  for(const term in terms) if(term.startsWith(word)){
    let i=0;
    for(const d of terms[term]){ i+=d; matches[i]=1; groups[info[i]>>>8]=1 }
  }
  return {matches,groups};
}
// Keep only the visible prefix when the whole result set is much larger.
function ranked(list,values,limit){
  const order=(a,b)=>values[b]-values[a]||a-b;
  if(list.length<limit*5 || limit>400)return list.sort(order).slice(0,limit);
  const top=[];
  for(const id of list){
    if(top.length===limit&&order(id,top[limit-1])>=0)continue;
    let l=0,r=top.length;
    while(l<r){
      const mid=(l+r)>>>1;
      if(order(id,top[mid])<0)r=mid;else l=mid+1;
    }
    top.splice(l,0,id);
    if(top.length>limit)top.pop();
  }
  return top;
}
let ready, favorites;
self.onmessage=async({data:q})=>{
  const n=active=q.n;
  try {
    if(!meta) meta=q.meta;
    if(!ready) ready=init().catch(e=>{ready=null;throw e});
    if(q.savedOnly&&!favorites)favorites=read('favorites',false).then(b=>new Uint32Array(b)).catch(e=>{favorites=null;throw e});
    const words=[...new Set(normalize(q.search))].slice(0,12);
    const [,sku,...filters]=await Promise.all([ready,q.savedOnly?favorites:null,...words.map(hits)]);
    if(n!==active)return;
    const ci=meta.categories.indexOf(q.category),si=meta.shops.indexOf(q.store);
    const marked=q.savedOnly?new Set(q.saved):null;
    const counts={promo:0,compare:0,drops:0,all:0}, list=[], best=new Uint32Array(meta.groups+1);
    const [first,...extra]=filters;
    // Intersect masks once. A hot query should not allocate functions per quote.
    for(const f of extra){
      for(let j=0;j<first.matches.length;j++)first.matches[j]&=f.matches[j];
      for(let j=1;j<first.groups.length;j++)first.groups[j]&=f.groups[j];
    }
    for(let i=0;i<info.length;i++){
      const flags=info[i],s=flags&15,g=flags>>>8;
      if((ci>=0&&ci!==((flags>>4)&15))||(si>=0&&s!==si)) continue;
      if(marked&&!marked.has(meta.shops[s]+'-'+sku[i]))continue;
      if(g&&(!first||first.groups[g])){
        if(!best[g])counts.compare++;
        if(!best[g]||prices[i]<prices[best[g]-1])best[g]=i+1;
      }
      if(first&&!first.matches[i])continue;
      const promo=old[i]>prices[i],drop=before[i]>prices[i];
      counts.all++;
      if(promo)counts.promo++;
      if(drop)counts.drops++;
      if(q.mode==='all'||(q.mode==='promo'&&promo)||(q.mode==='drops'&&drop))list.push(i);
    }
    if(q.mode==='compare') for(const i of best) if(i)list.push(i-1);
    const score=i=>{
      const p=prices[i],base=q.mode==='drops'?before[i]:old[i];
      if(q.sort==='diff')return widths[info[i]>>>8];
      if(q.sort==='cheap')return -p;
      if(q.sort==='high')return p;
      if(q.sort==='savings')return base?base-p:0;
      return base?Math.round(100000*(base-p)/base):0;
    };
    const priorities=new Map(meta.featured.map((i,k)=>[i,200000-k]));
    const values=new Float64Array(meta.totals.all);
    for(const i of list) values[i]=q.sort==='best'&&q.mode!=='drops'&&priorities.has(i)?priorities.get(i):score(i);
    postMessage({n,ids:ranked(list,values,q.limit),counts});
  }catch(e){postMessage({n,error:String(e)})}
};
