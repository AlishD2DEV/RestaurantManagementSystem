const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Builds a batch number like `CRN:2026/10/30:15:14`
 * (productShortName:YYYY/MM/DD:HH:mm, in the browser's local time).
 */
export const generateBatchNumber = (shortName: string, date = new Date()) =>
  // The server allows 50 characters; the date part takes 17 of them.
  `${shortName.slice(0, 30)}:${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())}:${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
