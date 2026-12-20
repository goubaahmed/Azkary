// تقسيم النص العربي لأسطر متعددة عشان ينزل جوه مساحة الكارت بانتظام
function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let currentLine = '';

  words.forEach(word => {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  });
  if (currentLine) lines.push(currentLine);
  return lines;
}

export function downloadZikrCard(zikr) {
  const width = 1080;
  const height = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // 1. خلفية متدرجة بالأخضر الزمردي العميق
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, '#064e3b');
  grad.addColorStop(1, '#042f2e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 2. إطار ذهبي خارجي وداخلي
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 6;
  ctx.strokeRect(40, 40, width - 80, height - 80);

  ctx.strokeStyle = 'rgba(254, 243, 199, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(58, 58, width - 116, height - 116);

  // 3. عنوان القسم فوق
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 34px "El Messiri", sans-serif';
  ctx.fillText(zikr.category || 'أذكار اليوم', width / 2, 140);

  // 4. خط فاصل ذهبي صغير
  ctx.beginPath();
  ctx.moveTo(width / 2 - 120, 175);
  ctx.lineTo(width / 2 + 120, 175);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 3;
  ctx.stroke();

  // 5. نص الذكر في منتصف البطاقة (مع تصغير الخط تلقائياً لو الذكر طويل جداً)
  const text = (zikr.zekr || '').trim();
  const maxWidth = width - 190;
  let fontSize = text.length > 350 ? 32 : text.length > 200 ? 40 : 48;
  ctx.font = `${fontSize}px "Scheherazade New", "Amiri", serif`;
  let lines = wrapText(ctx, text, maxWidth);

  const lineHeight = fontSize * 1.7;
  const totalTextHeight = lines.length * lineHeight;
  let startY = (height - totalTextHeight) / 2 + fontSize / 2;

  // ضمان عدم خروج النص من الإطار
  if (startY < 240) startY = 240;

  ctx.fillStyle = '#fef3c7';
  lines.forEach((line, i) => {
    const y = startY + i * lineHeight;
    if (y < height - 180) {
      ctx.fillText(line, width / 2, y);
    }
  });

  // 6. الفوتر (اسم التطبيق تحت)
  ctx.fillStyle = 'rgba(254, 243, 199, 0.75)';
  ctx.font = '600 28px "El Messiri", sans-serif';
  ctx.fillText('تطبيق أذكار اليوم', width / 2, height - 95);

  // 7. تحميل الصورة كـ PNG
  const link = document.createElement('a');
  link.download = 'azkar-card.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}