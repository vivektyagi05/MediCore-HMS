// Multi-cultural calendar table (fixed annual dates + verified 2026-2028 lunar dates from timeanddate.com / Drik Panchang).
// Lead window: 3 days before through 1 day after the festival date.

export const FESTIVALS = [
  {
    id: "new_year",
    i18nKey: "pub.auth.festivals.new_year",
    decor: "sparkles",
    fixedMonthDay: "01-01",
    accent: "#3a5ba0",
    glow: "#35c4c0",
  },
  {
    id: "republic_day",
    i18nKey: "pub.auth.festivals.republic_day",
    decor: "tricolor",
    fixedMonthDay: "01-26",
    accent: "#263e70",
    glow: "#35c4c0",
  },
  {
    id: "independence_day",
    i18nKey: "pub.auth.festivals.independence_day",
    decor: "tricolor",
    fixedMonthDay: "08-15",
    accent: "#263e70",
    glow: "#35c4c0",
  },
  {
    id: "gandhi_jayanti",
    i18nKey: "pub.auth.festivals.gandhi_jayanti",
    decor: "olive",
    fixedMonthDay: "10-02",
    accent: "#0c7875",
    glow: "#e8f0fb",
  },
  {
    id: "christmas",
    i18nKey: "pub.auth.festivals.christmas",
    decor: "winter",
    fixedMonthDay: "12-25",
    accent: "#263e70",
    glow: "#cba135",
  },
  {
    id: "holi",
    i18nKey: "pub.auth.festivals.holi",
    decor: "petals",
    dates: ["2026-03-04", "2027-03-22", "2028-03-11"],
    accent: "#3a5ba0",
    glow: "#35c4c0",
  },
  {
    id: "eid_ul_fitr",
    i18nKey: "pub.auth.festivals.eid_ul_fitr",
    decor: "crescent",
    dates: ["2026-03-21", "2027-03-10", "2028-02-27"],
    accent: "#0c7875",
    glow: "#cba135",
  },
  {
    id: "eid_ul_adha",
    i18nKey: "pub.auth.festivals.eid_ul_adha",
    decor: "crescent",
    dates: ["2026-05-28", "2027-05-17", "2028-05-05"],
    accent: "#0c7875",
    glow: "#cba135",
  },
  {
    id: "raksha_bandhan",
    i18nKey: "pub.auth.festivals.raksha_bandhan",
    decor: "ribbon",
    dates: ["2026-08-28", "2027-08-17", "2028-08-05"],
    accent: "#3a5ba0",
    glow: "#cba135",
  },
  {
    id: "ganesh_chaturthi",
    i18nKey: "pub.auth.festivals.ganesh_chaturthi",
    decor: "lantern",
    dates: ["2026-09-14", "2027-09-04", "2028-08-23"],
    accent: "#785b12",
    glow: "#cba135",
  },
  {
    id: "dussehra",
    i18nKey: "pub.auth.festivals.dussehra",
    decor: "lantern",
    dates: ["2026-10-20", "2027-10-09", "2028-09-27"],
    accent: "#263e70",
    glow: "#cba135",
  },
  {
    id: "diwali",
    i18nKey: "pub.auth.festivals.diwali",
    decor: "diya",
    dates: ["2026-11-08", "2027-10-29", "2028-10-17"],
    accent: "#785b12",
    glow: "#cba135",
  },
  {
    id: "guru_nanak_jayanti",
    i18nKey: "pub.auth.festivals.guru_nanak_jayanti",
    decor: "diya",
    dates: ["2026-11-24", "2027-11-14", "2028-12-02"],
    accent: "#263e70",
    glow: "#cba135",
  },
];

function parseIsoDay(iso) {
  const [y, m, d] = String(iso).split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function resolveActiveFestival(dateInput = new Date()) {
  const y = dateInput.getFullYear();
  const m = dateInput.getMonth();
  const d = dateInput.getDate();
  const currentUtc = Date.UTC(y, m, d);
  const msPerDay = 24 * 60 * 60 * 1000;

  for (const fest of FESTIVALS) {
    const candidates = fest.fixedMonthDay
      ? [`${y - 1}-${fest.fixedMonthDay}`, `${y}-${fest.fixedMonthDay}`, `${y + 1}-${fest.fixedMonthDay}`]
      : fest.dates || [];

    for (const dateStr of candidates) {
      const targetUtc = parseIsoDay(dateStr);
      const diffDays = Math.round((currentUtc - targetUtc) / msPerDay);
      // Active from 3 days before (-3) to 1 day after (+1)
      if (diffDays >= -3 && diffDays <= 1) {
        return fest;
      }
    }
  }
  return null;
}
