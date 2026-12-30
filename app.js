'use strict';

const $ = selector => document.querySelector(selector);
const icons = {
  search: '<circle cx="10.5" cy="10.5" r="7.3"/><path d="m16 16 5 5"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
  heart: '<path d="M20.5 5.5C18 3 14.3 3.2 12 6c-2.3-2.8-6-3-8.5-.5-5.3 5.4 2.2 11 8.5 16 6.3-5 13.8-10.6 8.5-16Z"/>',
  bars: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7.7 16v-4m4.3 4V7.5m4.3 8.5v-6"/>',
  clock: '<circle cx="12" cy="12" r="9.3"/><path d="M12 6.5V12l4 2"/>',
  all: '<rect x="3" y="3" width="7" height="7" rx="1.7"/><rect x="14" y="3" width="7" height="7" rx="1.7"/><rect x="3" y="14" width="7" height="7" rx="1.7"/><rect x="14" y="14" width="7" height="7" rx="1.7"/>',
  food: '<path d="M2 10h20M4 10l1.8 9a2 2 0 0 0 2 1.6h8.4a2 2 0 0 0 2-1.6l1.8-9M6 10l4-7m8 7-4-7m-4 11v3m4-3v3"/>',
  coffee: '<path d="M3 9h14v5a7 7 0 0 1-14 0zM17 10h1a3.5 3.5 0 0 1 0 7h-1.5M6 2v3m4-3v3m4-3v3"/>',
  tech: '<rect x="2" y="4" width="20" height="14" rx="2.5"/><path d="M8 21h8m-4-3v3"/>',
  home: '<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4v-8H9v8H5a2 2 0 0 1-2-2z"/>',
  kids: '<path d="M5 8a8 8 0 0 1 14 0c3 0 3 6 0 6a7.2 7.2 0 0 1-14 0c-3 0-3-6 0-6zM9 15q3 3 6 0M12 4q4 5-1 4M9 11h.1m5.8 0h.1"/>',
  pets: '<ellipse cx="8.7" cy="5.7" rx="1.9" ry="2.7"/><ellipse cx="15.3" cy="5.7" rx="1.9" ry="2.7"/><ellipse cx="3.8" cy="11" rx="1.6" ry="2.2"/><ellipse cx="20.2" cy="11" rx="1.6" ry="2.2"/><path d="M7 15c3-6 7-6 10 0 4 5 0 7-3 5a6 6 0 0 0-4 0c-3 2-7 0-3-5z"/>',
  store: '<path d="M4 11v10h16V11M4.5 3h15l2 6a3 3 0 0 1-6.3 0 3.2 3.2 0 0 1-6.4 0 3 3 0 0 1-6.3 0zM10 21v-6h4v6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  sort: '<path d="M6 4v16m-3-3 3 3 3-3M12 5h9m-9 6h6m-6 6h3"/>',
  info: '<circle cx="12" cy="12" r="9.2"/><path d="M12 11v5m0-9v.2"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  trend: '<path d="m3 6 6 6 4-4 8 9m-7 0h7v-7"/>'
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}
document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
const esc = str => String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const shops = {green:'GREEN', gippo:'Гиппо', sosedi:'Соседи', korona:'Корона', evroopt:'Евроопт', zerna:'Zerna.by', element:'5 элемент'};
const categories = {all:'Все категории', food:'Продукты', coffee:'Кофе и чай', tech:'Техника', home:'Для дома', kids:'Детям', pets:'Питомцам'};
const formatNum = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
const money = p => formatNum(Math.floor(p / 100)) + ',' + String(p % 100).padStart(2,'0');
const shortDate = day => day.slice(8,10) + '.' + day.slice(5,7);
const clean = str => str.toLowerCase().replaceAll('ё','е').replaceAll('à','a').replace(/[^\p{L}\d]/gu,'');
function visitStats() {
  const id=$('meta[name="ga-measurement-id"]')?.content;
  const base='https://ginixstudy.github.io/minsk-prices/';
  const url=location.origin+location.pathname;
  if(!/^G-[A-Z0-9]{6,15}$/.test(id) || (url!==base && url!==base+'index.html')) return;

  const key='cenopad-ga-v1', lifetime=30*86400;
  const settings=$('#analytics-settings'), notice=$('#analytics-choice');
  const yes=$('#analytics-yes'), no=$('#analytics-no');
  const params=new URLSearchParams(location.search);
  // Only known labels enter GA. A shared URL can contain unrelated private parameters.
  const source=params.get('utm_source')==='tiktok';
  const qr=params.get('utm_medium')==='qr';
  const campaign=source?{campaign_source:'tiktok',campaign_medium:qr?'qr':'social',campaign_name:'cenopad'}:{};
  if(source && qr)campaign.campaign_content='video';
  else if(source && params.get('utm_content')==='comment')campaign.campaign_content='comment';
  let referrer='';
  try { referrer=new URL(document.referrer).origin } catch {}
  let enabled=false, current, previous, lastShop;
  function tag(){window.dataLayer.push(arguments)}
  function report(){
    if(!enabled || !current)return;
    const {section,title,shop}=current;
    if(section!==previous){
      const page={page_location:base+'#'+section,page_title:'Ценопад · '+title,page_referrer:referrer};
      tag('set',page);
      tag('event','page_view',page);
      previous=section;
      referrer=page.page_location;
    }
    if(shop && shop!==lastShop && Object.hasOwn(shops,shop)){
      tag('event','select_content',{content_type:'store',content_id:shop});
    }
    lastShop=shop;
  }
  function enable(){
    if(enabled)return;
    enabled=true;
    window.dataLayer=window.dataLayer||[];
    tag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'});
    tag('consent','update',{analytics_storage:'granted'});
    // Set defaults before js so even an automatically initialized tag respects this scope.
    const config={send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,
      cookie_domain:'none',cookie_path:'/minsk-prices/',cookie_prefix:'cenopad',cookie_expires:lifetime,cookie_update:false,...campaign};
    tag('set',{...config,page_location:base,page_referrer:referrer});
    tag('js',new Date());
    tag('config',id,config);
    report();
    const script=document.createElement('script');
    script.async=true;
    script.referrerPolicy='no-referrer';
    script.src='https://www.googletagmanager.com/gtag/js?id='+id;
    document.head.append(script);
  }
  function disable(){
    if(!enabled)return;
    enabled=false;
    window['ga-disable-'+id]=true;
    try {
      for(const entry of document.cookie.split(';')){
        const name=entry.trim().split('=')[0];
        if(name.startsWith('cenopad_ga'))document.cookie=name+'=; Max-Age=0; Path=/minsk-prices/; Secure';
      }
    } catch {}
    // Discard the tag and automatic engagement listeners, including in other open tabs.
    location.reload();
  }
  function stored(){
    try {
      const v=JSON.parse(localStorage.getItem(key));
      if(v && v.until>Date.now() && typeof v.allow==='boolean')return v.allow;
    } catch {}
  }
  function apply(choice){
    notice.hidden=choice!==undefined;
    settings.setAttribute('aria-expanded',String(!notice.hidden));
    if(choice)enable();else disable();
  }
  function choose(allow){
    try { localStorage.setItem(key,JSON.stringify({allow,until:Date.now()+lifetime*1000})) } catch {}
    apply(allow);
  }
  settings.hidden=false;
  settings.onclick=()=>{
    notice.hidden=false;
    settings.setAttribute('aria-expanded','true');
    no.textContent=enabled?'Отозвать согласие':'Отклонить';
    yes.textContent=enabled?'Оставить включённой':'Разрешить';
    notice.querySelector('summary').focus({preventScroll:true});
  };
  yes.onclick=()=>choose(true);
  no.onclick=()=>choose(false);
  window.addEventListener('storage',e=>{if(e.key===key||e.key===null)apply(stored())});
  apply(stored());
  return (section,title,shop)=>{current={section,title,shop};report()};
}
const reportVisit=visitStats();
async function start() {
const response=await fetch('feed/catalog.json',{cache:'no-cache'});
if(!response.ok) throw Error('Catalog unavailable');
const data=await response.json();
const preview=new Map(data.preview.map(x=>[x.i,x]));
const cache=new Map();
const histories=new Set(data.hasHistory);
async function loadBlock(key) {
  const res=await fetch('feed/'+data.build+'/'+key+'.gz');
  if(!res.ok) throw Error(key);
  const buf=await res.arrayBuffer(), raw=new Uint8Array(buf);
  return raw[0]===31 && raw[1]===139 ?
    new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).json() :
    new Response(buf).json();
}
async function read(type,i) {
  const key=type+'/'+Math.floor(i/data.block);
  if(!cache.has(key)){
    if(cache.size>=48) cache.delete(cache.keys().next().value);
    cache.set(key,loadBlock(key).catch(e=>{cache.delete(key);throw e}));
  }
  const list=await cache.get(key);
  const item=list[i%data.block];
  if(!item || (type==='cards' && item.i!==i)) throw Error('Catalog changed');
  return item;
}
// Keep displayed cards across searches even after their larger source blocks are evicted.
const recent=new Map();
async function getCard(i){
  if(preview.has(i))return preview.get(i);
  if(recent.has(i))return recent.get(i);
  const card=await read('cards',i);
  if(recent.size>=400)recent.delete(recent.keys().next().value);
  recent.set(i,card);
  return card;
}
const groupFor=x=>x.quotes?.map(([i,store,price])=>({i,store,price}));
const day = data.updated.slice(0,10);
const dateText = new Date(data.updated).toLocaleDateString('ru-RU', {timeZone:'Europe/Minsk',day:'numeric', month:'long'});
const stamp = dateText + ', ' + data.updated.slice(11,16);
const {compared,totals}=data;
const gap = x => {
  const group = groupFor(x);
  return group ? group.at(-1).price-group[0].price : 0;
};
const menu = {promo:'Акции', compare:'Сравнить цены', drops:'Подешевело', all:'Все товары'};
const defaultMode = totals.drops ? 'drops' : 'promo';
let mode = defaultMode, category = 'all', savedOnly = false, limit = 20;
const saved = new Set();
try {
  for (const id of JSON.parse(localStorage.getItem('cenopad-favs') || '[]')) saved.add(id);
} catch {}
const store = $('#store'), sort = $('#sort'), search = $('#query'), dialog = $('dialog');
const activeStores = new Set(Object.keys(data.storeCounts));
const nStores = activeStores.size;
for (const opt of [...store.options]) if (opt.value && !activeStores.has(opt.value)) opt.remove();
const word = {one:'предложение', few:'предложения', many:'предложений'}[new Intl.PluralRules('ru').select(totals.all)];
$('#stats').innerHTML = `<span>Сравниваем </span><b>${formatNum(totals.all)}</b> ${word} в ${nStores} ${nStores===1?'магазине':'магазинах'} Минска`;
$('#updated').textContent = 'Обновлено ' + stamp;
const previousDay=day<new Date(Date.now()+3*3600000).toISOString().slice(0,10);
if (data.partial || previousDay) {
  $('#warning').hidden = false;
  $('#warning').textContent = previousDay ? 'Архивные цены за ' + stamp + '. Проверьте актуальную цену в магазине.' : 'Часть каталогов недоступна. Показаны только проверенные предложения.';
}
function title(x) {
  const size = x.size.replace(/(\d)([а-я])/gi, '$1 $2');
  return x.name + (size && x.store==='green' && !clean(x.name).includes(clean(size)) ? ', '+size : '');
}
function logo(store) {
  return `<span class="shop"><b class="${store}" aria-hidden="true">${{green:'G',gippo:'Г',sosedi:'С',korona:'К',evroopt:'Е',zerna:'Z',element:'5'}[store]}</b>${shops[store]}</span>`;
}
function picture(x, lazy=true) {
  if(!x.image) return `<span class="placeholder">${icon(x.category)}</span>`;
  return `<img src="${esc(x.image)}" alt="${esc(title(x))}" referrerpolicy="no-referrer" ${lazy?'loading="lazy"':''} decoding="async" data-photo="${x.category}">`;
}
document.addEventListener('error', event=>{
  const img = event.target;
  if (!img.dataset?.photo) return;
  img.outerHTML = `<span class="placeholder">${icon(img.dataset.photo)}</span>`;
}, true);

function favButton(x) {
  const on = saved.has(x.id);
  return `<button class="save" data-save="${x.id}" aria-pressed="${on}" aria-label="${on?'Удалить из избранного':'В избранное'}">${icon('heart')}</button>`;
}
function setMode(next) {
  mode = next;
  const options = mode === 'compare' ? {diff:'Больше разница'} :
    {best: mode==='drops' ? 'По снижению' : 'Выбор дня', percent:'По скидке, %', savings:'По выгоде, BYN'};
  sort.innerHTML = Object.entries({...options,cheap:'Сначала дешевле',high:'Сначала дороже'})
    .map(([key, label])=>`<option value="${key}">${label}</option>`).join('');
}
function reset(next=defaultMode,shop='') {
  savedOnly = false;
  search.value = '';
  store.value = shop;
  category = 'all';
  setMode(next);
  render();
}
function base(x) { return mode === 'drops' ? x.yesterday : x.old; }
const percent = x => (mode==='drops' ? x.dropRate : x.saleRate) || 0;

function card(x) {
  const group = groupFor(x);
  const comparing = mode==='compare';
  const badge = comparing ? `<span class="badge blue">${group.length} ${group.length<5?'магазина':'магазинов'}</span>` : base(x) ?
    `<span class="badge" title="${mode==='drops'?'Изменение за сутки':'Скидка от цены магазина'}">−${Math.round(percent(x)) || '<1'}%</span>` : '';
  const hint = comparing ? (gap(x) ? 'Разница '+money(gap(x))+' BYN' : 'Цены равны') :
    mode==='drops' ? 'За сутки' : x.validUntil ? 'До '+shortDate(x.validUntil) : x.catalog && x.old ? 'По каталогу' : group ? 'Сравнить' : '';
  return `<article class="card">
    <div class="visual">${picture(x)}${badge}</div>
    ${favButton(x)}
    <button class="add-list" aria-label="В список покупок" data-buy="${x.i}">+</button>
    <div class="price">${money(x.price)} <small>BYN${x.perKg?' / кг':''}</small>${!comparing && base(x)?`<s>${money(base(x))}</s>`:''}</div>
    <h3><button data-show="${x.i}" title="${esc(title(x))}">${esc(title(x))}</button></h3>
    <div class="card-foot">${logo(x.store)}${hint ? `<span>${hint}</span>`:''}</div>
    ${comparing ? group.filter(y=>y.i!==x.i).map(y=>`<div class="second">${logo(y.store)}<b>${money(y.price)} BYN</b></div>`).join('') : ''}
  </article>`;
}
let worker, revision=0, pending, debounce, shown=[];
function searchIndex(n) {
  return new Promise((resolve,reject)=>{
    if(!worker) {
      worker=new Worker('worker.js?v=3');
      worker.onmessage=({data:reply})=>{
        if(pending?.n!==reply.n) return;
        if(reply.error)pending.reject(Error(reply.error));
        else pending.resolve(reply);
        pending=null;
      };
      worker.onerror=()=>{pending?.reject(Error('Search failed'));worker.terminate();worker=null;pending=null};
    }
    const {build,groups,totals,featured,shops,categories,search:keys}=data;
    pending={n,resolve,reject};
    worker.postMessage({n,mode,limit,category,store:store.value,savedOnly,saved:savedOnly?[...saved]:[],
      sort:sort.value,search:search.value,meta:{build,groups,totals,featured,shops,categories,search:keys}});
  });
}
function busy(value){
  $('#grid').setAttribute('aria-busy',String(value));
  $('#loading').hidden=!value;
  $('#more').disabled=value;
}
async function render(append=false) {
  clearTimeout(debounce);
  const n=++revision;
  pending?.resolve(null); pending=null;
  if (!append) limit=20;
  const words = search.value.trim().split(/\s+/).map(clean).filter(Boolean);
  const showContext = words.length>0 || savedOnly;
  $('#hero').hidden = showContext;
  $('#context').hidden = !showContext;
  $('#context h1').textContent = savedOnly ? 'Избранное' : 'Результаты поиска';
  $('#favorites').setAttribute('aria-pressed', String(savedOnly));
  const counter = $('#favorites b');
  counter.textContent = saved.size;
  counter.hidden = counter.textContent==='0';
  if (!$('#cats').children.length) {
    $('#cats').innerHTML = Object.entries(categories).map(([k,v])=>`<button data-cat="${k}">${icon(k)}${v}</button>`).join('');
  }
  for (const btn of $('#cats').children) btn.setAttribute('aria-pressed',String(category===btn.dataset.cat));
  const initial=!showContext && !store.value && category==='all' &&
    sort.selectedIndex===0 && limit===20 && data.front[mode];
  let ids, counts, list, offset=0;
  busy(true);
  try {
    const result=initial?{ids:initial,counts:totals}:await searchIndex(n);
    if(n!==revision || !result)return;
    ({ids,counts}=result);
    if(append && ids.length>shown.length && shown.every((id,j)=>id===ids[j]))offset=shown.length;
    list=initial?ids.map(i=>preview.get(i)):await Promise.all(ids.slice(offset).map(getCard));
    if(n!==revision) return;
  } catch {
    if(n!==revision)return;
    shown=[];
    $('#grid').replaceChildren();
    $('#empty').hidden=false;
    $('#empty').innerHTML='<p>Не удалось загрузить товары. Обновите страницу и попробуйте снова.</p><button class="primary" data-reload>Обновить</button>';
    $('#more').hidden=true;
    return;
  } finally {
    if(n===revision) busy(false);
  }
  const total=counts[mode];
  $('#tabs').innerHTML = Object.entries(menu).map(([key,name])=>
    `<button data-mode="${key}" aria-pressed="${key===mode}">${name}${key===mode || key==='compare'?`<b>${formatNum(counts[key])}</b>`:''}</button>`).join('');
  $('#grid').dataset.revision=n;
  const section=savedOnly?'favorites':words.length?'search':mode;
  reportVisit?.(section,showContext?$('#context h1').textContent:menu[mode],store.value);
  if(search.value.trim())extras.interest('search',!!total);
  shown=ids;
  if(offset)$('#grid').insertAdjacentHTML('beforeend',list.map(card).join(''));
  else $('#grid').innerHTML = list.map(card).join('');
  $('#results').textContent = 'Найдено предложений — '+total;
  $('#more').hidden = total<=limit;
  $('#more').textContent = 'Показать ещё · '+Math.max(0,total-limit);
  $('#empty').hidden = !!list.length;
  if (!list.length) {
    const first = mode==='drops' && !compared;
    const noFav = savedOnly && !saved.size;
    const message = first ? 'Для сравнения нужны цены одного магазина за два соседних дня. Пока можно посмотреть акции.' :
      noFav ? 'Нажмите на сердечко рядом с товаром, чтобы сохранить его в этом браузере.' :
      'Попробуйте другую категорию, магазин или название.';
    $('#empty').innerHTML = `${icon(first?'trend':noFav?'heart':'search')}<h2>${first?'Собираем историю цен':noFav?'Здесь будут любимые товары':'Ничего не найдено'}</h2><p>${message}</p><button class="primary" data-reset>${first?'Смотреть акции':'Вернуться к товарам'}</button>`;
  }
}

function chart(x) {
  const entries=x.history, values=entries.map(r=>r[1]);
  const min=Math.min(...values), max=Math.max(...values);
  if (entries.length===1) return `<div class="first"><strong>${shortDate(day)} · ${money(x.price)} BYN</strong>
    <span>Первый замер в этом магазине. График появится после следующего дня наблюдений.</span></div>`;
  const start=Date.parse(entries[0][0]), total=Date.parse(day)-start;
  const points=entries.map(([d,p])=>[12+(Date.parse(d)-start)/total*476, min===max?63:110-(p-min)/(max-min)*95]);
  const path=points.map(([u,v],i)=>(!i || Date.parse(entries[i][0])-Date.parse(entries[i-1][0])>86400000?'M':'L')+u+' '+v).join(' ');
  return `<div class="graph">
    <div><span>Мин. ${money(min)} BYN</span><span>Макс. ${money(max)} BYN</span></div>
    <svg viewBox="0 0 500 125" role="img" aria-label="История цены в ${shops[x.store]}">
      <path d="M12 15h476M12 63h476M12 110h476" stroke="#dce5f3" stroke-dasharray="5 6"/>
      <path d="${path}" stroke="#245df6" stroke-width="3" stroke-linejoin="round" fill="none"/>
      ${points.map(([u,v],i)=>`<circle cx="${u}" cy="${v}" r="${points.length>35?2:4.5}" fill="#245df6"><title>${shortDate(entries[i][0])} · ${money(values[i])} BYN</title></circle>`).join('')}
    </svg>
    <div><span>${shortDate(entries[0][0])}</span><span>${shortDate(day)}</span></div>
  </div>`;
}
function openPanel(body, type) {
  dialog.className = type;
  $('#panel').innerHTML=body;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
  $('.close').focus({preventScroll:true});
}
let detailRequest=0;
dialog.addEventListener('close',()=>++detailRequest);
async function detail(i) {
  const current=++detailRequest;
  openPanel('<h2 id="dialog-title">Загрузка…</h2><progress></progress>','details');
  try{
    const x=await getCard(i);
    if(current!==detailRequest) return;
    showDetail(x);
    if(x.flyerDate){
      $('#history').textContent='Цена из листовки за '+shortDate(x.flyerDate)+'. Ежедневных замеров для этого предложения нет.';
      return;
    }
    const prior=histories.has(Math.floor(i/data.block))?await read('history',i):[];
    if(current!==detailRequest)return;
    const history=prior.map((p,j)=>[new Date(Date.parse(day)-(prior.length-j)*86400000).toISOString().slice(0,10),p])
      .filter(([,price])=>price!==null);
    history.push([day,x.price]);
    $('#history').innerHTML=chart({...x,history})+extras.trends(history);
  } catch {
    if(current!==detailRequest)return;
    const panel=$('#history')||$('#panel');
    panel.innerHTML='<p>Не удалось загрузить данные.</p><button class="primary" data-show="'+i+'">Повторить</button>';
  }
}
function showDetail(x) {
  const group=groupFor(x);
  const notes = [
    x.low && 'Новый минимум за 30 дней',
    x.streak && 'Цена снижается два дня подряд',
    x.rebound && 'После повышения цена вернулась к обычной или осталась выше неё',
    x.normal && 'Медиана за предыдущие дни — '+money(x.normal)+' BYN',
    x.yesterday && 'Вчера — '+money(x.yesterday)+' BYN'
  ].filter(Boolean);
  openPanel(`<div class="detail-top">
    <div class="product-photo">${picture(x,false)}</div>
    <div class="intro"><span class="muted">${categories[x.category]} · Минск</span>
      <h2 id="dialog-title">${esc(title(x))}</h2>
      <div class="price">${money(x.price)} <small>BYN${x.perKg?' / кг':''}</small> ${x.old?`<s>${money(x.old)}</s>`:''}</div>
      <div class="shop-heading">${logo(x.store)}${x.old?' · Акция магазина':''}</div>
    </div>
  </div>
  <div class="detail-actions"><a class="primary" href="${esc(x.catalog && x.old ? x.catalog : x.url)}" target="_blank" rel="noopener noreferrer">${x.catalog && x.old?'Источник в каталоге':'Источник цены'}</a>${favButton(x)}</div>
  ${x.catalog && x.old ? `<p class="notice">Цена указана по каталогу Clever.by. В <a href="${esc(x.url)}" target="_blank" rel="noreferrer">карточке товара</a> может быть указана обычная цена. Проверьте сумму перед заказом.</p>`:''}
  ${x.validUntil ? `<p class="notice">По каталогу «${shops[x.store]}» до ${shortDate(x.validUntil)} включительно. ${x.flyerDate?'«Красная цена», стр. '+x.flyerPage+'. Цена на '+shortDate(x.flyerDate)+', проверьте её в магазине.':'Найдите товар по названию в разделе акций.'}</p>`:''}
  ${group ? `<section class="comparison"><h3>Сравнение цен · ${group.length} ${group.length<5?'магазина':'магазинов'}</h3>
    ${group.map(y=>`<button class="quote" data-show="${y.i}" aria-pressed="${y.i===x.i}">${logo(y.store)}<strong>${money(y.price)} BYN</strong></button>`).join('')}
    ${x.reviewed?'<p>Для части предложений по каталогу вручную сверили марку, вариант и упаковку без штрихкода.</p>':''}
    <p>${gap(x)?`Разница между самой высокой и низкой ценой — ${money(gap(x))} BYN.`:'Цены совпадают.'} Нажмите на магазин, чтобы посмотреть его предложение.</p></section>`:''}
  ${extras.details(x)}
  <h3>История цены · ${shops[x.store]} · до 30 дней</h3>
  <div id="history"><progress aria-label="Загрузка истории"></progress></div>
  ${notes.length ? `<div class="notes">${notes.map(t=>`<div>${t}</div>`).join('')}</div>`:''}
  <p class="muted">${stamp} · ${x.store==='gippo'?'Гиппо через Clever.by':shops[x.store]}. Цена без доставки. ${x.old?'Зачёркнутая цена указана магазином.':''}</p>`,'details');
}
function digest() {
  const ranking = data.ranking.map(i=>preview.get(i));
  const field = totals.drops ? 'dropRate' : 'saleRate';
  const trend = (flag) => data[flag];
  openPanel(`<span class="eyebrow">Минск · ${stamp}</span>
    <h2 id="dialog-title">Сводка дня</h2>
    <div class="numbers">
    ${[['all',totals.all,'Предложений'],['promo',totals.promo,'Акций'],['drops',compared?totals.drops:'—','Подешевело']].map(([m,n,t])=>
        `<button data-collection="${m}"><strong>${formatNum(n)}</strong>${t}</button>`).join('')}</div>
    <button class="compare-link" data-collection="compare">Сравнить цены · ${formatNum(data.groups)} товаров, из них в трёх и более магазинах — ${data.multi} →</button>
    <p>${compared ? `Сравнили с предыдущим днём ${formatNum(compared)} предложений. Новых минимумов за 30 дней — ${trend('low')}. Снижение два дня подряд — ${trend('streak')}.` :
     'Для сравнения с предыдущим днём пока не хватает данных. Скидки ниже рассчитаны от цен, указанных магазинами.'}</p>
    <h3>${totals.drops?'Самое большое снижение за сутки':'Самые большие скидки магазинов'}</h3>
    <div class="ranking">${ranking.slice(0,5).map(x=>
      `<button data-show="${x.i}">${picture(x)}<span>${esc(title(x))}<small>${shops[x.store]} · ${money(x.price)} BYN</small></span><b>−${Math.round(x[field]) || '<1'}%</b></button>`).join('')}</div>
    <button class="primary" data-collection="${totals.drops?'drops':'promo'}">Смотреть все</button>`,'summary');
}
function about() {
  openPanel(`<h2 id="dialog-title">Как мы сравниваем цены</h2>
    <h3>Акции магазинов</h3><p>Сравниваем текущую цену и зачёркнутую цену на сайте продавца. Зачёркнутая цена может отличаться от вчерашней. На Clever.by акция иногда видна только в каталоге.</p>
    <h3>Что подешевело</h3><p>Сравниваем один и тот же товар в одном магазине за два соседних дня по времени Минска. Если замера не было, день пропускаем. Для нового минимума нужны 30 предыдущих дней без пропусков.</p>
    <h3>Цены в разных магазинах</h3><p>Показываем один и тот же товар по одному разу в каждой сети. Сверяем штрихкоды и указанные на упаковке объёмы. Для отдельных акций без штрихкодов сверяем вручную марку, вариант и фасовку. Это отмечено в карточке. В отдельных каталогах код берём из имени файла фотографии. Перед покупкой проверьте вариант и размер упаковки. Разница не учитывает стоимость доставки, персональные бонусы и купоны.</p>
    <h3>Источники</h3><p>Ценопад — независимый некоммерческий проект наблюдения за ценами. В выборке представлены отдельные разделы каталогов <a href="https://green-dostavka.by/" target="_blank" rel="noreferrer">GREEN</a>, <a href="https://clever.by/minsk/gippo-delivery/" target="_blank" rel="noreferrer">Гиппо на Clever.by</a>, <a href="https://sosedi-dostavka.by/" target="_blank" rel="noreferrer">Соседи</a>, <a href="https://korona.by/hypermarkets/promotions" target="_blank" rel="noreferrer">Корона (акции)</a>, <a href="https://evroopt.by/redprice/" target="_blank" rel="noreferrer">Евроопт (отдельные акции)</a>, <a href="https://zerna.by/" target="_blank" rel="noreferrer">Zerna.by</a> и <a href="https://5element.by/" target="_blank" rel="noreferrer">5 элемент</a>. Итоговая цена и наличие могут зависеть от адреса и времени заказа.</p>
    <h3>Сколько предложений в каталоге</h3>
    <p>${Object.entries(data.storeCounts).map(([key,n])=>`<a href="#${key}">${shops[key]} — ${formatNum(n)}</a>`).join(' · ')}</p>
    <p>Обновлено ${stamp} по времени Минска. Избранное хранится только в этом браузере.</p>`,'about');
}
let toastTimer;
function toggleSave(id) {
  if (saved.has(id)) saved.delete(id); else {saved.add(id);extras.interest('favorite')}
  let message = saved.has(id)?'Добавлено в избранное':'Удалено из избранного';
  try { localStorage.setItem('cenopad-favs',JSON.stringify([...saved])); }
  catch { message+=' · до закрытия страницы'; }
  const toast=$('#toast');
  toast.textContent=message; toast.hidden=false;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>toast.hidden=true,2000);
  render(true);
  if (dialog.open) {
    const btn=$('#panel [data-save]');
    if (btn) btn.outerHTML=favButton({id});
  }
}
sort.onchange=()=>render();
store.onchange=()=>{
  const available={compare:data.comparable,promo:data.saleStores,drops:data.dropStores};
  if(store.value&&available[mode]&&!available[mode].includes(store.value))setMode('all');
  render();
};
$('#more').onclick=()=>{ limit+=20; render(true); };
$('#favorites').onclick=()=>{
  if (savedOnly) return reset();
  category='all'; store.value=search.value=''; savedOnly=true;
  setMode('all'); render();
};
search.oninput=()=>{
  if (mode!=='compare') {
    if (search.value.trim()) setMode('all');
    else if (!savedOnly) setMode(defaultMode);
  }
  ++revision;
  busy(true);
  clearTimeout(debounce);
  debounce=setTimeout(()=>render(),65);
};
document.addEventListener('keydown',e=>{
  if (e.key==='/' && !dialog.open && e.target!==search && !e.ctrlKey && !e.metaKey) {
    e.preventDefault(); search.focus();
  }
});
$('#summary').onclick=digest;
$('#about').onclick=about;
$('.close').onclick=()=>dialog.close();
dialog.onclick=e=>{
  if (e.target!==dialog) return;
  const box=dialog.getBoundingClientRect();
  if (e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom) dialog.close();
};
document.addEventListener('click',e=>{
  const el=e.target.closest('button');
  if (!el) return;
  const a=el.dataset;
  if (a.save) toggleSave(a.save);
  if ('show' in a) detail(Number(a.show));
  if ('reload' in a) location.reload();
  if (a.collection) { dialog.close(); reset(a.collection); }
  if (a.cat) { category=a.cat; render(); }
  if (a.mode) { setMode(a.mode); render(); }
  if ('reset' in a) reset(mode==='drops'&&!compared?'promo':defaultMode);
});
const extras=initTools({data,read,loadBlock,getCard,shops,esc,logo,money,title,openPanel,detail,dialog,shortDate,day,reset});
function openSection(){
  const [view,shop]=location.hash.slice(1).split('/');
  if(dialog.open)dialog.close();
  if(view==='p' && shop){reset('all');extras.shared(shop);return}
  if(view==='compare')reset('compare',activeStores.has(shop)?shop:'');
  else if(activeStores.has(view))reset('all',view);
  else reset();
}
openSection();
window.addEventListener('hashchange',openSection);
}
start().catch(()=>{
  $('#loading').hidden=true;
  $('#warning').hidden=false;
  $('#warning').textContent='Каталог недоступен. Обновите страницу через несколько минут.';
});
