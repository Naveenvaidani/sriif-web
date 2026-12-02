// Month and date arithmetic on ISO strings ("2026-11", "2026-11-16"). No time zones involved.
const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-11" → "November 2026". */
export const monthLabel = (ym: string) => `${LONG[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
/** "2026-11" → "Nov 2026" (the manual billing run's period style). */
export const shortLabel = (ym: string) => `${SHORT[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
/** "2026-11-16" → "16 Nov 2026". */
export const dmy = (iso: string) => `${Number(iso.slice(8, 10))} ${SHORT[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
export const addMonths = (ym: string, n: number) => {
  const t = Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1 + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`;
};
/** Whole months from a to b ("2026-11" → "2027-02" = 3). */
export const monthsBetween = (a: string, b: string) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));
export const daysIn = (ym: string) => new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0)).getUTCDate();
export const validDate = (iso: string | undefined): iso is string => !!iso && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(iso) && Number(iso.slice(8, 10)) <= daysIn(iso.slice(0, 7));
