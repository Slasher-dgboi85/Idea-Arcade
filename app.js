"use strict";
const $ = (id) => document.getElementById(id);
const STORAGE = { ideas: 'ideaArcade.ideas.v1', categories: 'ideaArcade.categories.v1', sound: 'ideaArcade.sound.v1' };
let storageWarning = false;
function readStorage(key, fallback) {
  try { const raw = localStorage.getItem(key); return raw === null ? fallback : JSON.parse(raw); }
  catch { storageWarning = true; return fallback; }
}
function writeStorage(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { toast('Storage is unavailable or full. Your changes could not be saved.'); return false; }
}
const defaults = DEFAULT_CATEGORIES.map(c => ({name:c.name, entries:[...c.entries]}));
const storedCategories = readStorage(STORAGE.categories, null);
let categories = defaults.map((c,i) => ({name:c.name, entries:storedCategories && Array.isArray(storedCategories[i]) && storedCategories[i].length && storedCategories[i].length <= 500 && storedCategories[i].every(v => typeof v === 'string' && v.trim() && v.length <= 160) ? [...storedCategories[i]] : [...c.entries]}));
const rawIdeas = readStorage(STORAGE.ideas, []);
let ideas = Array.isArray(rawIdeas) ? rawIdeas.filter(v => v && typeof v.id === 'string' && typeof v.name === 'string' && typeof v.created === 'string' && Array.isArray(v.values) && v.values.length === 10 && v.values.every(x => typeof x === 'string' && x.length <= 160)) : [];
let soundEnabled = readStorage(STORAGE.sound, false) === true;
let audioContext;
let toastTimer;
let editIndex = 0;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
// Rejection sampling avoids modulo bias: every entry has exactly the same probability.
function randomIndex(length) {
  if (!Number.isInteger(length) || length < 1) throw new Error('A reel must contain at least one entry.');
  if (globalThis.crypto && typeof crypto.getRandomValues === 'function') {
    const max = 4294967296, limit = max - (max % length), sample = new Uint32Array(1);
    do { crypto.getRandomValues(sample); } while (sample[0] >= limit);
    return sample[0] % length;
  }
  return Math.floor(Math.random() * length);
}
function toast(message) { $('toast').textContent = message; $('toast').classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('show'), 4500); }
function playTone(frequency = 500, duration = .07, volume = .025) {
  if (!soundEnabled) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioContext ||= new AC();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    const oscillator = audioContext.createOscillator(), gain = audioContext.createGain(), now = audioContext.currentTime;
    oscillator.type = 'triangle'; oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, now); gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
    oscillator.connect(gain); gain.connect(audioContext.destination); oscillator.start(now); oscillator.stop(now + duration);
  } catch { /* Sound is optional; generation remains available. */ }
}
function element(tag, className, text) { const el = document.createElement(tag); if (className) el.className = className; if (text !== undefined) el.textContent = text; return el; }
const reels = categories.map((category, index) => {
  const card = element('article', 'reel'); card.setAttribute('aria-label', category.name + ' reel'); card.dataset.reel = index;
  const header = element('div', 'reel-header'), label = element('span', 'reel-name');
  label.append(element('span', 'reel-number', String(index+1).padStart(2,'0')), document.createTextNode(category.name));
  const lock = element('button', 'lock', '◇'); lock.setAttribute('aria-label', 'Lock ' + category.name); lock.setAttribute('aria-pressed','false'); lock.title = 'Lock this reel';
  header.append(label, lock);
  const windowEl = element('div','window'), track = element('div','track'); track.setAttribute('aria-hidden','true');
  const accessibleValue = element('span', 'sr-only'); accessibleValue.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'; accessibleValue.setAttribute('aria-live','polite');
  windowEl.append(element('div','selection-line'),track,accessibleValue);
  const footer = element('div','reel-footer'), spin = element('button','small-button','↻ Spin'), stop = element('button','small-button stop','■');
  spin.setAttribute('aria-label', 'Spin ' + category.name); stop.setAttribute('aria-label','Stop ' + category.name); stop.disabled = true;
  footer.append(spin,stop); card.append(header,windowEl,footer); $('reels').append(card);
  const state = { index, card, track, spin, stop, lock, accessibleValue, value:category.entries[randomIndex(category.entries.length)], locked:false, running:false, target:null, animation:null, timer:null, ticks:null };
  spin.addEventListener('click',() => spinReel(state)); stop.addEventListener('click',() => finishReel(state));
  lock.addEventListener('click',() => { if (state.running) finishReel(state); state.locked = !state.locked; updateLock(state); updateControls(); playTone(390); });
  return state;
});
function drawRest(state) {
  const options = categories[state.index].entries, at = options.indexOf(state.value);
  const previous = options[(Math.max(0,at) - 1 + options.length) % options.length], next = options[(Math.max(0,at) + 1) % options.length];
  state.track.replaceChildren(...[previous,state.value,next].map(v => element('div','slot-item',v)));
  state.track.style.transform = 'translateY(0px)'; state.accessibleValue.textContent = state.value;
}
function updateLock(state) {
  state.card.classList.toggle('locked',state.locked); state.lock.textContent = state.locked ? '◆' : '◇';
  state.lock.setAttribute('aria-pressed',String(state.locked)); state.lock.setAttribute('aria-label',(state.locked ? 'Unlock ' : 'Lock ') + categories[state.index].name);
  state.lock.title = state.locked ? 'Unlock this reel' : 'Lock this reel'; state.spin.disabled = state.locked || state.running;
}
function spinReel(state) {
  if (state.locked || state.running) return false;
  const options = categories[state.index].entries;
  state.target = options[randomIndex(options.length)]; state.running = true;
  const steps = 26 + state.index * 2, targetAt = options.indexOf(state.target), startAt = (targetAt - steps + options.length * 100) % options.length;
  const items = Array.from({length:steps+3}, (_,j) => options[(startAt+j)%options.length]);
  state.track.replaceChildren(...items.map(v => element('div','slot-item',v)));
  state.card.classList.add('spinning'); state.spin.disabled = true; state.stop.disabled = false;
  const duration = reducedMotion.matches ? 180 : 2000 + state.index * 125;
  // Moving a long strip vertically with a decelerating curve produces a physical reel effect.
  state.animation = state.track.animate([{transform:'translateY(0px)'},{transform:`translateY(-${(steps-1)*42}px)`}],{duration,easing:'cubic-bezier(.14,.64,.18,1)',fill:'forwards'});
  state.animation.onfinish = () => finishReel(state);
  state.timer = setTimeout(() => finishReel(state), duration + 150);
  if (soundEnabled) state.ticks = setInterval(() => playTone(230 + state.index * 25,.025,.008),110);
  playTone(300,.09); updateControls(); return true;
}
function finishReel(state, render = true) {
  if (!state.running) return;
  state.animation.onfinish = null; state.animation.cancel(); clearTimeout(state.timer); clearInterval(state.ticks);
  state.value = state.target; state.running = false; state.animation = null;
  state.card.classList.remove('spinning'); state.stop.disabled = true; updateLock(state); drawRest(state); playTone(550+state.index*40,.09);
  updateControls(); if (render) renderConcept();
}
function spinUnlocked() {
  let count = 0; reels.forEach(r => { if (spinReel(r)) count++; });
  if (!count) toast(reels.every(r => r.locked) ? 'All reels are locked. Unlock a reel to spin.' : 'The reels are already spinning.');
}
function updateControls() {
  const running = reels.some(r=>r.running), available = reels.some(r=>!r.locked && !r.running);
  $('stop-all').disabled = !running; $('spin-all').disabled = !available; $('reroll').disabled = !available;
  $('save-idea').disabled = running; $('selection-status').textContent = running ? 'Reels spinning…' : 'Ready to create';
}
function conceptFor(values) {
  const [genre,role,world,objective,gameplay,mechanic,obstacle,reward,twist,visual] = values;
  return `Imagine a ${genre} game set in ${world}, with you in the role of ${role}. Your mission: ${objective}. The core gameplay centers on ${gameplay}, with ${mechanic} as its signature mechanic. Standing in your way: ${obstacle}. Progress brings ${reward}. The twist? ${twist}. Bring it all to life with a ${visual} visual style.`;
}
function currentValues() { return reels.map(r=>r.value); }
function defaultTitle(values) { return `${values[1]} · ${values[2]}`; }
function renderConcept() {
  const values = currentValues(); $('concept-title').textContent = defaultTitle(values); $('concept-genre').textContent = values[0]; $('concept-text').textContent = conceptFor(values);
  $('concept-details').replaceChildren(...[4,5,9].map(i => { const chip = element('span','detail'); chip.append(element('b','',categories[i].name + ':'),document.createTextNode(values[i])); return chip; }));
}
function showTab(saved) {
  $('generator-panel').hidden = saved; $('saved-panel').hidden = !saved;
  $('generator-tab').classList.toggle('active', !saved); $('saved-tab').classList.toggle('active',saved);
  $('generator-tab').setAttribute('aria-pressed',String(!saved)); $('saved-tab').setAttribute('aria-pressed',String(saved));
  if (saved) renderIdeas();
}
function renderIdeas() {
  $('saved-count').textContent = ideas.length; const list = $('saved-list'); list.replaceChildren();
  if (!ideas.length) { const empty = element('div','empty'); empty.append(element('div','symbol','✦'),element('h3','','Your next great idea belongs here.'),element('p','','Spin the reels, find a concept you love, and save it to your collection.')); list.append(empty); return; }
  ideas.slice().reverse().forEach(idea => {
    const card = element('article','saved-card');
    const date = new Date(idea.created); card.append(element('div','saved-meta',idea.values[0]+' · '+(isNaN(date.getTime()) ? 'Saved idea' : date.toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}))),element('h3','',idea.name),element('p','',conceptFor(idea.values)));
    const actions = element('div','saved-actions'), revisit = element('button','button secondary','↗ Revisit idea'), remove = element('button','button secondary','Delete');
    revisit.addEventListener('click',()=> { reels.forEach((r,i)=> { finishReel(r,false); r.value = idea.values[i]; drawRest(r); }); renderConcept(); showTab(false); $('concept-title').textContent = idea.name; $('concept-title').scrollIntoView({behavior:reducedMotion.matches ? 'instant' : 'smooth',block:'center'}); toast('Saved idea restored. Spin unlocked reels to explore a variation.'); });
    remove.addEventListener('click',()=> { if (remove.dataset.confirm !== 'yes') { remove.dataset.confirm = 'yes'; remove.textContent = 'Confirm delete'; remove.classList.add('confirm-delete'); return; } const next = ideas.filter(v=>v.id!==idea.id); if (writeStorage(STORAGE.ideas,next)) { ideas = next; renderIdeas(); toast('Idea deleted.'); } });
    actions.append(revisit,remove); card.append(actions); list.append(card);
  });
}
function refreshPoolCount() { const count = categories.reduce((n,c)=>n+c.entries.length,0); $('pool-count').textContent = `${count} ingredients · 10 independent reels`; }
function loadEditor(index) { editIndex=index; $('category-select').value=index; $('entries-input').value=categories[index].entries.join('\n'); $('edit-error').textContent=''; updateEntryCount(); }
function parseEntries() { return $('entries-input').value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean); }
function updateEntryCount() { $('entry-count').textContent = parseEntries().length + ' entries'; }
function applyEntries(entries) {
  if (!entries.length) { $('edit-error').textContent='Keep at least one entry in this reel.'; return; }
  if (entries.length>500) { $('edit-error').textContent='Use no more than 500 entries per reel.'; return; }
  if (entries.some(v=>v.length>160)) { $('edit-error').textContent='Each entry must be 160 characters or fewer.'; return; }
  if (new Set(entries.map(v=>v.toLowerCase())).size!==entries.length) { $('edit-error').textContent='Remove duplicate entries so each option has an equal chance.'; return; }
  const next = categories.map((c,i)=>i===editIndex ? entries : c.entries);
  if (!writeStorage(STORAGE.categories,next)) return;
  const state = reels[editIndex]; finishReel(state,false); categories[editIndex].entries=[...entries];
  if (!entries.includes(state.value)) state.value=entries[randomIndex(entries.length)];
  drawRest(state); renderConcept(); refreshPoolCount(); loadEditor(editIndex); toast('Category saved on this device.');
}
$('spin-all').addEventListener('click',spinUnlocked); $('reroll').addEventListener('click',spinUnlocked);
$('stop-all').addEventListener('click',()=> { reels.forEach(r=>finishReel(r,false)); renderConcept(); });
$('generator-tab').addEventListener('click',()=>showTab(false)); $('saved-tab').addEventListener('click',()=>showTab(true));
function updateSound() { $('sound').textContent = soundEnabled ? '♪ Sound on' : '♪ Sound off'; $('sound').setAttribute('aria-pressed',String(soundEnabled)); }
$('sound').addEventListener('click',()=> { soundEnabled=!soundEnabled; writeStorage(STORAGE.sound,soundEnabled); updateSound(); if (!soundEnabled) reels.forEach(r=>clearInterval(r.ticks)); playTone(650,.15); });
$('save-idea').addEventListener('click',()=> { if(reels.some(r=>r.running))return; $('idea-name').value = defaultTitle(currentValues()); $('save-dialog').showModal(); $('idea-name').select(); });
$('save-close').addEventListener('click',()=>$('save-dialog').close());
$('save-form').addEventListener('submit',event=> { event.preventDefault(); const name = $('idea-name').value.trim(); if (!name) { $('idea-name').setCustomValidity('Enter a name for this idea.'); $('idea-name').reportValidity(); return; }
  const idea = {id:globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),name,created:new Date().toISOString(),values:currentValues()};
  const next=[...ideas,idea]; if(writeStorage(STORAGE.ideas,next)) { ideas=next; renderIdeas(); $('save-dialog').close(); toast('Idea saved to your collection.'); playTone(850,.18); }
});
$('idea-name').addEventListener('input',()=>$('idea-name').setCustomValidity(''));
categories.forEach((c,i)=> {const option=element('option','',`${String(i+1).padStart(2,'0')} · ${c.name}`); option.value=i; $('category-select').append(option); });
$('edit-open').addEventListener('click',()=> { loadEditor(0); $('editor').showModal(); });
$('edit-close').addEventListener('click',()=>$('editor').close());
$('category-select').addEventListener('change',()=> { const next=Number($('category-select').value); if ($('entries-input').value!==categories[editIndex].entries.join('\n') && !confirm('Discard unsaved edits in this category?')) { $('category-select').value=editIndex; return; } loadEditor(next); });
$('entries-input').addEventListener('input',()=> {updateEntryCount(); $('edit-error').textContent='';});
$('apply-category').addEventListener('click',()=>applyEntries(parseEntries()));
$('reset-category').addEventListener('click',()=> { if(confirm('Restore the original 50 entries in this category? Your saved ideas will not be deleted.')) applyEntries([...defaults[editIndex].entries]); });
reels.forEach(drawRest); refreshPoolCount(); renderConcept(); renderIdeas(); updateControls(); updateSound();
if(storageWarning) toast('Browser storage is unavailable. Enable local storage to keep saved ideas after closing.');
