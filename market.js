'use strict';
// A category is fetched only when the visitor searches it or loads a sample basket.
(() => {
  const root=document.querySelector('#lookup');
  if(!root)return;
  const $=s=>root.querySelector(s);
  const basket=root.dataset.mode==='baskets';
  const shops={}, catalog=new Map(), cart=new Map(), results=$('#matches'), list=$('#list');
  const channel={store:'В магазине',online:'Интернет-магазин',delivery:'Доставка',unknown:'Условия у продавца'};
  const text=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const norm=s=>s.toLowerCase().replaceAll('ё','е').replaceAll('à','a').replace(/[^\p{L}\d]+/gu,' ').trim();
  const money=n=>(n/100).toFixed(2).replace('.',',')+' BYN';
  const ref=x=>'<a href="../'+x.page+'/#'+x.id+'">'+text(shops[x.store])+' · '+money(x.price)+(x.per_kg?' / кг':'')+'</a>';
  let operation=0;
  async function load(category){
    if(catalog.has(category))return catalog.get(category);
    const r=await fetch('../../api/lookup-'+category+'.json',{credentials:'omit'});
    if(!r.ok)throw Error('catalog');
    const data=await r.json();
    if(data.as_of!==root.dataset.asof||data.updated_at!==root.dataset.date||data.category!==category)
      throw Error('stale');
    Object.assign(shops,data.stores);
    const items=new Map(),groups=new Map();
    for(const row of data.items){
      if(!/^[a-z]+-\d+$/.test(row.id)||!/^history-[a-z]+-\d+$/.test(row.page))throw Error('row');
      const x={...row,price:Math.round(row.price*100)}, key=row.group||row.id;
      if(!groups.has(key))groups.set(key,{key,offers:[],name:x.name,channel:x.channel,words:'',q:1});
      const g=groups.get(key);
      g.offers.push(x);
      g.words+=' '+norm(x.name+' '+shops[x.store]);
      items.set(row.id,g);
    }
    const result={items,groups:[...groups.values()]};
    catalog.set(category,result);
    return result;
  }
  function render(){
    const lines=[...cart.values()];
    if(!lines.length){list.replaceChildren();return}
    const stores=[...new Set(lines.flatMap(g=>g.offers.map(x=>x.store)))];
    const plan=Shopping.plan(lines,stores);
    const fields=lines.map((g,i)=>'<div class="pick"><div>'+text(g.name)+(g.offers[0].per_kg?' · кг':'')+
      '<small>'+g.offers.map(ref).join(' · ')+'</small></div><div class="qty">'+
      '<button class="chip" data-i="'+i+'" data-by="-1" aria-label="Уменьшить или убрать">−</button>'+g.q+
      '<button class="chip" data-i="'+i+'" data-by="1" aria-label="Добавить ещё">+</button></div></div>').join('');
    const totals=plan.singles.map(s=>'<p class="'+(plan.one?.total===s.total?'winner':'')+'">'+text(shops[s.store])+
      ' · '+(s.missing.length?'Не хватает '+s.missing.length+' из '+lines.length:money(s.total))+'</p>').join('');
    let split='';
    if(plan.choosePair){
      const p=plan.pair;
      split='<details><summary>В двух магазинах · '+money(p.total)+'</summary>'+lines.map((g,i)=>{
        const q=p.split[i], parts=[];
        if(q)parts.push(shops[p.left]+' × '+q);
        if(q<g.q)parts.push(shops[p.right]+' × '+(g.q-q));
        return '<p>'+text(g.name)+' · '+text(parts.join(', '))+'</p>';
      }).join('')+'</details>';
    }
    list.innerHTML='<h3>Моя корзина · '+channel[lines[0].channel]+'</h3>'+fields+'<h3>Итого за товары</h3>'+totals+
      (plan.one?'':'<p>Нет полной корзины в одном магазине.</p>')+split+
      '<small>Без платы за доставку и ограничений на минимальный заказ. Цена ведёт к истории. Для весовых товаров шаг равен 1 кг.</small>'+
      '<button class="chip" data-clear>Очистить корзину</button>';
  }
  function status(msg){$('[role=status]').textContent=msg}
  function add(g){
    const one=cart.values().next().value;
    if(one&&one.channel!==g.channel){
      status('Для другого способа покупки сначала очистите корзину. Способы покупки не объединяются.');return;
    }
    const old=cart.get(g.key);
    cart.set(g.key,{...g,q:Math.min(99,(old?.q||0)+1)});
    render();
    status('В корзине · '+cart.size+'. Итоги под результатами поиска.');
  }
  function error(e){
    status(e.message==='stale'?'Цены обновились. Перезагрузите страницу.':'Не удалось получить данные. Проверьте соединение и повторите поиск.');
  }
  function progress(){
    results.replaceChildren();
    $('[role=status]').innerHTML='<progress aria-label="Загрузка каталога"></progress>';
    return ++operation;
  }
  $('form').onsubmit=async e=>{
    e.preventDefault();
    const request=progress(), terms=norm($('input').value).split(' ').filter(Boolean);
    if(!terms.length){status('Введите название товара.');return}
    try{
      const {groups}=await load($('select').value);
      if(request!==operation)return;
      const found=groups.filter(g=>terms.every(word=>g.words.includes(word)));
      status(found.length?'Найдено · '+found.length+(found.length>12?'. Показаны первые 12. Уточните запрос.':''):'Нет совпадений. Проверьте раздел или марку.');
      for(const g of found.slice(0,12)){
        const line=document.createElement('div');
        line.className='pick';
        line.innerHTML='<div>'+text(g.name)+'<small>'+channel[g.channel]+(g.offers.some(x=>x.reviewed)?' · Сверено по описанию':'')+
          '</small><small>'+g.offers.map(ref).join(' · ')+'</small></div>';
        if(basket){
          const button=document.createElement('button');
          button.className='chip';button.textContent='+ В корзину';
          button.onclick=()=>add(g);
          line.append(button);
        }
        results.append(line);
      }
    }catch(e){if(request===operation)error(e)}
  };
  $('select').onchange=()=>{operation++;results.replaceChildren();status('')};
  list.onclick=e=>{
    const d=e.target.dataset;
    if('clear' in d)cart.clear();
    else if(d.by){
      const g=[...cart.values()][Number(d.i)];
      g.q=Math.min(g.q+Number(d.by),99);
      if(!g.q)cart.delete(g.key);
    }else return;
    render();status('');
  };
  for(const button of document.querySelectorAll('[data-load]')){
    button.hidden=false;
    button.onclick=async()=>{
      if(cart.size&&!confirm('Заменить текущую корзину этим набором?'))return;
      root.scrollIntoView();
      const request=progress();
      try{
        const loaded=[];
        for(const s of button.dataset.load.split(',')){
          const [c,id]=s.split(':');
          const g=(await load(c)).items.get(id);
          if(!g)throw Error('stale');
          loaded.push(g);
        }
        if(request!==operation)return;
        cart.clear();for(const g of loaded)add(g);
      }catch(e){if(request===operation)error(e)}
    };
  }
  root.hidden=false;
})();
