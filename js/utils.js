/**
 * utils.js —— 工具函数
 * 职责：图片压缩、文本转义、格式化、DOM 辅助
 */

window.Utils = (() => {
  /* ---------- HTML 转义（防 XSS） ---------- */
  function esc(s) {
    if (s === null || s === undefined) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ---------- 数字千分位 ---------- */
  function fmtNum(n) {
    if (n === null || n === undefined || n === '') return '';
    const num = Number(n);
    return isNaN(num) ? n : num.toLocaleString('zh-CN');
  }

  /* ---------- 图片压缩（本地文件 → base64） ----------
   * 返回 Promise<string>，压缩到最长边 maxSize px、质量 quality。
   * 用于本地图片预览与存储，避免 localStorage 超限。
   */
  function compressImage(file, maxSize = 1280, quality = 0.72) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('不是有效的图片文件'));
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          // 计算缩放
          const maxDim = Math.max(width, height);
          let scale = 1;
          if (maxDim > maxSize) scale = maxSize / maxDim;
          const w = Math.round(width * scale);
          const h = Math.round(height * scale);
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          // 优先 webp，回退 jpeg/png
          try {
            resolve(canvas.toDataURL('image/webp', quality));
          } catch (err) {
            resolve(canvas.toDataURL('image/jpeg', quality));
          }
        };
        img.onerror = () => reject(new Error('图片加载失败'));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error('文件读取失败'));
      reader.readAsDataURL(file);
    });
  }

  /* ---------- localStorage 占用估算（字节） ---------- */
  function storageUsage() {
    let total = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      total += (k.length + (localStorage.getItem(k) || '').length) * 2; // UTF-16
    }
    return total;
  }

  function fmtBytes(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1024 / 1024).toFixed(2) + ' MB';
  }

  /* ---------- 状态 → 颜色/文案映射 ---------- */
  const STATUS_META = {
    '热推': { color: '#e11d48', bg: '#fff1f2', label: '热推' },
    '正常': { color: '#2563eb', bg: '#eff6ff', label: '正常' },
    '已租罄': { color: '#9ca3af', bg: '#f3f4f6', label: '已租罄' },
    '待释放': { color: '#f59e0b', bg: '#fffbeb', label: '待释放' },
    '观望': { color: '#7c3aed', bg: '#f5f3ff', label: '观望' },
  };
  function statusMeta(s) {
    return STATUS_META[s] || STATUS_META['正常'];
  }

  /* ---------- 防抖 ---------- */
  function debounce(fn, wait = 300) {
    let t;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  /* ---------- 下载文本文件 ---------- */
  function downloadText(filename, text, mime = 'application/json') {
    const blob = new Blob([text], { type: mime + ';charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* ---------- 简短日期 ---------- */
  function fmtDate(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  return {
    esc, fmtNum, compressImage, storageUsage, fmtBytes, statusMeta, debounce, downloadText, fmtDate,
  };
})();
