export function formatNumber(num: number, decimals: number = 2): string {
  if (num === undefined || num === null || isNaN(num)) return '-';
  return num.toLocaleString('zh-CN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatCompactNumber(num: number): string {
  if (num === undefined || num === null || isNaN(num)) return '-';
  if (num >= 10000) {
    return (num / 10000).toFixed(1) + '万';
  }
  return num.toLocaleString('zh-CN', { maximumFractionDigits: 0 });
}

export function formatPercent(num: number, decimals: number = 1): string {
  if (num === undefined || num === null || isNaN(num)) return '-';
  return (num * 100).toFixed(decimals) + '%';
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

export function formatMonth(monthStr: string): string {
  if (!monthStr) return '-';
  const [year, month] = monthStr.split('-');
  return `${year}年${parseInt(month)}月`;
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function formatTrend(value: number): { text: string; isPositive: boolean; isNeutral: boolean } {
  if (value === 0) {
    return { text: '持平', isPositive: false, isNeutral: true };
  }
  const isPositive = value > 0;
  const absValue = Math.abs(value);
  const text = `${isPositive ? '↑' : '↓'} ${formatPercent(absValue / 100, 1)}`;
  return { text, isPositive, isNeutral: false };
}

export function getMonthLabel(monthStr: string): string {
  if (!monthStr) return '';
  const parts = monthStr.split('-');
  if (parts.length < 2) return monthStr;
  return `${parts[1]}月`;
}

export function generateMonthRange(startMonth: string, count: number): string[] {
  const months: string[] = [];
  const [year, month] = startMonth.split('-').map(Number);
  for (let i = 0; i < count; i++) {
    const m = month - i;
    const y = year + Math.floor((m - 1) / 12);
    const actualMonth = ((m - 1) % 12 + 12) % 12 + 1;
    months.unshift(`${y}-${actualMonth.toString().padStart(2, '0')}`);
  }
  return months;
}

export function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`;
}

export function getPreviousMonth(monthStr: string): string {
  if (!monthStr) return '';
  const [year, month] = monthStr.split('-').map(Number);
  const prevMonth = month - 1;
  if (prevMonth < 1) {
    return `${year - 1}-12`;
  }
  return `${year}-${prevMonth.toString().padStart(2, '0')}`;
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}
