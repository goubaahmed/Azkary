// ==================== ملف مواقيت الصلاة والأذان (js/prayer.js) ====================

const AZAN_FILES = {
  Fajr: 'audio/azan-fajir.mp3',
  Maghrib: 'audio/azan-maghreb.mp3',
  default: 'audio/azan.mp3'
};

const PRAYERS_META = [
  { key: 'Fajr', name: 'الفجر', icon: 'fa-cloud-moon' },
  { key: 'Sunrise', name: 'الشروق', icon: 'fa-sun' },
  { key: 'Dhuhr', name: 'الظهر', icon: 'fa-sun' },
  { key: 'Asr', name: 'العصر', icon: 'fa-cloud-sun' },
  { key: 'Maghrib', name: 'المغرب', icon: 'fa-moon' },
  { key: 'Isha', name: 'العشاء', icon: 'fa-star-and-crescent' }
];

let lastPlayedPrayer = null;
let countdownTimer = null;
let currentAzanAudio = null;
let currentNextPrayer = { key: 'default', name: 'الصلاة' };

// 1. جلب مواقيت الصلاة من Aladhan API وحفظها في localStorage لليوم
export async function fetchPrayerTimes(city = 'Cairo', country = 'Egypt') {
  const todayKey = new Date().toISOString().split('T')[0];
  const cached = localStorage.getItem('prayer-times-cache');

  if (cached) {
    const parsed = JSON.parse(cached);
    if (parsed.date === todayKey) return parsed.timings;
  }

  try {
    const url = `https://api.aladhan.com/v1/timingsByCity?city=${city}&country=${country}&method=5`;
    const res = await fetch(url);
    const data = await res.json();
    const timings = data.data.timings;

    localStorage.setItem('prayer-times-cache', JSON.stringify({
      date: todayKey,
      timings
    }));

    return timings;
  } catch (err) {
    console.error('تعذر جلب مواقيت الصلاة:', err);
    return null;
  }
}

// 2. رسم بطاقات المواقيت + تشغيل العد التنازلي + مراقبة موعد الأذان
export function renderPrayerSection(timings, gridEl, nextNameEl, countdownEl) {
  if (!timings || !gridEl) return;

  const updateUI = () => {
    const now = new Date();
    let nextPrayer = null;
    let minDiff = Infinity;

    PRAYERS_META.forEach(p => {
      const [hh, mm] = timings[p.key].slice(0, 5).split(':').map(Number);
      const prayerDate = new Date();
      prayerDate.setHours(hh, mm, 0, 0);

      const diff = prayerDate - now;
      if (diff > 0 && diff < minDiff && p.key !== 'Sunrise') {
        minDiff = diff;
        nextPrayer = { ...p, diff };
      }

      // تشغيل الأذان في موعده بالملي
      const uniqueKey = `${now.toDateString()}-${p.key}`;
      if (p.key !== 'Sunrise' && diff <= 0 && diff > -20000 && lastPlayedPrayer !== uniqueKey) {
        lastPlayedPrayer = uniqueKey;
        playAzan(p.name, p.key);
      }
    });

    // لو خلصنا العشاء، يبقى القادم فجر الغد
    if (!nextPrayer) {
      const [hh, mm] = timings.Fajr.slice(0, 5).split(':').map(Number);
      const tomorrowFajr = new Date();
      tomorrowFajr.setDate(tomorrowFajr.getDate() + 1);
      tomorrowFajr.setHours(hh, mm, 0, 0);
      nextPrayer = { ...PRAYERS_META[0], diff: tomorrowFajr - now };
    }

    // حفظ الصلاة القادمة عشان زر التجربة يشغل أذانها بالظبط
    currentNextPrayer = { key: nextPrayer.key, name: nextPrayer.name };

    // تحديث بطاقة الصلاة القادمة والعد التنازلي
    if (nextNameEl) nextNameEl.textContent = nextPrayer.name;
    if (countdownEl) {
      const totalSec = Math.floor(nextPrayer.diff / 1000);
      const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
      const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
      const s = String(totalSec % 60).padStart(2, '0');
      countdownEl.textContent = `${h}:${m}:${s}`;
    }

    // رسم الشبكة بتاعة الصلوات
    gridEl.innerHTML = PRAYERS_META.map(p => {
      const time24 = timings[p.key].slice(0, 5);
      const isNext = nextPrayer.key === p.key;
      return `
        <div class="prayer-card ${isNext ? 'next' : ''}">
          <i class="fa-solid ${p.icon}"></i>
          <h4>${p.name}</h4>
          <span>${time24}</span>
        </div>
      `;
    }).join('');
  };

  updateUI();
  if (countdownTimer) clearInterval(countdownTimer);
  countdownTimer = setInterval(updateUI, 1000);
}

// 3. إيقاف الأذان الحالي
export function stopAzan() {
  if (currentAzanAudio) {
    currentAzanAudio.pause();
    currentAzanAudio.currentTime = 0;
    currentAzanAudio = null;
  }
}

// 4. تشغيل ملف الصوت المناسب وإظهار إشعار
export function playAzan(prayerName = 'الصلاة', prayerKey = 'default', onEndCallback = null) {
  stopAzan();

  const audioPath = AZAN_FILES[prayerKey] || AZAN_FILES.default;
  currentAzanAudio = new Audio(audioPath);

  if (onEndCallback) {
    currentAzanAudio.onended = onEndCallback;
  }

  currentAzanAudio.play().catch(() => {
    console.warn('المتصفح منع التشغيل التلقائي قبل تفاعل المستخدم مع الصفحة');
    if (onEndCallback) onEndCallback();
  });

  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(`حان الآن موعد أذان ${prayerName}`, {
      body: 'حي على الصلاة، حي على الفلاح',
      icon: 'img/logo.png'
    });
  }
}

// 5. دالة زر التجربة (تشغيل أذان الصلاة القادمة / إيقاف عند الضغط مرة تانية)
export function toggleTestAzan(btnEl) {
  // لو شغال بالفعل ← أوقفه ورجع شكل الزر
  if (currentAzanAudio && !currentAzanAudio.paused) {
    stopAzan();
    if (btnEl) {
      btnEl.innerHTML = '<i class="fa-solid fa-volume-high"></i> تجربة صوت الأذان';
    }
    return;
  }

  // لو واقف ← شغل أذان الصلاة القادمة وغير شكل الزر لـ "إيقاف"
  if (btnEl) {
    btnEl.innerHTML = `<i class="fa-solid fa-stop"></i> إيقاف أذان ${currentNextPrayer.name}`;
  }

  playAzan(currentNextPrayer.name, currentNextPrayer.key, () => {
    if (btnEl) {
      btnEl.innerHTML = '<i class="fa-solid fa-volume-high"></i> تجربة صوت الأذان';
    }
  });
}