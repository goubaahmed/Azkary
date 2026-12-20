import { renderAzkar } from './ui.js';
import { saveCounts, loadCounts } from './storage.js';
import { playClickSound, toggleSoundMute, getMutedState, toggleZikrAudio, stopCurrentAudio } from './audio.js';
import { downloadZikrCard } from './cardGen.js';
import { fetchPrayerTimes, renderPrayerSection, toggleTestAzan } from './prayer.js';

const progressCountEl = document.getElementById('progressCount');
const progressPercentEl = document.getElementById('progressPercent');
const progressFillEl = document.getElementById('progressFill');
const azkarListEl = document.getElementById('azkarList');
const azkarViewEl = document.getElementById('azkarView');
const tasbeehSectionEl = document.getElementById('tasbeehSection');
const tabButtons = document.querySelectorAll('.tab');
const themeToggleBtn = document.getElementById('themeToggle');
const fontIncreaseBtn = document.getElementById('fontIncrease');
const fontDecreaseBtn = document.getElementById('fontDecrease');
const searchInput = document.getElementById('searchInput');
const customZikrInput = document.getElementById('customZikrInput');
const activeTasbeehText = document.getElementById('activeTasbeehText');
const presetBtns = document.querySelectorAll('.preset-btn');
const tasbeehTapArea = document.getElementById('tasbeehTapArea');
const tasbeehRingFill = document.getElementById('tasbeehRingFill');
const tasbeehCurrentEl = document.getElementById('tasbeehCurrent');
const tasbeehTargetEl = document.getElementById('tasbeehTarget');
const resetTasbeehBtn = document.getElementById('resetTasbeehBtn');
const streakDaysEl = document.getElementById('streakDays');
const weeklyBarsEl = document.getElementById('weeklyBars');
const completionMessageEl = document.getElementById('completionMessage');
const completionTitleEl = document.getElementById('completionTitle');
const completionSubtitleEl = document.getElementById('completionSubtitle');
const confettiContainerEl = document.getElementById('confettiContainer');
const resetBtn = document.getElementById('resetBtn');
const notifyBtn = document.getElementById('notifyBtn');
const installBtn = document.getElementById('installBtn');
const soundToggleBtn = document.getElementById('soundToggle');
const devBtn = document.getElementById('devBtn');
const devModal = document.getElementById('devModal');
const devModalClose = document.getElementById('devModalClose');
const prayerSectionEl = document.getElementById('prayerSection');
const prayerGridEl = document.getElementById('prayerGrid');
const nextPrayerNameEl = document.getElementById('nextPrayerName');
const nextPrayerCountdownEl = document.getElementById('nextPrayerCountdown');
const testAzanBtn = document.getElementById('testAzanBtn');

const CIRCUMFERENCE = 176;
let allAzkar = [];
let currentTab = 'أذكار الصباح';
let currentAzkar = [];
let counts = loadCounts();

async function loadAzkar() {
  try {
    const response = await fetch('data/azkar.json');
    if (!response.ok) throw new Error('تعذر تحميل ملف الأذكار');

    const rawData = await response.json();

    allAzkar = [];
    rawData.forEach(group => {
      const cat = group.category || '';
      const items = group.array || [];

      items.forEach(item => {
        const cleanAudio = item.audio ? item.audio.replace(/^\//, '') : '';

        allAzkar.push({
          category: cat,
          zekr: item.text || '',
          count: item.count || 1,
          reference: cat,
          description: '',
          audio: cleanAudio
        });
      });
    });

    showTab(currentTab);
  } catch (error) {
    console.error('حصل خطأ:', error);
  }
}

function updateProgress() {
  const total = currentAzkar.length;
  if (total === 0) return;

  let completed = 0;
  currentAzkar.forEach((zikr, index) => {
    const done = counts[index] || 0;
    if (done >= zikr.count) {
      completed++;
    }
  });

  const percent = Math.round((completed / total) * 100);
  progressCountEl.textContent = `${completed} / ${total}`;
  progressPercentEl.textContent = `${percent}%`;
  progressFillEl.style.width = `${percent}%`;

  if (completed === total) {
    recordTodayCompletion();
    showCompletion();
  }
}

function showTab(tabName) {
  stopCurrentAudio();
  currentTab = tabName;
  if (searchInput) searchInput.value = '';

  tabButtons.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });

  if (tabName === 'مواقيت الصلاة') {
    azkarViewEl.classList.add('hidden');
    tasbeehSectionEl.classList.add('hidden');
    prayerSectionEl.classList.remove('hidden');
    return;
  }

  if (tabName === 'المسبحة الحرة') {
    azkarViewEl.classList.add('hidden');
    prayerSectionEl.classList.add('hidden');
    tasbeehSectionEl.classList.remove('hidden');
    return;
  }

  prayerSectionEl.classList.add('hidden');
  tasbeehSectionEl.classList.add('hidden');
  azkarViewEl.classList.remove('hidden');
  completionMessageEl.classList.add('hidden');
  azkarListEl.classList.remove('hidden');

  if (tabName === 'أذكار الصباح' || tabName === 'أذكار المساء') {
    currentAzkar = allAzkar.filter(item =>
      item.category.includes('الصباح') || item.category.includes('المساء')
    );
  } else if (tabName === 'أذكار النوم') {
    currentAzkar = allAzkar.filter(item =>
      item.category.includes('النوم')
    );
  } else {
    currentAzkar = allAzkar.filter(item => item.category === tabName);
  }

  renderAzkar(currentAzkar, azkarListEl, counts);
  applyFontSize();
  updateProgress();
}

// 1. التبويبات الـ 5
tabButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    showTab(btn.dataset.tab);
  });
});

// 2. العداد الدائري + زر الاستماع + تحميل كبطاقة + الحفظ في localStorage
azkarListEl.addEventListener('click', (e) => {
  // أ) تشغيل صوت التلاوة عند الضغط على زر الاستماع
  const audioBtn = e.target.closest('.audio-btn');
  if (audioBtn) {
    const card = audioBtn.closest('.zikr-card');
    const index = card ? card.dataset.index : null;
    const zikr = index !== null ? currentAzkar[index] : null;
    if (zikr && zikr.audio) {
      toggleZikrAudio(audioBtn, zikr.audio);
    }
    return;
  }

  // ب) تحميل الذكر كصورة (بطاقة)
  const cardBtn = e.target.closest('.card-btn');
  if (cardBtn) {
    const card = cardBtn.closest('.zikr-card');
    const index = card ? card.dataset.index : null;
    const zikr = index !== null ? currentAzkar[index] : null;
    if (zikr) {
      downloadZikrCard(zikr);
    }
    return;
  }

  // ج) العداد الدائري
  const btn = e.target.closest('.svg-counter-btn');
  if (!btn) return;

  const index = btn.dataset.index;
  const zikr = currentAzkar[index];
  if (!zikr) return;

  const currentDone = counts[index] || 0;
  if (currentDone >= zikr.count) return;

  playClickSound();

  const newDone = currentDone + 1;
  counts[index] = newDone;
  saveCounts(counts);

  const counterText = btn.querySelector('.counter-text');
  counterText.textContent = `${newDone} / ${zikr.count}`;

  const ringFill = btn.querySelector('.progress-ring-fill');
  const offset = CIRCUMFERENCE * (1 - newDone / zikr.count);
  ringFill.style.strokeDashoffset = offset;

  if (newDone === zikr.count) {
    const card = btn.closest('.zikr-card');
    card.classList.add('completed');
  }

  updateProgress();
});

// 4. الوضع الليلي (Dark Mode) وحفظه
const savedTheme = localStorage.getItem('azkar-theme');
if (savedTheme === 'dark') {
  document.documentElement.setAttribute('data-theme', 'dark');
  themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
}

themeToggleBtn.addEventListener('click', () => {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  if (isDark) {
    document.documentElement.removeAttribute('data-theme');
    themeToggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
    localStorage.setItem('azkar-theme', 'light');
  } else {
    document.documentElement.setAttribute('data-theme', 'dark');
    themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
    localStorage.setItem('azkar-theme', 'dark');
  }
});

// 5. تكبير وتصغير الخط وحفظه
let fontSize = parseFloat(localStorage.getItem('azkar-fontsize')) || 1.75;

function applyFontSize() {
  document.querySelectorAll('.zikr-text').forEach(el => {
    el.style.fontSize = `${fontSize}rem`;
  });
}

fontIncreaseBtn.addEventListener('click', () => {
  if (fontSize < 2.6) {
    fontSize += 0.15;
    localStorage.setItem('azkar-fontsize', fontSize);
    applyFontSize();
  }
});

fontDecreaseBtn.addEventListener('click', () => {
  if (fontSize > 1.2) {
    fontSize -= 0.15;
    localStorage.setItem('azkar-fontsize', fontSize);
    applyFontSize();
  }
});

// 6. البحث اللحظي في الأذكار
searchInput.addEventListener('input', (e) => {
  const query = e.target.value.trim();
  const filtered = currentAzkar.filter(item => item.zekr.includes(query));
  renderAzkar(filtered, azkarListEl, counts);
  applyFontSize();
});

// 7. تبويب المسبحة الحرة
const TASBEEH_CIRCUMFERENCE = 440;
let tasbeehCount = 0;
let tasbeehTarget = 33;

function updateTasbeehUI() {
  tasbeehCurrentEl.textContent = tasbeehCount;
  tasbeehTargetEl.textContent = tasbeehTarget;
  const offset = TASBEEH_CIRCUMFERENCE * (1 - tasbeehCount / tasbeehTarget);
  tasbeehRingFill.style.strokeDashoffset = Math.max(0, offset);
}

function incrementTasbeeh() {
  playClickSound();
  tasbeehCount++;
  if (tasbeehCount > tasbeehTarget) tasbeehCount = 0;
  updateTasbeehUI();
}

customZikrInput.addEventListener('input', (e) => {
  const val = e.target.value.trim();
  activeTasbeehText.textContent = val || 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ';
});

presetBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    presetBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    tasbeehTarget = parseInt(btn.dataset.target);
    tasbeehCount = 0;
    updateTasbeehUI();
  });
});

tasbeehTapArea.addEventListener('click', (e) => {
  if (e.target.closest('#resetTasbeehBtn')) return;
  incrementTasbeeh();
});

resetTasbeehBtn.addEventListener('click', () => {
  tasbeehCount = 0;
  updateTasbeehUI();
});

document.addEventListener('keydown', (e) => {
  const isTasbeehOpen = !tasbeehSectionEl.classList.contains('hidden');
  const isTyping = document.activeElement === customZikrInput;

  if (e.code === 'Space' && isTasbeehOpen && !isTyping) {
    e.preventDefault();
    incrementTasbeeh();
  }
});

// 8. سلسلة الالتزام (Streak) وأعمدة الأسبوع
function getDateString(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getStats() {
  const raw = localStorage.getItem('azkar-stats');
  return raw ? JSON.parse(raw) : { streak: 0, lastDate: null, dates: [] };
}

function renderWeeklyStats() {
  const stats = getStats();
  streakDaysEl.textContent = stats.streak || 0;

  const dayNames = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
  let barsHTML = '';

  for (let i = -6; i <= 0; i++) {
    const dateStr = getDateString(i);
    const d = new Date();
    d.setDate(d.getDate() + i);
    const label = dayNames[d.getDay()];
    const isActive = stats.dates.includes(dateStr);

    barsHTML += `
      <div class="weekly-bar ${isActive ? 'active' : ''}">
        <div class="weekly-bar-fill" style="height: ${isActive ? '100%' : '20%'}"></div>
        <span class="weekly-bar-label">${label}</span>
      </div>
    `;
  }

  weeklyBarsEl.innerHTML = barsHTML;
}

function recordTodayCompletion() {
  const stats = getStats();
  const today = getDateString(0);
  const yesterday = getDateString(-1);

  if (!stats.dates.includes(today)) {
    stats.dates.push(today);
    stats.streak = stats.lastDate === yesterday ? stats.streak + 1 : 1;
    stats.lastDate = today;
    localStorage.setItem('azkar-stats', JSON.stringify(stats));
    renderWeeklyStats();
  }
}

// 9. شاشة الإتمام وتأثير Confetti
function launchConfetti() {
  confettiContainerEl.innerHTML = '';
  const colors = ['#10b981', '#f59e0b', '#d97706', '#34d399', '#fef3c7'];
  const shapes = ['circle', 'square'];

  for (let i = 0; i < 50; i++) {
    const piece = document.createElement('div');
    const shape = shapes[Math.floor(Math.random() * shapes.length)];
    const size = 6 + Math.random() * 8;

    piece.className = `confetti confetti-${shape}`;
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.width = `${size}px`;
    piece.style.height = `${size}px`;
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.animationDuration = `${2 + Math.random() * 2}s`;
    piece.style.animationDelay = `${Math.random() * 0.6}s`;

    confettiContainerEl.appendChild(piece);
  }

  setTimeout(() => {
    confettiContainerEl.innerHTML = '';
  }, 4500);
}

function showCompletion() {
  const subtitles = {
    'أذكار الصباح': 'حصّنت نفسك ليومك، جعلها الله في ميزان حسناتك',
    'أذكار المساء': 'أمسيت بحفظ الله، جعلها الله في ميزان حسناتك',
    'أذكار النوم': 'نم على ذكر الله، جعل الله نومك سكينة وراحة'
  };

  completionTitleEl.textContent = `ما شاء الله! أتممت ${currentTab}`;
  completionSubtitleEl.textContent = subtitles[currentTab] || 'جعلها الله في ميزان حسناتك';

  azkarListEl.classList.add('hidden');
  completionMessageEl.classList.remove('hidden');
  launchConfetti();
}

// زرار إعادة الأذكار
resetBtn.addEventListener('click', () => {
  counts = {};
  saveCounts(counts);
  completionMessageEl.classList.add('hidden');
  azkarListEl.classList.remove('hidden');
  renderAzkar(currentAzkar, azkarListEl, counts);
  applyFontSize();
  updateProgress();
});

// 10. تفعيل زر الجرس (التنبيهات والتذكير بالأذكار)
function updateNotifyUI() {
  if (!notifyBtn || !('Notification' in window)) return;

  if (Notification.permission === 'granted') {
    notifyBtn.classList.add('notif-active');
    notifyBtn.title = 'التنبيهات مفعلة';
  } else {
    notifyBtn.classList.remove('notif-active');
    notifyBtn.title = 'تفعيل تذكير الأذكار';
  }
}

if (notifyBtn) {
  notifyBtn.addEventListener('click', async () => {
    if (!('Notification' in window)) {
      alert('المتصفح بتاعك مش بيدعم التنبيهات.');
      return;
    }

    if (Notification.permission === 'granted') {
      new Notification('أذكار اليوم', {
        body: 'التنبيهات شغالة تمام! لا تنسَ أذكارك اليوم.',
        icon: 'img/logo.png'
      });
      return;
    }

    if (Notification.permission === 'denied') {
      alert('إنت قافل التنبيهات للموقع ده من إعدادات المتصفح. افتحها عشان تستلم التذكير.');
      return;
    }

    const permission = await Notification.requestPermission();
    updateNotifyUI();

    if (permission === 'granted') {
      new Notification('أذكار اليوم', {
        body: 'تم تفعيل التذكير بنجاح! جعل الله يومك عامراً بذكره.',
        icon: 'img/logo.png'
      });
    }
  });

  updateNotifyUI();
}

// 11. تفعيل زر تثبيت التطبيق على الهاتف (PWA)
let deferredPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  if (installBtn) installBtn.classList.add('install-ready');
});

if (installBtn) {
  installBtn.addEventListener('click', async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        deferredPrompt = null;
        installBtn.classList.remove('install-ready');
      }
    } else {
      alert('لتثبيت التطبيق:\n• أندرويد (Chrome): اضغط القائمة (⋮) ثم "إضافة إلى الشاشة الرئيسية".\n• آيفون (Safari): اضغط زر المشاركة (↑) ثم "إضافة إلى الصفحة الرئيسية".');
    }
  });
}

// 12. زر كتم/تشغيل صوت النقرة
if (soundToggleBtn) {
  const updateSoundIcon = () => {
    soundToggleBtn.innerHTML = getMutedState()
      ? '<i class="fa-solid fa-volume-xmark"></i>'
      : '<i class="fa-solid fa-volume-high"></i>';
  };
  updateSoundIcon();

  soundToggleBtn.addEventListener('click', () => {
    toggleSoundMute();
    updateSoundIcon();
  });
}

// 13. فتح وقفل نافذة التعريف بالمبرمج
if (devBtn && devModal) {
  devBtn.addEventListener('click', () => {
    devModal.classList.remove('hidden');
  });

  if (devModalClose) {
    devModalClose.addEventListener('click', () => {
      devModal.classList.add('hidden');
    });
  }

  devModal.addEventListener('click', (e) => {
    if (e.target === devModal) {
      devModal.classList.add('hidden');
    }
  });
}

renderWeeklyStats();
loadAzkar();

// 14. تشغيل التطبيق بدون إنترنت (Service Worker)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then(() => console.log('Service Worker شغال: التطبيق جاهز للعمل بدون نت!'))
      .catch((err) => console.error('فشل تسجيل Service Worker:', err));
  });
}

// 15. تشغيل مواقيت الصلاة والأذان
fetchPrayerTimes('Cairo', 'Egypt').then(timings => {
  if (timings) {
    renderPrayerSection(timings, prayerGridEl, nextPrayerNameEl, nextPrayerCountdownEl);
  }
});

if (testAzanBtn) {
  testAzanBtn.addEventListener('click', () => toggleTestAzan(testAzanBtn));
}
const navbarEl = document.querySelector('.navbar');
const menuToggleBtn = document.getElementById('menuToggleBtn');
const navMenuEl = document.getElementById('navMenu');

if (navbarEl && menuToggleBtn && navMenuEl) {
  const setBurgerIcon = (isOpen) => {
    menuToggleBtn.innerHTML = isOpen
      ? '<i class="fa-solid fa-xmark"></i>'
      : '<i class="fa-solid fa-bars"></i>';
  };
  
// 16. قائمة البرجر (الموبايل)
const navbarEl = document.querySelector('.navbar');
const menuToggleBtn = document.getElementById('menuToggleBtn');

if (navbarEl && menuToggleBtn) {
  const setBurgerIcon = (isOpen) => {
    menuToggleBtn.innerHTML = isOpen
      ? '<i class="fa-solid fa-xmark"></i>'
      : '<i class="fa-solid fa-bars"></i>';
  };

  const syncNav = () => {
    if (window.innerWidth > 850 || window.scrollY <= 60) {
      navbarEl.classList.remove('scrolled', 'menu-open');
      setBurgerIcon(false);
    } else {
      navbarEl.classList.add('scrolled');
    }
  };

  window.addEventListener('scroll', syncNav, { passive: true });
  window.addEventListener('resize', syncNav);
  syncNav();

  menuToggleBtn.addEventListener('click', () => {
    const open = navbarEl.classList.toggle('menu-open');
    setBurgerIcon(open);
  });

  // قفل القائمة بعد اختيار تبويب
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      if (navbarEl.classList.contains('scrolled')) {
        navbarEl.classList.remove('menu-open');
        setBurgerIcon(false);
      }
    });
  });
}}