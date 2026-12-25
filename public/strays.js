// Strays (HW-240): one traveller a day has lost the way in each zone. Find them and walk them back to
// that zone's town. Shared by the server (who is where, and who follows whom) and the client.
export const STRAY_REACH = 4;
// `greet` is what they say when you find them, `thanks` when you bring them in.
const LIST = [
  ["stillwood", "Pim Osier", "npc-town", "I followed a goose. I’d like it known that the goose started it.", "The goose got home before me, didn’t it."],
  ["downs", "Loveday Barrow", "npc-town-f", "Every hedge looks like the last hedge. Are you going anywhere with a roof?", "That’s our gate! Oh, that’s our very own gate."],
  ["marsh", "Hesper Quill", "npc-town-f", "I put my foot down where the path was, and the path had other plans.", "Dry boards! I’ll never say a word against them again."],
  ["frost", "Anders Pell", "npc-town", "My lantern froze. I didn’t know they could.", "Stew. I can smell stew. You’re a wonder."],
  ["crags", "Merrin Scar", "npc-town", "I climbed up very well. It’s only the other half I’ve trouble with.", "Flat ground. Look at it, just lying there."],
  ["ember", "Sabeth Coyle", "npc-town-f", "I was counting vents for the Marshal. I stopped when they started counting back.", "Tell the Marshal forty-one, and that I’m not going again."],
  ["gloam", "Corbin Thrush", "npc-town", "Don’t tell the trees I was frightened. They’ll be unbearable.", "Lamplight. Real lamplight, with moths in it."],
  ["dunes", "Yusra Tane", "npc-town-f", "I had a map. The wind has it now, and I hope it gets lost.", "Water first, thanks after. No: thanks first. Then water."],
  ["reach", "Ivo Larkmoor", "npc-town", "I looked up for one moment. One. When I looked down it was Thursday.", "I’ll do my stargazing from a window, I think."],
  ["moor", "Nessa Tarn", "npc-town-f", "Something’s been answering when I call for help. Please be you.", "Say my name at dusk tonight, would you? Just so I know I’m on the right list."],
  ["shard", "Dorrit Glaive", "npc-town", "I can see eleven of you. Lead on, all of you, and I’ll follow the middle one.", "One town, one captain, one of you. That’s the right number of everything."],
];
export const STRAYS = LIST.map(([zone, name, look, greet, thanks]) => ({ id: `stray-${zone}`, zone, name, look, greet, thanks }));
export const strayOf = (zone) => STRAYS.find((s) => s.zone === zone);
