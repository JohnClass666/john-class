/* John Class | 微信和浏览器共用的营地 · 2026-12-21 */
(function(){
 'use strict';
 // Cloudflare Pages strips .html. Resolve its clean URLs before guest and module checks.
 const pagesHost=location.origin==='https://john-class.pages.dev';
 const rawLeaf=location.pathname.split('/').pop()||'index.html';
 let leaf=rawLeaf;
 try{leaf=decodeURIComponent(rawLeaf)}catch{}
 const file=pagesHost && !leaf.includes('.') ? leaf+'.html' : leaf;
 const project=pagesHost||(location.origin==='https://johnclass666.github.io'&&(location.pathname==='/john-class'||location.pathname.startsWith('/john-class/')));
 const cfg=window.JCCampConfig;
 const modules=Object.freeze({'vocab.html':'vocab','exam.html':'exam','grammar_adventure.html':'grammar','survival-english.html':'survival','writing.html':'writing','programmer-pronunciation.html':'programmer.speak','programmer-oral.html':'programmer.oral','vocab-programmer.html':'programmer.vocab'});
 function read(k){try{return localStorage.getItem(k)}catch{return null}}
 function put(k,v){try{localStorage.setItem(k,v);return read(k)===String(v)}catch{return false}}
 function remove(k){try{localStorage.removeItem(k)}catch{}}
 function okKey(k){return typeof k==='string'&&/^[a-f0-9]{64}$/.test(k)}
 const storeKey=n=>'jc_camp_key:'+n;
 const actor=read('jc_username')||'',key=read(storeKey(actor));
 const verified=!!(actor&&actor!=='同学'&&okKey(key)&&read('jc04:active')===actor);
 const free=(file==='start.html'||file==='teacher.html')&&(!pagesHost||location.pathname.split('/').length===2);
 const allowed=project&&(free||verified);
 const send=window.fetch.bind(window);
 const msgMap={device_required:'当前设备没有同步权限，请返回昵称页。',device_readonly:'请用已绑定的设备打开。换手机请联系 John 重新绑定。',unknown_nickname:'没有找到这个昵称，请核对或勾选首次注册。',invalid_name:'请换一个有效昵称。',stale_progress:'云端的进度有更新，本次未覆盖，请重新打开本页。',progress_would_decrease:'本次记录不完整，已保留云端进度，请重新打开本页。',stale_bookmarks:'收藏已更新，请重新打开精读。',week_changed:'周次已变化，请重新打开本页。',invalid_message:'请去掉尖括号或缩短宣言。',too_long:'昵称太长，首次注册最多 20 个字。',local:'请允许微信保存网站数据后重试。',taken:'昵称已经使用，老学员请取消勾选。',missing:'请先填写昵称。',identity:'已切换账号，请从首页重新进入。',not_ready:'同步服务暂未开放，请稍后再试。',unavailable:'网络暂时不可用，请检查网络后重试。'};
 function fail(code){return Object.assign(new Error(msgMap[code]||'这次同步未完成，请重新打开本页核对。'),{code})}
 function nowActive(){return verified&&actor===read('jc_username')&&actor===read('jc04:active')&&read(storeKey(actor))===key}
 function scoped(k){return 'jc04:'+encodeURIComponent(actor)+':'+k}
 const ownKey=/^(?:grammar_dual_mode|jc_grammar_cumulative|jc_grammar_week_.+|jc_victory_msg|jc_vocab_progress_sync|jc_user_progress_sync|jc_reading_total|jc_reading_saved|jc_prog_(?:speak|oral|vocab)_pts|jc_prog_vocab_plays|jc_prog_errors|jc_prog_(?:speak|oral)_\d{4}-\d{2}-\d{2}|jc_programmer_week_.+|jc_survival_prog_.+|jc_speaking_quota|jc_tier_.+|jc_daily_state)$/;
 // 只隔离旧版未带昵称的本机缓存，不删除本机旧存档。原有按昵称存放的键继续沿用。
 function own(k){return verified&&ownKey.test(k)}
 const storage={
   getItem(k){
     if(k==='jc_username'||k==='jc_student_name')return free?read(k):actor||null;
     if(!own(k))return read(k);
     const v=read(scoped(k));
     if(v!==null)return v;
     if(read('jc04:legacy')!==actor||read(scoped('closed:'+k)))return null;
     return read(k)
   },
   setItem(k,v){
     if(!free&&!nowActive())return;
     if(k==='jc_username'&&v!==actor&&!free)return;
     if(!put(own(k)?scoped(k):k,String(v)))throw fail('local')
   },
   removeItem(k){
     if(!free&&!nowActive())return;
     if(own(k)){remove(scoped(k));put(scoped('closed:'+k),'1')}else remove(k)
   }
 };
 function notify(err){
   if(!project||file==='start.html')return;
   const render=()=>{
    let bar=document.getElementById('jcSyncStatus');
    if(!bar){
     bar=document.createElement('div');bar.id='jcSyncStatus';bar.setAttribute('role','status');
     bar.style.cssText='position:fixed;z-index:2147483600;top:calc(env(safe-area-inset-top,0px) + 10px);left:50%;transform:translateX(-50%);width:min(87vw,410px);background:#fff5d9;border:2px solid #b97738;color:#593719;padding:10px 14px;font:600 14px/1.55 system-ui;border-radius:15px;box-shadow:0 8px 25px #37230029;box-sizing:border-box;display:flex;gap:8px;align-items:center';
     document.body.appendChild(bar)
    }
    bar.textContent=(err.code&&msgMap[err.code])||'云端同步未完成，请不要清除本机数据，联网后重试。';
    const action=document.createElement('button');
    const back=['identity','device_required','device_readonly'].includes(err.code);
    action.textContent=back?'返回':'知道了';action.style.cssText='font:inherit;color:#fff;background:#116c5c;border:none;border-radius:12px;padding:8px;flex:none';
    action.onclick=()=>{bar.remove();if(back)location.replace('start.html')};bar.appendChild(action);
   };
   if(document.body)render();else document.addEventListener('DOMContentLoaded',render,{once:true})
 }
 async function invoke(rpc,data,signal){
   if(!project||!cfg||!cfg.url||!cfg.key)throw fail('not_ready');
   const headers={'Content-Type':'application/json',apikey:cfg.key};
   if(cfg.key.startsWith('eyJ'))headers.Authorization='Bearer '+cfg.key;
   const ctl=typeof AbortController==='function'?new AbortController():null;
   const abort=()=>{if(ctl)ctl.abort()};
   const timer=setTimeout(abort,18000);
   if(signal&&signal.aborted){clearTimeout(timer);throw fail('unavailable')}
   if(signal)signal.addEventListener('abort',abort,{once:true});
   try{
    const r=await send(cfg.url+'/rest/v1/rpc/'+rpc,{method:'POST',headers,cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:ctl?ctl.signal:signal,body:JSON.stringify(data)});
    let result;try{result=await r.json()}catch{throw fail('not_ready')}
    if(!r.ok){
      const code=(result||{}).message;
      if(Object.prototype.hasOwnProperty.call(msgMap,code))throw fail(code);
      throw fail([401,403,404,503].includes(r.status)?'not_ready':'server')
    }
    if(!result||typeof result!=='object')throw fail('not_ready');
    return result
   }catch(err){if(err instanceof Error&&typeof err.code==='string')throw err;throw fail('unavailable')}
   finally{clearTimeout(timer);if(signal)signal.removeEventListener('abort',abort)}
 }
 async function login(n,fresh){
  n=n.trim();
  if(!n||n==='同学'||n==='guest'||/[\u0000-\u001f\u007f<>]/.test(n))throw fail('invalid_name');
  if(fresh&&Array.from(n).length>20)throw fail('too_long');
  let k=read(storeKey(n));
  if(!okKey(k)){
    k=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
    if(!put(storeKey(n),k))throw fail('local')
  }
  const call=action=>invoke('jc_camp_v1',{p_actor:n,p_key:k,p_action:action,p_target:'',p_value:{}});
  if(fresh){
    const info=await call('reserve');
    if(info.taken)throw fail('taken');
    if(info.taken!==false||info.name!==n)throw fail('server')
  }else{
    const me=await call('list');
    if(me.can!==true||me.self!==n)throw fail('device_readonly')
  }
  // 确认学习接口也可使用后，才将这个账号设为当前学员。各学习模块打开时读取自己最新的进度。
  const test=await invoke('jc_study_v1',{p_actor:n,p_key:k,p_action:'read',p_value:{table:'weekly_scores'}});
  if(!Array.isArray(test.rows))throw fail('not_ready');
  if(read('jc04:legacy')===null){
   const old=read('jc_username')||read('jc_student_name')||read('jc_reading_name')||'';
   if(!put('jc04:legacy',fresh||old!==n?'':n))throw fail('local')
  }
  if(!put('jc_username',n)||!put('jc04:active',n))throw fail('local');
  put('jc_show_welcome','1');return n
 }
 function switchUser(){remove('jc04:active');location.href='start.html'}
 function week(){
   const d=new Date(Date.now()+28800000);
   d.setUTCDate(d.getUTCDate()-d.getUTCDay());
   return d.toISOString().slice(0,10)
 }
 function ensure(){if(!nowActive())throw fail('identity')}
 async function study(action,value,signal){
   ensure();
   const res=await invoke('jc_study_v1',{p_actor:actor,p_key:key,p_action:action,p_value:value},signal);
   ensure();
   if(action==='save'?!res.ok:!Array.isArray(res.rows))throw fail('server');
   return res
 }
 const moduleName=modules[file];
 let versions={},bookVersion,chain=Promise.resolve();
 function enqueue(fn){const p=chain.then(fn,fn);chain=p.catch(()=>{});return p}
 const response=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json'}});
 const pages=new Set(['user_progress','reading_progress','weekly_scores','vocab_progress','leaderboard','speed_scores','grammar_scores','writing_scores','speaking_scores','programmer_scores','speaking_errors','bulletin']);
 function eq(params,k){const v=params.get(k);if(v==null)return null;if(!v.startsWith('eq.'))throw fail('query');return v.slice(3)}
 async function route(src,opts={}){
  const u=new URL(src,location.href);
  if(!cfg||u.origin!==new URL(cfg.url).origin||!u.pathname.startsWith('/rest/v1/'))return send(src,opts);
  const t=u.pathname.slice('/rest/v1/'.length),params=u.searchParams;
  if(t==='messages'&&file==='teacher.html')return send(src,opts);
  if(!pages.has(t))throw fail('query');
  const method=(opts.method||'GET').toUpperCase(),name=eq(params,'user_name')??eq(params,'name');
  if(name!==null&&name!==actor)throw fail('identity');
  if(method==='GET'){
   const q={table:t},owned=(name!==null||t==='bulletin');
   if(t==='bulletin')q.id=eq(params,'id');
   if(t==='speed_scores')q.grade=eq(params,'grade');
   if(t==='programmer_scores'&&!owned)q.metric=(params.get('select')||'').includes('vocab_score')?'vocab_score':'score';
   if(t==='weekly_scores'){
    q.week_start=eq(params,'week_start')||week();
    if(!owned)q.metric=params.get('metric')||'total'
   }
   const result=await study(owned?'read':'board',q,opts.signal);
   if(t==='user_progress')versions=result.versions||{};
   if(t==='reading_progress'&&owned)bookVersion=result.version;
   let rows=result.rows;
   const limit=Number(params.get('limit'));if(limit>0)rows=rows.slice(0,Math.min(limit,1000));
   return response(rows)
  }
  if(method!=='POST'&&!(t==='reading_progress'&&method==='PATCH'))throw fail('query');
  const d=JSON.parse(opts.body),q={table:t,data:d};
  const list=Array.isArray(d)?d:[d];
  if(list.some(row=>!row||['user_name','name'].some(k=>k in row&&row[k]!==actor)))throw fail('identity');
  if(t==='user_progress'){
    if(!moduleName||!d.progress_data||!versions[moduleName])throw fail('stale_progress');
    q.module=moduleName;q.version=versions[moduleName];
    q.data=moduleName.split('.').reduce((v,k)=>v&&v[k],d.progress_data);
    if(!q.data)throw fail('stale_progress')
  }else if(t==='reading_progress'){
    if(method==='PATCH')q.table='reading_daily';
    else{if(!bookVersion)throw fail('stale_bookmarks');q.version=bookVersion}
  }else if(t==='leaderboard'){delete q.data.data;if(!q.data.grade)q.data.grade='综合'}
  const result=await study('save',q,opts.signal);
  if(t==='user_progress')versions[moduleName]=result.version;
  if(q.table==='reading_progress')bookVersion=result.version;
  return response([],201)
 }
 async function request(src,opts={}){
   const u=new URL(src,location.href);
   if(!cfg||u.origin!==new URL(cfg.url).origin||!u.pathname.startsWith('/rest/v1/'))return send(src,opts);
   const t=u.pathname.slice('/rest/v1/'.length);
   if(t==='messages'&&file==='teacher.html')return send(src,opts);
   try{
     const call=()=>route(src,opts);
     return await (['user_progress','reading_progress'].includes(t)?enqueue(call):call())
   }catch(e){
    if(t==='user_progress')versions={};
    if(t==='reading_progress')bookVersion=null;
    if(!free)notify(e);
    throw e
   }
 }
 async function weekly(metric){
  try{return (await study('board',{table:'weekly_scores',metric})).rows}
  catch(e){notify(e);throw e}
 }
 window.JCStudy=Object.freeze({allowed,verified,login,request,week,weekly,switchUser,storage,notify,release:'05b-20261221'});
 if(!project||free)return;
 if(!allowed){location.replace('start.html');return}
 function refresh(){if(!nowActive())location.replace('start.html')}
 window.addEventListener('storage',e=>{if(!e.key||['jc04:active','jc_username',storeKey(actor)].includes(e.key))refresh()});
 window.addEventListener('pageshow',refresh)
})();
