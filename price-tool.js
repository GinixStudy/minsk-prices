'use strict';
// WebMCP is optional. Stay idle until an agent actually asks for prices.
(() => {
  const context=document.modelContext;
  if(!context?.registerTool)return;
  const api=new URL('api/',document.currentScript.src);
  const aliases=new Map([['g','г'],['kg','кг'],['l','л'],['ml','мл'],['bags','пакетиках'],['пакетиков','пакетиках']]);
  const tokens=s=>(s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
    .replace(/(\d)\s*[xх]\s*(?=\d)/g,'$1 ').replace(/(\d),(\d)/g,'$1.$2')
    .match(/\p{L}+|\d+(?:\.\d+)?/gu)||[]).map(w=>aliases.get(w)||w);
  async function read(path){
    const r=await fetch(new URL(path,api),{credentials:'omit',cache:'no-cache',redirect:'error'});
    if(!r.ok)throw new Error('Price data unavailable');
    return r.json();
  }
  async function compare({query,packaging}){
    const words=typeof query==='string'&&query.length<=120?tokens(query):[];
    if(!words.length)return {status:'invalid_query'};
    const daily=await read('daily.json');
    const {city,currency,scope,partial,snapshot_date,updated_at,delivery_included}=daily;
    const info={city,currency,scope,partial,snapshot_date,updated_at,delivery_included,stock_confirmed:false};
    const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Minsk'}).format(new Date());
    if(snapshot_date!==today)return {...info,status:'not_today',url:daily.url};
    const matches=daily.products.filter(p=>{
      const terms=tokens(p.name);
      return p.id===query.trim()||words.every(w=>terms.includes(w));
    });
    if(!matches.length)return {...info,status:'not_in_selection'};
    if(matches.length>3)return {...info,status:'refine_query',count:matches.length,
      candidates:matches.map(({id,name})=>({id,name}))};
    const products=await Promise.all(matches.map(async ({id})=>{
      if(!/^(?:\d{8}|\d{12,13})$/.test(id))throw new Error('Invalid product ID');
      const p=await read('products/'+id+'.json');
      if(p.id!==id||p.updated_at!==updated_at||p.as_of!==daily.as_of)throw new Error('Snapshot changed. Retry.');
      const offers=p.offers.filter(q=>(!q.valid_until||q.valid_until>=today)&&(!packaging||q.packaging===packaging));
      return {id,name:p.name,size:p.size,packaging_note:p.packaging_note,url:p.url,offers};
    }));
    return {...info,status:products.some(p=>p.offers.length)?'ok':'no_matching_offers',products};
  }
  async function register(){
    await context.registerTool({
      name:'compare_minsk_prices',
      description:'Compare selected groceries in Minsk, Belarus (цены в Минске), by GTIN. Separate packs and channels. Delivery fees excluded. Returns dated BYN offers with store sources. No live stock.',
      inputSchema:{type:'object',properties:{
        query:{type:'string',description:'Exact GTIN or product keywords only, e.g. Greenfield Golden Ceylon 100 × 2 or Lavazza Qualita Oro 250.'},
        packaging:{type:'string',description:'Require an explicit store label, e.g. Жестяная банка (metal tin). Omit for all packaging.'}
      },required:['query'],additionalProperties:false},
      execute:compare,
      annotations:{readOnlyHint:true,untrustedContentHint:true}
    });
  }
  register().catch(()=>console.warn('WebMCP price lookup unavailable'));
})();
