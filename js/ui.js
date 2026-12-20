// 1. دالة تنسيق البسملة وأرقام الآيات
export function formatZikrText(text) {
  return text
    .replace(/^(بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ)/, '<span class="basmala">$1</span>')
    .replace(/(﴿[٠-٩0-9]+﴾)/g, '<span class="ayah-number">$1</span>');
}

// 2. دالة رسم كروت الأذكار جوه الصفحة مع استرجاع التقدم المحفوظ
export function renderAzkar(azkar, container, counts = {}) {
  const CIRCUMFERENCE = 176;

  container.innerHTML = azkar.map((zikr, index) => {
    const done = counts[index] || 0;
    const offset = CIRCUMFERENCE * (1 - done / zikr.count);
    const isCompleted = done >= zikr.count ? 'completed' : '';

    return `
      <div class="zikr-card ${isCompleted}" data-index="${index}">
        <div class="zikr-header">
          <span class="zikr-badge">الذكر ${index + 1} من ${azkar.length}</span>
        </div>

        <p class="zikr-text">${formatZikrText(zikr.zekr)}</p>

        <div class="zikr-ref">
          <i class="fa-solid fa-book-open"></i>
          ${zikr.reference} | ${zikr.description}
        </div>

        <div class="zikr-footer">
          <div class="zikr-actions">
            <button class="action-btn audio-btn">
              <i class="fa-solid fa-play"></i> استماع
            </button>
            <button class="action-btn card-btn">
              <i class="fa-regular fa-image"></i> تحميل كبطاقة
            </button>
          </div>

          <button class="svg-counter-btn" data-index="${index}">
            <svg class="progress-ring" width="64" height="64">
              <circle class="progress-ring-bg" cx="32" cy="32" r="28"></circle>
              <circle class="progress-ring-fill" cx="32" cy="32" r="28" style="stroke-dashoffset: ${offset}"></circle>
            </svg>
            <span class="counter-text">${done} / ${zikr.count}</span>
          </button>
        </div>
      </div>
    `;
  }).join('');
}