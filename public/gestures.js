// Gestures (HW-235): /wave, /bow and the rest. `at` is for one aimed at somebody (% is their name),
// and `clip` is what your character acts out. Shared by the server and the client.
export const GESTURES = {
  wave: { alone: "waves.", at: "waves to %.", clip: "interact" },
  bow: { alone: "bows.", at: "bows to %.", clip: "bow" },
  cheer: { alone: "cheers!", at: "cheers for %!", clip: "jump" },
  thank: { alone: "gives thanks all round.", at: "thanks %.", clip: "interact" },
  laugh: { alone: "laughs.", at: "laughs with %.", clip: "talk" },
  kneel: { alone: "kneels.", at: "kneels before %.", clip: "kneel" },
  tumble: { alone: "turns a tumble.", at: "turns a tumble for %.", clip: "tumble" },
  salute: { alone: "salutes.", at: "salutes %.", clip: "interact" },
  point: { alone: "points ahead.", at: "points at %.", clip: "castInstant" },
  shrug: { alone: "shrugs.", at: "shrugs at %.", clip: "talk" },
  sigh: { alone: "sighs.", at: "sighs at %.", clip: "talk" },
};
