const $ = id => document.getElementById(id);
let currentPost = null;
function renderPost(post) { currentPost = post; $('postText').textContent = post?.text || 'No post detected. Open an X post, then refresh.'; $('postLink').textContent = post?.url || ''; $('postLink').href = post?.url || '#'; }
async function sendTabMessage(tabId, message) {
  try { return await chrome.tabs.sendMessage(tabId, message); }
  catch (firstError) {
    try {
      await chrome.scripting.executeScript({ target: { tabId }, files: ['dist/content.js'] });
      await new Promise(resolve => setTimeout(resolve, 150));
      return await chrome.tabs.sendMessage(tabId, message);
    } catch {
      throw new Error('OneReply can’t reach this X page yet. Reload the X tab, then try again.');
    }
  }
}
async function refresh() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab?.url || !/^https:\/\/(x|twitter)\.com\//.test(tab.url)) { renderPost(null); $('status').textContent='Open an X page to detect its post.'; return; }
  try { const response = await sendTabMessage(tab.id, { type: 'GET_POST' }); renderPost(response?.post || null); $('status').textContent=''; }
  catch (error) { renderPost(null); $('status').textContent=error.message; }
}
chrome.runtime.onMessage.addListener(message => { if (message?.type === 'POST_CONTEXT') renderPost(message.post); });
$('refresh').onclick = refresh;
$('generate').onclick = async () => {
  const take = $('take').value.trim();
  if (!currentPost?.text) { $('status').textContent = 'Open a post on X and refresh first.'; return; }
  $('generate').disabled = true; $('status').textContent = 'Drafting…';
  const saved=await chrome.storage.local.get(['voicePosts','voiceReplies','voiceSamples','customInstructions']); const voiceSamples=[...(saved.voicePosts||[]),...(saved.voiceReplies||[]),...(saved.voiceSamples||[])].slice(0,80);
  chrome.runtime.sendMessage({type:'GENERATE_REPLY', post:currentPost.text, images:currentPost.images||[], take, samples:voiceSamples, guidance:saved.customInstructions||$('customInstructions').value, tone:$('tone').value, length:$('length').value}, response => {
    $('generate').disabled = false;
    if (chrome.runtime.lastError || response?.error) { $('status').textContent = response?.error || chrome.runtime.lastError.message; return; }
    $('result').value = response?.text || ''; $('resultSection').classList.remove('hidden'); $('status').textContent = '';
  });
};
$('copy').onclick = async () => { await navigator.clipboard.writeText($('result').value); $('copy').textContent='Copied'; setTimeout(()=>$('copy').textContent='Copy',1200); };
refresh();

async function adopt(kind) { const [tab]=await chrome.tabs.query({active:true,lastFocusedWindow:true}); if(!tab?.url||!tab.url.startsWith('https://x.com/')&&!tab.url.startsWith('https://twitter.com/')){ $('voiceStatus').textContent='Open your X profile first.'; return; } $('voiceStatus').textContent=kind==='replies'?'Collecting up to 40 replies…':'Collecting up to 20 posts…'; try { const found=await sendTabMessage(tab.id,{type:'GET_PROFILE_POSTS',kind}); if(!found?.posts?.length) throw new Error('No samples found in this profile tab.'); const key=kind==='posts'?'voicePosts':kind==='replies'?'voiceReplies':'voiceSamples'; await chrome.storage.local.set({[key]:found.posts}); $('voiceStatus').textContent=`Saved ${found.posts.length} ${kind} from @${found.username}.`; } catch(e) { $('voiceStatus').textContent=e.message || 'Could not read profile samples.'; } }
$('adoptPosts').onclick=()=>adopt('posts'); $('adoptReplies').onclick=()=>adopt('replies');
$('saveInstructions').onclick=async()=>{await chrome.storage.local.set({customInstructions:$('customInstructions').value});$('voiceStatus').textContent='Custom guidance saved.';};
chrome.storage.local.get(['voicePosts','voiceReplies','voiceSamples','customInstructions']).then(v=>{if(v.customInstructions)$('customInstructions').value=v.customInstructions;const n=(v.voicePosts?.length||0)+(v.voiceReplies?.length||0)+(v.voiceSamples?.length||0);if(n)$('voiceStatus').textContent=`Voice context saved (${n} samples).`;});
