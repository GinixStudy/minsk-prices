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
const shops = {green:'GREEN', gippo:'Гиппо', sosedi:'Соседи', korona:'Корона', zerna:'Zerna.by', element:'5 элемент'};
const categories = {all:'Все категории', food:'Продукты', coffee:'Кофе и чай', tech:'Техника', home:'Для дома', kids:'Детям', pets:'Питомцам'};
const formatNum = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
const money = p => formatNum(Math.floor(p / 100)) + ',' + String(p % 100).padStart(2,'0');
const shortDate = day => day.slice(8,10) + '.' + day.slice(5,7);
const clean = str => str.toLowerCase().replaceAll('ё','е').replaceAll('à','a').replace(/[^\p{L}\d]/gu,'');
const data = window.PRICES;
const rows = data.offers;
const byId = new Map(rows.map(x=>[x.id, x]));
const day = data.updated.slice(0,10);
const dateText = new Date(data.updated).toLocaleDateString('ru-RU', {timeZone:'Europe/Minsk',day:'numeric', month:'long'});
const stamp = dateText + ', ' + data.updated.slice(11,16);
const isDrop = x => !!x.dropRate;
const compared = rows.filter(x=>x.yesterday).length;
const drops = rows.filter(isDrop);
const promo = rows.filter(x=>x.old);
const quotes = new Map();
const groups = data.matches.map(ids=>ids.map(id=>byId.get(id)).filter(Boolean)
  .sort((a,b)=>a.price-b.price || a.id.localeCompare(b.id))).filter(group=>group.length>1);
for (const group of groups) for (const item of group) quotes.set(item.id,group);
const cheapest = x => quotes.get(x.id)?.[0]===x;
const gap = x => {
  const group = quotes.get(x.id);
  return group ? group.at(-1).price-group[0].price : 0;
};
const menu = {promo:'Акции', compare:'Сравнить цены', drops:'Подешевело', all:'Все товары'};
const defaultMode = drops.length ? 'drops' : 'promo';
let mode = defaultMode, category = 'all', savedOnly = false, limit = 20;
const saved = new Set();
try {
  for (const id of JSON.parse(localStorage.getItem('cenopad-favs') || '[]')) saved.add(id);
} catch {}
const store = $('#store'), sort = $('#sort'), search = $('#query'), dialog = $('dialog');
const activeStores = new Set(rows.map(x=>x.store));
const nStores = activeStores.size;
for (const opt of [...store.options]) if (opt.value && !activeStores.has(opt.value)) opt.remove();
const word = {one:'предложение', few:'предложения', many:'предложений'}[new Intl.PluralRules('ru').select(rows.length)];
$('#stats').innerHTML = `<span>Сравниваем </span><b>${formatNum(rows.length)}</b> ${word} в ${nStores} ${nStores===1?'магазине':'магазинах'} Минска`;
$('#updated').textContent = 'Обновлено ' + stamp;
if (data.partial || Date.now() - Date.parse(data.updated) > 36 * 3600000) {
  $('#warning').hidden = false;
  $('#warning').textContent = data.partial ? 'Часть каталогов недоступна. Показаны только проверенные предложения.' : 'Архивные цены за ' + stamp + '. Проверьте актуальную цену в магазине.';
}
for (const x of rows) x.text = clean([x.name,x.size,shops[x.store]].join(' '));
function title(x) {
  const size = x.size.replace(/(\d)([а-я])/gi, '$1 $2');
  return x.name + (size && x.store==='green' && !clean(x.name).includes(clean(size)) ? ', '+size : '');
}
function logo(store) {
  return `<span class="shop"><b class="${store}" aria-hidden="true">${{green:'G',gippo:'Г',sosedi:'С',korona:'К',zerna:'Z',element:'5'}[store]}</b>${shops[store]}</span>`;
}
function picture(x, lazy=true) {
  return `<img src="${esc(x.image)}" alt="${esc(title(x))}" referrerpolicy="no-referrer" ${lazy?'loading="lazy"':''} decoding="async" data-photo="${x.id}">`;
}
document.addEventListener('error', event=>{
  const img = event.target;
  if (!img.dataset?.photo) return;
  const x = byId.get(img.dataset.photo);
  img.outerHTML = `<span class="placeholder">${icon(x.category)}</span>`;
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
function reset(next=defaultMode) {
  savedOnly = false;
  search.value = store.value = '';
  category = 'all';
  setMode(next);
  render();
}
function base(x) { return mode === 'drops' ? x.yesterday : x.old; }
const percent = x => (mode==='drops' ? x.dropRate : x.saleRate) || 0;
const savings = x => base(x) ? base(x) - x.price : 0;

function sorted(list) {
  const compare = {
    cheap: (a,b)=>a.price-b.price, high: (a,b)=>b.price-a.price,
    diff: (a,b)=>gap(b)-gap(a), savings: (a,b)=>savings(b)-savings(a),
    percent: (a,b)=>percent(b)-percent(a)
  };
  const result = list.slice().sort(compare[sort.value] || compare.percent);
  if (sort.value !== 'best' || mode==='drops') return result;
  // Mix categories on the first screen, favouring offers with a second quote.
  const picks = ['coffee','tech','home','food','pets','kids'].map(cat=>{
    const group = result.filter(x=>x.category===cat && x.old);
    return group.filter(x=>cheapest(x) && gap(x)>0).sort(compare.diff)[0] || group[0];
  }).filter(Boolean);
  return [...new Set([...picks, ...result])];
}

function card(x) {
  const group = quotes.get(x.id);
  const comparing = mode==='compare';
  const badge = comparing ? `<span class="badge blue">${group.length} ${group.length<5?'магазина':'магазинов'}</span>` : base(x) ?
    `<span class="badge" title="${mode==='drops'?'Изменение за сутки':'Скидка от цены магазина'}">−${Math.round(percent(x)) || '<1'}%</span>` : '';
  const hint = comparing ? (gap(x) ? 'Разница '+money(gap(x))+' BYN' : 'Цены равны') :
    mode==='drops' ? 'За сутки' : x.validUntil ? 'До '+shortDate(x.validUntil) : x.catalog && x.old ? 'По каталогу' : group ? 'Сравнить' : '';
  return `<article class="card">
    <div class="visual">${picture(x)}${badge}</div>
    ${favButton(x)}
    <div class="price">${money(x.price)} <small>BYN</small>${!comparing && base(x)?`<s>${money(base(x))}</s>`:''}</div>
    <h3><button data-show="${x.id}" title="${esc(title(x))}">${esc(title(x))}</button></h3>
    <div class="card-foot">${logo(x.store)}${hint ? `<span>${hint}</span>`:''}</div>
    ${comparing ? group.filter(y=>y!==x).map(y=>`<div class="second">${logo(y.store)}<b>${money(y.price)} BYN</b></div>`).join('') : ''}
  </article>`;
}
function render(append=false) {
  if (!append) limit=20;
  const words = search.value.trim().split(/\s+/).map(clean).filter(Boolean);
  const showContext = words.length>0 || savedOnly;
  $('#hero').hidden = showContext;
  $('#context').hidden = !showContext;
  $('#context h1').textContent = savedOnly ? 'Избранное' : 'Результаты поиска';
  $('#favorites').setAttribute('aria-pressed', String(savedOnly));
  const counter = $('#favorites b');
  counter.textContent = [...saved].filter(id=>byId.has(id)).length;
  counter.hidden = counter.textContent==='0';
  if (!$('#cats').children.length) {
    $('#cats').innerHTML = Object.entries(categories).map(([k,v])=>`<button data-cat="${k}">${icon(k)}${v}</button>`).join('');
  }
  for (const btn of $('#cats').children) btn.setAttribute('aria-pressed',String(category===btn.dataset.cat));
  const allowed = x => (!savedOnly || saved.has(x.id)) && (!store.value || x.store===store.value)
    && (category==='all' || x.category===category);
  const available = rows.filter(x=>allowed(x) && words.every(w=>x.text.includes(w)));
  const sets = {
    all:available, drops:available.filter(isDrop), promo:available.filter(x=>x.old),
    compare:groups.filter(group=>words.every(w=>group.some(x=>x.text.includes(w))))
      .map(group=>group.find(allowed)).filter(Boolean)
  };
  $('#tabs').innerHTML = Object.entries(menu).map(([key,name])=>
    `<button data-mode="${key}" aria-pressed="${key===mode}">${name}${key===mode || key==='compare'?`<b>${formatNum(sets[key].length)}</b>`:''}</button>`).join('');
  const list = sorted(sets[mode]);
  $('#grid').innerHTML = list.slice(0,limit).map(card).join('');
  $('#results').textContent = 'Найдено предложений — '+list.length;
  $('#more').hidden = list.length<=limit;
  $('#more').textContent = 'Показать ещё · '+Math.max(0,list.length-limit);
  $('#empty').hidden = !!list.length;
  if (!list.length) {
    const first = mode==='drops' && !compared;
    const noFav = savedOnly && ![...saved].some(id=>byId.has(id));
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
function detail(x) {
  const group=quotes.get(x.id);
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
      <div class="price">${money(x.price)} <small>BYN</small> ${x.old?`<s>${money(x.old)}</s>`:''}</div>
      <div class="shop-heading">${logo(x.store)}${x.old?' · Акция магазина':''}</div>
    </div>
  </div>
  <div class="detail-actions"><a class="primary" href="${esc(x.catalog && x.old ? x.catalog : x.url)}" target="_blank" rel="noopener noreferrer">${x.catalog && x.old?'Источник в каталоге':'Источник цены'}</a>${favButton(x)}</div>
  ${x.catalog && x.old ? `<p class="notice">Цена указана по каталогу Clever.by. В <a href="${esc(x.url)}" target="_blank" rel="noreferrer">карточке товара</a> может быть указана обычная цена. Проверьте сумму перед заказом.</p>`:''}
  ${x.validUntil ? `<p class="notice">По каталогу «Корона» до ${shortDate(x.validUntil)} включительно. Найдите товар по названию в разделе акций.</p>`:''}
  ${group ? `<section class="comparison"><h3>Сравнение цен · ${group.length} ${group.length<5?'магазина':'магазинов'}</h3>
    ${group.map(y=>`<button class="quote" data-show="${y.id}" aria-pressed="${y.id===x.id}">${logo(y.store)}<strong>${money(y.price)} BYN</strong></button>`).join('')}
    <p>${gap(x)?`Разница между самой высокой и низкой ценой — ${money(gap(x))} BYN.`:'Цены совпадают.'} Нажмите на магазин, чтобы посмотреть его предложение.</p></section>`:''}
  <h3>История цены · ${shops[x.store]}</h3>
  ${chart(x)}
  ${notes.length ? `<div class="notes">${notes.map(t=>`<div>${t}</div>`).join('')}</div>`:''}
  <p class="muted">${stamp} · ${x.store==='gippo'?'Гиппо через Clever.by':shops[x.store]}. Цена без доставки. ${x.old?'Зачёркнутая цена указана магазином.':''}</p>`,'details');
}
function digest() {
  const ranking = drops.length ? drops.slice() : promo.slice();
  const field = drops.length ? 'dropRate' : 'saleRate';
  ranking.sort((a,b)=>b[field] - a[field]);
  const trend = (flag) => rows.filter(x=>x[flag]).length;
  openPanel(`<span class="eyebrow">Минск · ${stamp}</span>
    <h2 id="dialog-title">Сводка дня</h2>
    <div class="numbers">
    ${[['all',rows.length,'Предложений'],['promo',promo.length,'Акций'],['drops',compared?drops.length:'—','Подешевело']].map(([m,n,t])=>
        `<button data-collection="${m}"><strong>${formatNum(n)}</strong>${t}</button>`).join('')}</div>
    <button class="compare-link" data-collection="compare">Сравнить цены · ${formatNum(groups.length)} товаров, из них в трёх и более магазинах — ${groups.filter(g=>g.length>=3).length} →</button>
    <p>${compared ? `Сравнили с предыдущим днём ${formatNum(compared)} предложений. Новых минимумов за 30 дней — ${trend('low')}. Снижение два дня подряд — ${trend('streak')}.` :
     'Для сравнения с предыдущим днём пока не хватает данных. Скидки ниже рассчитаны от цен, указанных магазинами.'}</p>
    <h3>${drops.length?'Самое большое снижение за сутки':'Самые большие скидки магазинов'}</h3>
    <div class="ranking">${ranking.slice(0,5).map(x=>
      `<button data-show="${x.id}">${picture(x)}<span>${esc(title(x))}<small>${shops[x.store]} · ${money(x.price)} BYN</small></span><b>−${Math.round(x[field]) || '<1'}%</b></button>`).join('')}</div>
    <button class="primary" data-collection="${drops.length?'drops':'promo'}">Смотреть все</button>`,'summary');
}
function about() {
  openPanel(`<h2 id="dialog-title">Как мы сравниваем цены</h2>
    <h3>Акции магазинов</h3><p>Сравниваем текущую цену и зачёркнутую цену на сайте продавца. Зачёркнутая цена может отличаться от вчерашней. На Clever.by акция иногда видна только в каталоге.</p>
    <h3>Что подешевело</h3><p>Сравниваем один и тот же товар в одном магазине за два соседних дня по времени Минска. Если замера не было, день пропускаем. Для нового минимума нужны 30 предыдущих дней без пропусков.</p>
    <h3>Цены в разных магазинах</h3><p>Показываем один и тот же товар по одному разу в каждой сети. Сверяем штрихкоды и указанные на упаковке объёмы. В отдельных каталогах код берём из имени файла фотографии. Перед покупкой проверьте вариант и размер упаковки. Разница не учитывает стоимость доставки, персональные бонусы и купоны.</p>
    <h3>Источники</h3><p>Ценопад — независимый некоммерческий проект наблюдения за ценами. В выборке представлены отдельные разделы каталогов <a href="https://green-dostavka.by/" target="_blank" rel="noreferrer">GREEN</a>, <a href="https://clever.by/minsk/gippo-delivery/" target="_blank" rel="noreferrer">Гиппо на Clever.by</a>, <a href="https://sosedi-dostavka.by/" target="_blank" rel="noreferrer">Соседи</a>, <a href="https://korona.by/hypermarkets/promotions" target="_blank" rel="noreferrer">Корона (акции)</a>, <a href="https://zerna.by/" target="_blank" rel="noreferrer">Zerna.by</a> и <a href="https://5element.by/" target="_blank" rel="noreferrer">5 элемент</a>. Итоговая цена и наличие могут зависеть от адреса и времени заказа.</p>
    <p>Обновлено ${stamp} по времени Минска. Избранное хранится только в этом браузере.</p>`,'about');
}
let toastTimer;
function toggleSave(id) {
  if (saved.has(id)) saved.delete(id); else saved.add(id);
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
    if (btn) btn.outerHTML=favButton(byId.get(id));
  }
}
sort.onchange=()=>render();
store.onchange=()=>{
  const selected=rows.filter(x=>x.store===store.value);
  if (store.value && ((mode==='compare' && !selected.some(x=>quotes.has(x.id)))
    || (mode==='promo' && !selected.some(x=>x.old))
    || (mode==='drops' && !selected.some(isDrop)))) setMode('all');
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
  render();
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
  if (a.show) detail(byId.get(a.show));
  if (a.collection) { dialog.close(); reset(a.collection); }
  if (a.cat) { category=a.cat; render(); }
  if (a.mode) { setMode(a.mode); render(); }
  if ('reset' in a) reset(mode==='drops'&&!compared?'promo':defaultMode);
});
setMode(location.hash==='#compare' ? 'compare' : defaultMode);
render();
window.addEventListener('hashchange',()=>reset(location.hash==='#compare' ? 'compare' : defaultMode));
