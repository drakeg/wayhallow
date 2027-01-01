// Bonds with companions (HW-282): how well a companion knows you, by the minutes you've walked out in the
// open together. Shared by the server (which keeps count) and the client (which shows it).
export const BONDS = [
  { name: "Shy", at: 0, finds: 0 },
  { name: "Easy", at: 30, finds: 1 },
  { name: "Fond", at: 120, finds: 2 },
  { name: "Devoted", at: 360, finds: 3 },
];
export const bondRank = (minutes = 0) => BONDS.findLastIndex((b) => minutes >= b.at);
export function bondText(p, id) {
  const minutes = p.bonds?.[id] ?? 0,
    i = bondRank(minutes),
    next = BONDS[i + 1];
  return `${BONDS[i].name}${BONDS[i].finds ? ` · brings you up to ${BONDS[i].finds} thing${BONDS[i].finds > 1 ? "s" : ""} a day` : ""}${next ? ` · ${minutes} / ${next.at} minutes together` : ""}`;
}
