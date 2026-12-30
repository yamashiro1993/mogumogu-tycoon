const UNITS = ['', 'K', 'M', 'B', 'T'];

/** 1234 -> 1.23K, 1.2e15 -> 1.20aa … */
export function fmt(n: number): string {
  if (!isFinite(n)) return '∞';
  if (n < 0) return '-' + fmt(-n);
  if (n < 1000) return n < 10 && n % 1 > 0.04 ? n.toFixed(1) : String(Math.floor(n));
  let e = Math.floor(Math.log10(n) / 3);
  let m = n / 10 ** (e * 3);
  if (m < 1) { e--; m *= 1000; }
  if (m >= 999.5) { e++; m /= 1000; }
  let unit = UNITS[e];
  if (unit === undefined) {
    const k = e - UNITS.length;
    unit = String.fromCharCode(97 + (Math.floor(k / 26) % 26)) + String.fromCharCode(97 + (k % 26));
  }
  return (m >= 100 ? m.toFixed(0) : m >= 10 ? m.toFixed(1) : m.toFixed(2)) + unit;
}

export function fmtTime(sec: number): string {
  sec = Math.max(0, Math.ceil(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (h) return `${h}時間${m}分`;
  return m ? `${m}:${String(s).padStart(2, '0')}` : `${s}秒`;
}

export const pct = (v: number) => `${Math.round(v * 1000) / 10}%`;
