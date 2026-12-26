import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canApplyEnhancement, EDIT_ACTIONS, ENHANCEMENT_ACTIONS, TONE_ACTIONS, resolveSteerMode } from '../core/composer-enhance.js';

test('enhancement applies only to the connected unchanged originating draft', () => {
  const composer = { isConnected: true, innerText: 'My draft' };
  assert.equal(canApplyEnhancement(composer, 'My draft', 2, 2), true);
  assert.equal(canApplyEnhancement(composer, 'My draft', 2, 3), false);
  assert.equal(canApplyEnhancement({ ...composer, innerText: 'Changed' }, 'My draft', 2, 2), false);
  assert.equal(canApplyEnhancement({ ...composer, isConnected: false }, 'My draft', 2, 2), false);
});
test('typed instruction enhances an existing draft, otherwise generates from post context', () => {
  assert.equal(resolveSteerMode('My draft', 'A post'), 'enhance');
  assert.equal(resolveSteerMode('My draft', null), 'enhance');
  assert.equal(resolveSteerMode('', 'A post'), 'generate');
  assert.equal(resolveSteerMode('   ', 'A post'), 'generate');
  assert.equal(resolveSteerMode('', null), 'none');
  assert.equal(resolveSteerMode(null, null), 'none');
});
test('offers eight distinct editing actions in edit and tone groups', () => {
  assert.deepEqual(EDIT_ACTIONS.map(([id]) => id), ['grammar', 'shorter', 'longer', 'rephrase']);
  assert.deepEqual(TONE_ACTIONS.map(([id]) => id), ['casual', 'witty', 'professional', 'bolder']);
  assert.equal(ENHANCEMENT_ACTIONS.length, 8);
  assert.equal(new Set(ENHANCEMENT_ACTIONS.map(([id]) => id)).size, 8);
});

import { parseHTML } from 'linkedom';
import { startComposerEnhance, namedEdit } from '../core/composer-enhance.js';

test('distinguishes draft words, generation requests and editing commands', () => {
  for (const input of ['i dont like social media', 'I agree but pricing is too high', 'bhai but ye kaise possible hai', 'I haven’t tried it yet']) {
    assert.equal(resolveSteerMode('', 'post',input),'polish');
  }
  for (const input of ['ask him how much it costs','write a funny reply','can you draft a response']) {
    assert.equal(resolveSteerMode('', 'post',input),'generate');
  }
  assert.equal(resolveSteerMode('',null,'fix grammar'),'needsDraft');
  assert.equal(resolveSteerMode('',null,'i really like this'),'polish');
  assert.equal(namedEdit('make this shorter'),'shorter');
  assert.equal(namedEdit('fix grammer'),'grammar');
  assert.equal(namedEdit('make this shorter and add an emoji'),undefined);
});

test('inline review uses the right source, shows complete text and blocks stale previews', t => {
  const {window,document} = parseHTML('<html><body><main><div><div><textarea placeholder="Reply"></textarea></div></div></main></body></html>');
  let stop;
  t.after(()=>stop?.());
  const globals = {window,document,location:{pathname:'/a/status/123'},Element:window.Element,MutationObserver:window.MutationObserver,
    getComputedStyle:()=>({fontFamily:'sans-serif',backgroundColor:'rgb(0, 0, 0)'})};
  for(const [name,value] of Object.entries(globals)){
    const old = Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{configurable:true,value});
    t.after(()=>old ? Object.defineProperty(globalThis,name,old) : delete globalThis[name]);
  }
  let root;
  const attach = window.Element.prototype.attachShadow;
  t.mock.method(window.Element.prototype,'attachShadow',function(opts){return root=attach.call(this,opts)});
  const requests=[];
  stop = startComposerEnhance({
    getPostContext:()=>({id:'123',text:'just be yourself',quoteContext:'quoted',parentContext:'parent',images:['url']}),
    send:(msg,done)=>requests.push({msg,done}),
  });
  const composer = document.querySelector('textarea');
  const field = root.querySelector('.steer-input');
  function type(input, value){
    input.value=value;
    input.dispatchEvent(new window.Event('input'));
  }
  const submit = root.querySelector('.steer-submit');
  const preview = root.querySelector('.preview');
  const apply = root.querySelector('.primary');
  type(field,'请写一条回复');
  const modeButton = root.querySelector('.steer-mode');
  assert.match(modeButton.textContent,/Edit/);
  modeButton.click();
  assert.match(modeButton.textContent,/Write/);
  type(field,'');
  type(field,'i dont like using social media');
  assert.match(modeButton.textContent,/Edit/);
  submit.click();
  assert.equal(requests[0].msg.action,'polish');
  assert.equal(requests[0].msg.draft,field.value);
  assert.equal(requests[0].msg.references.quote,'quoted');
  requests[0].done({text:"i don't like using social media"});
  assert.equal(preview.textContent,"i don't like using social media");
  assert.equal(composer.value,'');
  type(field,'ask him how he does it');
  assert.ok(preview.hidden);
  submit.click();
  assert.equal(requests[1].msg.type,'GENERATE_REPLY');
  assert.equal(requests[1].msg.inline,true);
  assert.equal(requests[1].msg.imageUrl,'url');
  requests[1].done({text:'how do you do it?'});
  type(composer,'i like it');
  assert.ok(apply.disabled);
  root.querySelector('[data-action="grammar"]').click();
  assert.equal(requests[2].msg.draft,'i like it');
  assert.equal(requests[2].msg.references,undefined);
  requests[2].done({noChange:true,message:'No grammar changes needed.'});
  assert.equal(preview.hidden,true);
  assert.equal(root.querySelector('.row').hidden,true);
  assert.equal(root.querySelector('.message').textContent,'No grammar changes needed.');
  type(field,'make this longer');
  submit.click();
  assert.equal(requests[3].msg.action,'longer');
  type(composer,'i like it a lot');
  requests[3].done({text:'i really like it.'});
  assert.ok(apply.disabled);
});

import { inlineDraftParts } from '../core/composer-enhance.js';
test('writing guidance and inline edit instructions stay separate from the reply words', () => {
  for (const input of [
    'For this post, ask about pricing', 'please write this kind of answer',
    'Could you give me a funny response?', 'how should i respond to this?',
    'Offer a respectful counterpoint without being combative', 'Keep it sharp and witty',
  ]) assert.equal(resolveSteerMode('', 'A post', input),'generate',input);
  for (const draft of ['how much is it?', 'write tests first', 'give me a break', 'ask me anything', 'my take: ship it']) {
    assert.equal(resolveSteerMode('', 'A post',draft),'polish',draft);
    assert.equal(inlineDraftParts(draft).draft,draft);
  }
  for (const input of ['fix grammar: i dont know','i dont know - fix grammar','fix grammar i dont know']) {
    assert.deepEqual(inlineDraftParts(input),{draft:'i dont know', action:'grammar'});
  }
  assert.deepEqual(inlineDraftParts('make this shorter: the first thing i would try is a restart'),
    {draft:'the first thing i would try is a restart',action:'shorter'});
  assert.equal(resolveSteerMode('my original words','A post','ask about pricing'),'enhance');
});

test('inline tool supports 1-click Draft, full REFINE_REPLY custom steer, Retry, Stop, Apply/Undo, and 3-surface themes', async t => {
  const { window, document } = parseHTML('<html><body><main><div><div><textarea placeholder="Reply"></textarea></div></div></main></body></html>');
  let stop;
  t.after(() => stop?.());
  let surfaceBg = 'rgb(21, 32, 43)'; // X Dim
  const globals = {
    window,
    document,
    location: { pathname: '/a/status/456' },
    Element: window.Element,
    Event: window.Event,
    HTMLTextAreaElement: window.HTMLTextAreaElement,
    HTMLInputElement: window.HTMLInputElement,
    MutationObserver: window.MutationObserver,
    getComputedStyle: () => ({ fontFamily: 'sans-serif', backgroundColor: surfaceBg }),
  };
  for (const [name, value] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value });
    t.after(() => old ? Object.defineProperty(globalThis, name, old) : delete globalThis[name]);
  }
  let root;
  const attach = window.Element.prototype.attachShadow;
  t.mock.method(window.Element.prototype, 'attachShadow', function(opts) { return root = attach.call(this, opts); });
  const requests = [];
  stop = startComposerEnhance({
    getPostContext: () => ({
      id: '456',
      text: 'Shipping v2 today',
      images: ['https://pbs.twimg.com/media/v2.jpg'],
      hasImage: true,
      threadComments: [{ handle: '@b', text: 'Looks fast!' }],
    }),
    send: (msg, done) => {
      if (msg.type === 'REPLY_FEEDBACK') {
        done?.({ feedback: null });
        return;
      }
      requests.push({ msg, done });
    },
  });

  const host = document.querySelector('[data-onereply-enhance="true"]');
  assert.equal(host.dataset.theme, 'dim');

  const composer = document.querySelector('textarea');
  const field = root.querySelector('.steer-input');
  const draftBtn = root.querySelector('.draft-btn');
  const submit = root.querySelector('.steer-submit');
  const preview = root.querySelector('.preview');
  const apply = root.querySelector('.primary');
  const retry = root.querySelector('.retry');
  const stopBtn = root.querySelector('.stop-btn');
  const undoBtn = root.querySelector('.undo-btn');
  const charCount = root.querySelector('.char-count');
  const account = root.querySelector('.account');

  function type(input, value) {
    input.value = value;
    input.dispatchEvent(new window.Event('input'));
  }

  // 1. Empty composer shows 1-click Draft button -> sends GENERATE_REPLY (inline: true)
  assert.equal(draftBtn.hidden, false);
  draftBtn.click();
  assert.equal(requests[0].msg.type, 'GENERATE_REPLY');
  assert.equal(requests[0].msg.inline, true);
  assert.equal(requests[0].msg.take, '');
  assert.equal(requests[0].msg.imageUrl, 'https://pbs.twimg.com/media/v2.jpg');
  assert.equal(stopBtn.hidden, false);
  requests[0].done({ text: 'Congrats on shipping v2!', outputId: 'out_1' });
  assert.equal(preview.textContent, 'Congrats on shipping v2!');
  assert.equal(charCount.textContent, '24/280');

  // 2. Retry passes previousDrafts to GENERATE_REPLY
  retry.click();
  assert.equal(requests[1].msg.type, 'GENERATE_REPLY');
  assert.deepEqual(requests[1].msg.previousDrafts, ['Congrats on shipping v2!']);
  requests[1].done({ text: 'Big milestone, congrats on v2!', outputId: 'out_2' });
  assert.equal(preview.textContent, 'Big milestone, congrats on v2!');

  // 3. Quick Pill chains onto the fresh preview via ENHANCE_DRAFT
  root.querySelector('[data-action="shorter"]').click();
  assert.equal(requests[2].msg.type, 'ENHANCE_DRAFT');
  assert.equal(requests[2].msg.action, 'shorter');
  assert.equal(requests[2].msg.draft, 'Big milestone, congrats on v2!');
  requests[2].done({ text: 'Congrats on v2!' });

  // 4. Apply inserts into composer and Undo restores previous text
  apply.click();
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(composer.value, 'Congrats on v2!');
  assert.equal(undoBtn.hidden, false);
  undoBtn.click();
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(composer.value, '');
  assert.equal(undoBtn.hidden, true);

  // 5. Existing draft + freeform steer routes to REFINE_REPLY (sidepanel API parity!)
  type(composer, 'Nice launch');
  type(field, 'punchier, no emojis');
  submit.click();
  assert.equal(requests[3].msg.type, 'REFINE_REPLY');
  assert.equal(requests[3].msg.inline, true);
  assert.equal(requests[3].msg.action, 'custom');
  assert.equal(requests[3].msg.draft, 'Nice launch');
  assert.equal(requests[3].msg.take, 'punchier, no emojis');
  assert.equal(requests[3].msg.imageUrl, 'https://pbs.twimg.com/media/v2.jpg');
  assert.equal(requests[3].msg.threadComments.length, 1);

  // 6. Stop cancels the active request and ignores stale response
  const reqId = requests[3].msg.requestId;
  stopBtn.click();
  assert.equal(requests[4].msg.type, 'CANCEL_INLINE_REQUEST');
  assert.equal(requests[4].msg.requestId, reqId);
  requests[3].done({ text: 'Late stale text' });
  assert.equal(preview.hidden, true);

  // 7. 429 error reveals the Open OneReply button
  type(field, 'mention our beta test');
  submit.click();
  requests[5].done({ error: 'Daily refinement allowance reached.', status: 429 });
  assert.equal(account.hidden, false);

  // 8. Retrying a guided take stays on GENERATE_REPLY (not REFINE_REPLY) and strips orphan skin-tone modifiers
  type(composer, '');
  type(field, 'say like google may do late but its always the best one');
  submit.click();
  assert.equal(requests[6].msg.type, 'GENERATE_REPLY');
  assert.equal(requests[6].msg.take, 'say like google may do late but its always the best one');
  requests[6].done({ text: 'google takes their time \u{1F3FB}' });
  assert.equal(preview.textContent, 'google takes their time');
  retry.click();
  assert.equal(requests[7].msg.type, 'GENERATE_REPLY');
  assert.equal(requests[7].msg.take, 'say like google may do late but its always the best one');
  assert.deepEqual(requests[7].msg.previousDrafts, ['google takes their time']);
});

test('inline composer bar unmounts on hide button click (temporary) and respects showInline setting', async (t) => {
  const { window, document } = parseHTML('<html><body><main><div><div><textarea placeholder="Reply"></textarea></div></div></main></body></html>');
  let stop;
  t.after(() => stop?.());

  let showInline = true;
  const listeners = new Set();
  const chromeMock = {
    runtime: {
      sendMessage: async (msg) => {
        if (msg?.type === 'GET_CONTENT_SETTINGS') return { showInline };
        return {};
      },
      onMessage: {
        addListener: (fn) => listeners.add(fn),
        removeListener: (fn) => listeners.delete(fn),
      },
    },
  };

  const globals = {
    window,
    document,
    chrome: chromeMock,
    location: { pathname: '/a/status/789' },
    Element: window.Element,
    MutationObserver: window.MutationObserver,
    getComputedStyle: () => ({ fontFamily: 'sans-serif', backgroundColor: 'rgb(255, 255, 255)' }),
  };
  for (const [name, value] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value });
    t.after(() => (old ? Object.defineProperty(globalThis, name, old) : delete globalThis[name]));
  }

  let root;
  const attach = window.Element.prototype.attachShadow;
  t.mock.method(window.Element.prototype, 'attachShadow', function (opts) {
    return (root = attach.call(this, opts));
  });

  let hideCalls = 0;
  stop = startComposerEnhance({
    getPostContext: () => ({ id: '789', text: 'Test post' }),
    send: () => {},
    onHideTools: () => { hideCalls++; },
  });

  await new Promise((r) => setTimeout(r, 10));
  assert.equal(document.querySelectorAll('[data-onereply-enhance="true"]').length, 1);

  // Permanent setting off -> unmounts; back on -> remounts
  showInline = false;
  for (const fn of listeners) fn({ type: 'CONTENT_SETTINGS_CHANGED' });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(document.querySelectorAll('[data-onereply-enhance="true"]').length, 0);

  showInline = true;
  for (const fn of listeners) fn({ type: 'CONTENT_SETTINGS_CHANGED' });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(document.querySelectorAll('[data-onereply-enhance="true"]').length, 1);

  // Clicking the quick hide button inside the inline bar hides all tools temporarily
  const hideBtn = root.querySelector('.hide-tools-btn');
  assert.ok(hideBtn, 'Expected .hide-tools-btn inside inline composer bar');
  hideBtn.click();
  assert.equal(hideCalls, 1);
  assert.equal(document.querySelectorAll('[data-onereply-enhance="true"]').length, 0);
});
