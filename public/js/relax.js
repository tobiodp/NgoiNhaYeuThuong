import { BREATH_PHASES, LOFI_TRACK_IDS, MOOD_STORAGE_KEY, MOOD_THEMES } from './constants.js';
import { LofiEngine } from './lofi-engine.js';

const breathCircle = document.getElementById('breathCircle');
const breathText = document.getElementById('breathText');
const breathToggleBtn = document.getElementById('breathToggleBtn');
const ventInput = document.getElementById('ventInput');
const ventReleaseBtn = document.getElementById('ventReleaseBtn');
const ventStatus = document.getElementById('ventStatus');

const lofiToggleBtn = document.getElementById('lofiToggleBtn');
const lofiEq = document.getElementById('lofiEq');
const lofiVinyl = document.getElementById('lofiVinyl');
const lofiNowPlaying = document.getElementById('lofiNowPlaying');
const lofiAutoplayHint = document.getElementById('lofiAutoplayHint');
const lofiTrackGrid = document.getElementById('lofiTrackGrid');
const lofiVolume = document.getElementById('lofiVolume');
const lofiVolumeLabel = document.getElementById('lofiVolumeLabel');
const sleepTimer = document.getElementById('sleepTimer');
const sleepCountdown = document.getElementById('sleepCountdown');
const localAudioInput = document.getElementById('localAudioInput');
const localAudioPlayer = document.getElementById('localAudioPlayer');

const podcastGrid = document.getElementById('podcastGrid');
const podcastPlayerStage = document.getElementById('podcastPlayerStage');
const podcastIframe = document.getElementById('podcastIframe');
const podcastNowTitle = document.getElementById('podcastNowTitle');
const podcastNowSub = document.getElementById('podcastNowSub');
const podcastNowTag = document.getElementById('podcastNowTag');
const podcastCloseBtn = document.getElementById('podcastCloseBtn');

const engine = new LofiEngine();
let selectedTrackId = LOFI_TRACK_IDS.WARM_PIANO;
let selectedTrackTitle = '🎹 Piano chiều muộn';
let userManuallyPaused = false;
let sleepIntervalId = null;
let sleepRemainingSec = 0;
let localObjectUrl = null;
let activePodcastId = null;

function closePodcastPlayer() {
  if (!activePodcastId && podcastPlayerStage?.classList.contains('hidden')) return;
  activePodcastId = null;
  if (podcastIframe) {
    podcastIframe.onload = null;
    podcastIframe.removeAttribute('src');
  }
  podcastPlayerStage?.classList.add('hidden');
  podcastGrid?.querySelectorAll('.podcast-ep-btn.is-selected').forEach((btn) => {
    btn.classList.remove('is-selected');
  });
}

function openPodcastEpisode(btn) {
  const { videoId = '', title = '', subtitle = '', tag = 'Podcast' } = btn.dataset;
  if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return;

  userManuallyPaused = true;
  if (engine.isPlaying()) {
    engine.stop();
    clearSleepCountdown();
    updateLofiUi(false);
  }
  if (localAudioPlayer && !localAudioPlayer.paused) {
    localAudioPlayer.pause();
  }

  activePodcastId = videoId;
  podcastGrid?.querySelectorAll('.podcast-ep-btn').forEach((el) => {
    el.classList.toggle('is-selected', el === btn);
  });

  if (podcastNowTitle) podcastNowTitle.textContent = title;
  if (podcastNowSub) podcastNowSub.textContent = subtitle;
  if (podcastNowTag) podcastNowTag.textContent = tag || 'Đang phát';

  podcastPlayerStage?.classList.remove('hidden');

  if (podcastIframe) {
    const origin = encodeURIComponent(window.location.origin);
    podcastIframe.onload = () => {
      try {
        podcastIframe.contentWindow?.postMessage(
          JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
          'https://www.youtube.com'
        );
      } catch {}
    };
    podcastIframe.src = `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${origin}&widget_referrer=${origin}`;
  }

  podcastPlayerStage?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function selectTrackButton(trackId) {
  if (!lofiTrackGrid) return;
  const targetBtn = lofiTrackGrid.querySelector(`button[data-track-id="${trackId}"]`);
  if (!targetBtn) return;
  lofiTrackGrid.querySelectorAll('.track-btn').forEach((b) => b.classList.remove('is-selected'));
  targetBtn.classList.add('is-selected');
  selectedTrackId = trackId;
  selectedTrackTitle = targetBtn.dataset.trackTitle || trackId;
}

function updateLofiUi(playing) {
  if (!lofiToggleBtn) return;
  const label = lofiToggleBtn.querySelector('span');
  if (label) {
    label.textContent = playing ? 'Tạm dừng Lo-fi' : 'Phát nhạc Lo-fi';
  } else {
    lofiToggleBtn.textContent = playing ? 'Tạm dừng Lo-fi' : 'Phát nhạc Lo-fi';
  }
  lofiEq?.classList.toggle('is-playing', playing);
  lofiVinyl?.classList.toggle('is-spinning', playing || Boolean(localAudioPlayer && !localAudioPlayer.paused));
  if (lofiNowPlaying) {
    lofiNowPlaying.textContent = playing
      ? `Đang phát: ${selectedTrackTitle}`
      : `Đã chọn: ${selectedTrackTitle} (bấm Phát để nghe)`;
  }
  if (playing && lofiAutoplayHint) {
    lofiAutoplayHint.classList.add('hidden');
  }
}

function clearSleepCountdown() {
  clearInterval(sleepIntervalId);
  sleepIntervalId = null;
  sleepRemainingSec = 0;
  if (sleepCountdown) sleepCountdown.textContent = '';
}

function startSleepCountdown(minutes) {
  clearSleepCountdown();
  if (!minutes || minutes <= 0 || !engine.isPlaying()) return;
  sleepRemainingSec = minutes * 60;

  const renderCountdown = () => {
    const mins = Math.floor(sleepRemainingSec / 60);
    const secs = String(sleepRemainingSec % 60).padStart(2, '0');
    if (sleepCountdown) sleepCountdown.textContent = `(còn ${mins}:${secs})`;
  };

  renderCountdown();
  sleepIntervalId = setInterval(() => {
    sleepRemainingSec -= 1;
    if (sleepRemainingSec <= 0) {
      engine.stop();
      userManuallyPaused = true;
      updateLofiUi(false);
      clearSleepCountdown();
      if (sleepTimer) sleepTimer.value = '0';
      return;
    }
    renderCountdown();
  }, 1000);
}

async function startLofiPlayback() {
  if (activePodcastId) {
    closePodcastPlayer();
  }
  if (localAudioPlayer && !localAudioPlayer.paused) {
    localAudioPlayer.pause();
  }
  const result = await engine.start(selectedTrackId);
  updateLofiUi(result.started);
  if (result.started) {
    const mins = Number(sleepTimer?.value || 0);
    if (mins > 0) startSleepCountdown(mins);
  }
  return result;
}

async function attemptAutoPlay() {
  try {
    const savedMood = localStorage.getItem(MOOD_STORAGE_KEY);
    if (savedMood && MOOD_THEMES[savedMood]?.defaultTrack) {
      selectTrackButton(MOOD_THEMES[savedMood].defaultTrack);
    }
  } catch {}

  const res = await startLofiPlayback();
  if (res.started) return;

  if (lofiAutoplayHint) {
    lofiAutoplayHint.textContent = '🎧 Trình duyệt cần 1 chạm nhẹ để mở âm thanh — chạm bất kỳ đâu để nhạc Lo-fi tự vang lên nhé!';
    lofiAutoplayHint.classList.remove('hidden');
  }

  const unlockOnce = async (event) => {
    if (event?.target?.closest?.('#podcastSection')) return;
    if (userManuallyPaused || engine.isPlaying() || (localAudioPlayer && !localAudioPlayer.paused)) {
      return;
    }
    await startLofiPlayback();
  };

  document.addEventListener('pointerdown', unlockOnce, { once: true });
  document.addEventListener('keydown', unlockOnce, { once: true });
}

lofiToggleBtn?.addEventListener('click', async () => {
  if (engine.isPlaying()) {
    userManuallyPaused = true;
    engine.stop();
    clearSleepCountdown();
    updateLofiUi(false);
    return;
  }
  userManuallyPaused = false;
  await startLofiPlayback();
});

lofiTrackGrid?.addEventListener('click', async (event) => {
  const btn = event.target.closest('button[data-track-id]');
  if (!btn) return;
  selectTrackButton(btn.dataset.trackId || LOFI_TRACK_IDS.WARM_PIANO);

  if (engine.isPlaying()) {
    engine.setTrack(selectedTrackId);
    updateLofiUi(true);
  } else if (!userManuallyPaused) {
    await startLofiPlayback();
  } else {
    updateLofiUi(false);
  }
});

window.addEventListener('nyt:moodchange', (event) => {
  const mood = event.detail?.mood;
  const mappedTrack = MOOD_THEMES[mood]?.defaultTrack;
  if (!mappedTrack) return;
  selectTrackButton(mappedTrack);
  if (engine.isPlaying()) {
    engine.setTrack(mappedTrack);
    updateLofiUi(true);
  } else {
    updateLofiUi(false);
  }
});

lofiVolume?.addEventListener('input', () => {
  const pct = Number(lofiVolume.value);
  if (lofiVolumeLabel) lofiVolumeLabel.textContent = `${pct}%`;
  engine.setMusicVolume(pct / 100);
});

sleepTimer?.addEventListener('change', () => {
  const mins = Number(sleepTimer.value || 0);
  if (mins <= 0) {
    clearSleepCountdown();
  } else if (engine.isPlaying()) {
    startSleepCountdown(mins);
  }
});

localAudioInput?.addEventListener('change', () => {
  const file = localAudioInput.files?.[0];
  if (!file || !localAudioPlayer) return;
  if (activePodcastId) closePodcastPlayer();
  if (localObjectUrl) URL.revokeObjectURL(localObjectUrl);
  localObjectUrl = URL.createObjectURL(file);
  localAudioPlayer.src = localObjectUrl;
  localAudioPlayer.classList.remove('hidden');
  userManuallyPaused = true;
  if (engine.isPlaying()) {
    engine.stop();
    clearSleepCountdown();
    updateLofiUi(false);
  }
  localAudioPlayer.play().catch(() => {});
});

localAudioPlayer?.addEventListener('play', () => {
  if (activePodcastId) closePodcastPlayer();
  userManuallyPaused = true;
  if (engine.isPlaying()) {
    engine.stop();
    clearSleepCountdown();
    updateLofiUi(false);
  } else {
    lofiVinyl?.classList.add('is-spinning');
  }
});

podcastGrid?.addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-video-id]');
  if (!btn) return;
  openPodcastEpisode(btn);
});

podcastCloseBtn?.addEventListener('click', () => {
  closePodcastPlayer();
});

localAudioPlayer?.addEventListener('pause', () => {
  if (!engine.isPlaying()) lofiVinyl?.classList.remove('is-spinning');
});

window.addEventListener('beforeunload', () => {
  engine.stop();
  clearSleepCountdown();
  if (localObjectUrl) URL.revokeObjectURL(localObjectUrl);
});

let timerId = null;
let running = false;

function runPhase(index) {
  if (!running) return;
  const phase = BREATH_PHASES[index % BREATH_PHASES.length];
  breathCircle.className = `breath-circle ${phase.className}`;
  breathText.textContent = phase.text;
  timerId = setTimeout(() => runPhase(index + 1), phase.duration);
}

breathToggleBtn?.addEventListener('click', () => {
  if (running) {
    running = false;
    clearTimeout(timerId);
    breathCircle.className = 'breath-circle';
    breathText.textContent = 'Sẵn sàng';
    breathToggleBtn.textContent = 'Bắt đầu hít thở';
    return;
  }
  running = true;
  breathToggleBtn.textContent = 'Dừng lại';
  runPhase(0);
});

ventReleaseBtn?.addEventListener('click', () => {
  if (!ventInput.value.trim()) {
    ventStatus.textContent = 'Hãy viết vài dòng trước khi thả trôi nhé.';
    return;
  }
  ventInput.classList.add('is-fading');
  ventStatus.textContent = 'Đang thả trôi nhẹ nhàng...';
  setTimeout(() => {
    ventInput.value = '';
    ventInput.classList.remove('is-fading');
    ventStatus.textContent = 'Đã xóa tan khỏi màn hình. Mong em thấy nhẹ lòng hơn một chút 🌿';
  }, 650);
});

attemptAutoPlay();
