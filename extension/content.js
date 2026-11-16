(() => {
  const getPost = () => {
    const status = location.pathname.match(/\/status\/(\d+)/);
    let article = status ? [...document.querySelectorAll('article')].find(a => a.querySelector(`a[href*="/status/${status[1]}"]`)) : null;
    if (!article) article = [...document.querySelectorAll('article')].find(a => { const r=a.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
    if (!article) return null;
    const text = [...article.querySelectorAll('[data-testid="tweetText"]')].map(n=>n.innerText.trim()).filter(Boolean).join('\n') || article.innerText.trim().slice(0, 1400);
    const link = article.querySelector('a[href*="/status/"]');
    const images=[...article.querySelectorAll('img')].map(img=>img.currentSrc||img.src).filter(src=>src && !src.includes('profile_images') && !src.includes('emoji')).slice(0,4);
    return text ? {text, images, url:link ? new URL(link.getAttribute('href'), location.origin).href : location.href} : null;
  };
  const getProfilePosts = () => [...document.querySelectorAll('article')]
    .map(article => {
      const text = [...article.querySelectorAll('[data-testid="tweetText"]')].map(node => node.innerText.trim()).filter(Boolean).join('\n');
      const hrefs = [...article.querySelectorAll('a[href*="/status/"]')].map(a => a.getAttribute('href') || '');
      const own = location.pathname.split('/').filter(Boolean)[0]?.toLowerCase();
      const isOwn = hrefs.some(href => href.toLowerCase().includes(`/${own}/status/`));
      return { text, isOwn };
    }).filter(item => item.text.length > 20);
  let last=''; const publish=()=>{const post=getPost(); const key=post?`${post.url}\n${post.text}`:''; if(key===last)return; last=key; try { chrome.runtime.sendMessage({type:'POST_CONTEXT',post},()=>void chrome.runtime.lastError); } catch {}};
  const showScan=(message)=>{let el=document.getElementById('onereply-scan-status');if(!el){el=document.createElement('div');el.id='onereply-scan-status';el.style.cssText='position:fixed;z-index:2147483647;right:24px;top:90px;background:#20231e;color:#fff;padding:12px 16px;border-radius:12px;font:14px -apple-system,BlinkMacSystemFont,sans-serif;box-shadow:0 4px 20px #0003';document.body.append(el);}el.textContent=message;};
  chrome.runtime.onMessage.addListener((m,_s,reply)=>{
    if(m?.type==='GET_POST'){reply({post:getPost()});return;}
    if(m?.type!=='GET_PROFILE_POSTS')return;
    const kind=m.kind==='replies'?'replies':'posts';
    const tab=[...document.querySelectorAll('[role="tab"]')].find(el=>el.getAttribute('aria-selected')==='true');
    const tabLabel=(tab?.innerText||'').toLowerCase();
    const onReplies=tabLabel.includes('repl')||/\/with_replies\/?$/.test(location.pathname);
    if((kind==='replies')!==onReplies){reply({error:`You are on the ${onReplies?'Replies':'Posts'} tab. Click Adopt ${onReplies?'replies':'posts'} for this tab, or switch tabs first.`});return;}
    const limit=kind==='replies'?30:20; let rounds=0,unchanged=0,lastHeight=0; const samples=new Map();
    showScan(`OneReply · ${kind==='posts'?'Posts':'Replies'} · 0/${limit}`);
    const collect=()=>{
      for(const item of getProfilePosts()){
        if(samples.size>=limit)break;
        if((kind==='posts'&&item.isOwn)||(kind==='replies'&&!item.isOwn))samples.set(item.text,item.text);
      }
      showScan(`OneReply · ${kind==='posts'?'Posts':'Replies'} · ${samples.size}/${limit}`);
      const height=document.documentElement.scrollHeight; unchanged=height===lastHeight?unchanged+1:0;lastHeight=height;
      if(samples.size<limit&&rounds<50&&unchanged<4){rounds++;scrollBy(0,Math.max(innerHeight*.75,450));setTimeout(collect,450);return;}
      scrollTo(0,0);showScan(`OneReply · saved ${samples.size} ${kind}`);setTimeout(()=>document.getElementById('onereply-scan-status')?.remove(),3000);
      reply({posts:[...samples.values()],kind,username:location.pathname.split('/').filter(Boolean)[0]||''});
    };
    collect();return true;
  });
  publish(); new MutationObserver(()=>{clearTimeout(window.__orTimer);window.__orTimer=setTimeout(publish,250);}).observe(document.body,{childList:true,subtree:true});
})();
