const MONTHS_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const MONTHS_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export function formatRupiah(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  const formatted = Math.abs(Math.round(amount)).toLocaleString("id-ID");
  return `${sign}Rp ${formatted}`;
}

export function formatCompactRupiah(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000).toFixed(1).replace(/\.0$/, "").replace(".", ",");
    return `${sign}Rp ${val} jt`;
  }
  if (abs >= 1_000) {
    const val = Math.round(abs / 1_000);
    return `${sign}Rp ${val} rb`;
  }
  return `${sign}Rp ${abs}`;
}

export function getCurrentMonth(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function getTodayDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function shiftMonth(ym: string, delta: number): string {
  const [yStr, mStr] = ym.split("-");
  const date = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function formatMonthLabel(ym: string): string {
  const [yStr, mStr] = ym.split("-");
  const monthIdx = Number(mStr) - 1;
  const name = MONTHS_ID[monthIdx] ?? mStr;
  return `${name} ${yStr}`;
}

export function formatDateGroupLabel(dateStr: string): string {
  const today = getTodayDate();
  if (dateStr === today) return "Hari ini";

  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yY = yesterdayDate.getFullYear();
  const yM = String(yesterdayDate.getMonth() + 1).padStart(2, "0");
  const yD = String(yesterdayDate.getDate()).padStart(2, "0");
  if (dateStr === `${yY}-${yM}-${yD}`) return "Kemarin";

  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const day = Number(parts[2]);
  const monthShort = MONTHS_SHORT_ID[Number(parts[1]) - 1] ?? parts[1];
  return `${day} ${monthShort} ${parts[0]}`;
}

export function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
