const STORAGE_KEYS = {
  mood: 'wellness-companion-mood',
  moods: 'wellness-companion-mood-history',
  entries: 'wellness-companion-thoughts',
  sessions: 'wellness-companion-sessions',
};

const activities = [
  { id: 'breathing', number: '01', label: 'BREATHE', title: 'Guided breathing', description: 'Follow a soft rhythm and let each breath bring you back to now.', action: 'Begin breathing', icon: '◎', cardClass: 'card-sage' },
  { id: 'grounding', number: '02', label: 'NOTICE', title: '5-4-3-2-1 grounding', description: 'Reconnect with the present, one sense and one small thing at a time.', action: 'Start grounding', icon: '✺', cardClass: 'card-peach' },
  { id: 'thoughts', number: '03', label: 'LET IT OUT', title: 'Thought dump', description: 'Set your thoughts down somewhere private, without needing to fix them.', action: 'Open your journal', icon: '✎', cardClass: 'card-lilac' },
  { id: 'humming', number: '04', label: 'HUM', title: 'Gentle humming', description: 'Find a comfortable note and let its easy vibration settle you.', action: 'Try a hum', icon: '♫', cardClass: 'card-blue' },
  { id: 'bubble', number: '05', label: 'PLAY', title: 'Bubble pop', description: 'Tap a few floating bubbles and give your mind a playful pause.', action: 'Pop some bubbles', icon: '◌', cardClass: 'card-yellow' },
];

const moodSuggestions = {
  Anxious: ['breathing', 'grounding'],
  Stressed: ['breathing', 'humming'],
  Overwhelmed: ['grounding', 'thoughts'],
  Tired: ['humming', 'bubble'],
  Restless: ['bubble', 'breathing'],
  Sad: ['thoughts', 'humming'],
  Unmotivated: ['bubble', 'thoughts'],
};

function readStoredValue(key, fallback, isValid) {
  try {
    const rawValue = window.localStorage.getItem(key);
    if (rawValue === null) return fallback;
    const value = JSON.parse(rawValue);
    return isValid(value) ? value : fallback;
  } catch (error) {
    return fallback;
  }
}

function writeStoredValue(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    return false;
  }
}

function removeStoredValue(key) {
  try {
    window.localStorage.removeItem(key);
    return true;
  } catch (error) {
    return false;
  }
}

const isObjectList = (value) => Array.isArray(value) && value.every((item) => item && typeof item === 'object' && !Array.isArray(item));
let currentMood = readStoredValue(STORAGE_KEYS.mood, '', (value) => typeof value === 'string' && Object.prototype.hasOwnProperty.call(moodSuggestions, value));
let moodHistory = readStoredValue(STORAGE_KEYS.moods, [], isObjectList);
let thoughtEntries = readStoredValue(STORAGE_KEYS.entries, [], isObjectList);
let completedSessions = readStoredValue(STORAGE_KEYS.sessions, [], isObjectList);
let selectedMood = currentMood;
let selectedEntryId = null;
let sessionHistoryUnavailable = false;

const checkinView = document.querySelector('#checkin-view');
const dashboardView = document.querySelector('#dashboard-view');
const activityView = document.querySelector('#activity-view');
const panels = [...document.querySelectorAll('.activity-panel')];
let activeActivity = null;

function showCheckin() {
  dashboardView.classList.add('hidden');
  activityView.classList.add('hidden');
  checkinView.classList.remove('hidden');
  activeActivity = null;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showDashboard() {
  checkinView.classList.add('hidden');
  activityView.classList.add('hidden');
  dashboardView.classList.remove('hidden');
  activeActivity = null;
  renderDashboard();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openActivity(name) {
  const panel = document.querySelector(`#${name}-panel`);
  if (!panel) return;
  panels.forEach((item) => item.classList.add('hidden'));
  checkinView.classList.add('hidden');
  dashboardView.classList.add('hidden');
  activityView.classList.remove('hidden');
  panel.classList.remove('hidden');
  activeActivity = name;
  if (name === 'thoughts') renderThoughtEntries();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.querySelector('.wordmark').addEventListener('click', (event) => {
  event.preventDefault();
  if (currentMood) showDashboard();
  else showCheckin();
});
document.querySelector('#back-dashboard').addEventListener('click', showDashboard);
document.querySelector('#change-mood').addEventListener('click', showCheckin);

function renderActivityCards(target, activityList) {
  target.replaceChildren();
  activityList.forEach((activity) => {
    const card = document.createElement('article');
    card.className = `activity-card ${activity.cardClass}`;
    const icon = document.createElement('span');
    icon.className = 'activity-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = activity.icon;
    const label = document.createElement('p');
    label.className = 'card-label';
    label.textContent = `${activity.number} · ${activity.label}`;
    const title = document.createElement('h3');
    title.textContent = activity.title;
    const description = document.createElement('p');
    description.textContent = activity.description;
    const button = document.createElement('button');
    button.className = 'text-button';
    button.type = 'button';
    button.dataset.open = activity.id;
    button.append(document.createTextNode(`${activity.action} `));
    const arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '→';
    button.append(arrow);
    button.addEventListener('click', () => openActivity(activity.id));
    card.append(icon, label, title, description, button);
    target.append(card);
  });
}

function renderDashboard() {
  const suggestions = moodSuggestions[currentMood] || [];
  const suggestedActivities = activities.filter((activity) => suggestions.includes(activity.id));
  document.querySelector('#dashboard-title').textContent = currentMood ? 'A moment, just for you.' : 'Welcome to your quiet corner.';
  document.querySelector('#recommendation-message').textContent = currentMood
    ? `Thanks for checking in as feeling ${currentMood.toLowerCase()}. Here are a couple of gentle places you could begin.`
    : 'Choose any activity that feels right for you today.';
  document.querySelector('#selected-mood-label').textContent = currentMood ? `Feeling ${currentMood.toLowerCase()}` : 'Open choice';
  document.querySelector('#recommendation-title').textContent = currentMood ? 'A few gentle suggestions' : 'A few gentle ways to begin';
  renderActivityCards(document.querySelector('#recommended-grid'), suggestedActivities);
  renderActivityCards(document.querySelector('#activity-grid'), activities);
  renderHistory();
}

document.querySelectorAll('.mood-option').forEach((button) => {
  button.addEventListener('click', () => {
    selectedMood = button.dataset.mood;
    document.querySelectorAll('.mood-option').forEach((option) => option.setAttribute('aria-pressed', String(option === button)));
    document.querySelector('#mood-error').textContent = '';
  });
});

function selectMoodButton(mood) {
  document.querySelectorAll('.mood-option').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.mood === mood));
  });
}
selectMoodButton(selectedMood);

document.querySelector('#continue-button').addEventListener('click', () => {
  if (!selectedMood || !Object.prototype.hasOwnProperty.call(moodSuggestions, selectedMood)) {
    document.querySelector('#mood-error').textContent = 'Choose a feeling first, and we’ll find a gentle place to begin.';
    return;
  }
  currentMood = selectedMood;
  const moodRecord = { mood: currentMood, checkedAt: new Date().toISOString() };
  moodHistory = [moodRecord, ...moodHistory].slice(0, 30);
  const moodSaved = writeStoredValue(STORAGE_KEYS.mood, currentMood);
  const historySaved = writeStoredValue(STORAGE_KEYS.moods, moodHistory);
  showDashboard();
  if (!moodSaved || !historySaved) {
    document.querySelector('#recommendation-message').textContent += ' Your check-in is shown for now, but this browser could not save it.';
  }
});

function recordCompletedSession(activityId) {
  const updatedSessions = [{ activity: activityId, completedAt: new Date().toISOString() }, ...completedSessions].slice(0, 50);
  sessionHistoryUnavailable = !writeStoredValue(STORAGE_KEYS.sessions, updatedSessions);
  completedSessions = updatedSessions;
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(date);
}

function renderHistory() {
  const counts = completedSessions.reduce((result, session) => {
    if (typeof session.activity === 'string') result[session.activity] = (result[session.activity] || 0) + 1;
    return result;
  }, {});
  const total = completedSessions.length;
  const summary = total
    ? `${total} ${total === 1 ? 'moment' : 'moments'} completed on this device.`
    : 'Your completed practices will appear here. Every small pause counts.';
  document.querySelector('#activity-summary').textContent = sessionHistoryUnavailable
    ? `${summary} Recent activity could not be saved in this browser.`
    : summary;
  const historyList = document.querySelector('#history-list');
  historyList.replaceChildren();
  activities.forEach((activity) => {
    if (!counts[activity.id]) return;
    const item = document.createElement('span');
    item.className = 'history-chip';
    item.textContent = `${activity.title} · ${counts[activity.id]}`;
    historyList.append(item);
  });
  const moodList = document.querySelector('#mood-history-list');
  moodList.replaceChildren();
  moodHistory.slice(0, 10).forEach((record) => {
    if (typeof record.mood !== 'string') return;
    const item = document.createElement('li');
    item.textContent = `${record.mood} · ${formatDate(record.checkedAt)}`;
    moodList.append(item);
  });
}

document.querySelector('#clear-data').addEventListener('click', () => {
  if (!window.confirm('Clear saved check-ins, thought entries, and activity history from this browser?')) return;
  const keysRemoved = Object.values(STORAGE_KEYS).map(removeStoredValue).every(Boolean);
  currentMood = '';
  selectedMood = '';
  moodHistory = [];
  thoughtEntries = [];
  completedSessions = [];
  sessionHistoryUnavailable = false;
  selectedEntryId = null;
  selectMoodButton('');
  document.querySelector('#mood-error').textContent = '';
  document.querySelector('#thought-entry').value = '';
  updateJournalCount();
  renderThoughtEntries();
  showCheckin();
  if (!keysRemoved) document.querySelector('#mood-error').textContent = 'Some saved data could not be removed by this browser.';
});

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
  const remainder = (seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainder}`;
}

function createTimedPractice({ start, pause, reset, duration, onTick, onComplete, onStart, onPause, onResume, onReset }) {
  let remaining = duration;
  let elapsed = 0;
  let interval = null;
  let completed = false;

  function render() {
    onTick(remaining, elapsed);
  }
  function stop() {
    window.clearInterval(interval);
    interval = null;
  }
  function begin() {
    if (interval || completed) return;
    const resuming = elapsed > 0;
    if (resuming && onResume) onResume(remaining, elapsed);
    else if (onStart) onStart(remaining, elapsed);
    start.disabled = true;
    pause.disabled = false;
    pause.textContent = 'Pause';
    interval = window.setInterval(() => {
      remaining = Math.max(0, remaining - 1);
      elapsed += 1;
      render();
      if (remaining === 0) {
        stop();
        completed = true;
        start.disabled = true;
        pause.disabled = true;
        onComplete();
      }
    }, 1000);
    start.textContent = 'Start';
  }
  function pausePractice() {
    if (!interval) return;
    stop();
    start.disabled = false;
    start.textContent = 'Resume';
    pause.disabled = true;
    if (onPause) onPause();
  }
  function resetPractice() {
    stop();
    remaining = duration;
    elapsed = 0;
    completed = false;
    start.disabled = false;
    start.textContent = 'Start';
    pause.disabled = true;
    pause.textContent = 'Pause';
    render();
    if (onReset) onReset();
  }
  start.addEventListener('click', begin);
  pause.addEventListener('click', pausePractice);
  reset.addEventListener('click', resetPractice);
  render();
  return { reset: resetPractice };
}

const breathingPhases = [
  { label: 'Inhale', duration: 4, className: 'is-inhale', hint: 'Breathe in gently through your nose.' },
  { label: 'Hold', duration: 4, className: 'is-hold', hint: 'Rest here, only if it feels comfortable.' },
  { label: 'Exhale', duration: 6, className: 'is-exhale', hint: 'Let your breath out slowly.' },
];
const breathingCircle = document.querySelector('#breathing-circle');
const breathingPhase = document.querySelector('#breathing-phase');
const breathingHint = document.querySelector('#breathing-hint');
function renderBreathingPhase(elapsed) {
  const phaseTime = elapsed % 14;
  const phase = phaseTime < 4 ? breathingPhases[0] : phaseTime < 8 ? breathingPhases[1] : breathingPhases[2];
  const elapsedInPhase = phaseTime < 4 ? phaseTime : phaseTime < 8 ? phaseTime - 4 : phaseTime - 8;
  breathingPhase.textContent = `${phase.label} · ${phase.duration - elapsedInPhase}`;
  breathingHint.textContent = phase.hint;
  breathingCircle.className = `breathing-circle ${phase.className}`;
}
createTimedPractice({
  start: document.querySelector('#breathing-start'),
  pause: document.querySelector('#breathing-pause'),
  reset: document.querySelector('#breathing-reset'),
  duration: 60,
  onTick: (remaining, elapsed) => {
    document.querySelector('#breathing-time').textContent = formatTime(remaining);
    if (remaining === 0) {
      breathingPhase.textContent = 'Complete';
      breathingHint.textContent = 'Well done. Take a moment before moving on.';
      breathingCircle.className = 'breathing-circle';
    } else if (elapsed === 0) {
      breathingPhase.textContent = 'Ready';
      breathingHint.textContent = 'A gentle cycle: in for 4, hold for 4, out for 6.';
      breathingCircle.className = 'breathing-circle';
    } else renderBreathingPhase(elapsed);
  },
  onStart: (remaining, elapsed) => renderBreathingPhase(elapsed),
  onResume: (remaining, elapsed) => renderBreathingPhase(elapsed),
  onPause: () => { breathingHint.textContent = 'Paused. Resume whenever you’re ready.'; },
  onComplete: () => recordCompletedSession('breathing'),
  onReset: () => {},
});
const groundingSteps = [
  { sense: 'SIGHT', count: '5 things', title: '5 things you can see', copy: 'Look around slowly. Notice five things, big or small, and name them to yourself.', icon: '◉' },
  { sense: 'TOUCH', count: '4 things', title: '4 things you can feel', copy: 'Notice four things you can feel against your skin. Perhaps the floor beneath your feet or fabric on your hands.', icon: '⌁' },
  { sense: 'HEARING', count: '3 things', title: '3 things you can hear', copy: 'Pause and listen. See if you can notice three sounds, near or far away.', icon: '♫' },
  { sense: 'SMELL', count: '2 things', title: '2 things you can smell', copy: 'Take a comfortable breath and notice two scents around you. It’s okay if they’re very subtle.', icon: '❋' },
  { sense: 'TASTE', count: '1 thing', title: '1 thing you can taste', copy: 'Notice one taste in your mouth, or simply the feeling of your tongue resting there.', icon: '♡' },
];
let groundingIndex = 0;
let groundingRecorded = false;
function renderGrounding() {
  const step = groundingSteps[groundingIndex];
  const complete = groundingIndex === groundingSteps.length;
  const percent = complete ? 100 : (groundingIndex + 1) * 20;
  document.querySelector('#grounding-progress').style.width = `${percent}%`;
  document.querySelector('#grounding-progress-text').textContent = `${percent}%`;
  document.querySelector('#grounding-step-label').textContent = complete ? 'COMPLETE' : `STEP ${groundingIndex + 1} OF 5`;
  document.querySelector('#grounding-icon').textContent = complete ? '✿' : step.icon;
  document.querySelector('#grounding-sense').textContent = complete ? 'WELL DONE' : step.sense;
  document.querySelector('#grounding-heading').textContent = complete ? 'You’re here, in this moment.' : step.title;
  document.querySelector('#grounding-copy').textContent = complete ? 'You’ve taken time to notice what’s around you. Let yourself stay here for a breath.' : step.copy;
  document.querySelector('#grounding-count').textContent = complete ? 'Take a moment' : step.count;
  document.querySelector('#grounding-finished').classList.toggle('hidden', !complete);
  document.querySelector('.grounding-footer').classList.toggle('is-complete', complete);
  document.querySelector('#grounding-next').textContent = complete ? 'Start again' : groundingIndex === 4 ? 'Finish' : 'Next step →';
}
document.querySelector('#grounding-next').addEventListener('click', () => {
  if (groundingIndex === groundingSteps.length) {
    groundingIndex = 0;
    groundingRecorded = false;
  } else {
    groundingIndex += 1;
    if (groundingIndex === groundingSteps.length && !groundingRecorded) {
      recordCompletedSession('grounding');
      groundingRecorded = true;
    }
  }
  renderGrounding();
});
renderGrounding();

const thoughtEntry = document.querySelector('#thought-entry');
const journalStatus = document.querySelector('#journal-status');
const journalCount = document.querySelector('#journal-count');
function updateJournalCount() {
  journalCount.textContent = `${thoughtEntry.value.length} / 10000`;
}
function renderThoughtEntries() {
  const list = document.querySelector('#saved-entry-list');
  const emptyMessage = document.querySelector('#saved-entry-empty');
  list.replaceChildren();
  emptyMessage.classList.toggle('hidden', thoughtEntries.length > 0);
  thoughtEntries.forEach((entry) => {
    if (typeof entry.id !== 'string' || typeof entry.text !== 'string') return;
    const item = document.createElement('li');
    item.className = 'saved-entry-item';
    const loadButton = document.createElement('button');
    loadButton.className = 'saved-entry-load';
    loadButton.type = 'button';
    loadButton.textContent = `${entry.text.replace(/\s+/g, ' ').slice(0, 72) || 'Empty entry'} · ${formatDate(entry.savedAt)}`;
    loadButton.title = 'Load this saved entry';
    loadButton.addEventListener('click', () => {
      thoughtEntry.value = entry.text;
      selectedEntryId = entry.id;
      updateJournalCount();
      document.querySelector('#thought-delete').disabled = false;
      journalStatus.textContent = 'Saved entry opened. Save it again to keep your changes.';
    });
    const deleteButton = document.createElement('button');
    deleteButton.className = 'saved-entry-remove';
    deleteButton.type = 'button';
    deleteButton.textContent = 'Delete';
    deleteButton.setAttribute('aria-label', 'Delete this saved entry');
    deleteButton.addEventListener('click', () => deleteThoughtEntry(entry.id));
    item.append(loadButton, deleteButton);
    list.append(item);
  });
}
function deleteThoughtEntry(id) {
  const updatedEntries = thoughtEntries.filter((entry) => entry.id !== id);
  if (!writeStoredValue(STORAGE_KEYS.entries, updatedEntries)) {
    journalStatus.textContent = 'Could not delete the saved entry in this browser.';
    return;
  }
  thoughtEntries = updatedEntries;
  if (selectedEntryId === id) {
    selectedEntryId = null;
    thoughtEntry.value = '';
    updateJournalCount();
    document.querySelector('#thought-delete').disabled = true;
  }
  renderThoughtEntries();
  journalStatus.textContent = 'Saved entry deleted from this device.';
}
thoughtEntry.addEventListener('input', () => {
  updateJournalCount();
  if (selectedEntryId) document.querySelector('#thought-delete').disabled = false;
});
document.querySelector('#thought-save').addEventListener('click', () => {
  const text = thoughtEntry.value.trim();
  if (!text) {
    journalStatus.textContent = 'Write a little something before saving.';
    thoughtEntry.focus();
    return;
  }
  const nextId = selectedEntryId || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const updatedEntries = selectedEntryId
    ? thoughtEntries.map((entry) => entry.id === selectedEntryId
      ? { ...entry, text, savedAt: new Date().toISOString() }
      : entry)
    : [{ id: nextId, text, savedAt: new Date().toISOString() }, ...thoughtEntries].slice(0, 100);
  if (writeStoredValue(STORAGE_KEYS.entries, updatedEntries)) {
    thoughtEntries = updatedEntries;
    selectedEntryId = nextId;
    journalStatus.textContent = 'Saved privately on this device.';
    document.querySelector('#thought-delete').disabled = false;
    renderThoughtEntries();
    recordCompletedSession('thoughts');
  } else journalStatus.textContent = 'Could not save here. Your writing remains in this box.';
});
document.querySelector('#thought-clear').addEventListener('click', () => {
  thoughtEntry.value = '';
  selectedEntryId = null;
  updateJournalCount();
  document.querySelector('#thought-delete').disabled = true;
  journalStatus.textContent = 'Text cleared. Your saved entries are still on this device.';
});
document.querySelector('#thought-delete').addEventListener('click', () => {
  if (selectedEntryId) deleteThoughtEntry(selectedEntryId);
  else journalStatus.textContent = 'Choose a saved entry first.';
});
updateJournalCount();
renderThoughtEntries();

const hummingPhases = [
  { label: 'Breathe in gently', instruction: 'Let a comfortable breath in. No need to fill your lungs.', duration: 3, humming: false },
  { label: 'Hum softly', instruction: 'Hum on your easy exhale. Feel the gentle vibration, if you like.', duration: 6, humming: true },
  { label: 'Rest', instruction: 'Let your breath return to normal before the next cycle.', duration: 3, humming: false },
];
const humVisual = document.querySelector('#hum-visual');
const hummingPhase = document.querySelector('#humming-phase');
const hummingInstruction = document.querySelector('#humming-instruction');
function renderHummingPhase(elapsed) {
  const phaseTime = elapsed % 12;
  const phase = phaseTime < 3 ? hummingPhases[0] : phaseTime < 9 ? hummingPhases[1] : hummingPhases[2];
  hummingPhase.textContent = phase.label;
  hummingInstruction.textContent = phase.instruction;
  humVisual.classList.toggle('is-humming', phase.humming);
}
createTimedPractice({
  start: document.querySelector('#humming-start'),
  pause: document.querySelector('#humming-pause'),
  reset: document.querySelector('#humming-reset'),
  duration: 60,
  onTick: (remaining, elapsed) => {
    document.querySelector('#humming-time').textContent = formatTime(remaining);
    if (remaining === 0) {
      hummingPhase.textContent = 'Session complete';
      hummingInstruction.textContent = 'Take a moment to notice how you feel.';
      humVisual.classList.remove('is-humming');
    } else if (elapsed === 0) {
      hummingPhase.textContent = 'Ready when you are';
      hummingInstruction.textContent = 'Breathe in gently, hum on your easy exhale, then rest.';
      humVisual.classList.remove('is-humming');
    } else renderHummingPhase(elapsed);
  },
  onStart: (remaining, elapsed) => renderHummingPhase(elapsed),
  onResume: (remaining, elapsed) => renderHummingPhase(elapsed),
  onPause: () => {
    hummingPhase.textContent = 'Paused';
    hummingInstruction.textContent = 'Rest here. Resume whenever you feel ready.';
    humVisual.classList.remove('is-humming');
  },
  onComplete: () => recordCompletedSession('humming'),
  onReset: () => {},
});

const bubbleField = document.querySelector('#bubble-field');
const bubbleScore = document.querySelector('#bubble-score');
const bubbleTime = document.querySelector('#bubble-time');
const bubbleStart = document.querySelector('#bubble-start');
const bubbleSound = document.querySelector('#bubble-sound');
const bubbleMessage = document.querySelector('#bubble-message');
const bubbleFinish = document.querySelector('#bubble-finish');
let bubblesRunning = false;
let bubbleCount = 0;
let bubbleSpawnInterval = null;
let bubbleTimerInterval = null;
let bubbleRemaining = 30;
let soundEnabled = false;
let audioContext = null;

function popSound() {
  if (!soundEnabled) return;
  try {
    const AudioContextType = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextType) throw new Error('Audio is unavailable');
    if (!audioContext) audioContext = new AudioContextType();
    if (audioContext.state === 'suspended') audioContext.resume();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(620, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(260, audioContext.currentTime + 0.12);
    gain.gain.setValueAtTime(0.055, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.13);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.14);
  } catch (error) {
    soundEnabled = false;
    bubbleSound.textContent = 'Sound unavailable';
    bubbleSound.disabled = true;
    bubbleSound.setAttribute('aria-pressed', 'false');
  }
}

function spawnBubble() {
  if (!bubblesRunning) return;
  const bubble = document.createElement('button');
  const size = 38 + Math.floor(Math.random() * 43);
  const duration = 4.5 + Math.random() * 2.5;
  bubble.className = 'bubble';
  bubble.type = 'button';
  bubble.setAttribute('aria-label', 'Pop floating bubble');
  bubble.style.setProperty('--size', `${size}px`);
  bubble.style.setProperty('--float-time', `${duration}s`);
  bubble.style.setProperty('--drift', `${Math.floor(Math.random() * 100 - 50)}px`);
  bubble.style.left = `${Math.max(1, Math.random() * (bubbleField.clientWidth - size))}px`;
  bubble.addEventListener('click', () => {
    if (!bubblesRunning || bubble.classList.contains('is-popping')) return;
    bubble.classList.add('is-popping');
    bubbleCount += 1;
    bubbleScore.textContent = String(bubbleCount);
    popSound();
    window.setTimeout(() => bubble.remove(), 260);
  });
  bubble.addEventListener('animationend', (event) => {
    if (event.animationName === 'bubble-float') bubble.remove();
  });
  bubbleField.append(bubble);
}

function finishBubbleSession() {
  bubblesRunning = false;
  window.clearInterval(bubbleSpawnInterval);
  window.clearInterval(bubbleTimerInterval);
  bubbleField.querySelectorAll('.bubble').forEach((bubble) => bubble.remove());
  bubbleMessage.textContent = 'Lovely. Take that lighter moment with you.';
  bubbleStart.disabled = false;
  bubbleStart.textContent = 'Play again';
  bubbleFinish.textContent = `You popped ${bubbleCount} ${bubbleCount === 1 ? 'bubble' : 'bubbles'}. There’s no score to beat.`;
  recordCompletedSession('bubble');
}

function startBubbleSession() {
  if (bubblesRunning) return;
  bubblesRunning = true;
  bubbleCount = 0;
  bubbleRemaining = 30;
  bubbleScore.textContent = '0';
  bubbleTime.textContent = formatTime(bubbleRemaining);
  bubbleMessage.textContent = '';
  bubbleFinish.textContent = 'Enjoy this little pause.';
  bubbleStart.disabled = true;
  bubbleStart.textContent = 'Playing…';
  bubbleField.querySelectorAll('.bubble').forEach((bubble) => bubble.remove());
  spawnBubble();
  bubbleSpawnInterval = window.setInterval(spawnBubble, 700);
  bubbleTimerInterval = window.setInterval(() => {
    bubbleRemaining -= 1;
    bubbleTime.textContent = formatTime(bubbleRemaining);
    if (bubbleRemaining <= 0) finishBubbleSession();
  }, 1000);
}
bubbleStart.addEventListener('click', startBubbleSession);
bubbleSound.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  bubbleSound.textContent = soundEnabled ? 'Sound on' : 'Sound off';
  bubbleSound.setAttribute('aria-pressed', String(soundEnabled));
});

if (currentMood) showDashboard();
