'use strict';
const Shopping=(()=>{
  function quantity(amount,pack=1){
    if(!(amount>0&&pack>0))throw Error('Количество должно быть положительным');
    return Math.ceil(amount/pack);
  }
  function cost(x,n,member=false){
    if(!n)return 0;
    if(!x||x.stock==='out'||x.price<=0||!Number.isInteger(x.price))return Infinity;
    let p=member&&x.memberPrice>0?Math.min(x.price,x.memberPrice):x.price;
    if(x.minQty>1&&x.multiPrice>0&&n>=x.minQty){
      if(x.multiMode==='bundle')return Math.min(p*n,Math.floor(n/x.minQty)*x.multiPrice+n%x.minQty*p);
      p=Math.min(p,x.multiPrice);
    }
    return p*n;
  }
  // Optimise whole packs. Once a store minimum is met, only the cheapest state matters.
  function plan(lines,stores,prefs={}){
    const fee=s=>prefs[s]?.fee||0, min=s=>prefs[s]?.min||0;
    const table=lines.map(x=>new Map(x.offers.map(o=>[o.store,o])));
    const buy=(i,s,q)=>cost(table[i].get(s),q,prefs[s]?.member);
    const singles=stores.map(s=>{
      let goods=0,missing=[];
      lines.forEach((x,i)=>{
        const p=buy(i,s,x.q);
        if(isFinite(p))goods+=p;else missing.push(x.name);
      });
      const eligible=lines.length>0&&!missing.length&&goods>=min(s);
      return {store:s,goods,fee:fee(s),min:min(s),missing,coverage:lines.length-missing.length,
        total:eligible?goods+fee(s):Infinity};
    }).sort((a,b)=>a.total-b.total||b.coverage-a.coverage);
    const one=singles.find(x=>isFinite(x.total));
    let pair=null;
    for(let a=0;a<stores.length;a++)for(let b=a+1;b<stores.length;b++){
      const left=stores[a],right=stores[b];
      let states=[{l:0,r:0,split:[]}];
      for(let i=0;i<lines.length&&states.length;i++){
        const next=new Map(),n=lines[i].q;
        if(!Number.isInteger(n)||n<1||n>99)throw Error('Укажите от 1 до 99 упаковок');
        for(const v of states)for(let k=0;k<=n;k++){
          const l=v.l+buy(i,left,k),r=v.r+buy(i,right,n-k);
          if(!isFinite(l+r))continue;
          const key=Math.min(l,Math.max(1,min(left)))+'-'+Math.min(r,Math.max(1,min(right)));
          const prev=next.get(key);
          if(!prev||l+r<prev.l+prev.r)next.set(key,{l,r,split:[...v.split,k]});
          if(next.size>30000)throw Error('Слишком много вариантов. Разделите список или уточните минимальную сумму.');
        }
        states=[...next.values()];
      }
      const extra=fee(left)+fee(right)+(prefs.travel||0);
      for(const v of states){
        if(!v.l||!v.r||v.l<min(left)||v.r<min(right))continue;
        const total=v.l+v.r+extra;
        if(!pair||pair.total>total)pair={left,right,extra,total,...v};
      }
    }
    const saving=one&&pair?one.total-pair.total:null;
    return {one,pair,saving,singles,choosePair:!!pair&&(!one||(saving>0&&saving>=(prefs.threshold||0)))};
  }
  function packChange(a,b,reviewed,both=false){
    if(!reviewed||a.unit!==b.unit||!a.amount||!b.amount||a.amount===b.amount)return null;
    return {change:(b.price/a.price*a.amount/b.amount-1)*100,
      shrink:!both&&b.amount<a.amount};
  }
  function periods(points){
    const gaps=[];
    for(let i=1;i<points.length;i++)if(points[i][1]<points[i-1][1]&&Date.parse(points[i][0])-Date.parse(points[i-1][0])===86400000)gaps.push(points[i][0]);
    const intervals=gaps.map((d,i)=>(Date.parse(d)-Date.parse(gaps[i-1]))/86400000).slice(1);
    let forecast=null;
    if(intervals.length>=8){
      let err=0,base=0;
      for(let i=4;i<intervals.length;i++){
        const mean=intervals.slice(i-4,i).reduce((n,x)=>n+x,0)/4;
        err+=Math.abs(intervals[i]-mean);
        base+=Math.abs(intervals[i]-intervals[i-1]);
      }
      forecast={mae:err/(intervals.length-4),baseline:base/(intervals.length-4)};
    }
    // Walk forward on observed weeks. Compare a weekly pattern to the last known price.
    const prices=new Map(points);
    const errors=[];
    for(const [d,p] of points){
      const ago=n=>prices.get(new Date(Date.parse(d)-n*86400000).toISOString().slice(0,10));
      if(ago(1)&&ago(7)&&ago(14))errors.push([Math.abs(p-(ago(7)+ago(14))/2),Math.abs(p-ago(1))]);
    }
    const mae=i=>Math.round(errors.reduce((sum,v)=>sum+v[i],0)/errors.length);
    const backtest=errors.length>=7?{n:errors.length,weekly:mae(0),last:mae(1)}:null;
    return {intervals,forecast,backtest};
  }
  function due(rule,price,now){
    const hour=(now.getUTCHours()+3)%24,from=rule.from,to=rule.to;
    const quiet=from!==to&&(from<to?hour>=from&&hour<to:hour>=from||hour<to);
    if(quiet||!price||price>rule.target||!rule.enabled)return false;
    return !rule.last||now.valueOf()-rule.last>=rule.interval*86400000;
  }
  function receipt(row){
    if(!/^[a-z]+$/.test(row.store)||!/^\d{4}-\d\d-\d\d$/.test(row.day)||!row.confirmed||
        !/^[a-z]+-\d+$/.test(row.id)||![row.qty,row.unitPrice,row.paid].every(n=>Number.isFinite(n)&&n>0))throw Error('Проверьте чек и подтвердите данные');
    return Object.fromEntries(['store','day','id','qty','unitPrice','paid','type'].map(k=>[k,row[k]]));
  }
  return {plan,quantity,cost,packChange,periods,due,receipt};
})();
if(typeof module!=='undefined')module.exports=Shopping;
