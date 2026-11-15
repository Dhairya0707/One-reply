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
  const getProfilePosts = (kind = 'both') => [...document.querySelectorAll('article')]
    .filter(article => kind === 'both' || (kind === 'replies' ? !!article.querySelector('[data-testid="reply"]') : !article.querySelector('[data-testid="reply"]')))
    .map(article => [...article.querySelectorAll('[data-testid="tweetText"]')].map(node => node.innerText.trim()).filter(Boolean).join('\n') || article.innerText.trim())
    .filter(text => text.length > 20);
  let last=''; const publish=()=>{const post=getPost(); const key=post?`${post.url}\n${post.text}`:''; if(key===last)return; last=key; try { chrome.runtime.sendMessage({type:'POST_CONTEXT',post},()=>void chrome.runtime.lastError); } catch {}};
  chrome.runtime.onMessage.addListener((m,_s,reply)=>{if(m?.type==='GET_POST') reply({post:getPost()}); if(m?.type==='GET_PROFILE_POSTS'){const kind=m.kind||'both',limit=kind==='replies'?40:20;let rounds=0;const samples=new Set();const collect=()=>{getProfilePosts(kind).forEach(s=>{if(samples.size<limit)samples.add(s);});if(rounds++<40&&samples.size<limit&&document.documentElement.scrollHeight>scrollY+innerHeight){scrollBy(0,innerHeight*.85);setTimeout(collect,500);}else{scrollTo(0,0);reply({posts:[...samples],username:location.pathname.split('/').filter(Boolean)[0]||''});}};collect();return true;}});
  publish(); new MutationObserver(()=>{clearTimeout(window.__orTimer);window.__orTimer=setTimeout(publish,250);}).observe(document.body,{childList:true,subtree:true});
})();
