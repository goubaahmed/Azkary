let audioCtx = null;
let currentAudio = null;
let currentPlayingBtn = null;
let isSoundMuted = localStorage.getItem('azkar-muted') === 'true';

// 1. صوت "تكة" خفيفة بالـ Web Audio API عند كل تسبيحة
export function playClickSound() {
  if (isSoundMuted) return;

  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(220, audioCtx.currentTime + 0.06);

    gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.06);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + 0.06);
  } catch (e) {
    // تجاهل لو المتصفح منع الصوت قبل أول تفاعل
  }
}

// 2. حالة كتم/تشغيل صوت النقرة
export function getMutedState() {
  return isSoundMuted;
}

export function toggleSoundMute() {
  isSoundMuted = !isSoundMuted;
  localStorage.setItem('azkar-muted', isSoundMuted);
  return isSoundMuted;
}

// 3. إيقاف أي تلاوة شغالة حالياً
export function stopCurrentAudio() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if (currentPlayingBtn) {
    currentPlayingBtn.classList.remove('playing');
    currentPlayingBtn.innerHTML = '<i class="fa-solid fa-play"></i> استماع';
    currentPlayingBtn = null;
  }
}

// 4. تشغيل ملف الصوت الخاص بالذكر
export function toggleZikrAudio(btn, audioPath) {
  const wasPlaying = btn.classList.contains('playing');
  stopCurrentAudio();

  if (wasPlaying || !audioPath) return;

  currentAudio = new Audio(audioPath);
  currentPlayingBtn = btn;

  btn.classList.add('playing');
  btn.innerHTML = '<i class="fa-solid fa-stop"></i> إيقاف';

  currentAudio.play().catch(() => {
    stopCurrentAudio();
  });

  currentAudio.onended = () => {
    stopCurrentAudio();
  };
}