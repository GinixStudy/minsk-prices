'use strict';

(function visitStats(){
  const $=selector=>document.querySelector(selector);
  const id=$('meta[name="ga-measurement-id"]')?.content;
  const base='https://ginixstudy.github.io/minsk-prices/';
  const canonical=$('link[rel=canonical]')?.href;
  const url=location.origin+location.pathname;
  if(!/^G-[A-Z0-9]{6,15}$/.test(id) || !canonical?.startsWith(base) ||
     (url!==canonical && url!==canonical+'index.html'))return;
  const path=canonical.slice(base.length);
  if(path && !/^(?:api|products(?:\/(?:drops|stores|\d{8}|\d{12,13}))?)\/$/.test(path))return;

  const key='cenopad-ga-v1', lifetime=30*86400;
  const settings=$('#analytics-settings'), notice=$('#analytics-choice');
  const yes=$('#analytics-yes'), no=$('#analytics-no');
  if(!settings || !notice || !yes || !no)return;

  // Only public, canonical paths and known source labels may reach the tag.
  const aiHosts=['chatgpt.com','claude.ai','perplexity.ai','gemini.google.com','copilot.microsoft.com',
    'alice.yandex.ru','alisa.yandex.ru','chat.deepseek.com','chat.qwen.ai','chat.mistral.ai','grok.com'];
  function aiName(host){
    if(host==='chat.openai.com'||host==='chatgpt')return 'chatgpt.com';
    if(aiHosts.includes(host))return host;
  }
  const params=new URLSearchParams(location.search);
  const source=(params.get('utm_source')||'').toLowerCase();
  let host='',referrer='';
  try {
    const ref=new URL(document.referrer);
    if(ref.protocol==='https:')host=ref.hostname.replace(/^www\./,'');
  } catch {}
  const known=['google.com','google.by','google.ru','yandex.by','yandex.ru','yandex.com','bing.com',
    'duckduckgo.com','github.com','tiktok.com','instagram.com','facebook.com','youtube.com','t.me'];
  if(aiName(host)||known.includes(host))referrer='https://'+host+'/';
  const ai=source==='tiktok'?undefined:aiName(source)||aiName(host);
  const campaign={};
  if(source==='tiktok'){
    const qr=params.get('utm_medium')==='qr';
    Object.assign(campaign,{campaign_source:'tiktok',campaign_medium:qr?'qr':'social',campaign_name:'cenopad'});
    if(qr)campaign.campaign_content='video';
    else if(params.get('utm_content')==='comment')campaign.campaign_content='comment';
  }else if(ai){
    Object.assign(campaign,{campaign_source:ai,campaign_medium:'referral',campaign_name:'ai_referral'});
  }
  let enabled=false,previous,lastShop;
  let current=path?{section:path,title:document.title}:null;
  function tag(){window.dataLayer.push(arguments)}
  function report(){
    if(!enabled || !current)return;
    const {section,title,shop}=current;
    if(section!==previous){
      const page={page_location:path?canonical:base+'#'+section,
        page_title:path?title:'Ценопад · '+title,page_referrer:referrer};
      tag('set',page);
      tag('event','page_view',page);
      if(ai && !previous)tag('event','ai_referral',{...page,ai_source:ai});
      previous=section;
      referrer=page.page_location;
    }
    if(shop && shop!==lastShop){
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
    tag('set',{...config,page_location:canonical,page_referrer:referrer});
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
  if(!path)window.cenopadVisit=(section,title,shop)=>{current={section,title,shop};report()};
})();
