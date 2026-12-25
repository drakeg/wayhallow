// The surveyor's journal (HW-230): loose pages of one book, two lost in every zone. Shared text; the
// server knows where they lie and tells the client only once you're close.
export const PAGE_REACH = 4;
const TEXT = {
  stillwood: [
    ["To whoever finds this", "My name is Ysolde Wren, surveyor. I mean to walk the whole of the land with a chain and a lantern, and draw it true. If you are reading a loose page, the binding has failed me. It was cheap. So was I."],
    ["On the arch", "Nobody at the camp can tell me who built the old arch. I measured it twice and got two different heights. I have written down both, and I will come back when I’m wiser."],
  ],
  downs: [
    ["Barley", "A day’s walk of nothing but gold. A farmer’s boy asked what a map was for if you already knew the way home. I had no answer, so I drew him his own farm. He looked at it for a long time."],
    ["The first shrine", "There’s a stone bowl off the road with a pale fire in it and no wood under it. The farmer says his grandmother lit it. When I asked how, he said, “She meant it.”"],
  ],
  marsh: [
    ["Wet feet", "The ground here moves. I have put a village on the map in pencil. The ferryman says they moved it four times in his life, and each time everyone agreed it had always been there."],
    ["Singing", "Something sang under the water last night, low and rather sweet. I didn’t go and look. A surveyor’s first duty is to come back with the numbers."],
  ],
  frost: [
    ["Cold ink", "I keep the ink inside my shirt. The lake is so clear that I can see a door at the bottom of it. I’ve marked the depth, and I’ve marked that I don’t care for it."],
    ["The second lantern", "Another traveller’s lantern hangs in the pines, still burning. I left mine beside it for an hour, for company. When I took mine down again it was the brighter of the two."],
  ],
  crags: [
    ["Toll", "A man on the pass wanted a coin for the use of the mountain. I showed him on the map that the mountain was nobody’s. He asked me to draw him a smaller one of his own. I did, and he let me by."],
    ["High up", "From here I can see where I began. All those weeks fit under my thumb. I had thought it would make me proud, but mostly I wanted to wave."],
  ],
  ember: [
    ["What burned", "The old maps show orchards here. I’ve drawn the ash as it is and written the orchards’ names beneath, small. Somebody should know what they were called."],
    ["Smiths", "They fed me at Cinderhold and wouldn’t take a penny. “You’re the first who came to see what’s here,” the smith said, “and not what’s left.”"],
  ],
  gloam: [
    ["Forty paces", "Forty paces from the road the lantern shows only itself. I tied a thread to the last post and walked out to the end of it. There were other threads there, very old, all of them cut."],
    ["Who lights them", "I asked at Duskhollow about the shrines. They aren’t holy, it seems, or not to begin with. Someone lost in the dark lit a fire for the next one lost. That’s all. That’s all they are."],
  ],
  dunes: [
    ["Moving country", "Three times I’ve drawn this dune and three times it has gone elsewhere. I have written “sand” across the page and feel it’s the truest thing I’ve done."],
    ["Water", "There is a well that isn’t on any map. The woman who showed it to me asked me to leave it off mine as well. So there’s a well I know of, and here I’ll say no more about it."],
  ],
  reach: [
    ["Fallen things", "The ground is all holes where the sky came down. I lay in one and looked up, and for once nothing needed measuring."],
    ["The binding", "I’ve lost more pages than I’ve kept. I used to go back for them. Now I think a map in one pair of hands is only a secret, and I tie the string a little looser each morning."],
  ],
  moor: [
    ["Names", "The moorwardens call out the names of their dead at dusk so the bog won’t keep them. They asked for mine, to have it ready. It was kindly meant."],
    ["The last of the oil", "My lantern went out tonight. I sat a while, then built up some stones and lit what I had left, and I meant it. It burned with no wood at all. I laughed until I frightened the crows."],
  ],
  shard: [
    ["Facets", "Everything here is itself many times over. I looked into the crystal and saw a hundred surveyors, all of them tired, all of them still walking. It was good to see so many of us."],
    ["The last page", "The map is finished, and it’s wrong already: a road has moved, a child has been born, someone has lit a new fire. Good. Come and correct it. I’ll have gone on a little way ahead. — Y. Wren"],
  ],
};
export const PAGES = Object.entries(TEXT).flatMap(([zone, list]) => list.map(([title, text], i) => ({ id: `${zone}-${i + 1}`, zone, title, text })));
export const PAGE = Object.fromEntries(PAGES.map((p) => [p.id, p]));
