const $ = (id) => document.getElementById(id);

let currentPost = null;
let currentPostId = null;
let lastDraftedPostId = null;
let isScanningPosts = false;
let isScanningReplies = false;
let postsPreviewVisible = true;
let repliesPreviewVisible = true;

// Tone, Length & Angle state
let selectedTone = 'My Voice';
let selectedLength = 'Normal';
let selectedAngle = 'Auto';
let isPostExpanded = false;
let isAngleExpanded = false;

// -------------------------------------------------------------
// Deterministic Post Breakdown & Hook Extractor (Zero Latency)
// -------------------------------------------------------------
function extractPostHook(fullText, cardContext) {
  const text = (fullText || '').trim();
  if (!text && !cardContext) return { category: 'General', keyHook: '' };

  const lower = text.toLowerCase();
  const isLaunchOrLink = Boolean(cardContext) || /https?:\/\//i.test(text) || /\b(launched|launching|introducing|product\s*hunt|floor\d+\.com|shipped|built)\b/i.test(lower);
  const isHotTake = /\b(hot\s*take|unpopular\s*opinion|vs\.?|overrated|underrated|is\s*dead|stop\s*doing|irrelevant|myth)\b/i.test(lower) ||
                    /\b\d+(\.\d+)?\s*(?:[A-Za-z$%]+)?\s*vs\.?\s*\d+(\.\d+)?/i.test(text);
  const isQuestion = text.includes('?') || /^(who|what|why|how|when|where|is|are|does|can|anybody|anyone|should|would|could)\b/i.test(text);
  const isTechnical = /\b(postgres|redis|sqlite|api|docker|k8s|css|typescript|javascript|python|rust|sql|database|latency|cpu|concurrency|memory|benchmark)\b/i.test(lower);
  const isStory = /\b(years\s*ago|months\s*ago|started\s*in|my\s*first|when\s*i|we\s*almost|journey|bootstrapped)\b/i.test(lower);

  let category = 'General';
  if (isLaunchOrLink && (cardContext || /https?:\/\/|floor\d+\.com/i.test(text))) {
    category = 'Launch / Link';
  } else if (isHotTake) {
    category = 'Hot take';
  } else if (isQuestion) {
    category = 'Question';
  } else if (isTechnical) {
    category = 'Technical';
  } else if (isStory) {
    category = 'Story';
  }

  let keyHook = '';
  const vsMatches = text.match(/[A-Za-z0-9_$.%-]+(?:\s+[A-Za-z0-9_$.%-]+)?\s+vs\.?\s+[A-Za-z0-9_$.%-]+(?:\s+[A-Za-z0-9_$.%-]+)?/gi);
  const numMatches = text.match(/\b\d+(?:\.\d+)?\s*(?:LPA|k\s*MRR|k\s*ARR|k|m|%|x|cgpa|gpa|\$)\b/gi);

  if (vsMatches && vsMatches.length > 0) {
    keyHook = vsMatches.slice(0, 2).join(' · ');
    if (numMatches && numMatches.length > 0) {
      const extraNums = numMatches.filter(n => !keyHook.toLowerCase().includes(n.toLowerCase())).slice(0, 2);
      if (extraNums.length > 0) {
        keyHook += ` · ${extraNums.join(' · ')}`;
      }
    }
  } else if (cardContext) {
    keyHook = cardContext.slice(0, 65);
  } else if (numMatches && numMatches.length >= 2) {
    keyHook = numMatches.slice(0, 3).join(' · ');
  } else if (isQuestion) {
    const questionMatch = text.match(/([^.!?\n]{8,}\?)/);
    keyHook = questionMatch ? questionMatch[1].trim() : text.slice(0, 65);
  } else {
    const firstSentence = text.split(/[.\n]/)[0].trim();
    keyHook = firstSentence.length <= 70 ? firstSentence : firstSentence.slice(0, 65) + '…';
  }

  return { category, keyHook };
}

// -------------------------------------------------------------
// Live Character Counter
// -------------------------------------------------------------
function updateCharCount() {
  const text = $('result')?.value || '';
  const len = text.length;
  const countEl = $('charCount');
  if (countEl) {
    countEl.textContent = `${len} / 280`;
    if (len > 280) {
      countEl.classList.add('over-limit');
    } else {
      countEl.classList.remove('over-limit');
    }
  }
}

$('result')?.addEventListener('input', updateCharCount);

// -------------------------------------------------------------
// View Navigation
// -------------------------------------------------------------
function showView(viewName) {
  if (viewName === 'voice') {
    $('view-drafting').classList.add('hidden');
    $('view-voice').classList.remove('hidden');
    refreshVoiceStudio();
  } else {
    $('view-voice').classList.add('hidden');
    $('view-drafting').classList.remove('hidden');
    updateVoiceHeaderPill();
    refreshPost();
  }
}

$('btnVoiceStatus').onclick = () => showView('voice');
$('btnSetupVoiceCallout').onclick = () => showView('voice');
$('btnBackToReply').onclick = () => showView('drafting');

// -------------------------------------------------------------
// Voice Status Pill & Callout
// -------------------------------------------------------------
async function updateVoiceHeaderPill() {
  const data = await chrome.storage.local.get(['voiceProfile']);
  const hasProfile = Boolean(data.voiceProfile && data.voiceProfile.trim());

  if (hasProfile) {
    $('btnVoiceStatus').className = 'voice-pill ready';
    $('txtVoiceStatus').textContent = 'Voice: Ready';
    $('voiceCallout').classList.add('hidden');
  } else {
    $('btnVoiceStatus').className = 'voice-pill setup';
    $('txtVoiceStatus').textContent = 'Set up voice →';
    $('voiceCallout').classList.remove('hidden');
  }
}

// -------------------------------------------------------------
// Active Tab Communication Helper
// -------------------------------------------------------------
async function sendTabMessage(tabId, message) {
  try {
    return await chrome.tabs.sendMessage(tabId, message);
  } catch {
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ['dist/content.js']
      });
      await new Promise(resolve => setTimeout(resolve, 150));
      return await chrome.tabs.sendMessage(tabId, message);
    } catch {
      throw new Error('Cannot connect to X page. Please refresh the X tab.');
    }
  }
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  return tab;
}

// -------------------------------------------------------------
// Main Drafting View Logic
// -------------------------------------------------------------
function renderPost(post) {
  const newPostId = post?.id || post?.url || (post?.text ? post.text.slice(0, 50) : null);

  // Clear stale draft immediately if navigating to a new post
  if (lastDraftedPostId && newPostId && newPostId !== lastDraftedPostId) {
    $('resultSection').classList.add('hidden');
    $('result').value = '';
    updateCharCount();
    $('status').textContent = '';
  }

  currentPost = post;
  currentPostId = newPostId;

  // Render author badge if present
  const authorBadge = $('postAuthorBadge');
  if (authorBadge) {
    if (post?.authorHandle) {
      authorBadge.textContent = `@${post.authorHandle}`;
      authorBadge.classList.remove('hidden');
    } else {
      authorBadge.classList.add('hidden');
    }
  }

  // Render link preview card metadata if present
  const cardMeta = $('postCardMeta');
  if (cardMeta) {
    if (post?.cardContext) {
      cardMeta.textContent = `🔗 ${post.cardContext}`;
      cardMeta.classList.remove('hidden');
    } else {
      cardMeta.classList.add('hidden');
    }
  }

  const postText = post?.text || '';
  $('postText').textContent = postText || 'No post detected. Open an X post, then refresh.';
  $('postLink').textContent = post?.url || '';
  $('postLink').href = post?.url || '#';
  $('postLink').style.display = post?.url ? 'inline-block' : 'none';

  // Collapsible clamp for posts longer than 3 lines / ~140 chars
  const toggleExpandBtn = $('btnTogglePostExpand');
  if (toggleExpandBtn) {
    if (postText && (postText.length > 140 || postText.includes('\n'))) {
      toggleExpandBtn.classList.remove('hidden');
      $('postText').classList.toggle('clamped', !isPostExpanded);
      toggleExpandBtn.textContent = isPostExpanded ? 'Show less' : 'Show more';
    } else {
      toggleExpandBtn.classList.add('hidden');
      $('postText').classList.remove('clamped');
    }
  }

  // Deterministic local post hook breakdown strip (Zero extra API calls)
  const breakdownStrip = $('postBreakdownStrip');
  if (breakdownStrip) {
    if (postText) {
      if (!post.keyHook) {
        const hook = extractPostHook(postText, post.cardContext);
        post.category = hook.category;
        post.keyHook = hook.keyHook;
      }
      $('postCategoryBadge').textContent = post.category || 'General';
      $('postKeyHook').textContent = post.keyHook || postText.slice(0, 60);
      breakdownStrip.classList.remove('hidden');
    } else {
      breakdownStrip.classList.add('hidden');
    }
  }
}

// Post Expand / Collapse Toggle
$('btnTogglePostExpand')?.addEventListener('click', () => {
  isPostExpanded = !isPostExpanded;
  $('postText').classList.toggle('clamped', !isPostExpanded);
  $('btnTogglePostExpand').textContent = isPostExpanded ? 'Show less' : 'Show more';
});

// Post Manual Edit & Paste Mode
$('btnEditPost')?.addEventListener('click', () => {
  const isEditing = !$('postEditWrap').classList.contains('hidden');
  if (isEditing) {
    $('postEditWrap').classList.add('hidden');
    $('postDisplayWrap').classList.remove('hidden');
    $('btnEditPostText').textContent = 'Edit';
  } else {
    $('postEditText').value = currentPost?.text || '';
    $('postDisplayWrap').classList.add('hidden');
    $('postEditWrap').classList.remove('hidden');
    $('btnEditPostText').textContent = 'Close';
    $('postEditText').focus();
  }
});

$('btnCancelEditPost')?.addEventListener('click', () => {
  $('postEditWrap').classList.add('hidden');
  $('postDisplayWrap').classList.remove('hidden');
  $('btnEditPostText').textContent = 'Edit';
});

$('btnDoneEditPost')?.addEventListener('click', () => {
  const updatedText = $('postEditText').value.trim();
  if (currentPost) {
    currentPost.text = updatedText;
    const hook = extractPostHook(updatedText, currentPost.cardContext);
    currentPost.category = hook.category;
    currentPost.keyHook = hook.keyHook;
  } else {
    const hook = extractPostHook(updatedText, null);
    currentPost = {
      id: 'manual-' + Date.now(),
      text: updatedText,
      authorName: 'Author',
      authorHandle: '',
      url: '#',
      category: hook.category,
      keyHook: hook.keyHook
    };
  }
  renderPost(currentPost);
  $('postEditWrap').classList.add('hidden');
  $('postDisplayWrap').classList.remove('hidden');
  $('btnEditPostText').textContent = 'Edit';
});

// Tone Selection Pills (1-tap)
document.querySelectorAll('#tonePillsGroup .choice-pill').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('#tonePillsGroup .choice-pill').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedTone = btn.dataset.tone || 'Normal';
  };
});

// Length Selection (3-step Segmented Bar)
document.querySelectorAll('#lengthSegmented .segment-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('#lengthSegmented .segment-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedLength = btn.dataset.length || 'Normal';
  };
});

// Angle / Tactic Accordion Toggle
$('btnToggleAngle')?.addEventListener('click', () => {
  isAngleExpanded = !isAngleExpanded;
  $('anglePillsContainer').classList.toggle('hidden', !isAngleExpanded);
  $('angleChevron').classList.toggle('rotated', isAngleExpanded);
  $('btnToggleAngle').setAttribute('aria-expanded', String(isAngleExpanded));
});

// Angle Selection Pills (1-tap)
document.querySelectorAll('#anglePillsContainer .angle-pill').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('#anglePillsContainer .angle-pill').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedAngle = btn.dataset.angle || 'Auto';
    $('selectedAngleLabel').textContent = selectedAngle;
  };
});

async function refreshPost() {
  const tab = await getActiveTab();
  if (!tab?.url || !/^https?:\/\/(x|twitter)\.com\//.test(tab.url)) {
    renderPost(null);
    $('status').textContent = 'Open an X page to detect its post.';
    return;
  }

  try {
    const response = await sendTabMessage(tab.id, { type: 'GET_POST' });
    renderPost(response?.post || null);
    $('status').textContent = '';
  } catch (err) {
    renderPost(null);
    $('status').textContent = err.message;
  }
}

$('refresh').onclick = refreshPost;

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === 'POST_CONTEXT') {
    renderPost(message.post);
  }
});

// Draft Generation
$('generate').onclick = async () => {
  if (!currentPost?.text) {
    $('status').textContent = 'Open a post on X and refresh first.';
    return;
  }

  $('generate').disabled = true;
  $('status').textContent = 'Drafting reply in your voice…';

  const saved = await chrome.storage.local.get(['voiceProfile', 'customInstructions']);

  chrome.runtime.sendMessage({
    type: 'GENERATE_REPLY',
    post: currentPost.text,
    postAuthor: currentPost.authorName || '',
    authorHandle: currentPost.authorHandle || '',
    cardContext: currentPost.cardContext || null,
    quoteContext: currentPost.quoteContext || null,
    hasImage: Boolean(currentPost.hasImage),
    hasVideo: Boolean(currentPost.hasVideo),
    imageAlt: currentPost.imageAlt || null,
    images: currentPost.images || [],
    take: $('take').value.trim(),
    profile: saved.voiceProfile || '',
    guidance: saved.customInstructions || '',
    tone: selectedTone,
    length: selectedLength,
    angle: selectedAngle,
    keyHook: currentPost.keyHook || '',
    category: currentPost.category || ''
  }, (response) => {
    $('generate').disabled = false;
    if (chrome.runtime.lastError || response?.error) {
      $('status').textContent = response?.error || chrome.runtime.lastError.message;
      return;
    }

    $('result').value = response?.text || '';
    lastDraftedPostId = currentPostId;
    updateCharCount();
    $('resultSection').classList.remove('hidden');
    $('status').textContent = '';
  });
};

$('copy').onclick = async () => {
  const text = $('result').value;
  if (!text) return;
  await navigator.clipboard.writeText(text);
  $('copy').textContent = 'Copied ✓';
  setTimeout(() => { $('copy').textContent = 'Copy'; }, 1200);
};

// -------------------------------------------------------------
// 1-Tap Refinement Actions
// -------------------------------------------------------------
async function refineDraft(action, buttonEl) {
  const draft = $('result').value.trim();
  if (!draft || !currentPost) return;

  const originalText = buttonEl.textContent;
  buttonEl.textContent = '…';
  buttonEl.disabled = true;
  $('status').textContent = `Refining draft (${originalText.trim()})…`;

  const saved = await chrome.storage.local.get(['voiceProfile', 'customInstructions']);

  chrome.runtime.sendMessage({
    type: 'REFINE_REPLY',
    action,
    draft,
    post: currentPost.text,
    authorHandle: currentPost.authorHandle || '',
    cardContext: currentPost.cardContext || null,
    quoteContext: currentPost.quoteContext || null,
    profile: saved.voiceProfile || '',
    guidance: saved.customInstructions || '',
    tone: selectedTone,
    length: selectedLength,
    angle: selectedAngle,
    keyHook: currentPost.keyHook || '',
    category: currentPost.category || '',
    take: $('take').value.trim()
  }, (response) => {
    buttonEl.textContent = originalText;
    buttonEl.disabled = false;

    if (chrome.runtime.lastError || response?.error) {
      $('status').textContent = response?.error || chrome.runtime.lastError.message;
      return;
    }

    $('result').value = response?.text || draft;
    updateCharCount();
    $('status').textContent = '';
  });
}

document.querySelectorAll('.refine-pill').forEach(btn => {
  btn.onclick = () => {
    const action = btn.dataset.action;
    if (action) refineDraft(action, btn);
  };
});

// -------------------------------------------------------------
// Auto-Detect & Persist User Handle
// -------------------------------------------------------------
async function resolveUserHandle(activeTabInfo = null) {
  // 1. Stored ownerHandle
  const stored = await chrome.storage.local.get(['ownerHandle']);
  if (stored.ownerHandle) {
    return stored.ownerHandle.replace(/^@/, '');
  }

  // 2. Query active X tab's DOM for logged-in profile link
  if (activeTabInfo?.loggedInHandle) {
    const handle = activeTabInfo.loggedInHandle.replace(/^@/, '');
    await chrome.storage.local.set({ ownerHandle: handle });
    return handle;
  }

  // 3. Extract from current profile URL
  if (activeTabInfo?.isProfile && activeTabInfo?.username) {
    const handle = activeTabInfo.username.replace(/^@/, '');
    await chrome.storage.local.set({ ownerHandle: handle });
    return handle;
  }

  return null;
}

// -------------------------------------------------------------
// Shortcut Navigation to X Profile Tabs
// -------------------------------------------------------------
async function navigateToXTab(subpath) {
  const tab = await getActiveTab();
  let tabInfo = null;

  if (tab?.id && tab.url && /^https?:\/\/(x|twitter)\.com\//.test(tab.url)) {
    try {
      tabInfo = await sendTabMessage(tab.id, { type: 'CHECK_PROFILE_TAB' });
    } catch {}
  }

  const handle = await resolveUserHandle(tabInfo);

  if (handle) {
    const targetUrl = `https://x.com/${handle}${subpath}`;
    if (tab?.id && tab.url && /^https?:\/\/(x|twitter)\.com\//.test(tab.url)) {
      await chrome.tabs.update(tab.id, { url: targetUrl });
    } else {
      await chrome.tabs.create({ url: targetUrl });
    }
  } else {
    // Fallback if handle is not yet discovered
    const fallbackUrl = 'https://x.com';
    if (tab?.id && tab.url && /^https?:\/\/(x|twitter)\.com\//.test(tab.url)) {
      await chrome.tabs.update(tab.id, { url: fallbackUrl });
    } else {
      await chrome.tabs.create({ url: fallbackUrl });
    }
    const statusHint = subpath === '' ? 'postsScanStatus' : 'repliesScanStatus';
    $(statusHint).textContent = 'Sign in to X, then click again.';
  }
}

$('btnNavPosts').onclick = () => navigateToXTab('');
$('btnNavReplies').onclick = () => navigateToXTab('/with_replies');

// -------------------------------------------------------------
// Voice Studio Tab Guard & Status Checking
// -------------------------------------------------------------
async function checkProfileTabGuard() {
  const tab = await getActiveTab();
  if (!tab?.url || !/^https?:\/\/(x|twitter)\.com\//.test(tab.url)) {
    setTrackAGuard(false, 'Open your X Profile → Posts tab to scan');
    setTrackBGuard(false, 'Switch to your X Profile → Replies tab to scan');
    return;
  }

  try {
    const info = await sendTabMessage(tab.id, { type: 'CHECK_PROFILE_TAB' });

    // Persist discovered handle
    if (info?.loggedInHandle || (info?.isProfile && info?.username)) {
      await chrome.storage.local.set({ ownerHandle: info.loggedInHandle || info.username });
    }

    if (!info?.isProfile) {
      setTrackAGuard(false, 'Open your X Profile → Posts tab to scan');
      setTrackBGuard(false, 'Switch to your X Profile → Replies tab to scan');
      return;
    }

    // Evaluate Track A (Posts tab)
    if (info.activeTab === 'posts') {
      setTrackAGuard(true, `Ready to scan @${info.username}'s posts`);
    } else {
      setTrackAGuard(false, 'Open X Profile Posts tab to scan');
    }

    // Evaluate Track B (Replies tab)
    if (info.activeTab === 'replies') {
      setTrackBGuard(true, `Ready to scan @${info.username}'s replies`);
    } else {
      setTrackBGuard(false, 'Switch to X Profile Replies tab to scan');
    }
  } catch {
    setTrackAGuard(false, 'Open X Profile Posts tab to scan');
    setTrackBGuard(false, 'Switch to X Profile Replies tab to scan');
  }
}

function setTrackAGuard(ready, message) {
  const dot = $('trackADot');
  const text = $('trackAText');
  if (dot) dot.className = ready ? 'guard-dot green' : 'guard-dot amber';
  if (text) text.textContent = message;
  if (!isScanningPosts) {
    $('btnScanPosts').disabled = !ready;
  }
}

function setTrackBGuard(ready, message) {
  const dot = $('trackBDot');
  const text = $('trackBText');
  if (dot) dot.className = ready ? 'guard-dot green' : 'guard-dot amber';
  if (text) text.textContent = message;
  if (!isScanningReplies) {
    $('btnScanReplies').disabled = !ready;
  }
}

// Reactive Tab change listeners
chrome.tabs.onActivated?.addListener(() => {
  if (!$('view-voice').classList.contains('hidden')) {
    checkProfileTabGuard();
  } else {
    refreshPost();
  }
});

chrome.tabs.onUpdated?.addListener((_tabId, changeInfo) => {
  if (changeInfo.status === 'complete' || changeInfo.url) {
    if (!$('view-voice').classList.contains('hidden')) {
      checkProfileTabGuard();
    } else {
      refreshPost();
    }
  }
});

// -------------------------------------------------------------
// Sample Preview Renderers & Individual Deletion
// -------------------------------------------------------------
function renderPostsPreview(posts, handle) {
  const container = $('postsPreviewContainer');
  const list = $('postsPreviewList');
  const countEl = $('postsPreviewCount');

  countEl.textContent = posts.length;

  if (!posts || posts.length === 0) {
    container.classList.add('hidden');
    list.innerHTML = '';
    return;
  }

  container.classList.remove('hidden');
  list.innerHTML = '';

  posts.forEach((item, index) => {
    const row = document.createElement('div');
    row.className = 'sample-preview-item';

    const indexSpan = document.createElement('span');
    indexSpan.className = 'sample-index';
    indexSpan.textContent = String(index + 1).padStart(2, '0');

    const snippetSpan = document.createElement('span');
    snippetSpan.className = 'sample-snippet';
    snippetSpan.textContent = item.text || (typeof item === 'string' ? item : '');

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-sample-btn';
    deleteBtn.textContent = '×';
    deleteBtn.title = 'Remove this post sample';
    deleteBtn.onclick = async (e) => {
      e.stopPropagation();
      const updated = posts.filter((_, i) => i !== index);
      await chrome.storage.local.set({ adoptedPosts: updated });
      refreshVoiceStudio();
    };

    row.append(indexSpan, snippetSpan, deleteBtn);
    list.appendChild(row);
  });
}

function renderRepliesPreview(replies, handle) {
  const container = $('repliesPreviewContainer');
  const list = $('repliesPreviewList');
  const countEl = $('repliesPreviewCount');

  countEl.textContent = replies.length;

  if (!replies || replies.length === 0) {
    container.classList.add('hidden');
    list.innerHTML = '';
    return;
  }

  container.classList.remove('hidden');
  list.innerHTML = '';

  replies.forEach((item, index) => {
    const row = document.createElement('div');
    row.className = 'sample-preview-item';

    const indexSpan = document.createElement('span');
    indexSpan.className = 'sample-index';
    indexSpan.textContent = String(index + 1).padStart(2, '0');

    const snippetSpan = document.createElement('span');
    snippetSpan.className = 'sample-snippet';
    snippetSpan.textContent = item.text || (typeof item === 'string' ? item : '');

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-sample-btn';
    deleteBtn.textContent = '×';
    deleteBtn.title = 'Remove this reply sample';
    deleteBtn.onclick = async (e) => {
      e.stopPropagation();
      const updated = replies.filter((_, i) => i !== index);
      await chrome.storage.local.set({ adoptedReplies: updated });
      refreshVoiceStudio();
    };

    row.append(indexSpan, snippetSpan, deleteBtn);
    list.appendChild(row);
  });
}

// Toggle preview visibility
$('btnTogglePostsPreview').onclick = () => {
  postsPreviewVisible = !postsPreviewVisible;
  $('postsPreviewList').classList.toggle('hidden', !postsPreviewVisible);
  $('btnTogglePostsPreview').textContent = postsPreviewVisible ? 'Hide samples' : 'Show samples';
};

$('btnToggleRepliesPreview').onclick = () => {
  repliesPreviewVisible = !repliesPreviewVisible;
  $('repliesPreviewList').classList.toggle('hidden', !repliesPreviewVisible);
  $('btnToggleRepliesPreview').textContent = repliesPreviewVisible ? 'Hide samples' : 'Show samples';
};

// -------------------------------------------------------------
// Voice Studio State & Synchronized Refresh
// -------------------------------------------------------------
async function refreshVoiceStudio() {
  await checkProfileTabGuard();

  const data = await chrome.storage.local.get([
    'adoptedPosts',
    'adoptedReplies',
    'voicePosts',
    'voiceReplies',
    'voiceProfile',
    'voiceProfileUpdatedAt',
    'customInstructions',
    'ownerHandle'
  ]);

  const posts = data.adoptedPosts || data.voicePosts || [];
  const replies = data.adoptedReplies || data.voiceReplies || [];
  const handle = data.ownerHandle ? `@${data.ownerHandle.replace(/^@/, '')}` : '';

  // Clean tabular count in card header row
  $('postsCountBadge').textContent = `${posts.length} / 40`;
  $('repliesCountBadge').textContent = `${replies.length} / 50`;

  if (posts.length > 0) {
    $('postsScanStatus').textContent = `Saved ${posts.length} posts${handle ? ` from ${handle}` : ''}.`;
  } else {
    $('postsScanStatus').textContent = '';
  }

  if (replies.length > 0) {
    $('repliesScanStatus').textContent = `Saved ${replies.length} replies${handle ? ` from ${handle}` : ''}.`;
  } else {
    $('repliesScanStatus').textContent = '';
  }

  // Render previews
  renderPostsPreview(posts, handle);
  renderRepliesPreview(replies, handle);

  // Profile synthesis readiness
  const total = posts.length + replies.length;
  $('btnBuildProfile').disabled = total === 0;

  if (total === 0) {
    $('buildProfileStatus').textContent = 'Adopt at least one post or reply to build your profile.';
  } else {
    $('buildProfileStatus').textContent = `${total} samples ready for synthesis.`;
  }

  updateProfileView(data.voiceProfile);

  if (data.customInstructions) {
    $('txtCustomRules').value = data.customInstructions;
  }
}

// -------------------------------------------------------------
// Voice Profile Display & Clean Edit Toggle
// -------------------------------------------------------------
let isEditingProfile = false;

function updateProfileView(profileText) {
  const card = $('profileViewCard');
  const txt = $('txtVoiceProfile');
  const editBtn = $('btnEditProfile');
  const val = (profileText || '').trim();

  txt.value = val;

  if (val) {
    card.textContent = val;
    card.classList.remove('empty');
    if (editBtn) editBtn.classList.remove('hidden');
    $('profileMeta').textContent = 'ready';
    $('profileMeta').className = 'meta-tag ready';
  } else {
    card.textContent = "Click 'Build / Rebuild Voice Profile' once you have adopted posts or replies...";
    card.classList.add('empty');
    if (editBtn) editBtn.classList.add('hidden');
    $('profileMeta').textContent = 'not built yet';
    $('profileMeta').className = 'meta-tag';
  }

  if (!isEditingProfile) {
    card.classList.remove('hidden');
    txt.classList.add('hidden');
    if (editBtn) editBtn.textContent = 'Edit';
  } else {
    card.classList.add('hidden');
    txt.classList.remove('hidden');
    if (editBtn) editBtn.textContent = 'Done';
  }
}

if ($('btnEditProfile')) {
  $('btnEditProfile').onclick = async () => {
    isEditingProfile = !isEditingProfile;
    const card = $('profileViewCard');
    const txt = $('txtVoiceProfile');
    const editBtn = $('btnEditProfile');

    if (isEditingProfile) {
      card.classList.add('hidden');
      txt.classList.remove('hidden');
      txt.focus();
      editBtn.textContent = 'Done';
    } else {
      const val = txt.value.trim();
      await chrome.storage.local.set({
        voiceProfile: val,
        voiceProfileUpdatedAt: Date.now()
      });
      updateProfileView(val);
      $('profileMeta').textContent = 'edited';
      $('profileMeta').className = 'meta-tag';
      updateVoiceHeaderPill();
    }
  };
}

// -------------------------------------------------------------
// Track A — Scan & Clear Posts
// -------------------------------------------------------------
$('btnScanPosts').onclick = async () => {
  const tab = await getActiveTab();
  if (!tab?.id) return;

  if (isScanningPosts) {
    $('postsScanStatus').textContent = 'Stopping scan…';
    try {
      await chrome.tabs.sendMessage(tab.id, { type: 'STOP_SCAN' });
    } catch {}
    return;
  }

  isScanningPosts = true;
  $('btnScanPosts').textContent = 'Stop Scan';
  $('btnScanPosts').classList.add('scanning');
  $('postsScanStatus').textContent = 'Scanning visible posts on X…';

  try {
    const response = await sendTabMessage(tab.id, {
      type: 'START_SCAN',
      kind: 'posts',
      limit: 40
    });

    if (response?.error) {
      $('postsScanStatus').textContent = response.error;
    } else if (response?.posts) {
      if (response.username) {
        await chrome.storage.local.set({ ownerHandle: response.username });
      }

      const stored = await chrome.storage.local.get(['adoptedPosts', 'voicePosts']);
      const currentList = stored.adoptedPosts || stored.voicePosts || [];

      // Deduplicate by status ID
      const map = new Map();
      currentList.forEach(item => {
        const id = item.id || item.url || item;
        map.set(id, item);
      });
      response.posts.forEach(item => {
        if (map.size < 40) {
          map.set(item.id, item);
        }
      });

      const updated = [...map.values()].slice(0, 40);
      await chrome.storage.local.set({ adoptedPosts: updated });

      // Automatically expand preview after scan
      postsPreviewVisible = true;
      $('postsPreviewList').classList.remove('hidden');
      $('btnTogglePostsPreview').textContent = 'Hide samples';
    }
  } catch (err) {
    $('postsScanStatus').textContent = err.message || 'Scan interrupted.';
  } finally {
    isScanningPosts = false;
    $('btnScanPosts').textContent = 'Scan Posts';
    $('btnScanPosts').classList.remove('scanning');
    refreshVoiceStudio();
  }
};

$('btnClearPosts').onclick = async () => {
  await chrome.storage.local.remove(['adoptedPosts', 'voicePosts']);
  refreshVoiceStudio();
};

// -------------------------------------------------------------
// Track B — Scan & Clear Replies
// -------------------------------------------------------------
$('btnScanReplies').onclick = async () => {
  const tab = await getActiveTab();
  if (!tab?.id) return;

  if (isScanningReplies) {
    $('repliesScanStatus').textContent = 'Stopping scan…';
    try {
      await chrome.tabs.sendMessage(tab.id, { type: 'STOP_SCAN' });
    } catch {}
    return;
  }

  isScanningReplies = true;
  $('btnScanReplies').textContent = 'Stop Scan';
  $('btnScanReplies').classList.add('scanning');
  $('repliesScanStatus').textContent = 'Scanning user replies on X…';

  try {
    const response = await sendTabMessage(tab.id, {
      type: 'START_SCAN',
      kind: 'replies',
      limit: 50
    });

    if (response?.error) {
      $('repliesScanStatus').textContent = response.error;
    } else if (response?.posts) {
      if (response.username) {
        await chrome.storage.local.set({ ownerHandle: response.username });
      }

      const stored = await chrome.storage.local.get(['adoptedReplies', 'voiceReplies']);
      const currentList = stored.adoptedReplies || stored.voiceReplies || [];

      // Deduplicate by status ID
      const map = new Map();
      currentList.forEach(item => {
        const id = item.id || item.url || item;
        map.set(id, item);
      });
      response.posts.forEach(item => {
        if (map.size < 50) {
          map.set(item.id, item);
        }
      });

      const updated = [...map.values()].slice(0, 50);
      await chrome.storage.local.set({ adoptedReplies: updated });

      // Automatically expand preview after scan
      repliesPreviewVisible = true;
      $('repliesPreviewList').classList.remove('hidden');
      $('btnToggleRepliesPreview').textContent = 'Hide samples';
    }
  } catch (err) {
    $('repliesScanStatus').textContent = err.message || 'Scan interrupted.';
  } finally {
    isScanningReplies = false;
    $('btnScanReplies').textContent = 'Scan Replies';
    $('btnScanReplies').classList.remove('scanning');
    refreshVoiceStudio();
  }
};

$('btnClearReplies').onclick = async () => {
  await chrome.storage.local.remove(['adoptedReplies', 'voiceReplies']);
  refreshVoiceStudio();
};

// -------------------------------------------------------------
// Card 3 — Build / Rebuild Profile & Custom Rules
// -------------------------------------------------------------
$('btnBuildProfile').onclick = async () => {
  $('btnBuildProfile').disabled = true;
  $('btnBuildProfile').textContent = 'Analyzing writing style…';
  $('buildProfileStatus').textContent = 'Synthesizing voice profile with Gemini…';

  try {
    const data = await chrome.storage.local.get([
      'adoptedPosts',
      'adoptedReplies',
      'voicePosts',
      'voiceReplies'
    ]);

    const posts = data.adoptedPosts || data.voicePosts || [];
    const replies = data.adoptedReplies || data.voiceReplies || [];

    if (posts.length + replies.length === 0) {
      throw new Error('Adopt posts or replies first before building profile.');
    }

    const response = await new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({
        type: 'ANALYZE_VOICE',
        posts,
        replies
      }, res => {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else if (res?.error) reject(new Error(res.error));
        else resolve(res);
      });
    });

    let profile = (response.profile || '').trim();
    // Strip enclosing markdown code fences if model wrapped them
    const fenceMatch = profile.match(/^```(?:markdown)?\s*\n?([\s\S]*?)\n?```$/i);
    if (fenceMatch) {
      profile = fenceMatch[1].trim();
    }

    await chrome.storage.local.set({
      voiceProfile: profile,
      voiceProfileUpdatedAt: Date.now()
    });

    isEditingProfile = false;
    updateProfileView(profile);
    $('buildProfileStatus').textContent = 'Voice profile successfully built!';
    updateVoiceHeaderPill();
  } catch (err) {
    $('buildProfileStatus').textContent = err.message || 'Failed to synthesize profile.';
  } finally {
    $('btnBuildProfile').disabled = false;
    $('btnBuildProfile').textContent = 'Build / Rebuild Voice Profile';
  }
};

$('txtVoiceProfile').onchange = async () => {
  await chrome.storage.local.set({ voiceProfile: $('txtVoiceProfile').value });
  $('profileMeta').textContent = 'edited';
  $('profileMeta').className = 'meta-tag';
  updateVoiceHeaderPill();
};

$('btnSaveRules').onclick = async () => {
  const rules = $('txtCustomRules').value;
  await chrome.storage.local.set({ customInstructions: rules });
  $('saveRulesFeedback').textContent = 'Rules saved ✓';
  setTimeout(() => {
    $('saveRulesFeedback').textContent = '';
  }, 2000);
};

// -------------------------------------------------------------
// Initialization
// -------------------------------------------------------------
updateVoiceHeaderPill();
refreshPost();
