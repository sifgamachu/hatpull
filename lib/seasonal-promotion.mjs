// Verified event dates: https://www.aboutamazon.com/amazon-black-friday-deals
export const DEAL_START = Date.parse("2026-11-19T08:01:00Z");
// Stop at midnight Eastern after Nov. 30 rather than leaving a stale promotion.
export const DEAL_END = Date.parse("2026-12-01T05:00:00Z");
export function blackFridayActive(at) {
  return Number.isFinite(at) && at >= DEAL_START && at < DEAL_END;
}
