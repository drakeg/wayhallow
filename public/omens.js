// Omens (HW-244): each week the deep descent changes a little, the same way for everybody. Shared by the
// server (which applies them) and the client (the Dungeon Finder window).
import { dayNumber } from "./stirring.js";
export const OMENS = [
  { id: "stone", name: "Omen of Stone", text: "everything has 25% more health", hp: 1.25 },
  { id: "teeth", name: "Omen of Teeth", text: "everything hits 20% harder", damage: 1.2 },
  { id: "haste", name: "Omen of Haste", text: "bosses use their powers a quarter more often", every: 0.8 },
  { id: "tides", name: "Omen of Tides", text: "the ground bosses strike spreads 25% wider", radius: 1.25 },
];
// Weeks turn over at midnight going into Monday, like the weekly quests. (Day 4 was a Monday.)
export const omenAt = (now) => OMENS[(((Math.floor((dayNumber(now) + 3) / 7) % OMENS.length) + OMENS.length) % OMENS.length)];
export const OMEN_PURSE = 300;
