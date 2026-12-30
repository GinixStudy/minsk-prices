'use strict';
function initTools({data,read,loadBlock,getCard,shops,esc,logo,money,title,openPanel,detail,dialog,shortDate,day,reset}){
  const $=s=>document.querySelector(s), S=Shopping;
  const rub=v=>Number.isFinite(v)?money(v)+' BYN':'—';
  const unit=x=>({kg:'кг',l:'л',pc:'шт.'})[x.unit]||'уп.';
  const key='cenopad-list-2', available=Object.keys(data.storeCounts);
  const box=(text,action,attrs='')=>`<button type="button" class="chip" data-tool="${action}" ${attrs}>${text}</button>`;
  const panel=(name,body)=>openPanel(`<div class="buy"><h2 id="dialog-title">${name}</h2>${body}</div>`,'tools');
  const caution=msg=>`<p class="notice">${esc(msg)}</p>`;
  const empty=msg=>`<p class="muted">${msg}</p>`;
  const more=()=>box('К товарам','close');
  const kprice=n=>Math.max(0,Math.round((Number(String(n).replace(',','.'))||0)*100));
  let local=true;
  function readLocal(k,def){try{return JSON.parse(localStorage.getItem(k))??def}catch{return def}}
  function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{local=false}}
  let list=readLocal(key,[]), delivery=readLocal('cenopad-delivery',{}), rules=readLocal('cenopad-rules',[]);
  const counter=()=>{$('#basketCount').textContent=list.reduce((n,l)=>n+l.q,0);save(key,list)};
  counter();
  function interest(k,hit=false){
    const opt=readLocal('cenopad-opt',0);
    if(!opt||Date.now()-opt>30*86400000)return;
    const counters=readLocal('cenopad-counters',{});
    counters[k]=(counters[k]||0)+1;
    if(hit)counters.hits=(counters.hits||0)+1;
    save('cenopad-counters',counters);
  }
  // Resolve saved IDs against the current release. An old array offset never identifies an item.
  async function resolve(ids){
    if(!ids.length)return new Map();
    const found=await new Promise((ok,reject)=>{
      const worker=new Worker('worker.js?v=3');
      const {build,groups,totals,featured,shops,categories,search}=data;
      worker.onmessage=e=>{worker.terminate();e.data.error?reject(Error(e.data.error)):ok(e.data.ids)};
      worker.onerror=()=>{worker.terminate();reject(Error('Index'))};
      worker.postMessage({n:1,mode:'all',limit:ids.length,category:'all',store:'',savedOnly:true,saved:ids,
        sort:'cheap',search:'',meta:{build,groups,totals,featured,shops,categories,search}});
    });
    return new Map((await Promise.all(found.map(getCard))).map(x=>[x.id,x]));
  }
  const byPrice=o=>o.sort((a,b)=>a.price-b.price);
  const quotes=async x=>x?.quotes?byPrice(await Promise.all(x.quotes.map(([i])=>getCard(i)))):x?[x]:[];
  async function basketRows(){
    const found=await resolve(list.flatMap(r=>r.ids));
    return Promise.all(list.map(async r=>{
      const x=r.ids.map(k=>found.get(k)).find(Boolean);
      return {...r,offers:await quotes(x)};
    }));
  }
  function add(x){
    const ids=x.quotes?.map(([i])=>i);
    const target=list.find(l=>l.ids.includes(x.id));
    if(target){target.q=Math.min(99,target.q+1);counter();return Promise.resolve()}
    return Promise.resolve(ids?quotes(x):[x]).then(items=>{
      list.push({ids:items.map(x=>x.id),name:title(x),q:1});
      interest('basket');counter();
    });
  }
  const field=(s,label,id,value=0)=>`<label>${label}<input inputmode="decimal" type="number" min="0" step=".01" max="10000" data-pref="${s}" data-field="${id}" value="${value/100}"></label>`;
  const offerLink=x=>`<button class="inline-link" data-show="${x.i}">${shops[x.store]} · ${rub(x.price)}</button>`;
  const lineLink=(name,x)=>x?`<button class="inline-link" data-show="${x.i}">${esc(name)}</button>`:esc(name);
  let current=[];
  function calculate(){
    const out=$('#total');if(!out)return;
    try{
      const {one,pair,saving,singles,choosePair}=S.plan(current,available,delivery);
      const best=one?`${shops[one.store]} · ${rub(one.total)}`:'Нет полного предложения';
      const both=pair?`${shops[pair.left]} + ${shops[pair.right]} · ${rub(pair.total)}`:'Нет подходящей пары';
      out.innerHTML=`<div class="bill"><b>${choosePair?both:best}</b>${one&&pair?`<div>${saving>0?'Экономия при разделении '+rub(saving):'Доплата при разделении '+rub(-saving)}${saving>0&&!choosePair?' · ниже вашего порога':''}</div>`:''}
        <p>Один магазин · ${best}${one?' (расходы '+rub(one.fee)+')':''}</p>
        <p>Два магазина · ${both}${pair?' (расходы '+rub(pair.extra)+')':''}</p></div>
        ${pair?[pair.left,pair.right].map((s,j)=>`<h3>${shops[s]} · ${rub(j?pair.r:pair.l)}</h3>${current.map((row,i)=>{
          const q=j?row.q-pair.split[i]:pair.split[i],x=row.offers.find(o=>o.store===s);
          return q?`<div>${lineLink(row.name,x)} × ${q} · ${rub(S.cost(x,q,delivery[s]?.member))}</div>`:'';
        }).join('')}`).join(''):''}
        <h3>Весь список в одном магазине</h3>${singles.map(v=>`<details><summary>${shops[v.store]} · ${v.coverage}/${current.length} · ${rub(v.total)}</summary>
          <p>Товары ${rub(v.goods)} · доставка ${rub(v.fee)} · минимум ${rub(v.min)}</p>
          ${v.missing.length?caution('Нет актуальной цены или наличия — '+v.missing.join(', ')):v.goods<v.min?caution('Не достигнут минимум заказа'):''}
          ${current.map(row=>{
            const x=row.offers.find(x=>x.store===v.store);
            return x?`<p>${lineLink(row.name,x)} × ${row.q} · ${rub(S.cost(x,row.q,delivery[v.store]?.member))}</p>`:'';
          }).join('')}</details>`).join('')}`;
    }catch(e){out.innerHTML=caution(e.message)}
  }
  async function basket(){
    if(!list.length){panel('Список покупок',empty('Добавьте товары кнопкой «+». Для сравнения выберите товары с ценами в нескольких магазинах.')+more());return}
    panel('Список покупок','<progress></progress>');
    current=await basketRows();
    if(!dialog.open||!$('#panel .buy progress'))return;
    panel('Список покупок',`<div class="checklines">${current.map((r,i)=>`<div><span>${lineLink(r.name,r.offers[0])}${r.offers[0]?.perKg?' · кг':''}</span>
      <input aria-label="Количество" data-qty="${i}" type="number" min="1" max="99" value="${r.q}">${box('×','remove','data-k="'+i+'" aria-label="Удалить"')}</div>`).join('')}</div>
      ${empty('Укажите целые упаковки, весовые товары — в кг. Нет автоматических замен. Цены на '+shortDate(day)+'. Нажмите название для проверки источника.')}
      <details id="fees"><summary>Доставка, минимум заказа, карты</summary>
      ${empty('Заполните по условиям вашего адреса. По умолчанию расходы и минимум равны нулю. Карта влияет только на подтверждённые цены участников.')}
      <div class="formrow">${field('all','Поездка во второй магазин, BYN','travel',delivery.travel)}
        ${field('all','Минимальная экономия, BYN','threshold',delivery.threshold)}</div>
      ${available.map(s=>`<h4>${shops[s]}</h4><div class="formrow">${field(s,'Доставка','fee',delivery[s]?.fee)}${field(s,'Мин. заказ','min',delivery[s]?.min)}
        <label><input type="checkbox" data-card="${s}" ${delivery[s]?.member?'checked':''}> Есть карта</label></div>`).join('')}</details>
      <div id="total"></div>${box('Мои расходы','cost')} ${more()}${!local?caution('Хранение на устройстве недоступно'):''}`);
    calculate();
  }
  function details(x){
    return `<div class="buy"><p class="meta">${x.unitPrice?rub(x.unitPrice)+' / '+unit(x)+' · ':''}${x.pieces>1?rub(x.piecePrice)+' / шт. · ':''}Минск · ${({delivery:'доставка',online:'интернет-магазин',store:'магазины сети'})[x.channel]||'каталог'} · ${shortDate(x.flyerDate||day)}</p>
      <div class="tool-row">${box('＋ В список','add','data-i="'+x.i+'"')}${box('Цель','target','data-i="'+x.i+'"')}${box('Ссылка','share','data-i="'+x.i+'"')}</div>
      <h3>Проверка скидки</h3>
      <p>Заявлено · ${x.old?'−'+x.saleRate.toFixed(1)+'%':'—'}<br>За сутки · ${x.yesterday?((x.price-x.yesterday)/100).toFixed(2)+' BYN':'нет замера'}</p>
      <p>До ${shortDate(day)} · ${x.samples||0} из 30 дней<br>Медиана · ${rub(x.normal)} · Минимум выборки · ${rub(x.recentMin)}</p>
      ${x.samples<7||!x.samples?empty('Недостаточно наблюдений для оценки обычной цены.'):''}
      ${x.packNote?caution(x.packNote):''}${x.family&&x.unit?box('Сравнить цену за '+unit(x),'alt','data-i="'+x.i+'"'):''}
      ${box('Сверить чек','record','data-i="'+x.i+'"')}
      ${empty('Первая запись · '+esc(x.firstSeen||day)+'. Доступно до 30 календарных дней.')}</div>`;
  }
  async function alternatives(x){
    const term=x.family+'-'+x.unit;
    const ids=data.alternatives?.includes(term)?await loadBlock('alternatives/'+term):[];
    const ignore=new Set([x.i,...(x.quotes||[]).map(q=>q[0])]);
    const others=(await Promise.all(ids.map(getCard))).filter(y=>!ignore.has(y.i)&&y.unitPrice<x.unitPrice);
    panel('Дешевле за '+unit(x),`<p>${esc(title(x))} · ${rub(x.unitPrice)} / ${unit(x)}</p>${caution('Это похожие товары. Вкус, рецепт, состав и аллергены могут отличаться. Перед выбором проверьте упаковку. Список не изменён.')}
     ${others.slice(0,8).map(y=>`<p>${lineLink(title(y),y)}<br>${esc(y.brand||'Марка не указана')} · ${esc(y.flavor||'Вкус не указан')} · ${rub(y.unitPrice)} / ${unit(y)}<br>${offerLink(y)}</p>`).join('')||empty('Более дешёвых вариантов в этой категории пока нет.')}${box('Назад','back','data-i="'+x.i+'"')}`);
  }

  function scan(){
    panel('Поиск по штрихкоду',`<form id="barcode"><label>GTIN / EAN<input name="code" inputmode="numeric" pattern="[0-9]{8,13}" required></label>
      <button class="primary">Найти</button></form>
      ${'BarcodeDetector' in window?'<label>Сфотографировать штрихкод<input type="file" id="photo" accept="image/*" capture="environment"></label>':empty('На этом устройстве введите цифры под штрихкодом.')}
      <div id="exact"></div>`);
  }
  async function exact(code){
    if(!/^(?:\d{8}|\d{12,13})$/.test(code)||[...code].reverse().reduce((n,d,i)=>n+d*(i%2?3:1),0)%10){
      $('#exact').innerHTML=caution('Проверьте цифры штрихкода');return
    }
    const prefix=code.slice(0,2);
    const ids=data.barcode?.includes(prefix)?(await loadBlock('barcode/'+prefix))[code]||[]:[];
    const cards=byPrice(await Promise.all(ids.map(getCard)));
    if(!$('#exact'))return;
    $('#exact').innerHTML=cards.length?'<h3>Совпадение кода</h3>'+cards.map(x=>`<p>${lineLink(title(x),x)}<br>${offerLink(x)} ${box('＋','add','data-i="'+x.i+'"')}</p>`).join('')+
      empty('Проверьте упаковку. На странице товара можно найти похожие варианты.'):empty('В каталоге нет этого кода. Попробуйте название.');
  }
  async function history(x){
    const h=!x.flyerDate&&data.hasHistory.includes(Math.floor(x.i/data.block))?await read('history',x.i):[];
    return [...h,x.price];
  }
  async function costHistory(){
    panel('Мои расходы','<progress data-cost-load></progress>');
    const rows=await basketRows(), snapshot=readLocal('cenopad-fixed',[]);
    if(!rows.length)return basket();
    const saved=snapshot.length&&snapshot.every(x=>rows.some(y=>y.ids.includes(x.id)&&y.q===x.q))&&snapshot.length===rows.length;
    const base=rows.map((x,i)=>saved?x.offers.find(o=>o.id===snapshot[i].id):x.offers[0]);
    const series=await Promise.all(base.map(x=>x?history(x):[]));
    if(!dialog.open||!$('#panel [data-cost-load]'))return;
    const shopsUsed=[...new Set(base.filter(Boolean).map(x=>x.store))];
    const fees=shopsUsed.reduce((t,s)=>t+(delivery[s]?.fee||0),0)+(shopsUsed.length>1?(delivery.travel||0):0);
    const sum=d=>series.some(h=>!h.at(-d-1))?null:series.reduce((s,h,i)=>s+h.at(-d-1)*rows[i].q,fees);
    const now=sum(0);
    const previous=new Date(day+'T00:00:00Z');
    const lastDay=new Date(Date.UTC(previous.getUTCFullYear(),previous.getUTCMonth(),0));
    lastDay.setUTCDate(Math.min(previous.getUTCDate(),lastDay.getUTCDate()));
    panel('Мои расходы',`<p>Фиксированный список · ${day} · ${rub(now)}</p>
      ${empty('Личный список, не индекс потребительских цен. Без замен и клубных акций. Текущие расходы применяются к обеим датам — '+rub(fees)+'.')}
      ${rows.map((l,i)=>`<p>${esc(l.name)} × ${l.q} · ${base[i]?shops[base[i].store]:'нет цены'}</p>`).join('')}
      ${[7,(previous-lastDay)/86400000].map(offset=>{
        const then=sum(offset),d=new Date(Date.parse(day)-offset*86400000).toISOString().slice(0,10);
        return `<p>${d} · ${then!==null&&now!==null?rub(then)+' · '+(now<then?'меньше на ':'больше на ')+rub(Math.abs(now-then)):'нет полной истории'}</p>`;
      }).join('')}
      ${box(saved?'Снять фиксацию':'Зафиксировать товары и магазины','fix')}
      ${box('К списку','basket')}`);
    $('[data-tool=fix]').onclick=()=>{
      save('cenopad-fixed',saved?[]:base.map((o,i)=>({id:o?.id,q:rows[i].q})));costHistory();
    };
  }
  function target(x){
    const options=x.quotes||[[x.i,x.store,x.price]];
    panel('Целевая цена',`<p>${esc(title(x))}</p><form id="target">
      <label>Магазин<select name="i">${options.map(([i,s,p])=>`<option value="${i}" ${i===x.i?'selected':''}>${shops[s]} · ${rub(p)}</option>`).join('')}</select></label>
      <label>До, BYN<input name="target" type="number" value="${(x.price/100).toFixed(2)}" min=".01" step=".01" required></label>
      <label>Частота<select name="interval"><option value="1">Раз в день</option><option value="7">Раз в неделю</option></select></label>
      <div class="formrow"><label>Тихие часы с<input type="number" name="from" min="0" max="23" value="22" required></label>
      <label>До<input type="number" name="to" min="0" max="23" value="8" required></label></div>
      <button class="primary">Сохранить</button></form>${empty('Время Минска. Только предпросмотр при открытии, без отправки в Telegram.')}`);
  }
  async function alerts(){
    const found=await resolve(rules.map(r=>r.id));
    const now=new Date(),fresh=new Date(now.valueOf()+3*3600000).toISOString().slice(0,10)===day;
    panel('Мои напоминания',empty('Предпросмотр Telegram. Проверка на этом устройстве, сообщения не отправляются.')+
      (fresh?'':caution('Сегодня ещё нет замера. Оповещения приостановлены.'))+
      (rules.map((r,i)=>{
        const x=found.get(r.id),hit=fresh&&S.due(r,x?.price,now);
        return `<div class="bill">${esc(r.name)} · ${shops[r.store]}<br>${rub(x?.price)} / цель ${rub(r.target)}
          <p>${hit?'Цена достигнута':x?'Срок уведомления не наступил или тихие часы':'Нет цены'}</p>
          ${hit?box('Отметить просмотренным','seen','data-k="'+i+'"'):''} ${box('Отменить','cancel','data-k="'+i+'"')}</div>`;
      }).join('')||empty('Установите цель в карточке товара.'))+
      `<h3>Подешевело за сутки · ${day}</h3>${data.front.drops.slice(0,10).map(i=>{const x=data.preview.find(v=>v.i===i);return `<p>${lineLink(title(x),x)} · ${shops[x.store]} · ${rub(x.yesterday)} → ${rub(x.price)}</p>`}).join('')||empty('Для отчёта нужны цены за два соседних дня.')}`);
  }
  function board(){
    panel('Сравнение недели',empty('Минск · цены одинаковых упаковок за общие дни недели. У каждой пары один канал. Итоги не учитывают доставку.')+
      ((data.weekly||[]).map(v=>`<details><summary>${esc(v.label)} · ${shops[v.a]} и ${shops[v.b]}</summary>
        <p>${v.start} — ${v.end} · ${v.channel==='delivery'?'Доставка':'Магазины'} · ${v.n} товаров · охват ${v.coverage}%</p>
        <p>Выгоднее в ${shops[v.a]} — ${v.wins}, в ${shops[v.b]} — ${v.losses}, поровну — ${v.ties}.</p>
        <p>Общая корзина · ${rub(v.left)} и ${rub(v.right)} · разница ${rub(Math.abs(v.left-v.right))}</p></details>`).join('')||empty('Пока нет общего образца для сравнения.')));
  }
  function city(){
    panel('Цены по городам',`<div class="bill"><b>Минск</b> · ${data.totals.all} предложений
    <p>${Object.entries(data.storeCounts).map(([k,v])=>shops[k]+' '+v).join(' · ')}</p>
    <div id="map">${box('Открыть карту OpenStreetMap','map')}</div>
    <a href="https://www.openstreetmap.org/?mlat=53.9&mlon=27.56#map=11/53.9/27.56" target="_blank" rel="noreferrer">Минск на карте ↗</a></div>
    ${empty('Карта показывает город наблюдения. При открытии карта загружается с OpenStreetMap.')}
    ${empty('Цены интернет-магазинов, доставки по Минску и отдельных акций сети. Проверьте адрес и наличие. Для Бреста и Гомеля наблюдений пока нет.')}
    ${box('Мой список в Минске','basket')}`);
  }
  function record(x){
    panel('Чек · '+esc(shops[x.store]),`<p>${esc(title(x))} · каталог ${rub(x.price)} · ${day}</p>
      ${empty('Только на этом устройстве до 30 дней. Введите одну позицию без имени, телефона, номеров карт и кодов. Фото никуда не загружается.')}
      <form id="receipt" data-i="${x.i}">
      <label>Загрузить строку чека с устройства
      <input type="file" id="receipt-file" accept=".txt,.csv${'TextDetector' in window?',image/*':''}"></label>
      <p class="muted" id="receipt-help">Текст или CSV · количество × цена = оплачено. ${'TextDetector' in window?'Можно выбрать фото одной строки. ':''}Только числа, проверьте перед сохранением.</p>
      <label>Дата<input type="date" required name="day" value="${day}" max="${day}"></label>
      <label>Количество<input type="number" name="qty" min=".001" step=".001" value="1" required></label>
      <label>Цена за единицу, BYN<input type="number" name="unitPrice" min=".01" step=".01" required></label>
      <label>Оплачено, BYN<input type="number" name="paid" min=".01" step=".01" required></label>
      <label>Условия<select name="type"><option value="ordinary">Обычная покупка</option><option value="member">По карте</option></select></label>
      <label><input type="checkbox" required name="ok"> Проверил магазин, товар и сумму. Сохранить для личного учёта.</label>
      <button class="primary">Подтвердить</button></form>`);
  }
  function receipts(){
    const rows=readLocal('cenopad-receipts',[]).filter(r=>r.expires>Date.now());
    save('cenopad-receipts',rows);
    const opt=readLocal('cenopad-opt',0);
    panel('Мои чеки',empty('Чеки и агрегированные счётчики хранятся отдельно на устройстве до 30 дней. Нет передачи в магазин или третьим лицам. Удалите запись, чтобы отозвать её.')+
     (rows.map((r,i)=>`<div class="bill">${esc(r.name)} · ${shops[r.store]} · ${esc(r.day)}
       <p>${r.qty} × ${rub(r.unitPrice)} · ${r.type==='member'?'По карте':'Обычная цена'} · оплачено ${rub(r.paid)}</p>
       <p>Каталог ${r.date} · ${rub(r.catalog)} · разница ${rub(Math.abs(r.catalog-r.paid))}</p>${box('Удалить','del','data-k="'+i+'"')}</div>`).join('')||empty('В карточке выберите «Сверить чек».'))+
       `<h3>Конфиденциальность</h3><p>Счётчики поиска, избранного, списка и переходов без названий товаров. Только для проверки функций в этом браузере. Передача для коммерческого анализа выключена.</p>
       ${box(opt?'Отозвать согласие и стереть счётчики':'Разрешить локальные счётчики на 30 дней','opt')}`);
  }

  const purge=()=>{
    const opt=readLocal('cenopad-opt',0);
    if(!opt||Date.now()-opt>=30*86400000){save('cenopad-counters',{});save('cenopad-opt',0)}
    save('cenopad-receipts',readLocal('cenopad-receipts',[]).filter(r=>r.expires>Date.now()));
  };
  purge();
  function fail(){panel('Не удалось загрузить данные',caution('Обновите страницу или проверьте соединение. Ваш список сохранён.')+more())}
  $('#basket').onclick=()=>basket().catch(fail);
  $('#city').onclick=city;
  document.addEventListener('click',async e=>{
    if(e.target.closest('.detail-actions a'))interest('merchant');
    const b=e.target.closest('[data-tool],[data-buy]');
    if(!b)return;
    const a=b.dataset,k=Number(a.k);
    try{
      if('buy' in a||a.tool==='add'){
        b.disabled=true;
        await add(await getCard(Number(a.buy??a.i)));b.disabled=false;
        if(dialog.open)await basket();
        else{b.textContent='✓';setTimeout(()=>b.textContent='+',1200)}
        return;
      }
      if(a.tool==='close')dialog.close();
      if(a.tool==='basket')await basket();
      if(a.tool==='remove'){list.splice(k,1);counter();await basket()}
      if(a.tool==='cost')await costHistory();
      if(a.tool==='scan')scan();
      if(a.tool==='alerts')await alerts();
      if(a.tool==='target')target(await getCard(+a.i));
      if(a.tool==='seen'||a.tool==='cancel'){
        if(a.tool==='seen')rules[k].last=Date.now();else rules.splice(k,1);
        save('cenopad-rules',rules);await alerts();
      }
      if(a.tool==='board')board();
      if(a.tool==='city')city();
      if(a.tool==='map')$('#map').innerHTML='<iframe title="Минск" referrerpolicy="no-referrer" width="100%" height="245" src="https://www.openstreetmap.org/export/embed.html?bbox=27.34,53.81,27.79,54.01&amp;layer=mapnik&amp;marker=53.90,27.56"></iframe>';
      if(a.tool==='back')detail(+a.i);
      if(a.tool==='alt')await alternatives(await getCard(+a.i));
      if(a.tool==='record')record(await getCard(+a.i));
      if(a.tool==='receipts')receipts();
      if(a.tool==='del'){const arr=readLocal('cenopad-receipts',[]);arr.splice(k,1);save('cenopad-receipts',arr);receipts()}
      if(a.tool==='opt'){save('cenopad-opt',readLocal('cenopad-opt',0)?0:Date.now());purge();receipts()}
      if(a.tool==='share'){
        const u=new URL(location.href);u.hash='p/'+(await getCard(+a.i)).id;
        try{await navigator.clipboard.writeText(u.href);b.textContent='Скопировано'}catch{window.prompt('Ссылка на товар',u.href)}
      }
    }catch{b.disabled=false;fail()}
  });
  document.addEventListener('change',async e=>{
    const el=e.target,a=el.dataset;
    if('qty' in a){const i=+a.qty;el.value=list[i].q=current[i].q=Math.min(99,Math.max(1,Math.round(+el.value)||1));counter();calculate()}
    if(a.pref||a.card){
      const s=a.pref||a.card;
      if(s==='all')delivery[a.field]=kprice(el.value);
      else{delivery[s]??={};if(a.card)delivery[s].member=el.checked;else delivery[s][a.field]=kprice(el.value)}
      save('cenopad-delivery',delivery);calculate();
    }
    if(el.id==='receipt-file'&&el.files[0]){
      const form=el.form,help=$('#receipt-help'),file=el.files[0];
      let img;
      try{
        if(file.size>8e6)throw Error();
        let row;
        if(file.type.startsWith('image/')){
          img=await createImageBitmap(file);
          const blocks=await new TextDetector().detect(img);
          row=blocks.map(b=>b.rawValue).join(' ');
        }else if(file.size<32000)row=await file.text();
        const matched=row?.trim().match(/^(\d{1,3}(?:[.,]\d{1,3})?)\s*[×xх*;]\s*(\d{1,5}[.,]\d\d)\s*[=;]\s*(\d{1,5}[.,]\d\d)$/i);
        if(!matched)throw Error();
        ['qty','unitPrice','paid'].forEach((k,i)=>form.elements[k].value=matched[i+1].replace(',','.'));
        form.elements.ok.checked=false;
        help.textContent='Проверьте количество, цену, сумму и дату. Исходный файл не сохранён.';
      }catch{help.textContent='Введите вручную или выберите одну строку вида 2 × 3,50 = 7,00.'}
      finally{img?.close();el.value=''}
    }
    if(el.id==='photo'&&el.files[0]){
      try{
        const img=await createImageBitmap(el.files[0]);
        const [code]=await new BarcodeDetector({formats:['ean_13','ean_8','upc_a']}).detect(img);
        img.close();if(!code)throw Error();
        await exact(code.rawValue);
      }catch{if($('#exact'))$('#exact').textContent='Не удалось распознать. Введите цифры.'}
      el.value='';
    }
  });
  document.addEventListener('submit',async e=>{
    const f=e.target;
    if(!['barcode','target','receipt'].includes(f.id))return;
    e.preventDefault();
    const a=Object.fromEntries(new FormData(f));
    try{
      if(f.id==='barcode')await exact(a.code);
      if(f.id==='target'){
        const x=await getCard(+a.i);
        rules=rules.filter(r=>r.id!==x.id);
        rules.push({id:x.id,store:x.store,name:title(x),target:kprice(a.target),enabled:true,interval:+a.interval,from:+a.from,to:+a.to});
        save('cenopad-rules',rules);await alerts();
      }
      if(f.id==='receipt'){
        const x=await getCard(+f.dataset.i);
        const r=S.receipt({store:x.store,id:x.id,day:a.day,type:a.type,unitPrice:kprice(a.unitPrice),qty:+a.qty,paid:kprice(a.paid),confirmed:!!a.ok});
        save('cenopad-receipts',[...readLocal('cenopad-receipts',[]),{...r,name:title(x),date:day,catalog:Math.round(x.price*r.qty),expires:Date.now()+30*86400000}]);
        receipts();
      }
    }catch{fail()}
  });
  async function shared(id){
    try{
      const x=(await resolve([id])).get(id);
      if(x)detail(x.i);else panel('Нет в каталоге',empty('Сегодня нет подтверждённой цены на этот товар.')+more());
    }catch{fail()}
  }
  function trends(history){
    const {intervals,forecast,backtest}=S.periods(history);
    return empty('Снижений с известным интервалом — '+intervals.length+
      (intervals.length?'. Последний интервал — '+intervals.at(-1)+' дн.':'')+
      (forecast?' Средняя ошибка интервала — '+forecast.mae.toFixed(1)+' дн., по предыдущему интервалу — '+forecast.baseline.toFixed(1)+' дн.':' Недостаточно истории для прогноза.')+
      (backtest?' Проверка на '+backtest.n+' днях. Средняя ошибка недельной модели '+rub(backtest.weekly)+', последней цены '+rub(backtest.last)+'.':''));
  }
  return {details,interest,shared,trends};
}
