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
