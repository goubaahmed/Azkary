export function getTodayString() {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
} 

const COUNTS_KEY = 'azkar_counts';

export function saveCounts(counts) {
const data = {
    _date: getTodayString(),
    counts: counts
};
localStorage.setItem(COUNTS_KEY, JSON.stringify(data));
}
export function loadCounts() {
  const raw = localStorage.getItem(COUNTS_KEY);
  if (!raw) return {};

  const data = JSON.parse(raw);

  // لو التاريخ المحفوظ مش هو تاريخ النهاردة، صفّر العداد تلقائياً
  if (data._date !== getTodayString()) {
    localStorage.removeItem(COUNTS_KEY);
    return {};
  }

  return data.counts || {};
}