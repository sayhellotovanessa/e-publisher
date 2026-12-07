(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];

/* =============== utilities =============== */
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const clean=s=>String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g,'').replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/g,'').replace(/(^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/g,'$1');
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const pad=(n,w)=>String(n).padStart(w,'0');
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return ''}};
const fmtBytes=b=>b<1024?b+' B':b<1048576?(b/1024).toFixed(0)+' KB':(b/1048576).toFixed(1)+' MB';
const fileSafe=(s,max=80)=>{const t=String(s||'').replace(/[^\p{L}\p{N} ._-]+/gu,' ').replace(/\s+/g,' ').trim().slice(0,max).trim();return t||'article'};
const norm=s=>s.replace(/[ \t\r\n\f]+/g,' ');
function uuid(){return (crypto&&crypto.randomUUID)?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)})}
function normUrl(u){try{const x=new URL(u);x.hash='';for(const k of [...x.searchParams.keys()])if(/^(utm_|fbclid|gclid|mc_|ref$|source$)/i.test(k))x.searchParams.delete(k);let s=x.href;if(x.pathname.length>1)s=s.replace(/\/(\?|$)/,'$1');return s}catch(e){return u}}
function fmtDate(d,lang){if(!d)return '';const t=new Date(d);if(isNaN(t))return String(d).slice(0,40);try{return t.toLocaleDateString(lang||undefined,{year:'numeric',month:'long',day:'numeric'})}catch(e){return t.toDateString()}}
const textOf=h=>{const d=document.createElement('div');d.innerHTML=h;return d.textContent||''};

/* =============== state =============== */
const LS='clearleaf.v1';
const EXT=!!(window.chrome&&chrome.runtime&&chrome.runtime.id&&chrome.storage&&chrome.storage.local);
const DEVICES={
  x3:{id:'x3',label:'Xteink X3 · 3.7″ · 528×792',w:528,h:792,imgW:480,imgH:560,q:.8,gray:true},
  x4:{id:'x4',label:'Xteink X4 · 4.3″ · 480×800',w:480,h:800,imgW:440,imgH:580,q:.8,gray:true},
  six:{id:'six',label:'6″ e-reader (Kindle, Kobo) · 1072×1448',w:1072,h:1448,imgW:900,imgH:1100,q:.85,gray:true},
  color:{id:'color',label:'Phone or tablet · colour',w:1080,h:1620,imgW:1000,imgH:1400,q:.85,gray:false}
};
const S={fresh:new Set(),folders:[],feeds:[],srcFor:null,items:[],sel:new Set(),view:'all',q:'',outputs:[],busy:false,cancel:false,
  set:{coverStyle:'classic',logins:true,theme:'aqua',calm:false,source:'auto',proxy:'none',custom:'',lang:'',device:'x3',cover:true,img:true,gray:true,wid:true,head:false,mode:'each',mTitle:'',mSub:'',mEd:''}};

function save(){
  try{localStorage.setItem(LS,JSON.stringify({folders:S.folders,feeds:S.feeds,items:S.items.filter(i=>!i.local).map(i=>({id:i.id,url:i.url,from:i.from||undefined,fid:i.fid||undefined,kept:i.kept||undefined,folderId:i.folderId||null,title:i.title||'',author:i.author||'',site:i.site||'',date:i.date||'',added:i.added})),set:S.set}))}catch(e){}
  publishCount();
}
/* tell the extension icon which links are in the list */
function publishCount(){
  if(EXT)chrome.storage.local.set({saved:[...new Set(S.items.filter(i=>i.url&&!i.local&&inLib(i)).map(i=>normUrl(i.url)))]});
}
function load(){
  try{const j=JSON.parse(localStorage.getItem(LS)||'null');if(!j)return;
    S.folders=(j.folders||[]).filter(f=>f&&f.id&&f.name);S.feeds=(j.feeds||[]).filter(f=>f&&f.id&&f.url);
    S.items=(j.items||[]).filter(i=>i&&i.url).map(i=>({...i,status:'idle',error:'',src:null}));
    Object.assign(S.set,j.set||{});
  }catch(e){}
}

/* =============== downloads =============== */
async function saveBlob(blob,filename){
  let dl=null;
  if(window.claude&&typeof window.claude.use==='function'){try{dl=await window.claude.use('downloads')}catch(e){dl=null}}
  if(dl){
    try{await dl.save({filename,data:blob})}
    catch(e){if(e&&/cancel|declin|denied/i.test(String(e.message||e.code||e)))throw e;await dl.save({filename,data:new Uint8Array(await blob.arrayBuffer())})}
    return 'saved';
  }
  const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);
  return 'started';
}

/* =============== network =============== */
function proxyTemplate(){const p=S.set.proxy;return p==='allorigins'?'https://api.allorigins.win/raw?url={url}':p==='corsproxy'?'https://corsproxy.io/?url={url}':p==='custom'?(S.set.custom||''):''}
function proxied(u){const t=proxyTemplate();if(!t)return '';return t.includes('{url}')?t.replace('{url}',encodeURIComponent(u)):t+encodeURIComponent(u)}
async function rawFetch(u,ms){
  for(let n=0;;n++){
    try{return await fetchOnce(u,ms)}
    catch(e){if(n>=2||![429,502,503,504].includes(e.status))throw e;await sleep(Math.min(20000,e.retryAfter||2000*(n*2+1)))}
  }
}
async function fetchOnce(u,ms){
  const ac=new AbortController();const t=setTimeout(()=>ac.abort(),ms||25000);
  try{const r=await fetch(u,{credentials:(EXT&&S.set.logins!==false)?'include':'omit',redirect:'follow',signal:ac.signal});
    if(!r.ok){const e=new Error('HTTP '+r.status);e.status=r.status;e.retryAfter=(+r.headers.get('retry-after')||0)*1000;throw e}
    return r}
  finally{clearTimeout(t)}
}
function explain(errs,usedProxy,u){
  const http=errs.find(e=>e&&e.status);
  const out=explainText(errs,usedProxy,http);if(http)out.status=http.status;return out;
}
function explainText(errs,usedProxy,http){
  if(http){const s=http.status;
    if(s===404||s===410)return new Error('The page was not found (error '+s+'). Check the link.');
    if(s===401||s===403)return new Error('The site refused access (error '+s+'). It may need a login or block automatic readers. Try “Paste page source”.');
    if(s===429)return new Error('The site asked us to slow down (error 429). Try again in a minute.');
    return new Error('The site answered with an error ('+s+').');}
  if(errs.some(e=>e&&e.name==='AbortError'))return new Error('The site took too long to answer.');
  return new Error((EXT?'The page could not be reached (the site may be offline or blocking automatic readers). Open it in a tab and use the extension button on that page instead. ':'')+'This page cannot be read from here: the site does not allow other web pages to read it, or this view blocks outside connections. '+(usedProxy?'The proxy did not help either. ':'')+'Try “Paste page source”, a feed, or a proxy in Settings.');
}
async function fetchRes(u){
  const errs=[];
  try{const res=await rawFetch(u);return {res,via:'direct',url:res.url||u}}catch(e){errs.push(e);if(e&&e.status&&e.status!==403)throw explain(errs,false,u)}
  const p=proxied(u);
  if(p){try{const res=await rawFetch(p);return {res,via:'proxy',url:u}}catch(e){errs.push(e)}}
  throw explain(errs,!!p,u);
}
async function decodeBody(res){
  const buf=await res.arrayBuffer();const u8=new Uint8Array(buf);
  let cs=((res.headers.get('content-type')||'').match(/charset=([\w-]+)/i)||[])[1];
  if(!cs){const head=new TextDecoder('latin1').decode(u8.slice(0,4096));cs=(head.match(/<meta[^>]+charset=["']?([\w-]+)/i)||head.match(/encoding=["']([\w-]+)["']/i)||[])[1]}
  let txt;try{txt=new TextDecoder(cs||'utf-8').decode(u8)}catch(e){txt=new TextDecoder('utf-8').decode(u8)}
  return txt;
}
async function fetchText(u){const {res,url}=await fetchRes(u);return {text:await decodeBody(res),url}}
async function fetchBlob(u){const {res}=await fetchRes(u);const b=await res.blob();return b}

/* =============== feed parsing =============== */
function looksLikeFeed(t){const h=t.slice(0,3000).toLowerCase();return /<(rss|feed|rdf:rdf)[\s>]/.test(h)&&!/<html[\s>]/.test(h)}
function parseFeed(text,base){
  const doc=new DOMParser().parseFromString(text,'text/xml');
  if(doc.querySelector('parsererror'))throw new Error('That does not look like a valid feed.');
  const ch=(el,n)=>[...el.children].find(c=>c.nodeName===n||c.localName===n);
  const tx=(el,n)=>{const c=ch(el,n);return c?c.textContent.trim():''};
  const abs=u=>{try{return new URL(u,base).href}catch(e){return u}};
  const items=[];let title='',link='';
  const root=doc.documentElement;
  if(/feed/i.test(root.localName)){
    title=tx(root,'title');
    const l=[...root.children].filter(c=>c.localName==='link').find(c=>!c.getAttribute('rel')||c.getAttribute('rel')==='alternate');link=l?abs(l.getAttribute('href')):'';
    for(const e of [...root.children].filter(c=>c.localName==='entry')){
      const ls=[...e.children].filter(c=>c.localName==='link');const al=ls.find(c=>!c.getAttribute('rel')||c.getAttribute('rel')==='alternate')||ls[0];
      const ce=ch(e,'content');let html='';
      if(ce){html=ce.getAttribute('type')==='xhtml'?[...ce.childNodes].map(n=>new XMLSerializer().serializeToString(n)).join(''):ce.textContent}
      const au=ch(e,'author');
      items.push({title:tx(e,'title'),url:al?abs(al.getAttribute('href')):'',date:tx(e,'published')||tx(e,'updated'),author:au?tx(au,'name'):'',html,full:!!html,tags:[...e.children].filter(c=>c.localName==='category').map(c=>c.getAttribute('term')).filter(Boolean)});
    }
  }else{
    const c=root.querySelector('channel')||root;
    title=tx(c,'title');link=tx(c,'link');
    for(const e of [...doc.querySelectorAll('item')]){
      const enc=ch(e,'content:encoded');const desc=tx(e,'description');
      const html=enc?enc.textContent:desc;
      let url=tx(e,'link');if(!url){const g=ch(e,'guid');if(g&&/^https?:/.test(g.textContent.trim()))url=g.textContent.trim()}
      items.push({title:tx(e,'title'),url:url?abs(url):'',date:tx(e,'pubDate')||tx(e,'dc:date'),author:tx(e,'dc:creator')||tx(e,'author'),html,full:!!enc,tags:[...e.children].filter(x=>x.nodeName==='category').map(x=>x.textContent.trim())});
    }
  }
  return {title,link,items:items.filter(i=>i.url||i.html)};
}
function feedCandidates(pageHtml,pageUrl){
  const out=[];
  try{const d=new DOMParser().parseFromString(pageHtml,'text/html');
    for(const l of d.querySelectorAll('link[rel~=alternate][type*="rss"],link[rel~=alternate][type*="atom"]')){try{out.push(new URL(l.getAttribute('href'),pageUrl).href)}catch(e){}}}catch(e){}
  for(const p of ['/feed','/rss','/feed.xml','/rss.xml','/atom.xml','/index.xml']){try{out.push(new URL(p,pageUrl).href)}catch(e){}}
  return [...new Set(out)];
}
function guessFeedInput(v){
  v=v.trim();if(!v)return '';
  if(!/^https?:\/\//i.test(v))v='https://'+v.replace(/^@/,'');
  try{const u=new URL(v);
    if(/\.substack\.com$/i.test(u.hostname)&&(u.pathname==='/'||u.pathname===''||u.pathname==='/archive'))return u.origin+'/feed';
  }catch(e){}
  return v;
}

/* =============== article extraction =============== */
const BLOCKQ='p,div,ul,ol,li,table,blockquote,pre,h1,h2,h3,h4,h5,h6,figure,hr,section,article,dl';
const WIDGETS='.subscription-widget-wrap,.subscription-widget,.subscribe-widget,.subscribe-footer,.captioned-button-wrap,[data-component-name*="Subscribe"],[data-component-name*="Share"],[data-component-name="ButtonCreateButton"],.button-wrapper,.share-dialog,.post-ufi,.like-button,.paywall-jump,.comments-section,#comments,.sharedaddy,.jp-relatedposts,.addtoany_share_save_container,.social-share,.share-buttons,[class*="newsletter-signup"],[class*="newsletter-form"],[class*="related-posts"],[class*="share-this"],.pencraft.pc-display-flex.pc-gap-8';
const SKIPT=new Set(['script','style','noscript','template','object','embed','form','input','button','select','textarea','svg','canvas','nav','link','meta','head','title','label','dialog','map','area','source','track']);
const INL=new Set(['a','abbr','b','bdi','bdo','cite','code','data','del','dfn','em','font','i','ins','kbd','mark','q','s','samp','small','span','strike','strong','sub','sup','time','u','var','br','wbr','img','picture','tt']);
const IMGTOK=/^\s*(\[\[IMG:\d+\]\]\s*)+$/;

function pickSrc(img){
  const ds=['data-src','data-lazy-src','data-original','data-orig-file'];
  let src=img.getAttribute('src')||'';
  if(!src||/^data:image\/(gif|svg)/i.test(src)&&src.length<400){for(const a of ds){const v=img.getAttribute(a);if(v){src=v;break}}}
  if(!src){const ss=img.getAttribute('srcset')||img.getAttribute('data-srcset')||(img.parentElement&&img.parentElement.querySelector&&((img.parentElement.querySelector('source[srcset]')||{}).getAttribute&&img.parentElement.querySelector('source[srcset]').getAttribute('srcset')))||'';
    let best='',bw=-1;for(const part of ss.split(/,\s+(?=\S)/)){const m=part.trim().match(/^(\S+)(?:\s+(\d+)w)?/);if(m){const w=+m[2]||0;if(w>bw){bw=w;best=m[1]}}}src=best}
  return src;
}
function idSafe(s){return String(s).replace(/[^A-Za-z0-9_-]/g,'_')}
function ser(node,cx){return blocks(node,cx)}
function skipEl(c,cx){
  const t=c.localName;
  if(SKIPT.has(t))return true;
  if(c.hasAttribute('hidden')||/display\s*:\s*none/i.test(c.getAttribute('style')||''))return true;
  if(cx.widgets){try{if(c.matches(WIDGETS))return true}catch(e){}}
  return false;
}
function hasBlock(c){try{return !!c.querySelector(BLOCKQ)}catch(e){return false}}
function mark(c,cx){
  const id=c.getAttribute&&c.getAttribute('id');
  if(id&&cx.ref.has(id)&&!cx.used.has(id)){cx.used.add(id);return '<span id="a'+cx.n+'-'+idSafe(id)+'"></span>'}
  return '';
}
function imgTok(c,cx){
  const alt=(c.getAttribute('alt')||'').trim();
  if(/(^|\s)emoji(\s|$)/.test(c.getAttribute('class')||'')&&alt)return esc(alt);
  const src=pickSrc(c);if(!src)return '';
  const w=+c.getAttribute('width')||0,h=+c.getAttribute('height')||0;
  if(w&&h&&w<24&&h<24)return '';
  let url;try{url=new URL(src,cx.base).href}catch(e){return ''}
  if(!/^(https?:|data:image\/)/i.test(url))return '';
  cx.imgs.push({url,alt});return '[[IMG:'+(cx.imgs.length-1)+']]';
}
function embedNote(c,cx){
  let src=c.getAttribute('src')||c.getAttribute('data-src')||'';
  if(!src){const s=c.querySelector&&c.querySelector('source[src]');if(s)src=s.getAttribute('src')}
  let u='';try{u=new URL(src,cx.base).href}catch(e){}
  if(!/^https?:/.test(u))return '';
  const kind=c.localName==='iframe'?'Embedded content':c.localName==='audio'?'Audio':'Video';
  return '<p class="embed">['+kind+': <a href="'+esc(u)+'">'+esc(host(u)||u)+'</a>]</p>\n';
}
function linkOnlyImg(a){const kids=[...a.childNodes].filter(n=>!(n.nodeType===3&&!n.nodeValue.trim()));return kids.length>0&&kids.every(n=>n.nodeType===1&&(n.localName==='img'||n.localName==='picture'||n.localName==='source'))}
function inlineKids(node,cx){
  let o='';
  for(const c of node.childNodes){
    if(c.nodeType===3){o+=esc(norm(c.nodeValue));continue}
    if(c.nodeType!==1)continue;
    if(skipEl(c,cx))continue;
    if(c.localName==='iframe'||c.localName==='video'||c.localName==='audio'){o+=embedNote(c,cx);continue}
    o+=inline(c,cx);
  }
  return o;
}
function inline(c,cx){
  const t=c.localName,m=mark(c,cx);
  switch(t){
    case 'br':return '<br/>';
    case 'wbr':return '';
    case 'img':return imgTok(c,cx);
    case 'picture':{const i=c.querySelector('img');return i?imgTok(i,cx):''}
    case 'a':{
      const inner=inlineKids(c,cx);if(!inner.trim())return m;
      if(linkOnlyImg(c))return m+inner;
      const h=c.getAttribute('href')||'';
      if(h.startsWith('#')&&h.length>1){const id=h.slice(1);return m+'<a href="#a'+cx.n+'-'+idSafe(id)+'">'+inner+'</a>'}
      let u='';try{u=new URL(h,cx.base).href}catch(e){}
      if(/^(https?:|mailto:)/i.test(u))return m+'<a href="'+esc(u)+'">'+inner+'</a>';
      return m+inner;}
    case 'em':case 'i':{const x=inlineKids(c,cx);return x.trim()?m+'<em>'+x+'</em>':m+x}
    case 'strong':case 'b':{const x=inlineKids(c,cx);return x.trim()?m+'<strong>'+x+'</strong>':m+x}
    case 'u':case 'ins':{const x=inlineKids(c,cx);return x.trim()?m+'<u>'+x+'</u>':m+x}
    case 's':case 'del':case 'strike':{const x=inlineKids(c,cx);return x.trim()?m+'<del>'+x+'</del>':m+x}
    case 'sub':case 'sup':case 'small':case 'mark':case 'q':case 'cite':{const x=inlineKids(c,cx);return x.trim()?m+'<'+t+'>'+x+'</'+t+'>':m+x}
    case 'code':case 'kbd':case 'samp':case 'tt':{const x=inlineKids(c,cx);return x.trim()?m+'<code>'+x+'</code>':m+x}
    default:return m+inlineKids(c,cx);
  }
}
function blocks(node,cx){
  let out='',buf='';
  const flush=()=>{
    const s=buf.trim();buf='';
    if(!s)return;
    if(IMGTOK.test(s)){out+='<div class="fig">'+s+'</div>\n';return}
    if(!/\S/.test(s.replace(/<[^>]*>/g,''))&&!/\[\[IMG:/.test(s))return;
    out+='<p>'+s+'</p>\n';
  };
  for(const c of node.childNodes){
    if(c.nodeType===3){buf+=esc(norm(c.nodeValue));continue}
    if(c.nodeType!==1)continue;
    if(skipEl(c,cx))continue;
    const t=c.localName;
    if(t==='iframe'||t==='video'||t==='audio'){flush();out+=embedNote(c,cx);continue}
    if(INL.has(t)&&!hasBlock(c)){buf+=inline(c,cx);continue}
    flush();
    out+=blockEl(c,cx);
  }
  flush();
  return out;
}
function blockEl(c,cx){
  const t=c.localName,m=mark(c,cx);
  if(/^h[1-6]$/.test(t)){
    const txt=inlineKids(c,cx);const plain=textOf(txt.replace(/\[\[IMG:\d+\]\]/g,'')).replace(/\s+/g,' ').trim();
    if(!plain)return m;
    const lv=Math.min(6,Math.max(2,Number(t[1])+cx.shift));const id='s'+(cx.heads.length+1);
    cx.heads.push({id,text:plain,level:lv});
    return m+'<h'+lv+' id="'+id+'">'+txt.trim()+'</h'+lv+'>\n';
  }
  switch(t){
    case 'p':{
      if(hasBlock(c))return m+blocks(c,cx);
      const s=inlineKids(c,cx).trim();
      if(!s)return m;
      if(IMGTOK.test(s))return m+'<div class="fig">'+s+'</div>\n';
      if(!/\S/.test(s.replace(/<[^>]*>/g,''))&&!/\[\[IMG:/.test(s))return m;
      return m+'<p>'+s+'</p>\n';}
    case 'ul':case 'ol':{
      let li='';
      for(const k of c.children){if(skipEl(k,cx)||k.localName!=='li')continue;
        const body=hasBlock(k)?blocks(k,cx):inlineKids(k,cx).trim();
        if(body.replace(/<[^>]*>/g,'').trim()||/\[\[IMG:/.test(body))li+='<li>'+mark(k,cx)+body+'</li>\n';}
      if(!li)return m;
      const st=t==='ol'&&/^\d+$/.test(c.getAttribute('start')||'')?' start="'+c.getAttribute('start')+'"':'';
      return m+'<'+t+st+'>\n'+li+'</'+t+'>\n';}
    case 'blockquote':{const b=blocks(c,cx);return b.trim()?m+'<blockquote>\n'+b+'</blockquote>\n':m}
    case 'pre':{const x=c.textContent.replace(/\u0000/g,'');return x.trim()?m+'<pre>'+esc(x.replace(/\n+$/,''))+'</pre>\n':m}
    case 'hr':return m+'<hr/>\n';
    case 'table':return m+tableEl(c,cx);
    case 'figure':{const b=blocks(c,cx);return b.trim()?m+'<figure>\n'+b+'</figure>\n':m}
    case 'figcaption':{const s=inlineKids(c,cx).trim();return s?m+'<figcaption>'+s+'</figcaption>\n':m}
    case 'dl':{let o='';for(const k of c.children){if(skipEl(k,cx))continue;const s=inlineKids(k,cx).trim();if(!s)continue;o+=k.localName==='dt'?'<p><strong>'+s+'</strong></p>\n':'<p class="dd">'+s+'</p>\n'}return m+o}
    case 'details':return m+blocks(c,cx);
    case 'summary':{const s=inlineKids(c,cx).trim();return s?m+'<p><strong>'+s+'</strong></p>\n':m}
    case 'li':{const s=inlineKids(c,cx).trim();return s?m+'<p>'+s+'</p>\n':m}
    default:{
      if(c.classList&&c.classList.contains('footnote')){
        const cont=c.querySelector('.footnote-content'),num=c.querySelector('a');
        if(cont&&num){const nt=inline(num,cx);return m+blocks(cont,cx).replace(/^<p>/,'<p>'+nt.replace(/\$/g,'$$$$')+' ')}
      }
      return m+blocks(c,cx);}
  }
}
function tableEl(t,cx){
  const rows=[...t.querySelectorAll('tr')].filter(r=>r.closest('table')===t);
  if(!rows.length)return '';
  if(rows.length===1&&rows[0].children.length===1)return blocks(rows[0].children[0],cx);
  let o='<table>\n';
  const cap=t.querySelector('caption');if(cap&&cap.closest('table')===t){const s=inlineKids(cap,cx).trim();if(s)o+='<caption>'+s+'</caption>\n'}
  o+='<tbody>\n';
  for(const r of rows){
    let cells='';
    for(const c of r.children){
      if(c.localName!=='td'&&c.localName!=='th')continue;
      const body=hasBlock(c)?blocks(c,cx):inlineKids(c,cx).trim();
      const cs=parseInt(c.getAttribute('colspan')||'1',10),rs=parseInt(c.getAttribute('rowspan')||'1',10);
      cells+='<'+c.localName+(cs>1?' colspan="'+Math.min(cs,20)+'"':'')+(rs>1?' rowspan="'+Math.min(rs,50)+'"':'')+'>'+body+'</'+c.localName+'>';
    }
    if(cells)o+='<tr>'+cells+'</tr>\n';
  }
  return o+'</tbody>\n</table>\n';
}
function headShift(root){let m=7;for(const h of root.querySelectorAll('h1,h2,h3,h4,h5,h6'))m=Math.min(m,+h.localName[1]);return m===7?0:2-m}
function serializeBody(root,base,opts,n){
  const ref=new Set();
  for(const a of root.querySelectorAll('a[href^="#"]')){const h=a.getAttribute('href');if(h.length>1)ref.add(h.slice(1))}
  const cx={base,widgets:!!opts.widgets,imgs:[],heads:[],ref,used:new Set(),n,shift:opts.shift==null?headShift(root):opts.shift};
  const html=blocks(root,cx);
  return {html:clean(html),imgs:cx.imgs,heads:cx.heads};
}
function pageMeta(doc,url){
  const q=s=>{try{return doc.querySelector(s)}catch(e){return null}};
  const mc=(...names)=>{for(const n of names){const e=q('meta[property="'+n+'"],meta[name="'+n+'"]');const v=e&&e.getAttribute('content');if(v&&v.trim())return v.trim()}return ''};
  let ld={};
  for(const s of doc.querySelectorAll('script[type="application/ld+json"]')){
    try{const j=JSON.parse(s.textContent);const arr=[].concat(j['@graph']||j);
      for(const o of arr){if(o&&/Article|BlogPosting|NewsArticle|SocialMediaPosting|Report/i.test([].concat(o['@type']||[]).join(','))){ld=o;break}}
      if(ld.headline)break}catch(e){}
  }
  const names=v=>[].concat(v||[]).map(a=>typeof a==='string'?a:(a&&a.name)||'').filter(Boolean).join(', ');
  let title=(ld.headline||mc('og:title','twitter:title')||'').trim();
  if(!title){const h=q('article h1,h1');title=h?h.textContent.trim():''}
  if(!title){title=(doc.title||'').replace(/\s+[|–—-]\s+[^|–—-]+$/,'').trim()}
  const site=(mc('og:site_name')||(ld.publisher&&ld.publisher.name)||host(url)||'').trim();
  let author=names(ld.author);
  if(!author){const a=mc('author','twitter:creator');author=/^https?:/.test(a)?'':a}
  if(!author){const e=q('[rel=author],[itemprop=author] [itemprop=name],[itemprop=author],.author-name,.byline-names a,.byline a,.byline');if(e)author=e.textContent.trim()}
  author=author.replace(/^\s*by\s+/i,'').replace(/\s+/g,' ').trim().slice(0,160);
  const t=q('time[datetime]');
  const date=ld.datePublished||mc('article:published_time','og:pubdate','date','publish-date','parsely-pub-date')||(t?t.getAttribute('datetime'):'');
  const sub=q('h3.subtitle,p.subtitle,.post-header .subtitle,.subtitle');
  const lang=(doc.documentElement.getAttribute('lang')||mc('og:locale')||'').replace('_','-');
  const paywalled=!!(q('.paywall,[class*="paywall-"],.paywall-jump'))||ld.isAccessibleForFree===false||ld.isAccessibleForFree==='False';
  return {title:title.replace(/\s+/g,' ').trim(),subtitle:sub?sub.textContent.replace(/\s+/g,' ').trim():'',site,author,date:String(date||'').trim(),lang,paywalled};
}
const BODY_SEL=['div.available-content div.body.markup','div.body.markup','.post-content .markup','.gh-content','article .post-content','.post-content','.entry-content','.article-content','.article__body','.post-body','.single-content','[itemprop=articleBody]','.td-post-content','.prose','.markdown-body','.post__content','.blog-post-content','.story-body','.c-entry-content','article'];
function findBody(doc){
  for(const sel of BODY_SEL){
    let els;try{els=[...doc.querySelectorAll(sel)]}catch(e){continue}
    els=els.filter(e=>e.textContent.trim().length>=250);
    if(!els.length)continue;
    els.sort((a,b)=>b.textContent.length-a.textContent.length);
    return els[0];
  }
  let best=null,bs=0;
  for(const el of doc.querySelectorAll('main,section,div,td')){
    const ps=[...el.querySelectorAll('p')];if(ps.length<2)continue;
    let txt=0;for(const p of ps){const s=p.textContent.trim();if(s.length>40)txt+=s.length}
    const all=el.textContent.length||1;let links=0;for(const a of el.querySelectorAll('a'))links+=a.textContent.length;
    const score=txt-0.6*(all-txt)-links*1.2;
    if(score>bs){bs=score;best=el}
  }
  return best||doc.body;
}
function extractFromPage(html,url,opts){
  const doc=new DOMParser().parseFromString(html,'text/html');
  let base=url;const b=doc.querySelector('base[href]');if(b){try{base=new URL(b.getAttribute('href'),url).href}catch(e){}}
  const meta=pageMeta(doc,url);
  const root=findBody(doc);
  // drop the article's own title if it is repeated at the top of the body
  const first=root.querySelector('h1');if(first&&meta.title&&first.textContent.trim()===meta.title&&root.contains(first))first.remove();
  const body=serializeBody(root,base,opts,opts.n||1);
  return {...meta,url,html:body.html,imgs:body.imgs,heads:body.heads,words:(root.textContent.match(/\S+/g)||[]).length};
}
function extractFromFragment(html,url,fm,opts){
  const doc=new DOMParser().parseFromString('<!doctype html><body>'+html,'text/html');
  const body=serializeBody(doc.body,url,opts,opts.n||1);
  return {title:fm.title||'',subtitle:'',site:fm.site||host(url),author:fm.author||'',date:fm.date||'',lang:fm.lang||'',paywalled:false,url,html:body.html,imgs:body.imgs,heads:body.heads,words:(doc.body.textContent.match(/\S+/g)||[]).length};
}

/* =============== images =============== */
const IMGC=new Map();
function loadBitmap(blob){
  return createImageBitmap(blob).catch(()=>new Promise((res,rej)=>{const u=URL.createObjectURL(blob);const im=new Image();im.onload=()=>{res(im);setTimeout(()=>URL.revokeObjectURL(u),2000)};im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('decode'))};im.src=u}));
}
async function prepImage(url,prof,gray){
  let blob;
  if(/^data:/i.test(url)){blob=await (await fetch(url)).blob()}else blob=await fetchBlob(url);
  if(blob.size>14e6)throw new Error('too large');
  const bmp=await loadBitmap(blob);
  const w0=bmp.naturalWidth||bmp.width,h0=bmp.naturalHeight||bmp.height;
  if(!w0||!h0)throw new Error('empty');
  if(w0<24&&h0<24)return {skip:true};
  const s=Math.min(1,prof.imgW/w0,prof.imgH/h0);
  const w=Math.max(1,Math.round(w0*s)),h=Math.max(1,Math.round(h0*s));
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});
  x.fillStyle='#fff';x.fillRect(0,0,w,h);x.imageSmoothingQuality='high';x.drawImage(bmp,0,0,w,h);
  if(bmp.close)try{bmp.close()}catch(e){}
  if(gray){const id=x.getImageData(0,0,w,h),d=id.data;for(let i=0;i<d.length;i+=4){let v=0.299*d[i]+0.587*d[i+1]+0.114*d[i+2];v=(v-128)*1.07+128+3;v=v<0?0:v>255?255:v;d[i]=d[i+1]=d[i+2]=v}x.putImageData(id,0,0)}
  const out=await new Promise(r=>c.toBlob(r,'image/jpeg',prof.q));
  c.width=c.height=0;
  if(!out)throw new Error('encode');
  return {blob:out,w,h};
}
function getImage(url,prof,gray){
  const k=prof.id+'|'+(gray?1:0)+'|'+url;
  if(!IMGC.has(k))IMGC.set(k,prepImage(url,prof,gray).catch(e=>({fail:String(e&&e.message||e)})));
  return IMGC.get(k);
}
async function pool(tasks,limit,onDone){
  let i=0,done=0;
  const run=async()=>{while(i<tasks.length){const t=tasks[i++];await t();done++;onDone&&onDone(done,tasks.length)}};
  await Promise.all(Array.from({length:Math.min(limit,tasks.length)},run));
}

/* =============== item loading =============== */
function optsFor(n){return {widgets:S.set.wid,n}}
/* Extension only: open the page in a background tab, copy what the browser shows, close the tab.
   One tab at a time. */
let tabChain=Promise.resolve();
const canUseTab=()=>EXT&&S.set.logins!==false&&!!(chrome.tabs&&chrome.scripting);
function grabViaTab(url){
  const job=tabChain.then(async()=>{
    const tab=await chrome.tabs.create({url,active:false});
    try{
      for(let i=0;i<60;i++){await sleep(500);if((await chrome.tabs.get(tab.id)).status==='complete')break}
      await sleep(1500); // let scripts draw the article
      const [r]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>({url:location.href,title:document.title,html:'<!DOCTYPE html>\n'+document.documentElement.outerHTML})});
      const p=r&&r.result;
      if(!p||!/^https?:/i.test(p.url)||/^(just a moment|attention required|access denied|verifying)/i.test(p.title.trim()))throw new Error('blocked');
      return p;
    }finally{chrome.tabs.remove(tab.id).catch(()=>{})}
  });
  tabChain=job.catch(()=>{});
  return job;
}
const wordCount=(html,url)=>extractFromPage(html,url,optsFor(1)).words;
const THIN=80; // fewer words than this usually means the article was not really there

/* Substack's reader (substack.com/inbox/post/123, /home/post/p-123) draws posts with scripts, so
   there is no text to read there. Look up the post's own address and read that instead. */
function substackPostId(u){
  try{const x=new URL(u);if(!/^(www\.)?substack\.com$/i.test(x.hostname))return '';
    if(x.pathname==='/app-link/post')return (x.searchParams.get('post_id')||'').replace(/\D/g,'');
    return (x.pathname.match(/^\/(?:inbox\/post|home\/post|@[^/]+)\/(?:p-)?(\d+)\/?$/)||[])[1]||'';
  }catch(e){return ''}
}
async function followSubstackReader(it){
  const id=substackPostId(it.url);if(!id)return;
  let d;
  try{d=JSON.parse((await fetchText('https://substack.com/api/v1/posts/by-id/'+id)).text)}catch(e){d=null}
  const p=(d&&d.post)||{};
  if(!/^https?:\/\//i.test(p.canonical_url||''))throw new Error('Substack did not give this post’s own address. Open the post, click its title, then save that page.');
  if(it.src)return; // pasted by hand meanwhile
  it.from=it.url;it.url=p.canonical_url;
  // what was known came from the reader app, not from the post
  it.title=p.title||'';it.author=((p.publishedBylines||[])[0]||{}).name||'';
  it.site=(d.publication&&d.publication.name)||'';it.date=p.post_date||'';
}
/* the address an item has now, and the one it was saved with */
const sameLink=(i,u)=>[i.url,i.from].some(v=>v&&normUrl(v)===normUrl(u));
async function ensureSource(it){
  if(it.src)return;
  await followSubstackReader(it);
  if(it.src)return;
  const mode=S.set.source;
  const feed=it.feed;
  const feedGood=f=>f&&f.html&&f.full&&textOf(f.html).trim().length>=500&&!/(read more|continue reading|read the full|view in browser|…|\.\.\.)\s*(<[^>]*>\s*)*$/i.test(f.html.trim().slice(-200));
  if(feed&&(mode==='feed'||(mode==='auto'&&feedGood(feed)))){it.src={kind:'feed',html:feed.html,url:it.url};return}
  if(!it.url)throw new Error('This item has no address and no saved content.');
  const stop=msg=>{const e=new Error(msg);e.final=true;return e};
  let src=null,err=null;
  try{
    const u=new URL(it.url);
    if(/\.substack\.com$/i.test(u.hostname)&&(u.pathname==='/'||/^\/(archive|about)\/?$/.test(u.pathname)))throw stop('This is a publication page, not a single post. Use “Browse a feed or blog”.');
    const {text,url}=await fetchText(it.url);
    if(looksLikeFeed(text))throw stop('This address is a feed. Use “Browse a feed or blog” to choose entries.');
    src={kind:'page',html:text,url};
  }catch(e){err=e}
  if(it.src)return; // the page arrived from the extension button meanwhile
  if(err&&feed&&feed.html&&mode!=='page'){it.src={kind:'feed',html:feed.html,url:it.url,fallback:true};return}
  const had=src?wordCount(src.html,src.url):0;
  if(canUseTab()&&(err?!err.final&&err.status!==404&&err.status!==410:had<THIN)){
    try{
      const p=await grabViaTab(it.url);
      const got=wordCount(p.html,p.url);
      if(got>=THIN&&got>had)src={kind:'page',html:p.html,url:p.url};
    }catch(e){}
  }
  if(it.src)return;
  if(!src)throw err;
  it.src=src;
}
function loadItem(it){
  if(it.src&&it.status==='ready')return Promise.resolve();
  if(!it._loading)it._loading=readItem(it).finally(()=>{it._loading=null});
  return it._loading;
}
async function readItem(it){
  it.status='loading';it.error='';renderItems();
  try{await ensureSource(it);it._art=null;const a=getArticle(it);
    if(!it.title)it.title=a.title;it.author=it.author||a.author;it.site=it.site||a.site;it.date=it.date||a.date;
    it.status='ready';
    if(it.src.fallback)it.error='';
  }catch(e){it.status='error';it.error=(e.message||String(e))+(it.fid&&!it.feed?' Tip: press “Refresh feed” to reload this entry’s text from its feed.':'')}
  save();renderItems();
}
/* fetch newly added links, a couple at a time so sites are not flooded */
let fetchQueue=Promise.resolve();
function fetchItems(ids){
  const its=ids.map(id=>S.items.find(i=>i.id===id)).filter(Boolean);
  fetchQueue=fetchQueue.then(()=>pool(its.map(i=>async()=>{if(S.items.includes(i))await loadItem(i)}),2)).catch(e=>console.error(e));
  return fetchQueue;
}
function getArticle(it){
  const key=(S.set.wid?1:0)+'|'+it.src.kind;
  if(it._art&&it._key===key)return it._art;
  const o=optsFor(1);let a;
  const fm={title:it.title,author:it.author,site:it.site,date:it.date,lang:S.set.lang};
  if(it.src.kind==='feed')a=extractFromFragment(it.src.html,it.src.url||it.url,{...fm,...(it.feed||{})},o);
  else a=extractFromPage(it.src.html,it.src.url||it.url,o);
  if(it.feed){a.title=a.title||it.feed.title||'';a.author=a.author||it.feed.author||'';a.date=a.date||it.feed.date||'';a.site=a.site||it.feed.site||''}
  a.title=a.title||it.title||host(it.url)||'Untitled';
  a.site=a.site||it.site||host(it.url);
  a.lang=a.lang||S.set.lang||'';
  if(it.src.fallback)a.note='Page could not be read; the feed text was used.';
  it._art=a;it._key=key;return a;
}

/* =============== EPUB building blocks =============== */
const CSS=`@charset "utf-8";
html{margin:0;padding:0}
body{margin:0;padding:0 .2em;line-height:1.45;text-align:left;font-family:serif}
p{margin:0 0 .8em 0;padding:0;orphans:2;widows:2}
h1,h2,h3,h4,h5,h6{font-family:sans-serif;line-height:1.2;margin:1.4em 0 .5em 0;text-align:left;page-break-after:avoid;break-after:avoid}
h2{font-size:1.3em}h3{font-size:1.15em}h4,h5,h6{font-size:1em}
a{color:#000;text-decoration:underline}
blockquote{margin:.9em .3em .9em .9em;padding:0 0 0 .8em;border-left:3px solid #000;font-style:italic}
blockquote p{margin:0 0 .6em 0}
ul,ol{margin:.2em 0 .9em 0;padding-left:1.4em}
li{margin:0 0 .3em 0}
pre{white-space:pre-wrap;font-family:monospace;font-size:.78em;line-height:1.35;margin:.8em 0;padding:.5em;border:1px solid #000}
code{font-family:monospace;font-size:.88em}
hr{border:0;border-top:1px solid #000;margin:1.4em 0}
hr.short{width:30%;margin:1.1em auto;border-top:2px solid #000}
img{max-width:100%;height:auto}
.fig,figure{margin:1.1em 0;padding:0;text-align:center;page-break-inside:avoid;break-inside:avoid}
figcaption,.cap{font-size:.8em;line-height:1.3;margin:.35em 0 0 0;text-align:center;font-style:italic}
table{border-collapse:collapse;width:100%;font-size:.82em;margin:.9em 0}
td,th{border:1px solid #000;padding:.25em .35em;vertical-align:top;text-align:left}
th{font-weight:bold}
.embed,.imgnote{font-size:.85em;font-style:italic;border:1px dashed #000;padding:.4em .6em;text-align:center}
.head{margin:0 0 1.6em 0;padding:0}
.kicker{margin:0 0 1em 0;padding:.5em 0;border-top:3px double #000;border-bottom:1px solid #000;text-align:center;font-family:sans-serif;font-size:.68em;font-weight:bold;letter-spacing:.2em;text-transform:uppercase}
.title{font-family:serif;font-size:1.7em;line-height:1.14;font-weight:bold;text-align:center;margin:.25em 0 .35em 0;page-break-after:avoid;break-after:avoid}
.subtitle{text-align:center;font-style:italic;font-size:1.02em;line-height:1.3;margin:0 0 1em 0}
.byline{text-align:center;margin:.2em 0;font-size:.92em;font-weight:bold;letter-spacing:.03em}
.dateline{text-align:center;margin:.1em 0;font-size:.82em;letter-spacing:.06em}
.src{text-align:center;margin:.7em 0 0 0;font-family:sans-serif;font-size:.66em;line-height:1.3;word-break:break-all}
.end{text-align:center;margin:1.6em 0 .3em 0;letter-spacing:.6em}
.endnote{text-align:center;font-family:sans-serif;font-size:.66em;line-height:1.3;word-break:break-all;margin:0}
.cover,.pg{margin:0;padding:0;text-align:center}
.cover img{max-width:100%;max-height:100%;height:auto;width:auto}
.tp{text-align:center;padding-top:14%}
.tp-k{font-family:sans-serif;font-size:.7em;font-weight:bold;letter-spacing:.22em;text-transform:uppercase;border-top:3px double #000;border-bottom:1px solid #000;padding:.5em 0;margin:0 0 2em 0}
.tp-t{font-size:2.2em;line-height:1.1;margin:.2em 0 .3em 0;text-align:center;font-family:serif}
.tp-s{font-style:italic;margin:0 0 1em 0}
.tp-n,.tp-e{font-size:.85em;margin:.2em 0;letter-spacing:.05em}
.ct{font-size:1.5em;text-align:center;margin:.2em 0 1em 0;font-family:serif}
.ci{margin:0 0 .85em 0;padding:0 0 .6em 0;border-bottom:1px solid #000}
.ci .n{font-family:sans-serif;font-size:.75em;font-weight:bold;letter-spacing:.1em}
.ci .by{font-size:.8em;font-style:italic}
`;
function xhtml(title,lang,body,cls,extra){
  return '<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="'+esc(lang)+'" xml:lang="'+esc(lang)+'">\n<head><meta charset="utf-8"/><title>'+esc(clean(title))+'</title><link rel="stylesheet" type="text/css" href="../style.css"/></head>\n<body'+(cls?' class="'+cls+'"':'')+(extra||'')+'>\n'+body+'</body>\n</html>\n';
}
async function buildEpub(m,onProg){
  const zip=new JSZip();
  zip.file('mimetype','application/epub+zip',{compression:'STORE'});
  zip.file('META-INF/container.xml','<?xml version="1.0" encoding="UTF-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
  zip.file('OEBPS/style.css',CSS);
  const man=['<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>','<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>','<item id="css" href="style.css" media-type="text/css"/>'];
  const spine=[];
  if(m.cover){
    zip.file('OEBPS/images/cover.jpg',m.cover,{compression:'STORE'});
    man.push('<item id="cover-img" href="images/cover.jpg" media-type="image/jpeg" properties="cover-image"/>');
    zip.file('OEBPS/text/cover.xhtml',xhtml(m.title,m.lang,'<div class="cover"><img src="../images/cover.jpg" alt="Cover"/></div>\n','cover',' epub:type="cover"'));
    man.push('<item id="cover" href="text/cover.xhtml" media-type="application/xhtml+xml"/>');spine.push('<itemref idref="cover"/>');
  }
  m.images.forEach((im,i)=>{zip.file('OEBPS/images/'+im.name,im.blob,{compression:'STORE'});man.push('<item id="im'+(i+1)+'" href="images/'+im.name+'" media-type="image/jpeg"/>')});
  m.pages.forEach((p,i)=>{
    zip.file('OEBPS/text/'+p.file,xhtml(p.title,p.lang||m.lang,p.html,p.cls));
    man.push('<item id="p'+(i+1)+'" href="text/'+p.file+'" media-type="application/xhtml+xml"/>');spine.push('<itemref idref="p'+(i+1)+'"/>');
  });
  const mod=new Date().toISOString().replace(/\.\d+Z$/,'Z');
  const dc=(n,v)=>v?'<dc:'+n+'>'+esc(clean(v))+'</dc:'+n+'>\n':'';
  zip.file('OEBPS/content.opf','<?xml version="1.0" encoding="UTF-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="'+esc(m.lang)+'">\n<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">\n<dc:identifier id="bookid">urn:uuid:'+m.uuid+'</dc:identifier>\n'+dc('title',m.title)+dc('creator',m.creator)+dc('publisher',m.publisher)+dc('date',m.date)+dc('source',m.source)+'<dc:language>'+esc(m.lang)+'</dc:language>\n<meta property="dcterms:modified">'+mod+'</meta>\n'+(m.cover?'<meta name="cover" content="cover-img"/>\n':'')+'</metadata>\n<manifest>\n'+man.join('\n')+'\n</manifest>\n<spine toc="ncx">\n'+spine.join('\n')+'\n</spine>\n'+(m.cover?'<guide><reference type="cover" title="Cover" href="text/cover.xhtml"/></guide>\n':'')+'</package>\n');
  const link=(n,a)=>'text/'+n.file+(a?'#'+a:'');
  const li=n=>{let s='<li><a href="'+link(n)+'">'+esc(clean(n.title))+'</a>';
    if(n.kids&&n.kids.length)s+='<ol>'+n.kids.map(k=>'<li><a href="'+link(n,k.id)+'">'+esc(clean(k.text))+'</a></li>').join('')+'</ol>';return s+'</li>'};
  zip.file('OEBPS/nav.xhtml','<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="'+esc(m.lang)+'" xml:lang="'+esc(m.lang)+'">\n<head><meta charset="utf-8"/><title>Contents</title></head>\n<body>\n<nav epub:type="toc" id="toc"><h1>Contents</h1>\n<ol>\n'+m.nav.map(li).join('\n')+'\n</ol></nav>\n<nav epub:type="landmarks" hidden="hidden"><ol>'+(m.cover?'<li><a epub:type="cover" href="text/cover.xhtml">Cover</a></li>':'')+'<li><a epub:type="bodymatter" href="'+link(m.nav[0])+'">Start reading</a></li></ol></nav>\n</body>\n</html>\n');
  let po=0;
  const np=n=>{po++;let s='<navPoint id="np'+po+'" playOrder="'+po+'"><navLabel><text>'+esc(clean(n.title))+'</text></navLabel><content src="'+link(n)+'"/>';
    for(const k of (n.kids||[])){po++;s+='<navPoint id="np'+po+'" playOrder="'+po+'"><navLabel><text>'+esc(clean(k.text))+'</text></navLabel><content src="'+link(n,k.id)+'"/></navPoint>'}return s+'</navPoint>'};
  zip.file('OEBPS/toc.ncx','<?xml version="1.0" encoding="UTF-8"?>\n<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">\n<head><meta name="dtb:uid" content="urn:uuid:'+m.uuid+'"/><meta name="dtb:depth" content="2"/><meta name="dtb:totalPageCount" content="0"/><meta name="dtb:maxPageNumber" content="0"/></head>\n<docTitle><text>'+esc(clean(m.title))+'</text></docTitle>\n<navMap>\n'+m.nav.map(np).join('\n')+'\n</navMap>\n</ncx>\n');
  return zip.generateAsync({type:'blob',mimeType:'application/epub+zip',compression:'DEFLATE',compressionOptions:{level:6}},md=>onProg&&onProg(md.percent/100));
}

/* ---- cover ---- */
function wrapLines(x,text,maxW,maxLines){
  const words=String(text).split(/\s+/).filter(Boolean);const lines=[];let cur='';
  for(const w of words){const t=cur?cur+' '+w:w;if(x.measureText(t).width>maxW&&cur){lines.push(cur);cur=w}else cur=t}
  if(cur)lines.push(cur);
  if(lines.length>maxLines){const keep=lines.slice(0,maxLines);let l=keep[maxLines-1];while(x.measureText(l+'…').width>maxW&&l.length>1)l=l.slice(0,-1);keep[maxLines-1]=l.replace(/\s+$/,'')+'…';return keep}
  return lines;
}
async function classicCover(c,prof){
  const W=prof.w,H=prof.h,u=W/528;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
  const gray=prof.gray;
  const bg=x.createLinearGradient(0,0,W,H);
  if(gray){bg.addColorStop(0,'#f4f4f4');bg.addColorStop(.5,'#e4e4e4');bg.addColorStop(1,'#f8f8f8')}else{bg.addColorStop(0,'#cfeeff');bg.addColorStop(.5,'#e4dcff');bg.addColorStop(1,'#fff0c9')}
  x.fillStyle=bg;x.fillRect(0,0,W,H);
  const ink=gray?'#000':'#10264a';
  // bubbles
  const bub=(cx,cy,r)=>{
    const g=x.createRadialGradient(cx-r*.35,cy-r*.4,r*.05,cx,cy,r);
    g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.35,'rgba(255,255,255,.25)');g.addColorStop(.8,gray?'rgba(0,0,0,.07)':'rgba(70,150,235,.16)');g.addColorStop(1,'rgba(255,255,255,.6)');
    x.fillStyle=g;x.beginPath();x.arc(cx,cy,r,0,Math.PI*2);x.fill();
    x.lineWidth=2*u;x.strokeStyle=gray?'rgba(0,0,0,.55)':'rgba(255,255,255,.95)';x.stroke();
    x.beginPath();x.arc(cx,cy,r*.82,Math.PI*1.12,Math.PI*1.62);x.lineWidth=3*u;x.strokeStyle='rgba(255,255,255,.95)';x.stroke();
  };
  bub(W*.84,H*.14,W*.17);bub(W*.12,H*.84,W*.2);bub(W*.78,H*.8,W*.075);bub(W*.2,H*.2,W*.06);
  const star=(cx,cy,r)=>{x.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,rr=i%2?r*.28:r;x.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr)}x.closePath();x.fillStyle=gray?'#000':'#ffb000';x.fill();x.lineWidth=1.5*u;x.strokeStyle='#fff';x.stroke()};
  star(W*.2,H*.12,16*u);star(W*.9,H*.62,11*u);star(W*.1,H*.5,9*u);
  // glass card
  const mx=34*u,cy0=H*.2,cy1=H*.8;
  x.save();x.shadowColor='rgba(0,0,0,.25)';x.shadowBlur=24*u;x.shadowOffsetY=8*u;
  const rr=(x0,y0,w,h,r)=>{x.beginPath();x.moveTo(x0+r,y0);x.arcTo(x0+w,y0,x0+w,y0+h,r);x.arcTo(x0+w,y0+h,x0,y0+h,r);x.arcTo(x0,y0+h,x0,y0,r);x.arcTo(x0,y0,x0+w,y0,r);x.closePath()};
  rr(mx,cy0,W-2*mx,cy1-cy0,26*u);x.fillStyle='rgba(255,255,255,.72)';x.fill();x.restore();
  rr(mx,cy0,W-2*mx,cy1-cy0,26*u);x.lineWidth=3*u;x.strokeStyle=ink;x.stroke();
  rr(mx+8*u,cy0+8*u,W-2*mx-16*u,cy1-cy0-16*u,20*u);x.lineWidth=1*u;x.stroke();
  const tw=W-2*mx-56*u;
  x.fillStyle=ink;x.textAlign='center';x.textBaseline='alphabetic';
  const setLS=v=>{try{x.letterSpacing=v}catch(e){}};
  const KF='700 '+(15*u)+'px "Trebuchet MS",Verdana,sans-serif';
  x.font=KF;setLS(3.5*u+'px');
  const kl=wrapLines(x,String(c.kicker||'').toUpperCase(),tw-24*u,2);setLS('0px');
  let fs=46*u,lines;
  do{x.font='700 '+fs+'px Georgia,"Times New Roman",serif';lines=wrapLines(x,c.title,tw,6);fs-=2*u}while(lines.length>(fs>30*u?4:6)&&fs>26*u);
  const tfs=fs+2*u;
  x.font='italic '+(21*u)+'px Georgia,serif';
  const sl=c.sub?wrapLines(x,c.sub,tw,3):[];
  const FOOT=c.foot?72*u:0;
  const blockH=kl.length*20*u+10*u+3*u+44*u+lines.length*tfs*1.16+(sl.length?10*u+sl.length*27*u:0);
  let y=cy0+((cy1-cy0-FOOT)-blockH)/2+16*u;
  x.font=KF;setLS(3.5*u+'px');for(const l of kl){x.fillText(l,W/2,y);y+=20*u}setLS('0px');
  y+=10*u;x.fillRect(W/2-34*u,y,68*u,3*u);y+=44*u;
  x.font='700 '+tfs+'px Georgia,"Times New Roman",serif';
  for(const l of lines){x.fillText(l,W/2,y);y+=tfs*1.16}
  if(sl.length){y+=10*u;x.font='italic '+(21*u)+'px Georgia,serif';for(const l of sl){x.fillText(l,W/2,y);y+=27*u}}
  if(c.foot){x.font='700 '+(18*u)+'px "Trebuchet MS",Verdana,sans-serif';const fy=cy1-30*u;x.fillRect(W/2-34*u,fy-32*u,68*u,3*u);wrapLines(x,c.foot,tw,2).forEach((l,i)=>x.fillText(l,W/2,fy+i*22*u))}
  const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',.88));cv.width=cv.height=0;return blob;
}

/* ---- brutalist designs and the reader's own image ---- */
const COVERS=[['classic','Classic'],['slab','Slab'],['letter','Big letter'],['grid','Grid']];
const OWN_KEY='clearleaf.cover';
let ownCover='';
const HEAVY='"Arial Black","Helvetica Neue","Liberation Sans",Arial,sans-serif';
const MONO='"Courier New","Liberation Mono",monospace';
/* largest text size at which the words fit the box; a word is split only if the text would otherwise get small */
function fitText(x,text,weight,family,w,h,max,min,lh){
  const words=String(text||'').split(/\s+/).filter(Boolean);
  for(let fs=max;;fs=Math.max(min,fs*.93)){
    x.font=weight+' '+fs+'px '+family;
    const last=fs<=min,split=last||fs<=max*.4,lines=[];let cur='',wide=false;
    for(let word of words){
      if(x.measureText(word).width>w){
        wide=true;
        if(split){if(cur){lines.push(cur);cur=''}let part='';for(const ch of word){if(x.measureText(part+ch).width>w&&part){lines.push(part);part=ch}else part+=ch}word=part}
      }
      const t=cur?cur+' '+word:word;
      if(cur&&x.measureText(t).width>w){lines.push(cur);cur=word}else cur=t;
    }
    if(cur)lines.push(cur);
    const room=Math.max(1,Math.floor(h/(fs*lh)));
    if(!last&&((wide&&!split)||lines.length>room))continue;
    if(lines.length>room){lines.length=room;let l=lines[room-1];while(l.length>1&&x.measureText(l+'…').width>w)l=l.slice(0,-1);lines[room-1]=l+'…'}
    return {lines,fs,step:fs*lh,height:lines.length*fs*lh};
  }
}
function drawFit(x,f,left,top){f.lines.forEach((l,i)=>x.fillText(l,left,top+i*f.step))}
const BRUTAL={
  /* black bands top and bottom, title shouting in between */
  slab(x,c,W,H,u,gray){
    const pad=30*u,tw=W-2*pad;
    x.fillStyle=gray?'#fff':'#ffe500';x.fillRect(0,0,W,H);
    x.fillStyle='#000';x.fillRect(0,0,W,112*u);x.fillRect(0,H-176*u,W,176*u);
    x.fillRect(pad,H-204*u,tw,12*u);
    drawFit(x,fitText(x,String(c.title).toLocaleUpperCase(),'900',HEAVY,tw,H-366*u,156*u,30*u,1.02),pad,138*u);
    x.fillStyle='#fff';
    const k=fitText(x,String(c.kicker||'').toLocaleUpperCase(),'700',MONO,tw,70*u,30*u,18*u,1.15);
    drawFit(x,k,pad,(112*u-k.height)/2+2*u);
    let y=H-150*u;
    if(c.sub){const s=fitText(x,c.sub,'700',HEAVY,tw,62*u,24*u,18*u,1.2);drawFit(x,s,pad,y);y+=s.height+14*u}
    if(c.foot)drawFit(x,fitText(x,c.foot,'700',MONO,tw,H-24*u-y,23*u,17*u,1.25),pad,y);
  },
  /* one enormous initial running off the page, a hard-edged label over it */
  letter(x,c,W,H,u,gray){
    x.fillStyle=gray?'#000':'#1f35ff';x.fillRect(0,0,W,H);
    const first=(String(c.title).match(/[\p{L}\p{N}]/u)||['A'])[0].toLocaleUpperCase();
    x.fillStyle='#fff';x.font='900 '+(H*.82)+'px '+HEAVY;x.textAlign='center';
    x.fillText(first,W*.6,-H*.06);x.textAlign='left';
    const m=28*u,pad=22*u,bw=W-2*m-12*u,tw=bw-2*pad;
    const k=fitText(x,String(c.kicker||'').toLocaleUpperCase(),'700',MONO,tw,56*u,22*u,16*u,1.2);
    const t=fitText(x,c.title,'900',HEAVY,tw,H*.34,82*u,24*u,1.08);
    const foot=[c.sub,c.foot].filter(Boolean).join(' / ');
    const f=foot?fitText(x,foot,'700',MONO,tw,66*u,19*u,15*u,1.25):null;
    const bh=pad+k.height+16*u+t.height+(f?20*u+f.height:0)+pad;
    const top=H-m-12*u-bh;
    x.fillStyle=gray?'#8c8c8c':'#000';x.fillRect(m+12*u,top+12*u,bw,bh);
    x.fillStyle='#fff';x.fillRect(m,top,bw,bh);
    x.lineWidth=6*u;x.strokeStyle='#000';x.strokeRect(m,top,bw,bh);
    x.fillStyle='#000';let y=top+pad;
    x.font='700 '+k.fs+'px '+MONO;drawFit(x,k,m+pad,y);y+=k.height+6*u;
    x.fillRect(m+pad,y,tw,4*u);y+=10*u;
    x.font='900 '+t.fs+'px '+HEAVY;drawFit(x,t,m+pad,y);y+=t.height+20*u;
    if(f){x.font='700 '+f.fs+'px '+MONO;drawFit(x,f,m+pad,y)}
  },
  /* ruled like a ledger, with one striped block */
  grid(x,c,W,H,u,gray){
    const r=12*u,pad=26*u,top=124*u,low=H-212*u,mid=W*.38;
    x.fillStyle='#fff';x.fillRect(0,0,W,H);
    x.save();x.beginPath();x.rect(0,low,mid,H-low);x.clip();
    x.fillStyle=gray?'#fff':'#ff3b1f';x.fillRect(0,low,mid,H-low);
    x.strokeStyle='#000';x.lineWidth=16*u;
    for(let i=-H;i<mid+H;i+=40*u){x.beginPath();x.moveTo(i,H);x.lineTo(i+(H-low),low);x.stroke()}
    x.restore();
    x.fillStyle='#000';
    x.fillRect(0,0,W,r);x.fillRect(0,H-r,W,r);x.fillRect(0,0,r,H);x.fillRect(W-r,0,r,H);
    x.fillRect(0,top,W,r);x.fillRect(0,low,W,r);x.fillRect(mid,low,r,H-low);
    const k=fitText(x,String(c.kicker||'').toLocaleUpperCase(),'700',MONO,W-2*pad,top-34*u,34*u,19*u,1.15);
    drawFit(x,k,pad,r+(top-r-k.height)/2+2*u);
    const t=fitText(x,c.title,'900',HEAVY,W-2*pad,low-top-r-2*pad-(c.sub?72*u:0),140*u,28*u,1.06);
    drawFit(x,t,pad,top+r+pad);
    if(c.sub)drawFit(x,fitText(x,c.sub,'700',MONO,W-2*pad,62*u,22*u,17*u,1.25),pad,low-76*u);
    if(c.foot){const fx=mid+r+18*u;drawFit(x,fitText(x,c.foot.split(' · ').join(' / '),'700',MONO,W-r-18*u-fx,H-low-60*u,24*u,16*u,1.3),fx,low+r+22*u)}
  }
};
async function drawOwnCover(x,W,H,gray){
  const bmp=await loadBitmap(await (await fetch(ownCover)).blob());
  const w0=bmp.naturalWidth||bmp.width,h0=bmp.naturalHeight||bmp.height,s=Math.min(W/w0,H/h0);
  x.fillStyle='#fff';x.fillRect(0,0,W,H);x.imageSmoothingQuality='high';
  x.drawImage(bmp,(W-w0*s)/2,(H-h0*s)/2,w0*s,h0*s);
  if(gray){const id=x.getImageData(0,0,W,H),d=id.data;for(let i=0;i<d.length;i+=4){const v=0.299*d[i]+0.587*d[i+1]+0.114*d[i+2];d[i]=d[i+1]=d[i+2]=v}x.putImageData(id,0,0)}
}
async function makeCover(c,prof,style){
  style=style||S.set.coverStyle;
  if(style==='own'&&!ownCover)style='classic';
  if(style!=='own'&&!BRUTAL[style])return classicCover(c,prof);
  const cv=document.createElement('canvas');cv.width=prof.w;cv.height=prof.h;const x=cv.getContext('2d',{willReadFrequently:style==='own'});
  x.textAlign='left';x.textBaseline='top';
  if(style==='own')await drawOwnCover(x,prof.w,prof.h,prof.gray&&S.set.gray);
  else BRUTAL[style](x,c,prof.w,prof.h,prof.w/528,prof.gray);
  const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',.9));cv.width=cv.height=0;return blob;
}
/* shrink the upload before keeping it, so it fits in browser storage */
async function setOwnCover(file){
  const bmp=await loadBitmap(file);
  const w0=bmp.naturalWidth||bmp.width,h0=bmp.naturalHeight||bmp.height;
  if(!w0||!h0)throw new Error('empty');
  const s=Math.min(1,1200/w0,1800/h0),cv=document.createElement('canvas');
  cv.width=Math.max(1,Math.round(w0*s));cv.height=Math.max(1,Math.round(h0*s));
  const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.imageSmoothingQuality='high';x.drawImage(bmp,0,0,cv.width,cv.height);
  ownCover=cv.toDataURL('image/jpeg',.9);
  try{localStorage.setItem(OWN_KEY,ownCover);return true}catch(e){return false}
}
function pickCover(style){S.set.coverStyle=style;save();renderCoverPreview()}
let thumbSeq=0;const thumbUrls={};
async function renderCoverChoices(c,prof){
  const seq=++thumbSeq,small={...prof,w:132,h:Math.round(132*prof.h/prof.w)};
  const cur=S.set.coverStyle==='own'&&!ownCover?'classic':S.set.coverStyle;
  $('#coverPick').hidden=!S.set.cover;
  $$('#coverPick [data-cover]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cover===cur)));
  $('#ownTools').hidden=!ownCover;
  const own=$('#coverPick [data-cover=own] img');own.hidden=!ownCover;if(ownCover)own.src=ownCover;
  if(!S.set.cover)return;
  for(const [id] of COVERS){
    const b=await makeCover(c,small,id);if(seq!==thumbSeq)return;
    if(thumbUrls[id])URL.revokeObjectURL(thumbUrls[id]);
    thumbUrls[id]=URL.createObjectURL(b);$('#coverPick [data-cover='+id+'] img').src=thumbUrls[id];
  }
}

/* ---- article page ---- */
function articleHtml(a,imgState,cfg){
  const lang=a.lang||cfg.lang;
  const k=a.site?'<p class="kicker">'+esc(clean(a.site))+'</p>\n':'';
  let h='<div class="head">\n'+k+'<h1 class="title">'+esc(clean(a.title))+'</h1>\n';
  if(a.subtitle)h+='<p class="subtitle">'+esc(clean(a.subtitle))+'</p>\n';
  if(a.author)h+='<p class="byline">By '+esc(clean(a.author))+'</p>\n';
  const d=fmtDate(a.date,lang);if(d)h+='<p class="dateline">'+esc(d)+'</p>\n';
  h+='<hr class="short"/>\n';
  if(a.url&&/^https?:/.test(a.url))h+='<p class="src"><a href="'+esc(a.url)+'">'+esc(host(a.url)+(new URL(a.url).pathname.length>1?new URL(a.url).pathname:''))+'</a></p>\n';
  h+='</div>\n';
  let body=a.html;
  body=body.replace(/\[\[IMG:(\d+)\]\]/g,(m,i)=>{
    const im=a.imgs[+i];const st=imgState.get(a.imgs[+i].url);
    const alt=esc(clean(im.alt||''));
    if(st&&st.name)return '<img src="../images/'+st.name+'" alt="'+alt+'"/>';
    const u=im.url;
    return '</p>'.slice(0,0)+'<span class="imgnote">[Picture'+(im.alt?': '+alt:'')+(/^https?:/.test(u)?' – <a href="'+esc(u)+'">view online</a>':'')+']</span>';
  });
  h+=body;
  h+='<p class="end">· · ·</p>\n';
  if(a.url&&/^https?:/.test(a.url))h+='<p class="endnote">Source: <a href="'+esc(a.url)+'">'+esc(a.url)+'</a></p>\n';
  return h;
}

/* =============== build orchestration =============== */
function status(t,err){const s=$('#status');s.textContent=t||'';s.style.color=err?'var(--warn)':''}
function progress(f){const b=$('#bar');b.hidden=f==null;if(f!=null)$('#barFill').style.width=Math.round(Math.min(1,Math.max(0,f))*100)+'%'}
const cancelled=()=>{if(S.cancel)throw new Error('cancelled')};
function selectedItems(){return S.items.filter(i=>S.sel.has(i.id))}

async function prepareArticle(it,prof,cfg,tick){
  await loadItem(it);
  if(it.status!=='ready')throw new Error(it.error||'Could not load');
  const a=getArticle(it);
  const state=new Map();
  if(cfg.img){
    const urls=[...new Set(a.imgs.map(i=>i.url))];
    const tasks=urls.map(u=>async()=>{const r=await getImage(u,prof,cfg.gray);state.set(u,r)});
    await pool(tasks,4,()=>tick&&tick());
  }
  return {a,state};
}

function nameImages(a,state,counter,images){
  const out=new Map();
  for(const [u,r] of state){
    if(r&&r.blob&&!out.has(u)){const name='img'+pad(++counter.n,4)+'.jpg';out.set(u,{name});images.push({name,blob:r.blob})}
    else if(r&&r.skip)out.set(u,{skip:true});
  }
  // tiny skipped images vanish quietly
  return out;
}
function stripSkipped(a,names){
  a.imgs.forEach((im,i)=>{const st=names.get(im.url);if(st&&st.skip)a.html=a.html.split('[[IMG:'+i+']]').join('')});
}

async function buildEach(items,prof,cfg){
  const outs=[];let n=0;
  for(const it of items){
    cancelled();n++;
    status('Reading '+n+' of '+items.length+': '+(it.title||it.url||'article')+' …');progress((n-1)/items.length);
    try{
      const {a,state}=await prepareArticle(it,prof,cfg);
      const images=[],counter={n:0};
      const names=nameImages(a,state,counter,images);
      const art={...a,html:a.html};stripSkipped(art,names);
      const lang=a.lang||cfg.lang||'en';
      const html=articleHtml(art,names,{lang});
      const m={title:a.title,creator:a.author,publisher:a.site,date:(a.date||'').slice(0,10)||'',source:a.url,lang:validLang(lang),uuid:uuid(),
        cover:cfg.cover?await makeCover({kicker:a.site||'Article',title:a.title,sub:a.subtitle||'',foot:[a.author,fmtDate(a.date,lang)].filter(Boolean).join(' · ')},prof):null,
        images,pages:[{file:'article.xhtml',title:a.title,html,lang:validLang(lang)}],
        nav:[{file:'article.xhtml',title:a.title,kids:cfg.head?a.heads.filter(h=>h.level<=3).map(h=>({id:h.id,text:h.text})):[]}]};
      const blob=await buildEpub(m);
      const fails=[...state.values()].filter(r=>r&&r.fail).length;
      outs.push({name:fileSafe(a.title+(a.site?' - '+a.site:''))+'.epub',blob,title:a.title,notes:fails?fails+' picture'+(fails>1?'s':'')+' could not be saved':'',warn:a.paywalled?'May be a paid post: only the public part was available.':''});
    }catch(e){if(e.message==='cancelled')throw e;outs.push({error:true,title:it.title||it.url,msg:e.message})}
    progress(n/items.length);
  }
  return outs;
}
function validLang(l){l=(l||'').trim();return /^[A-Za-z]{2,3}(-[A-Za-z0-9]+)*$/.test(l)?l:'en'}

async function buildMagazine(items,prof,cfg){
  const issueDate=new Date();
  const title=cfg.mTitle||'My reading';
  const arts=[];const images=[],counter={n:0};let n=0;const warns=[];
  for(const it of items){
    cancelled();n++;
    status('Reading '+n+' of '+items.length+': '+(it.title||it.url||'article')+' …');progress(0.85*(n-1)/items.length);
    try{
      const {a,state}=await prepareArticle(it,prof,cfg);
      const names=nameImages(a,state,counter,images);
      const art={...a};stripSkipped(art,names);
      arts.push({a:art,names});
      const fails=[...state.values()].filter(r=>r&&r.fail).length;
      if(fails)warns.push('“'+a.title+'”: '+fails+' picture'+(fails>1?'s':'')+' could not be saved.');
      if(a.paywalled)warns.push('“'+a.title+'” may be a paid post: only the public part was available.');
    }catch(e){if(e.message==='cancelled')throw e;warns.push('Skipped “'+(it.title||it.url)+'”: '+e.message)}
  }
  if(!arts.length)throw new Error('None of the selected articles could be loaded.');
  cancelled();
  const langs={};arts.forEach(x=>{const l=validLang(x.a.lang||cfg.lang);langs[l]=(langs[l]||0)+1});
  const lang=Object.entries(langs).sort((p,q)=>q[1]-p[1])[0][0];
  const dstr=fmtDate(issueDate,lang);
  const pages=[],nav=[];
  const tp='<div class="tp">\n<p class="tp-k">'+esc(cfg.mSub?clean(cfg.mSub):'Reading collection')+'</p>\n<h1 class="tp-t">'+esc(clean(title))+'</h1>\n'+(cfg.mSub?'':'')+'<hr class="short"/>\n<p class="tp-n">'+arts.length+' article'+(arts.length>1?'s':'')+'</p>\n<p class="tp-n">'+esc(dstr)+'</p>\n'+(cfg.mEd?'<p class="tp-e">Edited by '+esc(clean(cfg.mEd))+'</p>\n':'')+'</div>\n';
  pages.push({file:'title.xhtml',title:title,html:tp,lang});
  nav.push({file:'title.xhtml',title:title,kids:[]});
  const ct='<h1 class="ct">Contents</h1>\n'+arts.map((x,i)=>'<p class="ci"><span class="n">'+pad(i+1,2)+'</span> <a href="a'+pad(i+1,3)+'.xhtml">'+esc(clean(x.a.title))+'</a><br/><span class="by">'+esc(clean([x.a.author,x.a.site].filter(Boolean).join(' · ')))+'</span></p>').join('\n')+'\n';
  pages.push({file:'contents.xhtml',title:'Contents',html:ct,lang});
  nav.push({file:'contents.xhtml',title:'Contents',kids:[]});
  arts.forEach((x,i)=>{
    const l=validLang(x.a.lang||lang);
    const file='a'+pad(i+1,3)+'.xhtml';
    pages.push({file,title:x.a.title,html:articleHtml(x.a,x.names,{lang:l}),lang:l});
    nav.push({file,title:x.a.title,kids:cfg.head?x.a.heads.filter(h=>h.level<=3).map(h=>({id:h.id,text:h.text})):[]});
  });
  status('Making the cover …');progress(0.9);
  const creators=cfg.mEd||'';
  const m={title,creator:creators,publisher:'',date:issueDate.toISOString().slice(0,10),source:'',lang,uuid:uuid(),
    cover:cfg.cover?await makeCover({kicker:cfg.mSub||'Magazine',title,sub:'',foot:arts.length+' articles · '+dstr},prof):null,
    images,pages,nav};
  status('Packing the magazine …');
  const blob=await buildEpub(m,f=>progress(0.9+0.1*f));
  return [{name:fileSafe(title)+'.epub',blob,title,notes:arts.length+' articles',warns}];
}

async function build(){
  if(S.busy)return;
  const items=selectedItems();
  if(!items.length){status('Select at least one article first.',true);return}
  readSettings();
  const prof=DEVICES[S.set.device]||DEVICES.x3;
  const cfg={cover:S.set.cover,img:S.set.img,gray:S.set.gray&&prof.gray,head:S.set.head,lang:S.set.lang||'en',mTitle:($('#mTitle').value||'').trim(),mSub:($('#mSub').value||'').trim(),mEd:($('#mEd').value||'').trim()};
  if(S.set.mode==='mag'&&!cfg.mTitle){cfg.mTitle=defaultMagTitle();$('#mTitle').value=cfg.mTitle}
  S.busy=true;S.cancel=false;S.outputs=[];renderOuts();$('#notes').innerHTML='';
  $('#bBuild').disabled=true;$('#bStop').hidden=false;progress(0);
  try{
    const outs=S.set.mode==='mag'?await buildMagazine(items,prof,cfg):await buildEach(items,prof,cfg);
    S.outputs=outs.filter(o=>!o.error);
    const bad=outs.filter(o=>o.error);
    const notes=[];
    bad.forEach(b=>notes.push({t:'Could not make “'+b.title+'”: '+b.msg,warn:1}));
    outs.forEach(o=>{if(o.warn)notes.push({t:'“'+o.title+'”: '+o.warn,warn:1});(o.warns||[]).forEach(w=>notes.push({t:w,warn:1}))});
    $('#notes').innerHTML=notes.map(x=>'<div class="note">'+esc(x.t)+'</div>').join('');
    progress(1);status(S.outputs.length?'Done. '+S.outputs.length+' EPUB'+(S.outputs.length>1?'s':'')+' ready below.':'Nothing could be made.',!S.outputs.length);
    renderOuts();
  }catch(e){
    if(e.message==='cancelled')status('Stopped.');else{console.error(e);status('Something went wrong: '+(e.message||e),true)}
    progress(null);
  }finally{
    S.busy=false;$('#bBuild').disabled=false;$('#bStop').hidden=true;setTimeout(()=>{if(!S.busy)progress(null)},900);
  }
}
function defaultMagTitle(){
  const f=S.folders.find(f=>f.id===S.view)||feedOfView();
  const d=new Date().toLocaleDateString(undefined,{month:'long',year:'numeric'});
  return (f?(f.name||f.title||host(f.url)):(window.epT?epT('My reading'):'My reading'))+' · '+d;
}

/* =============== rendering =============== */
function visible(){
  const q=S.q.trim().toLowerCase();
  const fv=feedOfView();
  let list=S.items.filter(i=>(fv?i.fid===fv.id:inLib(i)&&(S.view==='all'||(S.view==='inbox'?!i.folderId:i.folderId===S.view)))&&(!q||((i.title||'')+' '+i.url+' '+(i.author||'')+' '+(i.site||'')).toLowerCase().includes(q)));
  if(fv)list=list.slice().sort((x,y)=>(Date.parse(y.date)||0)-(Date.parse(x.date)||0));
  return list;
}
const inLib=i=>!i.fid||i.kept;
const feedOfView=()=>S.view&&S.view.slice(0,2)==='f:'?S.feeds.find(f=>f.id===S.view.slice(2)):null;
function folderOptions(sel,withAll){
  const cur=sel.value;
  sel.innerHTML='<option value="">Inbox</option>'+S.folders.map(f=>'<option value="'+f.id+'">'+esc(f.name)+'</option>').join('');
  if(cur&&[...sel.options].some(o=>o.value===cur))sel.value=cur;
}
function renderFolders(){
  const cnt=id=>S.items.filter(i=>inLib(i)&&(id==='all'?true:id==='inbox'?!i.folderId:i.folderId===id)).length;
  const rows=[['all','All reading'],['inbox','Inbox'],...S.folders.map(f=>[f.id,f.name])];
  $('#folders').innerHTML=rows.map(([id,nm])=>'<li><button type="button" class="fold'+(S.view===id?' on':'')+'" data-view="'+esc(id)+'" aria-current="'+(S.view===id)+'"><span>'+esc(nm)+'</span><span class="n">'+cnt(id)+'</span></button></li>').join('');
  const custom=S.folders.find(f=>f.id===S.view);
  const fv=feedOfView();
  $('#feeds').innerHTML=S.feeds.map(f=>'<li><button type="button" class="fold feed'+(S.view==='f:'+f.id?' on':'')+'" data-view="f:'+esc(f.id)+'" aria-current="'+(S.view==='f:'+f.id)+'"><span>'+esc(f.title||host(f.url))+'</span><span class="n">'+S.items.filter(i=>i.fid===f.id).length+'</span></button></li>').join('');
  $('#feedsHint').hidden=!!S.feeds.length;
  $('#folderTools').innerHTML=fv?'<button class="btn sm" type="button" data-fa="refresh">Refresh feed</button><button class="btn sm" type="button" data-fa="latest">Select latest 10</button><button class="btn sm" type="button" data-fa="unsub">Unsubscribe</button>':custom?'<button class="btn sm" type="button" data-fa="rename">Rename</button><button class="btn sm" type="button" data-fa="delete">Delete folder</button><button class="btn sm" type="button" data-fa="selectall">Select its articles</button>':'';
  [$('#addTo'),$('#moveTo'),$('#feedTo'),$('#srcTo')].forEach(s=>folderOptions(s));
  if(custom)for(const s of [$('#addTo'),$('#feedTo'),$('#srcTo')])s.value=S.view;
  const mv=$('#moveTo');mv.options[0].textContent='Move to Inbox';[...mv.options].forEach(o=>{if(o.value)o.textContent='Move to '+o.textContent});
  const name=fv?(fv.title||host(fv.url)):S.view==='all'?'All reading':S.view==='inbox'?'Inbox':(custom?custom.name:'');
  $('#listTitle').textContent=name;
}
const ico=d=>'<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
const CHIPS={idle:[ico('<circle cx="8" cy="8" r="5"/>'),'Not fetched'],loading:['…','Fetching'],ready:[ico('<path d="M3 8.5l3.2 3.2L13 4.8"/>'),'Ready'],error:[ico('<path d="M4 4l8 8M12 4l-8 8"/>'),'Problem']};
function chip(it){
  const st=CHIPS[it.status]?it.status:'idle';
  return '<span class="chip '+st+'"><span class="ic" aria-hidden="true">'+CHIPS[st][0]+'</span>'+CHIPS[st][1]+'</span>';
}
/* thumbnail: the article's first picture if it has been read, otherwise a duotone tile */
function thumb(it){
  const tone=[...it.id].reduce((n,c)=>n+c.charCodeAt(0),0)%4;
  const im=S.set.img&&it._art&&it._art.imgs[0];
  return '<div class="thumb t'+tone+'" aria-hidden="true">'+(im?'<img src="'+esc(im.url)+'" alt="" loading="lazy" referrerpolicy="no-referrer">':'')+'</div>';
}
function tags(it){
  const a=it.status==='ready'&&it._art;if(!a)return '';
  const t=[];
  if(a.words)t.push(Math.max(1,Math.round(a.words/230))+' min');
  if(a.imgs.length)t.push(a.imgs.length+' picture'+(a.imgs.length>1?'s':''));
  return t.map(x=>'<span class="tag">'+x+'</span>').join('');
}
function srcBox(it){
  if(!it.url||it.local||it.status!=='error')return '';
  if(EXT)return '<div class="srcbox" role="group" aria-label="If this page will not load"><b>Could not fetch this page. If it will not load:</b>'+
   '<a class="btn sm" href="'+esc(it.url)+'" target="_blank" rel="noopener noreferrer">① Open the page ↗</a><span class="or">then press the E-Publisher button on it, or</span>'+
   '<button class="btn sm primary" type="button" data-act="src">Paste its source…</button></div>';
  return '<div class="srcbox" role="group" aria-label="Page source for this link"><b>Could not fetch this page. If it will not load, use the page source:</b>'+
   '<a class="btn sm" href="'+esc(it.url)+'" target="_blank" rel="noopener noreferrer">① Open the page ↗</a><span class="or">then copy its source (Ctrl/Cmd+U, select all, copy) and</span>'+
   '<button class="btn sm primary" type="button" data-act="src">② Paste the source here…</button></div>';
}
function renderItems(){
  const list=visible();
  const order=selectedItems().map(i=>i.id);
  const nSel=list.filter(i=>S.sel.has(i.id)).length;
  $('#listCount').textContent=list.length+' link'+(list.length===1?'':'s')+' · '+nSel+' selected';
  if(!list.length){
    const [text,act,label]=feedOfView()&&!S.q?['No entries yet.','refresh','Refresh feed']:S.q?['Nothing matches that search.','clear','Clear search']:[S.items.length?'Nothing here yet.':'Your reading list is empty.','links','Paste some links'];
    $('#items').innerHTML='<li class="empty"><p>'+text+'</p><button class="btn primary" type="button" data-empty="'+act+'">'+label+'</button></li>';
  }else $('#items').innerHTML=list.map(it=>{
    const on=S.sel.has(it.id);
    const meta=[it.site,it.author,it.date?fmtDate(it.date):''].filter(Boolean).join(' · ')||(it.url?host(it.url):'Saved from a file or pasted source');
    const fresh=S.fresh.has(it.id);
    return '<li class="row'+(on?' sel':'')+(fresh?' fresh':'')+'" data-id="'+it.id+'"><label class="chk"><input type="checkbox" data-act="sel"'+(on?' checked':'')+' aria-label="Select '+esc(it.title||it.url)+'">'+(on?'<span class="ord" title="Order in magazine">#'+(order.indexOf(it.id)+1)+'</span>':'')+'</label>'+thumb(it)+
      '<div class="rb"><div class="rh"><span class="rt">'+esc(it.title||it.url||'Untitled')+'</span>'+tags(it)+(it.fid&&it.kept?'<span class="chip saved">♥ In library</span>':'')+(fresh?'<span class="chip newc">✦ New</span>':'')+'</div><div class="rs">'+esc(meta)+'</div>'+(it.status==='error'?'<div class="err">✕ '+esc(it.error)+'</div>':'')+srcBox(it)+
      '<div class="ra">'+(feedOfView()?(it.kept?'':'<button class="link" type="button" data-act="keep">Save to library</button>'):'<button class="link" type="button" data-act="up" aria-label="Move up">↑</button><button class="link" type="button" data-act="down" aria-label="Move down">↓</button>')+(it.url?'<a class="link" href="'+esc(it.url)+'" title="'+esc(it.url)+'" target="_blank" rel="noopener noreferrer">Open ↗</a>':'')+'<button class="link" type="button" data-act="del">Remove</button></div></div>'+
      '<div class="rside">'+chip(it)+'<button class="link" type="button" data-act="prev">Preview</button></div></li>';
  }).join('');
  renderMakeInfo();
}
let cpvT=0,cpvUrl='',cpvSeq=0;
function renderCoverPreview(){clearTimeout(cpvT);cpvT=setTimeout(async()=>{
  const seq=++cpvSeq,box=$('#cpv'),img=$('#cpvImg'),info=$('#cpvInfo');if(!box)return;
  const prof=DEVICES[S.set.device]||DEVICES.x3,sel=selectedItems(),mag=S.set.mode==='mag';
  const it=sel[0];let c;
  $('#cpvLine').textContent='Cover preview.'+(prof.gray&&S.set.gray&&S.set.img?' Greyscale pictures.':'')+' The text is never changed.';
  if(!it)c={kicker:'Publication',title:'Your title here',sub:'',foot:'Author'};
  else if(mag)c={kicker:($('#mSub').value||'').trim()||'Magazine',title:($('#mTitle').value||'').trim()||defaultMagTitle(),sub:'',foot:sel.length+' articles'};
  else c={kicker:it.site||'Article',title:it.title||it.url||'Untitled',sub:'',foot:[it.author,it.date?fmtDate(it.date):''].filter(Boolean).join(' \u00b7 ')};
  renderCoverChoices(c,prof).catch(e=>console.error(e));
  const own=S.set.coverStyle==='own'&&!!ownCover;
  if(!S.set.cover){box.classList.add('off');img.hidden=true;info.textContent='Covers are switched off.';return}
  if(!it&&!own){box.classList.add('off');img.hidden=true;info.textContent='Tick an article to see its cover.';return}
  box.classList.remove('off');
  try{const small=Object.assign({},prof,{w:264,h:Math.round(264*prof.h/prof.w)});const b=await makeCover(c,small);if(seq!==cpvSeq)return;
    if(cpvUrl)URL.revokeObjectURL(cpvUrl);cpvUrl=URL.createObjectURL(b);img.src=cpvUrl;img.hidden=false;
    info.textContent=prof.label+(prof.gray?' \u00b7 greyscale':'')+' \u00b7 '+(own?(mag?'your image':'your image on every book'):mag?sel.length+' articles':'first of '+sel.length+' selected');
  }catch(e){img.hidden=true;info.textContent='Preview unavailable.'}
},150)}
function renderMakeInfo(){renderCoverPreview();
  const n=S.sel.size;
  $('#selInfo').textContent=n?n+' selected'+(S.set.mode==='mag'?'. Magazine order follows the list order (use ↑ ↓).':'.'):'Tick the articles you want, then press the button.';
  $('#buildLabel').textContent=S.set.mode==='mag'?'Make magazine':(n>1?'Make '+n+' EPUBs':'Make EPUB');
}
function renderOuts(){
  const o=S.outputs;
  $('#outs').innerHTML=o.map((x,i)=>'<li><span class="nm">'+esc(x.name)+'<span class="sz">'+fmtBytes(x.blob.size)+(x.notes?' · '+esc(x.notes):'')+'</span></span><span class="acts"><button class="btn sm blue" type="button" data-dl="'+i+'">Download</button><button class="btn sm" type="button" data-to="'+i+'">Send to device</button></span></li>').join('');
  $('#zipRow').hidden=o.length<2;
}
function renderAll(){renderFolders();renderItems();renderOuts()}

/* =============== adding things =============== */
let toastT=0;
function toast(msg,bad){const t=$('#toast');t.textContent=(bad?'\u2715 ':'\u2713 ')+msg;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,5000)}
function goTo(folderId){if(S.view!=='all')S.view=folderId||'inbox';S.q='';$('#q').value='';renderAll();const f=$('.list');if(f&&f.scrollIntoView)f.scrollIntoView({behavior:'smooth',block:'start'})}
const folderName=id=>id?((S.folders.find(f=>f.id===id)||{}).name||'folder'):'Inbox';
function addItems(list,folderId){
  const have=new Set(S.items.flatMap(i=>[i.url,i.from]).filter(Boolean).map(normUrl));
  let added=0,dup=0;const ids=[];
  for(const x of list){
    if(x.url){const k=normUrl(x.url);if(have.has(k)){dup++;continue}have.add(k)}
    S.items.push({id:uid(),url:x.url||'',folderId:folderId||null,title:x.title||'',author:x.author||'',site:x.site||'',date:x.date||'',added:Date.now(),status:x.src?'ready':'idle',error:'',src:x.src||null,feed:x.feed||null,local:!!x.local});
    ids.push(S.items[S.items.length-1].id);added++;
  }
  S.fresh=new Set(ids);setTimeout(()=>{S.fresh=new Set();renderItems()},9000);
  save();renderAll();return {added,dup,ids};
}
function parseLinks(text){
  const out=[];let ignored=0;
  for(let tok of text.split(/[\s,]+/)){
    tok=tok.trim().replace(/^[<(\["']+|[>)\]"'.;]+$/g,'');if(!tok)continue;
    if(/^https?:\/\//i.test(tok))out.push(tok);
    else if(/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(tok))out.push('https://'+tok);
    else ignored++;
  }
  return {urls:[...new Set(out)],ignored};
}
function onAddLinks(){
  const {urls,ignored}=parseLinks($('#links').value);
  if(!urls.length){$('#addMsg').textContent=ignored?'No web addresses found in that text.':'Paste at least one link first.';return}
  const r=addItems(urls.map(u=>({url:u})),$('#addTo').value||null);
  $('#links').value='';
  $('#addMsg').textContent='Added '+r.added+(r.dup?' (skipped '+r.dup+' already in your list)':'')+'.';
  if(r.added){r.ids.forEach(id=>S.sel.add(id));toast(r.added+' link'+(r.added>1?'s':'')+' added to '+folderName($('#addTo').value||null));goTo($('#addTo').value||null);fetchItems(r.ids)}
}

/* =============== feed dialog =============== */
const FD={feed:null,rows:[],url:''};
function openModal(id){const m=$('#'+id);m.hidden=false;const f=m.querySelector('input:not([type=checkbox]),textarea,button');if(f)setTimeout(()=>f.focus(),30)}
function closeModals(){$$('.modal').forEach(m=>m.hidden=true)}
async function loadFeed(input){
  const msg=$('#feedMsg');$('#feedBox').hidden=true;
  let u=guessFeedInput(input);if(!u){msg.textContent='Type an address first.';return}
  msg.textContent='Looking for entries …';
  try{
    let text,url=u;
    ({text,url}=await fetchText(u));
    let feed=null;FD.url=url;
    if(looksLikeFeed(text))feed=parseFeed(text,url);
    else{
      const cands=feedCandidates(text,url);
      for(const c of cands){try{const r=await fetchText(c);if(looksLikeFeed(r.text)){feed=parseFeed(r.text,r.url);FD.url=r.url;break}}catch(e){}}
      if(!feed)throw new Error('No feed was found at that address. Try the feed address itself, or paste links instead.');
    }
    showFeed(feed);
  }catch(e){msg.textContent=e.message||String(e)}
}
function showFeed(feed){
  FD.feed=feed;FD.rows=feed.items.map((e,i)=>({i,...e,on:false}));
  $('#feedMsg').textContent=feed.title?'“'+feed.title+'”: '+feed.items.length+' entries.':feed.items.length+' entries.';
  $('#feedBox').hidden=false;drawFeed();
}
function drawFeed(){
  const q=($('#fQ').value||'').toLowerCase();
  const rows=FD.rows.filter(r=>!q||(r.title||'').toLowerCase().includes(q));
  $('#feedList').innerHTML=rows.map(r=>'<label class="frow"><input type="checkbox" data-fi="'+r.i+'"'+(r.on?' checked':'')+'><span><b>'+esc(r.title||r.url)+'</b><br><span class="d">'+esc([r.author,r.date?fmtDate(r.date):''].filter(Boolean).join(' · '))+'</span></span></label>').join('')||'<p class="hint">No entries match.</p>';
  $('#fCount').textContent=FD.rows.filter(r=>r.on).length+' chosen';
}
function addFeedSelected(){
  const sel=FD.rows.filter(r=>r.on);
  if(!sel.length){$('#feedMsg').textContent='Choose at least one entry.';return}
  const site=(FD.feed&&FD.feed.title)||'';
  const r=addItems(sel.map(e=>({url:e.url,title:e.title,author:e.author,date:e.date,site,feed:{title:e.title,author:e.author,date:e.date,site,html:e.html,full:e.full}})),$('#feedTo').value||null);
  $('#feedMsg').textContent='Added '+r.added+(r.dup?' (skipped '+r.dup+' duplicates)':'')+'.';
  FD.rows.forEach(x=>x.on=false);drawFeed();
  if(r.added){toast(r.added+' article'+(r.added>1?'s':'')+' added to '+folderName($('#feedTo').value||null));$('#dFeed').hidden=true;goTo($('#feedTo').value||null)}
}

/* =============== subscribed feeds =============== */
function mergeFeed(rec,parsed){
  const byUrl=new Map(S.items.filter(i=>i.url).map(i=>[normUrl(i.url),i]));
  const site=parsed.title||rec.title;const newIds=[];
  for(const e of parsed.items.filter(e=>e.url).slice(0,200)){
    const f={title:e.title,author:e.author,date:e.date,site,html:e.html,full:e.full};
    const k=normUrl(e.url);let it=byUrl.get(k);
    if(it){if(!it.fid){it.fid=rec.id;it.kept=true}if(it.fid===rec.id)it.feed=f;continue}
    it={id:uid(),url:e.url,folderId:null,title:e.title||'',author:e.author||'',site,date:e.date||'',added:Date.now(),status:'idle',error:'',src:null,feed:f,fid:rec.id,kept:false};
    S.items.push(it);newIds.push(it.id);byUrl.set(k,it);
  }
  rec.title=parsed.title||rec.title||host(rec.url);rec.link=parsed.link||rec.link||'';rec.fetched=Date.now();
  return newIds;
}
function subscribeCurrent(){
  if(!FD.feed||!FD.url){$('#feedMsg').textContent='Load a feed first.';return}
  let rec=S.feeds.find(f=>normUrl(f.url)===normUrl(FD.url));const fresh=!rec;
  if(!rec){rec={id:uid(),url:FD.url,title:FD.feed.title||host(FD.url),link:FD.feed.link||'',fetched:0};S.feeds.push(rec)}
  const ids=mergeFeed(rec,FD.feed);S.fresh=new Set(ids);setTimeout(()=>{S.fresh=new Set();renderItems()},9000);
  S.view='f:'+rec.id;S.q='';$('#q').value='';save();$('#dFeed').hidden=true;renderAll();
  toast((fresh?'Subscribed to \u201C':'\u201C')+rec.title+'\u201D'+(fresh?'. ':' updated. ')+ids.length+' entr'+(ids.length===1?'y':'ies')+' in your Feeds list');
}
async function refreshFeed(rec,quiet){
  try{
    const {text,url}=await fetchText(rec.url);
    if(!looksLikeFeed(text))throw new Error('That address no longer returns a feed.');
    const ids=mergeFeed(rec,parseFeed(text,url));
    S.fresh=new Set(ids);setTimeout(()=>{S.fresh=new Set();renderItems()},9000);save();renderAll();
    if(!quiet)toast(ids.length?ids.length+' new entr'+(ids.length===1?'y':'ies')+' in \u201C'+rec.title+'\u201D':'No new entries in \u201C'+rec.title+'\u201D. Text refreshed.');
    return ids.length;
  }catch(e){if(!quiet)toast('\u201C'+(rec.title||host(rec.url))+'\u201D: '+(e.message||e),true);return -1}
}
async function refreshAll(){
  if(!S.feeds.length){toast('No feeds yet. Use \u201C+ Add a feed\u201D.',true);return}
  const b=$('#bRefAll');b.disabled=true;b.textContent='Refreshing …';let n=0,bad=0;
  for(const f of S.feeds){const r=await refreshFeed(f,true);if(r<0)bad++;else n+=r}
  b.disabled=false;b.textContent='Refresh all';
  toast(n+' new entr'+(n===1?'y':'ies')+(bad?' ('+bad+' feed'+(bad>1?'s':'')+' could not be reached)':''),!!bad&&!n);
}
function unsubscribe(rec){
  S.items=S.items.filter(i=>{if(i.fid!==rec.id)return true;if(i.kept){i.fid=undefined;i.kept=undefined;return true}S.sel.delete(i.id);return false});
  S.feeds=S.feeds.filter(f=>f!==rec);S.view='all';save();renderAll();
}

/* =============== files =============== */
async function handleFiles(files){
  const msgs=[];const folder=$('#addTo').value||null;
  for(const f of files){
    const name=f.name,low=name.toLowerCase();
    try{
      const text=await f.text();
      if(/\.json$/.test(low)){const n=importLibrary(text);msgs.push(name+': library loaded ('+n+' articles).');continue}
      if(/\.opml$/.test(low)||/<opml[\s>]/i.test(text.slice(0,2000))){
        const d=new DOMParser().parseFromString(text,'text/xml');
        const fl=[...d.querySelectorAll('outline[xmlUrl],outline[xmlurl]')].map(o=>({t:o.getAttribute('title')||o.getAttribute('text')||'',u:o.getAttribute('xmlUrl')||o.getAttribute('xmlurl')}));
        if(!fl.length){msgs.push(name+': no feeds found.');continue}
        $('#opmlSel').innerHTML='<option value="">Choose a feed…</option>'+fl.map(x=>'<option value="'+esc(x.u)+'">'+esc(x.t||x.u)+'</option>').join('');
        $('#opmlWrap').hidden=false;openModal('dFeed');$('#feedMsg').textContent=fl.length+' feeds found in '+name+'. Pick one below.';continue}
      if(looksLikeFeed(text)){showFeed(parseFeed(text,'https://local.invalid/'));openModal('dFeed');continue}
      if(/\.(html?|xhtml)$/.test(low)||/<html[\s>]|<body[\s>]/i.test(text.slice(0,3000))){
        let url='';const m=text.match(/<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']+)/i)||text.match(/<meta[^>]+property=["']og:url["'][^>]*content=["']([^"']+)/i)||text.match(/saved from url=\(\d+\)(\S+)/i);
        if(m)url=m[1];
        const {title,site,author,date}=pageMetaFromText(text,url);
        const r=addItems([{url,title,site,author,date,src:{kind:'page',html:text,url:url||'https://local.invalid/'},local:!url||true}],folder);msgs.push(name+': '+(r.added?'added':'already there')+'.');continue}
      const {urls}=parseLinks(text);
      if(urls.length){const r=addItems(urls.map(u=>({url:u})),folder);r.ids.forEach(id=>S.sel.add(id));fetchItems(r.ids);msgs.push(name+': '+r.added+' links added.')}else msgs.push(name+': nothing recognisable inside.');
    }catch(e){msgs.push(name+': '+(e.message||'could not be read'))}
  }
  $('#addMsg').textContent=msgs.join(' ');
}
function pageMetaFromText(text,url){const d=new DOMParser().parseFromString(text,'text/html');return pageMeta(d,url||'https://local.invalid/')}
function importLibrary(text){
  const j=JSON.parse(text);if(!j||!Array.isArray(j.items))throw new Error('This is not an E-Publisher library.');
  const idmap={};(j.folders||[]).forEach(f=>{let ex=S.folders.find(x=>x.name===f.name);if(!ex){ex={id:uid(),name:f.name};S.folders.push(ex)}idmap[f.id]=ex.id});
  const r=addItems(j.items.map(i=>({url:i.url,title:i.title,author:i.author,site:i.site,date:i.date,src:i.src||null,local:!!i.src&&!i.url,folderIdOld:i.folderId})),null);
  // set folders for the newly added
  const byUrl=new Map(j.items.map(i=>[i.url&&normUrl(i.url),i]));
  S.items.forEach(it=>{const o=it.url&&byUrl.get(normUrl(it.url));if(o&&o.folderId&&idmap[o.folderId]&&!it.folderId)it.folderId=idmap[o.folderId]});
  const fmap={};(j.feeds||[]).forEach(f=>{if(!f||!f.url)return;let ex=S.feeds.find(x=>normUrl(x.url)===normUrl(f.url));if(!ex){ex={id:uid(),url:f.url,title:f.title||host(f.url),link:f.link||'',fetched:0};S.feeds.push(ex)}fmap[f.id]=ex.id});
  S.items.forEach(it=>{const o=it.url&&byUrl.get(normUrl(it.url));if(o&&o.fid&&fmap[o.fid]&&!it.fid){it.fid=fmap[o.fid];it.kept=!!o.kept}});
  save();renderAll();return r.added;
}
function exportLibrary(){
  const data={app:'clearleaf',version:2,folders:S.folders,feeds:S.feeds,items:S.items.map(i=>({url:i.url,fid:i.fid||undefined,kept:i.kept||undefined,folderId:i.folderId||null,title:i.title,author:i.author,site:i.site,date:i.date,src:i.local&&i.src?{kind:i.src.kind,html:i.src.html,url:i.src.url}:undefined}))};
  return new Blob([JSON.stringify(data)],{type:'application/json'});
}

/* =============== preview =============== */
async function preview(it){
  $('#reader').innerHTML='<p>Loading …</p>';$('#prevMsg').textContent='';$('#tPrev').textContent=it.title||'Preview';openModal('dPrev');
  await loadItem(it);
  if(it.status!=='ready'){$('#reader').innerHTML='<p><b>Could not load this article.</b></p><p>'+esc(it.error)+'</p>';return}
  const a=getArticle(it);readSettings();
  const prof=DEVICES[S.set.device]||DEVICES.x3;
  const draw=(state)=>{
    const names=new Map();
    const html=a.html.replace(/\[\[IMG:(\d+)\]\]/g,(m,i)=>{const im=a.imgs[+i];const st=state&&state.get(im.url);if(st&&st.blob){if(!st.url)st.url=URL.createObjectURL(st.blob);return '<img src="'+st.url+'" alt="'+esc(im.alt||'')+'"/>'}return state?'<span class="imgnote">[Picture'+(im.alt?': '+esc(im.alt):'')+']</span>':'<span class="imgnote">[Picture loading …]</span>'});
    const lang=a.lang||S.set.lang;
    const head='<p class="kicker">'+esc(a.site||'')+'</p><h1 class="title">'+esc(a.title)+'</h1>'+(a.subtitle?'<p class="subtitle">'+esc(a.subtitle)+'</p>':'')+(a.author?'<p class="byline">By '+esc(a.author)+'</p>':'')+(a.date?'<p class="dateline">'+esc(fmtDate(a.date,lang))+'</p>':'')+'<hr class="short"><p class="src">'+esc(a.url||'')+'</p><hr class="short">';
    $('#reader').innerHTML=head+html;
  };
  draw(null);
  if(a.paywalled)$('#prevMsg').textContent='This may be a paid post: only the public part was available.';
  if(S.set.img&&a.imgs.length){
    const state=new Map();
    await pool([...new Set(a.imgs.map(i=>i.url))].map(u=>async()=>{state.set(u,await getImage(u,prof,S.set.gray&&prof.gray))}),4);
    if(!$('#dPrev').hidden)draw(state);
  }
}

/* =============== send to device =============== */
const SEND_DEVICES=[['kindle','Kindle'],['kobo','Kobo or tolino'],['xteink','Xteink X3 or X4'],['pocketbook','PocketBook'],['boox','Boox'],['remarkable','reMarkable'],['usb','Nook or another reader (cable)']];
/* webmail compose pages, so no desktop mail program is needed. None of them lets a link attach a file. */
const MAIL={
  gmail:['Gmail',(to,su,body)=>'https://mail.google.com/mail/?view=cm&fs=1&to='+to+'&su='+su+'&body='+body],
  outlook:['Outlook.com / Hotmail',(to,su,body)=>'https://outlook.live.com/mail/0/deeplink/compose?to='+to+'&subject='+su+'&body='+body],
  office:['Outlook (work or school)',(to,su,body)=>'https://outlook.office.com/mail/deeplink/compose?to='+to+'&subject='+su+'&body='+body],
  yahoo:['Yahoo Mail',(to,su,body)=>'https://compose.mail.yahoo.com/?to='+to+'&subject='+su+'&body='+body]
};
let sending=[];
const sendBtn=(act,label,cls)=>'<button class="btn '+(cls||'blue')+'" type="button" data-send="'+act+'">'+label+'</button>';
const field=(id,label,value,ph,type)=>'<label class="f">'+label+'<input type="'+(type||'text')+'" id="'+id+'" value="'+esc(value||'')+'" placeholder="'+ph+'" autocomplete="off" spellcheck="false"></label>';
const saveWord=()=>sending.length>1?'Save the books':'Save the book';
const mailBlock=(key,label,ph)=>field('sendAddr',label,S.set[key],ph,'email')+
  '<label class="f">Your email<select id="sendMail">'+Object.entries(MAIL).map(([id,m])=>'<option value="'+id+'"'+(S.set.mailApp===id?' selected':'')+'>'+m[0]+'</option>').join('')+'</select></label>'+
  '<ol class="steps"><li>Press the button. The '+(sending.length>1?'books are':'book is')+' saved to your computer and a new email opens with the address filled in.</li><li><b>Drag the saved file'+(sending.length>1?'s':'')+' into the email</b> and send. A link cannot attach files for you.</li></ol>'+
  '<div class="addrow">'+sendBtn('mail',saveWord()+' and write the email')+'</div>';
const PANELS={
  kindle:()=>'<h4>Easiest: Amazon’s upload page</h4><ol class="steps"><li>Press the button, then sign in to Amazon if asked.</li><li>Drag the saved file onto the page and send. It takes EPUB files up to 200 MB.</li></ol><div class="addrow">'+sendBtn('kindleweb',saveWord()+' and open Send to Kindle')+'</div>'+
    '<h4>Or by email (up to 50 MB)</h4><p class="hint">Find your Kindle’s address in Amazon under Manage Your Content and Devices, Preferences, Personal Document Settings. Your own email address must be on the approved list there.</p>'+mailBlock('kindleMail','Your Send to Kindle address','name@kindle.com'),
  kobo:()=>'<h4>Wireless, any model with a web browser</h4><ol class="steps"><li>On the reader, open its web browser and go to <b>send.djazz.se</b>. It shows a 4-character key.</li><li>Press the button, type that key on the page, choose the saved file and upload. The download link appears on the reader.</li></ol><div class="addrow">'+sendBtn('bookdrop',saveWord()+' and open BookDrop')+'</div><p class="hint">BookDrop is a free service run by someone else, not by Kobo or E-Publisher. Your file passes through its server. Up to 50 MB per file.</p>'+
    '<h4>Or through Dropbox or Google Drive</h4><p class="hint">Some newer Kobo models can sync books from these. If yours shows the option, save the book into the Kobo folder there and sync the reader.</p><div class="addrow">'+sendBtn('save',saveWord(),'btn')+'</div>',
  xteink:()=>'<h4>Direct over Wi-Fi (CrossPoint firmware)</h4><ol class="steps"><li>On the reader choose <b>File Transfer</b>, then <b>Join Network</b>, on the same Wi-Fi as this computer.</li><li>Press the button. If it cannot find the reader, type the address shown on its screen.</li></ol>'+field('sendHost','Reader address',S.set.xtHost||'crosspoint.local','crosspoint.local')+'<div class="addrow">'+(EXT?sendBtn('xteink',sending.length>1?'Send the books to my Xteink':'Send to my Xteink'):'')+sendBtn('xtpage','Open the reader’s page','btn')+'</div>'+
    '<p class="hint">With the original Xteink firmware, copy the file to the SD card or use the Xteink phone app.</p><div class="addrow">'+sendBtn('save',saveWord(),'btn')+'</div>',
  pocketbook:()=>'<h4>Send-to-PocketBook email</h4><p class="hint">On the reader, turn on Send-to-PocketBook in Settings, under accounts and synchronisation. It gives your reader its own email address.</p>'+mailBlock('pbMail','Your reader’s address','name@pbsync.com'),
  boox:()=>'<h4>BooxDrop over Wi-Fi</h4><ol class="steps"><li>Open <b>BooxDrop</b> on the reader, on the same Wi-Fi as this computer. It shows an address.</li><li>Type the address below, press the button and drop the saved file on the page.</li></ol>'+field('sendHost','Address shown on the reader',S.set.booxHost,'192.168.1.20:8085')+'<div class="addrow">'+sendBtn('boox',saveWord()+' and open BooxDrop')+'</div>',
  remarkable:()=>'<h4>reMarkable web upload</h4><ol class="steps"><li>Press the button and sign in if asked.</li><li>Drag the saved file onto My files. It syncs to your tablet. Up to 100 MB.</li></ol><div class="addrow">'+sendBtn('remarkable',saveWord()+' and open my.remarkable.com')+'</div>',
  usb:()=>'<h4>With a USB cable</h4><ol class="steps"><li>Save the file.</li><li>Plug the reader into this computer. It appears like a USB stick.</li><li>Copy the file onto it, then eject it before unplugging.</li></ol><div class="addrow">'+sendBtn('save',saveWord())+'</div>'
};
function drawSend(){
  const id=PANELS[S.set.sendTo]?S.set.sendTo:(S.set.device==='x3'||S.set.device==='x4')?'xteink':'kindle';
  $('#sendDevice').value=id;$('#sendPanel').innerHTML=PANELS[id]();sendMsg('');
}
function openSend(books){
  sending=books;
  $('#sendWhat').textContent=books.length>1?books.length+' books':books[0].name+' ('+fmtBytes(books[0].blob.size)+')';
  drawSend();openModal('dSend');
}
function sendMsg(t,bad){const m=$('#sendMsg');m.textContent=t?(bad?'✕ ':'✓ ')+t:''}
function hostFrom(v){const h=String(v||'').trim().replace(/^https?:\/\//i,'').replace(/\/.*$/,'');return /^[A-Za-z0-9.-]+(:\d{1,5})?$/.test(h)?h:''}
async function saveBooks(){for(const b of sending){await saveBlob(b.blob,b.name);if(sending.length>1)await sleep(300)}}
const openTab=u=>window.open(u,'_blank','noopener,noreferrer');
async function timedFetch(u,opts,ms){const ac=new AbortController(),t=setTimeout(()=>ac.abort(),ms);try{return await fetch(u,{credentials:'omit',signal:ac.signal,...opts})}finally{clearTimeout(t)}}
/* CrossPoint's documented upload: POST /upload?path=/ with the file as form data */
async function sendToXteink(host,btn){
  btn.disabled=true;sendMsg('Looking for the reader …');
  let done=0;
  try{
    let ok=false;
    try{const r=await timedFetch('http://'+host+'/api/status',{},8000);ok=r.ok&&!!(await r.json()).version}catch(e){}
    if(!ok)throw new Error('No reader answered at '+host+'. Check it is in File Transfer mode on the same Wi-Fi, or type the address shown on its screen.');
    for(const b of sending){
      sendMsg('Sending '+(done+1)+' of '+sending.length+' …');
      const form=new FormData();form.append('file',b.blob,b.name);
      let r;try{r=await timedFetch('http://'+host+'/upload?path=/',{method:'POST',body:form},180000)}catch(e){throw new Error('The connection to the reader was lost.')}
      if(!r.ok){const why=(await r.text().catch(()=>'')).slice(0,120);throw new Error(/already exists/i.test(why)?'“'+b.name+'” is already on the reader.':'The reader did not accept the file'+(why?': '+why:'.'))}
      done++;
    }
    sendMsg(done>1?done+' books sent to your reader':'Sent to your reader');
  }catch(e){sendMsg((done?done+' sent. ':'')+e.message,true)}
  finally{btn.disabled=false}
}
async function onSend(btn){
  const act=btn.dataset.send,host=$('#sendHost');
  const web={kindleweb:'https://www.amazon.com/sendtokindle',bookdrop:'https://send.djazz.se/',remarkable:'https://my.remarkable.com/'};
  let url=web[act]||'';
  if(act==='xteink'||act==='xtpage'||act==='boox'){
    const h=hostFrom(host.value);if(!h){sendMsg('Type the address shown on the reader.',true);host.focus();return}
    S.set[act==='boox'?'booxHost':'xtHost']=h;save();
    if(act==='xteink')return sendToXteink(h,btn);
    url='http://'+h+'/'+(act==='xtpage'?'files':'');
  }
  if(act==='mail'){
    const addr=$('#sendAddr').value.trim();
    if(!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(addr)){sendMsg('Type your reader’s email address first.',true);$('#sendAddr').focus();return}
    S.set[$('#sendDevice').value==='pocketbook'?'pbMail':'kindleMail']=addr;S.set.mailApp=$('#sendMail').value;save();
    const e=encodeURIComponent;
    url=(MAIL[S.set.mailApp]||MAIL.gmail)[1](e(addr),e(sending.length>1?(window.epT?epT(sending.length+' books'):sending.length+' books'):sending[0].title||sending[0].name),e((window.epT?epT('Attach:'):'Attach:')+' '+sending.map(b=>b.name).join(', ')));
  }
  try{
    const saving=saveBooks(); // start the download first, while the click still counts
    if(url)openTab(url);
    await saving;
    sendMsg(act==='save'?'Saved to your downloads':'Saved to your downloads. Finish in the new tab');
  }catch(e){sendMsg('Not saved: '+(e.message||'cancelled'),true)}
}

/* =============== settings & wiring =============== */
function applyTheme(){document.documentElement.setAttribute('data-theme',S.set.theme);$('#app').classList.toggle('calm',!!S.set.calm)}
function readSettings(){
  S.set.device=$('#device').value;S.set.cover=$('#oCover').checked;S.set.img=$('#oImg').checked;S.set.gray=$('#oGray').checked;S.set.wid=$('#oWid').checked;S.set.head=$('#oHead').checked;
  S.set.mode=(document.querySelector('input[name=mode]:checked')||{}).value||'each';
  S.set.mTitle=$('#mTitle').value;S.set.mSub=$('#mSub').value;S.set.mEd=$('#mEd').value;
}
function writeSettings(){
  $('#device').innerHTML=Object.values(DEVICES).map(d=>'<option value="'+d.id+'">'+esc(d.label)+'</option>').join('');
  $('#device').value=S.set.device;$('#oCover').checked=S.set.cover;$('#oImg').checked=S.set.img;$('#oGray').checked=S.set.gray;$('#oWid').checked=S.set.wid;$('#oHead').checked=S.set.head;
  const r=document.querySelector('input[name=mode][value='+S.set.mode+']');if(r)r.checked=true;
  $('#mTitle').value=S.set.mTitle||'';$('#mSub').value=S.set.mSub||'';$('#mEd').value=S.set.mEd||'';
  $('#sTheme').value=S.set.theme;$('#sCalm').checked=S.set.calm;$('#sSource').value=S.set.source;$('#sProxy').value=S.set.proxy;$('#sCustom').value=S.set.custom||'';$('#sLang').value=S.set.lang||'';
  $('#sCustomW').hidden=S.set.proxy!=='custom';
  syncMode();applyTheme();
}
function syncMode(){
  const m=(document.querySelector('input[name=mode]:checked')||{}).value||'each';S.set.mode=m;
  $('#magFields').hidden=m!=='mag';$('#lMag').classList.toggle('on',m==='mag');$('#lEach').classList.toggle('on',m==='each');
  if(m==='mag'&&!$('#mTitle').value)$('#mTitle').value=defaultMagTitle();
  renderMakeInfo();
}
const BKM="javascript:(function(){var t=location.href+'\\n<!--CLEARLEAF-->\\n'+document.documentElement.outerHTML;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){alert('Page copied. Paste it into E-Publisher > Paste page source.')},function(){var a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();alert('Page copied.')})})();";
const WRK="export default {\n  async fetch(req) {\n    const u = new URL(req.url).searchParams.get('url');\n    if (!u || !/^https?:/.test(u)) return new Response('missing url', {status: 400});\n    const r = await fetch(u, {headers: {'user-agent': 'Mozilla/5.0 (compatible; E-Publisher)'}, redirect: 'follow'});\n    const h = new Headers(r.headers);\n    h.set('access-control-allow-origin', '*');\n    return new Response(r.body, {status: r.status, headers: h});\n  }\n}";

/* =============== browser extension bridge =============== */
function takeQueue(){
  if(!EXT)return;
  chrome.storage.local.get('queue',o=>{
    const q=(o&&o.queue)||[];if(!q.length)return;
    chrome.storage.local.set({queue:[]});
    const fresh=[];let upd=0;
    for(const x of q){
      if(!x||(!x.url&&!x.html))continue;
      const ex=x.url&&S.items.find(i=>sameLink(i,x.url));
      if(substackPostId(x.url))x.html=x.title=''; // the reader app's page holds no article
      let meta={};if(x.html){try{meta=pageMetaFromText(x.html,x.url)}catch(e){}}
      const src=x.html?{kind:'page',html:x.html,url:x.url||'https://local.invalid/'}:null;
      if(ex){if(src&&ex.status!=='ready'){ex.src=src;ex._art=null;ex.status='idle';ex.error='';if(!ex.title)ex.title=meta.title||'';S.sel.add(ex.id);loadItem(ex);upd++}continue}
      fresh.push({url:x.url||'',title:meta.title||x.title||'',site:meta.site,author:meta.author,date:meta.date,src,local:!x.url});
    }
    const r=fresh.length?addItems(fresh,null):{added:0,ids:[]};
    if(r.added||upd){try{if(!localStorage.getItem('epub.welcomed'))$('#welcome').hidden=false}catch(e){}toast((r.added+upd)+' page'+((r.added+upd)>1?'s':'')+' sent from your browser');goTo(null);if(r.ids.length)r.ids.forEach(id=>S.sel.add(id));renderItems();fetchItems(r.ids);if(!$('#welcome').hidden)window.scrollTo(0,0)}
    else toast('Those pages were already in your list.');
  });
}
function initExtension(){
  if(!EXT)return;
  document.documentElement.classList.add('ext');
  $('#extNote').hidden=false;$('#sLoginsW').hidden=false;
  $('#welcomeOk').onclick=()=>{$('#welcome').hidden=true;try{localStorage.setItem('epub.welcomed','1')}catch(e){}};
  $('#sLogins').checked=S.set.logins!==false;$('#sLogins').onchange=e=>{S.set.logins=e.target.checked;save()};
  publishCount();
  takeQueue();
  chrome.storage.onChanged.addListener((ch,area)=>{if(area==='local'&&ch.queue&&ch.queue.newValue&&ch.queue.newValue.length)takeQueue()});
}

function init(){
  load();writeSettings();
  $('#bkm').textContent=BKM;$('#wrk').textContent=WRK;
  renderAll();
  // add
  $('#bAdd').onclick=onAddLinks;
  $('#links').addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter')onAddLinks()});
  $('#bFiles').onclick=()=>$('#fileIn').click();
  $('#fileIn').onchange=e=>{handleFiles([...e.target.files]);e.target.value=''};
  $('#bImp').onclick=()=>$('#fileIn').click();
  document.addEventListener('dragover',e=>e.preventDefault());
  document.addEventListener('drop',e=>{e.preventDefault();const f=e.dataTransfer&&e.dataTransfer.files;if(f&&f.length)handleFiles([...f])});
  $('#bFeed').onclick=()=>{$('#opmlWrap').hidden=true;openModal('dFeed')};
  $('#feedForm').onsubmit=e=>{e.preventDefault();loadFeed($('#feedUrl').value)};
  $('#opmlSel').onchange=e=>{if(e.target.value){$('#feedUrl').value=e.target.value;loadFeed(e.target.value)}};
  $('#feedList').addEventListener('change',e=>{const i=e.target.getAttribute('data-fi');if(i!=null){FD.rows[+i].on=e.target.checked;$('#fCount').textContent=FD.rows.filter(r=>r.on).length+' chosen'}});
  $('#fQ').oninput=drawFeed;
  $('#fAll').onclick=()=>{const q=($('#fQ').value||'').toLowerCase();FD.rows.forEach(r=>{if(!q||(r.title||'').toLowerCase().includes(q))r.on=true});drawFeed()};
  $('#fNone').onclick=()=>{FD.rows.forEach(r=>r.on=false);drawFeed()};
  $('#fAdd').onclick=addFeedSelected;
  function openSource(it){
  S.srcFor=it?it.id:null;$('#srcMsg').textContent='';
  const note=$('#srcFor'),open=$('#srcOpen');
  if(it){note.hidden=false;note.textContent='Pasting the source for: '+(it.title||it.url);$('#srcUrl').value=it.url;open.href=it.url;open.hidden=false;$('#srcToW').hidden=true;$('#srcAdd').textContent='Use this source'}
  else{note.hidden=true;$('#srcUrl').value='';open.hidden=true;$('#srcToW').hidden=false;$('#srcAdd').textContent='Add article'}
  openModal('dSrc');setTimeout(()=>$('#srcHtml').focus(),60);
}
  $('#bPaste').onclick=()=>openSource(null);
  $('#srcAdd').onclick=()=>{
    let html=$('#srcHtml').value,url=$('#srcUrl').value.trim();
    const mk='\n<!--CLEARLEAF-->\n';const k=html.indexOf(mk);
    if(k>-1&&k<2000){const first=html.slice(0,k).trim();if(/^https?:/.test(first)){if(!url)url=first;html=html.slice(k+mk.length)}}
    if(html.trim().length<40){$('#srcMsg').textContent='Paste the page source first.';return}
    const meta=pageMetaFromText(html,url);
    const target=S.srcFor&&S.items.find(i=>i.id===S.srcFor);
    const isFrag=!/<html[\s>]|<body[\s>]|<head[\s>]/i.test(html.slice(0,4000));
    const src=isFrag?{kind:'feed',html,url}:{kind:'page',html,url:url||'https://local.invalid/'};
    if(target){
      target.src=isFrag?{kind:'feed',html,url:target.url}:{kind:'page',html,url:url||target.url};target.status='idle';target._art=null;target.error='';
      if(!target.title&&meta.title)target.title=meta.title;
      $('#srcHtml').value='';$('#dSrc').hidden=true;S.srcFor=null;
      loadItem(target).then(()=>toast(target.status==='ready'?'\u201C'+(target.title||target.url)+'\u201D is ready':'That source could not be read: '+target.error,target.status!=='ready'));
      return;
    }
    const to=$('#srcTo').value||null;
    const r=addItems([{url,title:meta.title,site:meta.site,author:meta.author,date:meta.date,src,local:true}],to);
    $('#srcHtml').value='';$('#srcUrl').value='';
    if(!r.added){$('#srcMsg').textContent='That address is already in your list.';return}
    $('#srcMsg').textContent='';$('#dSrc').hidden=true;
    toast('\u201C'+(meta.title||url||'Page')+'\u201D added to '+folderName(to));
    $('#addMsg').textContent='Added 1 article from pasted source.';
    goTo(to);
  };
  // folders
  const goView=e=>{const b=e.target.closest('[data-view]');if(b){S.view=b.getAttribute('data-view');S.q='';$('#q').value='';renderAll()}};
  $('#folders').addEventListener('click',goView);$('#feeds').addEventListener('click',goView);
  $('#bAddFeed').onclick=()=>{$('#opmlWrap').hidden=true;openModal('dFeed')};$('#bRefAll').onclick=refreshAll;$('#fSub').onclick=subscribeCurrent;
  $('#newF').onsubmit=e=>{e.preventDefault();const n=$('#newName').value.trim();if(!n)return;const f={id:uid(),name:n};S.folders.push(f);S.view=f.id;$('#newName').value='';save();renderAll()};
  $('#folderTools').addEventListener('click',e=>{
    const b=e.target.closest('[data-fa]');if(!b)return;const a=b.getAttribute('data-fa');const fv=feedOfView();
    if(fv){
      if(a==='refresh'){b.disabled=true;b.textContent='Refreshing …';refreshFeed(fv)}
      else if(a==='latest'){visible().slice(0,10).forEach(i=>S.sel.add(i.id));renderItems();toast('Latest 10 entries selected. Choose \u201CMagazine\u201D or \u201COne each\u201D and press the big button.')}
      else if(a==='unsub'){if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Really unsubscribe? Saved ones stay';return}unsubscribe(fv)}
      return;
    }
    const f=S.folders.find(x=>x.id===S.view);if(!f)return;
    if(a==='selectall'){S.items.filter(i=>i.folderId===f.id).forEach(i=>S.sel.add(i.id));renderItems()}
    else if(a==='delete'){
      if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Really delete? Articles move to Inbox';return}
      S.items.forEach(i=>{if(i.folderId===f.id)i.folderId=null});S.folders=S.folders.filter(x=>x!==f);S.view='inbox';save();renderAll();
    }else if(a==='rename'){
      const box=$('#folderTools');box.innerHTML='<form class="newf" id="rnF" style="width:100%"><input type="text" id="rnIn" value="'+esc(f.name)+'" aria-label="Folder name" maxlength="60"><button class="btn sm" type="submit">Save</button></form>';
      $('#rnIn').focus();$('#rnF').onsubmit=ev=>{ev.preventDefault();const v=$('#rnIn').value.trim();if(v)f.name=v;save();renderAll()};
    }
  });
  $('#bExp').onclick=async()=>{try{await saveBlob(exportLibrary(),'e-publisher-library.json')}catch(e){}};
  // list tools
  $('#q').oninput=e=>{S.q=e.target.value;renderItems()};
  $('#bAll').onclick=()=>{visible().forEach(i=>S.sel.add(i.id));renderItems()};
  $('#bNone').onclick=()=>{S.sel.clear();renderItems()};
  $('#bMove').onclick=()=>{const to=$('#moveTo').value||null;S.items.forEach(i=>{if(S.sel.has(i.id)){i.folderId=to;if(i.fid)i.kept=true}});save();renderAll()};
  $('#bDel').onclick=()=>{const inFeed=!!feedOfView();S.items=S.items.filter(i=>{if(!S.sel.has(i.id))return true;if(i.fid&&!inFeed){i.kept=false;i.folderId=null;return true}return false});S.sel.clear();save();renderAll()};
  $('#bFetch').onclick=async()=>{const its=selectedItems();if(!its.length)return;await pool(its.map(i=>()=>loadItem(i)),3)};
  $('#items').addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.remove()},true);
  $('#items').addEventListener('click',e=>{
    const empty=e.target.closest('[data-empty]');
    if(empty){const a=empty.dataset.empty;
      if(a==='links')$('#links').focus();
      else if(a==='clear'){S.q='';$('#q').value='';renderItems()}
      else{const f=feedOfView();if(f){empty.disabled=true;refreshFeed(f)}}
      return}
    const row=e.target.closest('.row');if(!row)return;const it=S.items.find(i=>i.id===row.dataset.id);if(!it)return;
    const b=e.target.closest('[data-act]');if(!b)return;const a=b.getAttribute('data-act');
    if(a==='sel'){b.checked?S.sel.add(it.id):S.sel.delete(it.id);renderItems();return}
    if(a==='prev')preview(it);
    else if(a==='keep'){it.kept=true;save();renderAll();toast('Saved to your library (Inbox)')}
    else if(a==='src')openSource(it);
    else if(a==='del'){if(it.fid&&it.kept&&!feedOfView()){it.kept=false;it.folderId=null}else S.items=S.items.filter(x=>x!==it);S.sel.delete(it.id);save();renderAll()}
    else if(a==='up'||a==='down'){
      const vis=visible();const k=vis.indexOf(it);const nb=vis[a==='up'?k-1:k+1];
      if(nb){const i1=S.items.indexOf(it),i2=S.items.indexOf(nb);S.items[i1]=nb;S.items[i2]=it;save();renderItems()}
    }
  });
  // make
  $$('input[name=mode]').forEach(r=>r.onchange=()=>{syncMode();readSettings();save()});
  ['device','oCover','oImg','oGray','oWid','oHead','mTitle','mSub','mEd'].forEach(id=>$('#'+id).addEventListener('change',()=>{readSettings();save();renderCoverPreview()}));
  ['mTitle','mSub'].forEach(id=>$('#'+id).addEventListener('input',renderCoverPreview));
  $('#bBuild').onclick=build;
  try{ownCover=localStorage.getItem(OWN_KEY)||''}catch(e){}
  $('#coverPick').addEventListener('click',e=>{
    const b=e.target.closest('[data-cover]');if(!b)return;const id=b.dataset.cover;
    if(id==='own'&&!ownCover)$('#coverIn').click();else pickCover(id);
  });
  $('#coverReplace').onclick=()=>$('#coverIn').click();
  $('#coverRemove').onclick=()=>{ownCover='';try{localStorage.removeItem(OWN_KEY)}catch(e){}pickCover(S.set.coverStyle==='own'?'classic':S.set.coverStyle)};
  $('#coverIn').onchange=async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    try{const kept=await setOwnCover(f);pickCover('own');toast(kept?'Your cover is ready':'Your cover is ready, but this browser could not keep it for next time')}
    catch(err){toast('That file could not be read as a picture. Try a JPG or PNG.',true)}
  };
  renderCoverPreview();
  $('#bStop').onclick=()=>{S.cancel=true;status('Stopping …')};
  $('#outs').addEventListener('click',async e=>{const b=e.target.closest('[data-dl]');if(!b)return;const o=S.outputs[+b.getAttribute('data-dl')];try{const r=await saveBlob(o.blob,o.name);status(r==='saved'?'Saved '+o.name:'Download started for '+o.name)}catch(er){status('Not saved: '+(er.message||'cancelled'),true)}});
  $('#outs').addEventListener('click',e=>{const b=e.target.closest('[data-to]');if(b)openSend([S.outputs[+b.getAttribute('data-to')]])});
  $('#bSendAll').onclick=()=>openSend(S.outputs.slice());
  $('#sendDevice').innerHTML=SEND_DEVICES.map(([id,nm])=>'<option value="'+id+'">'+nm+'</option>').join('');
  $('#sendDevice').onchange=e=>{S.set.sendTo=e.target.value;save();drawSend()};
  $('#sendPanel').addEventListener('click',e=>{const b=e.target.closest('[data-send]');if(b)onSend(b)});
  $('#bZip').onclick=async()=>{
    const z=new JSZip();const used=new Set();
    S.outputs.forEach(o=>{let n=o.name,k=1;while(used.has(n))n=o.name.replace(/\.epub$/,'')+' '+(++k)+'.epub';used.add(n);z.file(n,o.blob,{compression:'STORE'})});
    const b=await z.generateAsync({type:'blob'});
    try{await saveBlob(b,'E-Publisher books.zip');status('Zip ready.')}catch(er){status('Not saved: '+(er.message||'cancelled'),true)}
  };
  // modals
  $('#bSet').onclick=()=>openModal('dSet');$('#bHelp').onclick=()=>openModal('dHelp');
  $$('.modal').forEach(m=>{m.addEventListener('click',e=>{if(e.target===m)m.hidden=true});m.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>m.hidden=true)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModals()});
  $('#sTheme').onchange=e=>{S.set.theme=e.target.value;applyTheme();save()};
  $('#sCalm').onchange=e=>{S.set.calm=e.target.checked;applyTheme();save()};
  $('#sSource').onchange=e=>{S.set.source=e.target.value;save()};
  $('#sProxy').onchange=e=>{S.set.proxy=e.target.value;$('#sCustomW').hidden=S.set.proxy!=='custom';save()};
  $('#sCustom').oninput=e=>{S.set.custom=e.target.value.trim();save()};
  $('#sLang').oninput=e=>{S.set.lang=e.target.value.trim();save()};
  const cp=async(txt,btn)=>{try{await navigator.clipboard.writeText(txt);btn.textContent='Copied'}catch(e){btn.textContent='Select the text and copy it'}setTimeout(()=>btn.textContent=btn.id==='bkmCopy'?'Copy helper':'Copy code',2500)};
  $('#bkmCopy').onclick=e=>cp(BKM,e.target);$('#wrkCopy').onclick=e=>cp(WRK,e.target);
  initExtension();
  window.__clearleaf={S,getArticle,extractFromPage,extractFromFragment,parseFeed,build,addItems,loadItem};
}
init();
})();
