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
  const saved=await chrome.storage.local.get(['voiceProfile','customInstructions']);
  chrome.runtime.sendMessage({type:'GENERATE_REPLY', post:currentPost.text, images:currentPost.images||[], take, profile:saved.voiceProfile||'', guidance:saved.customInstructions||$('customInstructions').value, tone:$('tone').value, length:$('length').value}, response => {
    $('generate').disabled = false;
    if (chrome.runtime.lastError || response?.error) { $('status').textContent = response?.error || chrome.runtime.lastError.message; return; }
    $('result').value = response?.text || ''; $('resultSection').classList.remove('hidden'); $('status').textContent = '';
  });
};
$('copy').onclick = async () => { await navigator.clipboard.writeText($('result').value); $('copy').textContent='Copied'; setTimeout(()=>$('copy').textContent='Copy',1200); };
refresh();

async function adopt(kind) { const [tab]=await chrome.tabs.query({active:true,lastFocusedWindow:true}); if(!tab?.url||!tab.url.startsWith('https://x.com/')&&!tab.url.startsWith('https://twitter.com/')){ $('voiceStatus').textContent='Open your X profile first.'; return; } $('voiceStatus').textContent=kind==='replies'?'Collecting up to 30 replies…':'Collecting up to 20 posts…'; try { const found=await sendTabMessage(tab.id,{type:'GET_PROFILE_POSTS',kind}); if(found?.error) throw new Error(found.error); if(!found?.posts?.length) throw new Error('No samples found in this profile tab.'); const key=kind==='posts'?'voicePosts':'voiceReplies'; await chrome.storage.local.set({[key]:found.posts}); $('voiceStatus').textContent=`Saved ${found.posts.length} ${kind} from @${found.username}. Build your voice profile when ready.`; } catch(e) { $('voiceStatus').textContent=e.message || 'Could not read profile samples.'; } }
$('adoptPosts').onclick=()=>adopt('posts'); $('adoptReplies').onclick=()=>adopt('replies');
$('saveInstructions').onclick=async()=>{await chrome.storage.local.set({customInstructions:$('customInstructions').value});$('voiceStatus').textContent='Custom guidance saved.';};
async function request(type,payload) { return new Promise((resolve,reject)=>chrome.runtime.sendMessage({type,...payload},response=>{if(chrome.runtime.lastError)reject(new Error(chrome.runtime.lastError.message));else if(response?.error)reject(new Error(response.error));else resolve(response);})); }
$('buildVoice').onclick=async()=>{ $('buildVoice').disabled=true; $('voiceStatus').textContent='Analyzing your writing samples…'; try { const v=await chrome.storage.local.get(['voicePosts','voiceReplies']); if(!(v.voicePosts?.length||v.voiceReplies?.length))throw new Error('Adopt posts or replies first.'); const result=await request('ANALYZE_VOICE',{posts:v.voicePosts||[],replies:v.voiceReplies||[]}); let profile=result.profile; try {profile=JSON.stringify(JSON.parse(profile),null,2);}catch{} await chrome.storage.local.set({voiceProfile:profile,voiceProfileUpdatedAt:Date.now()}); $('voiceProfile').value=profile; $('profileMeta').textContent='ready'; $('voiceStatus').textContent='Voice profile built. Review or edit it above.'; }catch(e){$('voiceStatus').textContent=e.message;}finally{$('buildVoice').disabled=false;} };
$('voiceProfile').onchange=async()=>{await chrome.storage.local.set({voiceProfile:$('voiceProfile').value});$('profileMeta').textContent='edited';};
$('clearVoice').onclick=async()=>{await chrome.storage.local.remove(['voicePosts','voiceReplies','voiceSamples','voiceProfile','voiceProfileUpdatedAt']);$('voiceProfile').value='';$('profileMeta').textContent='not built yet';$('voiceStatus').textContent='Saved samples and voice profile cleared.';};
chrome.storage.local.get(['voicePosts','voiceReplies','voiceSamples','voiceProfile','voiceProfileUpdatedAt','customInstructions']).then(v=>{if(v.customInstructions)$('customInstructions').value=v.customInstructions;if(v.voiceProfile){$('voiceProfile').value=v.voiceProfile;$('profileMeta').textContent='ready';}const n=(v.voicePosts?.length||0)+(v.voiceReplies?.length||0)+(v.voiceSamples?.length||0);if(n)$('voiceStatus').textContent=`Saved ${v.voicePosts?.length||0} posts and ${v.voiceReplies?.length||0} replies.`;});
