// Rich seams and full blooms (HW-292). Shared by the server and the client.
export const RICH = { chance: 1 / 25, yield: 4, skill: 3, size: 1.5 };
export const richName = (reagent) => `${reagent.type === "ore" ? "Rich seam" : "Full bloom"} · ${reagent.name}`;
