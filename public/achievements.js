// Achievements: shared by the server (which awards them) and the client (which lists them).
// Each one checks a character's own record. Some grant a title that can be shown after your name.
// `tally` holds counters the server keeps for things not otherwise recorded.
import { DUNGEON_LIST } from "./dungeon-layout.js";
import { ZONES } from "./terrain.js";
import { NAMED, namedDefeated } from "./named.js";
import { FISH } from "./fishing.js";
import { BESTIARY, knownKinds } from "./bestiary.js";
import { SHRINE_NAMES } from "./shrines.js";
import { PAGES } from "./journal.js";
import { TRIAL_NAMES } from "./trials.js";
import { placesAt } from "./standing.js";

const DUNGEONS = DUNGEON_LIST.filter((d) => !d.raid).map((d) => d.id),
  RAIDS = DUNGEON_LIST.filter((d) => d.raid).map((d) => d.id),
  ZONE_NAMES = Object.values(ZONES).map((z) => z.name),
  quests = (p) => Object.values(p.quests ?? {}).filter((q) => q.status === "complete").length,
  t = (p, k) => p.tally?.[k] ?? 0,
  cleared = (p, id) => !!p.tally?.cleared?.[id];

export const CATEGORIES = ["Adventure", "Dungeons & Raids", "Exploration", "Professions", "Social"];

export const ACHIEVEMENTS = [
  // Adventure
  { id: "level-10", category: "Adventure", name: "Finding Your Feet", text: "Reach level 10.", points: 10, goal: 10, progress: (p) => p.level },
  { id: "level-20", category: "Adventure", name: "Seasoned", text: "Reach level 20.", points: 10, goal: 20, progress: (p) => p.level },
  { id: "level-30", category: "Adventure", name: "Hero of the Wilds", text: "Reach level 30.", points: 25, title: "the Hero", goal: 30, progress: (p) => p.level },
  { id: "level-35", category: "Adventure", name: "Shard-Tempered", text: "Reach level 35.", points: 25, title: "the Tempered", goal: 35, progress: (p) => p.level },
  { id: "kills-100", category: "Adventure", name: "Monster Hunter", text: "Defeat 100 creatures.", points: 10, goal: 100, progress: (p) => p.kills ?? 0 },
  { id: "kills-1000", category: "Adventure", name: "Relentless", text: "Defeat 1,000 creatures.", points: 25, title: "the Relentless", goal: 1000, progress: (p) => p.kills ?? 0 },
  { id: "quests-10", category: "Adventure", name: "Helping Hand", text: "Complete 10 quests.", points: 10, goal: 10, progress: quests },
  { id: "quests-30", category: "Adventure", name: "Hero for Hire", text: "Complete 30 quests.", points: 25, title: "the Dependable", goal: 30, progress: quests },
  { id: "talents", category: "Adventure", name: "Making Choices", text: "Choose a talent at levels 10, 20 and 30.", points: 10, goal: 3, progress: (p) => Object.keys(p.talents ?? {}).length },
  { id: "talents-35", category: "Adventure", name: "Every Root and Branch", text: "Choose a talent at all four tiers: levels 10, 20, 30 and 35.", points: 10, goal: 4, progress: (p) => Object.keys(p.talents ?? {}).length },
  { id: "cairn-friend", category: "Adventure", name: "Friend of the Cairn", text: "Complete Brightcairn’s four quests and stand one day of the Cairn’s Watch.", points: 10, goal: 5, progress: (p) => ["shard-wilds", "prism-shards", "glassback-hunt", "shardbound-raiders"].filter((id) => p.quests?.[id]?.status === "complete").length + Math.min(1, t(p, "cairnWatch")) },
  { id: "steady-hands", category: "Adventure", name: "Steady Hands", text: "Complete 10 daily or weekly quests.", points: 10, goal: 10, progress: (p) => t(p, "cairnWatch") + t(p, "dailies") + t(p, "weeklies") },
  { id: "tithes-paid", category: "Adventure", name: "Tithes Paid", text: "Complete the Crown’s Tithe, the Spire’s Due and the Colossus Bounty.", points: 10, goal: 3, progress: (p) => ["crown-tithe", "spire-due", "colossus-bounty"].filter((id) => t(p, `weekly:${id}`) > 0).length },
  { id: "named-3", category: "Adventure", name: "Name-Taker", text: "Bring down 3 different named creatures.", points: 10, goal: 3, progress: (p) => namedDefeated(p).length },
  { id: "named-all", category: "Adventure", name: "Struck from the List", text: `Bring down all ${NAMED.length} named creatures.`, points: 25, title: "the Name-Taker", goal: NAMED.length, progress: (p) => namedDefeated(p).length },
  { id: "bestiary-10", category: "Adventure", name: "Field Notes", text: "Become Familiar with 10 kinds of creature in the bestiary.", points: 10, goal: 10, progress: knownKinds },
  { id: "bestiary-all", category: "Adventure", name: "Nothing Left to Learn", text: `Become Familiar with all ${BESTIARY.length} kinds of creature in the bestiary.`, points: 25, title: "the Naturalist", goal: BESTIARY.length, progress: knownKinds },
  { id: "matched", category: "Adventure", name: "All of a Piece", text: "Wear all three pieces of a matched set.", points: 10, goal: 1, progress: (p) => t(p, "matched") },
  { id: "companion-1", category: "Adventure", name: "Small Company", text: "Win over a companion.", points: 10, goal: 1, progress: (p) => t(p, "companions") },
  { id: "companion-6", category: "Adventure", name: "A Following", text: "Win over 6 companions.", points: 25, title: "the Beast-Friend", goal: 6, progress: (p) => t(p, "companions") },
  { id: "bounties-15", category: "Adventure", name: "On the Board", text: "Collect 15 bounties.", points: 10, goal: 15, progress: (p) => t(p, "bounties") },
  { id: "warband-1", category: "Adventure", name: "Broken Banner", text: "Help break an Ashen war band.", points: 10, goal: 1, progress: (p) => t(p, "warbands") },
  { id: "warband-10", category: "Adventure", name: "No Quarter Given", text: "Help break 10 Ashen war bands.", points: 25, title: "the Banner-Breaker", goal: 10, progress: (p) => t(p, "warbands") },
  { id: "stray-1", category: "Adventure", name: "This Way Home", text: "Walk a stray home.", points: 10, goal: 1, progress: (p) => t(p, "strays") },
  { id: "strays-all", category: "Adventure", name: "Nobody Left Out", text: `Walk a stray home in all ${ZONE_NAMES.length} zones.`, points: 25, title: "the Shepherd", goal: ZONE_NAMES.length, progress: (p) => t(p, "strayZones") },
  { id: "night-100", category: "Adventure", name: "Night Work", text: "Defeat 100 creatures out in the open after dark.", points: 10, title: "the Nightwalker", goal: 100, progress: (p) => t(p, "nightKills") },
  { id: "swift", category: "Adventure", name: "Wind at Your Back", text: "Learn swift riding.", points: 10, goal: 1, progress: (p) => (p.swift || p.rideSpeed >= 2 ? 1 : 0) },
  { id: "gold-1000", category: "Adventure", name: "Well-Off", text: "Hold 1,000 gold at once.", points: 10, goal: 1000, progress: (p) => p.coins ?? 0 },
  { id: "trial-1", category: "Adventure", name: "Stood Your Ground", text: "Satisfy a trial stone.", points: 10, goal: 1, progress: (p) => t(p, "trials") },
  { id: "trial-all", category: "Adventure", name: "Every Stone Turned", text: `Satisfy all ${Object.keys(TRIAL_NAMES).length} trial stones.`, points: 25, title: "the Tried", goal: Object.keys(TRIAL_NAMES).length, progress: (p) => t(p, "trialZones") },
  { id: "thick-25", category: "Adventure", name: "Couldn’t See a Thing", text: "Defeat 25 creatures in fog, snow, ash or sand.", points: 10, goal: 25, progress: (p) => t(p, "thickKills") },
  { id: "fireside", category: "Adventure", name: "Better by the Fire", text: "Eat a cooked meal beside a campfire.", points: 10, goal: 1, progress: (p) => t(p, "firesideMeals") },
  { id: "standing-1", category: "Adventure", name: "They Know Your Name", text: "Become Known in any town.", points: 10, goal: 1, progress: (p) => placesAt(p, 1) },
  { id: "standing-5", category: "Adventure", name: "A Chair by Every Fire", text: "Become Honoured in 5 towns.", points: 25, title: "the Well-Met", goal: 5, progress: (p) => placesAt(p, 3) },
  { id: "parcels-5", category: "Adventure", name: "Signed For", text: "Deliver 5 parcels.", points: 10, goal: 5, progress: (p) => t(p, "parcels") },
  { id: "parcels-40", category: "Adventure", name: "Whatever the Weather", text: "Deliver 40 parcels.", points: 25, title: "the Carrier", goal: 40, progress: (p) => t(p, "parcels") },
  { id: "raise-1", category: "Adventure", name: "On Your Feet", text: "Help up somebody who has fallen.", points: 10, goal: 1, progress: (p) => t(p, "raised") },
  { id: "raise-25", category: "Adventure", name: "Nobody Left Behind", text: "Help up the fallen 25 times.", points: 25, title: "the Steadfast", goal: 25, progress: (p) => t(p, "raised") },
  { id: "grizzled-1", category: "Adventure", name: "Wiser Than It Looked", text: "Bring down a grizzled creature.", points: 10, goal: 1, progress: (p) => t(p, "grizzled") },
  { id: "grizzled-25", category: "Adventure", name: "Taught It Everything It Knows", text: "Bring down 25 grizzled creatures.", points: 25, title: "the Weathered", goal: 25, progress: (p) => t(p, "grizzled") },
  { id: "devoted", category: "Adventure", name: "Wherever You Go", text: "Walk with a companion until it’s Devoted to you.", points: 25, title: "the Inseparable", goal: 1, progress: (p) => t(p, "devoted") },
  { id: "untouched-1", category: "Adventure", name: "Not Where You Left Me", text: "Bring down a named creature without once being caught by its telling blow.", points: 10, goal: 1, progress: (p) => t(p, "untouched") },
  { id: "untouched-10", category: "Adventure", name: "Light on Your Feet", text: "Do that 10 times.", points: 25, title: "the Nimble", goal: 10, progress: (p) => t(p, "untouched") },
  { id: "course-1", category: "Adventure", name: "Once Round", text: "Finish a running course.", points: 10, goal: 1, progress: (p) => t(p, "courses") },
  { id: "course-gold", category: "Adventure", name: "Ahead of the Wind", text: "Earn gold on 5 running courses.", points: 25, title: "the Fleet", goal: 5, progress: (p) => t(p, "courseGolds") },
  { id: "course-all", category: "Adventure", name: "All the Way Round", text: "Finish the running course in every zone.", points: 25, title: "the Footloose", goal: 11, progress: (p) => t(p, "courseZones") },
  // Dungeons & Raids
  { id: "first-dungeon", category: "Dungeons & Raids", name: "Into the Dark", text: "Defeat the final boss of any dungeon.", points: 10, goal: 1, progress: (p) => DUNGEONS.filter((id) => cleared(p, id)).length },
  { id: "all-dungeons", category: "Dungeons & Raids", name: "Delver", text: `Defeat the final boss of all ${DUNGEONS.length} dungeons.`, points: 25, title: "the Delver", goal: DUNGEONS.length, progress: (p) => DUNGEONS.filter((id) => cleared(p, id)).length },
  { id: "raid", category: "Dungeons & Raids", name: "Spirebreaker", text: "Defeat the final boss of a raid.", points: 25, title: "Spirebreaker", goal: 1, progress: (p) => RAIDS.filter((id) => cleared(p, id)).length },
  { id: "all-raids", category: "Dungeons & Raids", name: "Unbroken", text: `Defeat the final boss of all ${RAIDS.length} raids.`, points: 25, title: "the Unbroken", goal: RAIDS.length, progress: (p) => RAIDS.filter((id) => cleared(p, id)).length },
  { id: "world-boss", category: "Dungeons & Raids", name: "Colossus-Slayer", text: "Help bring down Gharrowmaw, the Wandering Colossus.", points: 25, title: "Colossus-Slayer", goal: 1, progress: (p) => t(p, "worldBoss") },
  { id: "deep-1", category: "Dungeons & Raids", name: "Deeper Still", text: "Finish a dungeon on the deep descent.", points: 10, goal: 1, progress: (p) => t(p, "deep") },
  { id: "deep-all", category: "Dungeons & Raids", name: "No Floor Below", text: `Finish all ${DUNGEONS.length} dungeons on the deep descent.`, points: 25, title: "the Fathomless", goal: DUNGEONS.length, progress: (p) => t(p, "deep") },
  { id: "omen-4", category: "Dungeons & Raids", name: "Read the Signs", text: "Face the deep descent’s omen in 4 different weeks.", points: 25, title: "the Forewarned", goal: 4, progress: (p) => t(p, "omens") },
  { id: "best-time", category: "Dungeons & Raids", name: "Quicker This Time", text: "Beat your own best time in a dungeon.", points: 10, goal: 1, progress: (p) => t(p, "bestTimes") },
  { id: "strongbox-1", category: "Dungeons & Raids", name: "What Have We Here", text: "Open a dungeon’s hidden strongbox.", points: 10, goal: 1, progress: (p) => t(p, "strongboxKinds") },
  { id: "strongbox-all", category: "Dungeons & Raids", name: "No Lock Too Deep", text: `Open the strongbox in all ${DUNGEONS.length} dungeons.`, points: 25, title: "the Lockwise", goal: DUNGEONS.length, progress: (p) => t(p, "strongboxKinds") },
  // Exploration
  { id: "explore-5", category: "Exploration", name: "Wanderer", text: "Discover 5 zones.", points: 10, goal: 5, progress: (p) => ZONE_NAMES.filter((n) => p.explored?.includes(n)).length },
  { id: "explore-all", category: "Exploration", name: "Wayfarer", text: `Discover all ${ZONE_NAMES.length} zones.`, points: 25, title: "the Wayfarer", goal: ZONE_NAMES.length, progress: (p) => ZONE_NAMES.filter((n) => p.explored?.includes(n)).length },
  { id: "places-25", category: "Exploration", name: "Mapmaker", text: "Discover 25 places: zones, towns and lakes.", points: 10, goal: 25, progress: (p) => p.explored?.length ?? 0 },
  { id: "treasure-1", category: "Exploration", name: "Under the ✕", text: "Dig up a buried treasure.", points: 10, goal: 1, progress: (p) => t(p, "treasures") },
  { id: "treasure-10", category: "Exploration", name: "Spade and Lantern", text: "Dig up 10 buried treasures.", points: 25, title: "the Treasure-Hunter", goal: 10, progress: (p) => t(p, "treasures") },
  { id: "shrines-all", category: "Exploration", name: "Every Flame", text: `Find all ${Object.keys(SHRINE_NAMES).length} wayside shrines.`, points: 25, title: "the Pilgrim", goal: Object.keys(SHRINE_NAMES).length, progress: (p) => t(p, "shrines") },
  { id: "pages-6", category: "Exploration", name: "Loose Leaves", text: "Find 6 pages of the surveyor’s journal.", points: 10, goal: 6, progress: (p) => t(p, "pages") },
  { id: "pages-all", category: "Exploration", name: "The Last Page", text: `Find all ${PAGES.length} pages of the surveyor’s journal.`, points: 25, title: "the Surveyor", goal: PAGES.length, progress: (p) => t(p, "pages") },
  { id: "ledger-1", category: "Exploration", name: "Local Knowledge", text: "Do all there is to do in a zone.", points: 10, goal: 1, progress: (p) => t(p, "ledger") },
  { id: "ledger-all", category: "Exploration", name: "The Whole of the Land", text: `Do all there is to do in all ${ZONE_NAMES.length} zones.`, points: 25, title: "the Worldly", goal: ZONE_NAMES.length, progress: (p) => t(p, "ledger") },
  { id: "round", category: "Exploration", name: "The Long Way Home", text: "Finish Linnet Wren’s round, from Wayfarer’s Camp to Lanternwatch and back.", points: 25, title: "the Wayfinder", goal: 7, progress: (p) => ["copy", "posts", "soundings", "lantern", "toll", "threads", "home"].filter((id) => p.quests?.[`round-${id}`]?.status === "complete").length },
  { id: "wisps-5", category: "Exploration", name: "Follow the Light", text: "Follow 5 wisps to wherever they’re going.", points: 10, title: "the Lamplit", goal: 5, progress: (p) => t(p, "wisps") },
  { id: "glass", category: "Exploration", name: "What the Glass Remembers", text: "Finish the glazier’s story, from Lanternwatch to Brightcairn and back.", points: 25, title: "the Listener", goal: 6, progress: (p) => ["hum", "lens", "sand", "seers", "mother", "home"].filter((id) => p.quests?.[`glass-${id}`]?.status === "complete").length },
  { id: "bell", category: "Exploration", name: "Lost, and Still Ringing", text: "Finish the story of the drowned bell, from Reedwatch to Cragmoor Hold and home.", points: 25, title: "the Bell-Ringer", goal: 6, progress: (p) => ["rope", "chapel", "splinters", "door", "bronze", "home"].filter((id) => p.quests?.[`bell-${id}`]?.status === "complete").length },
  { id: "place", category: "Exploration", name: "A Place Laid", text: "Find out what became of Joren Osk, from Cinderhold to Sunmere and home.", points: 25, title: "the Welcome", goal: 6, progress: (p) => ["tokens", "forge", "rings", "song", "beads", "home"].filter((id) => p.quests?.[`place-${id}`]?.status === "complete").length },
  { id: "tune", category: "Exploration", name: "The Last Eight Bars", text: "Find out how the fiddler’s tune ends, from Harrowford to Reedwatch and home.", points: 25, title: "the Well-Tuned", goal: 6, progress: (p) => ["pegs", "bow", "book", "reeds", "scraps", "home"].filter((id) => p.quests?.[`tune-${id}`]?.status === "complete").length },
  { id: "letters", category: "Exploration", name: "Whoever Keeps the Lamp", text: "See the last letter home, from Wayfarer’s Camp all round the Stillwood and back.", points: 25, title: "the Lamplighter", goal: 6, progress: (p) => ["satchel", "stone", "seals", "wall", "way", "home"].filter((id) => p.quests?.[`letters-${id}`]?.status === "complete").length },
  // Professions
  { id: "gather-100", category: "Professions", name: "Green Thumb", text: "Gather 100 herbs or ore.", points: 10, goal: 100, progress: (p) => t(p, "gathered") },
  { id: "craft-25", category: "Professions", name: "Handy", text: "Brew or forge 25 times.", points: 10, goal: 25, progress: (p) => t(p, "crafted") },
  { id: "alchemy-100", category: "Professions", name: "Master Alchemist", text: "Reach Alchemy 100.", points: 25, title: "the Alchemist", goal: 100, progress: (p) => p.professions?.alchemy ?? 0 },
  { id: "smithing-100", category: "Professions", name: "Master Smith", text: "Reach Blacksmithing 100.", points: 25, title: "the Smith", goal: 100, progress: (p) => p.professions?.blacksmithing ?? 0 },
  { id: "cook-25", category: "Professions", name: "Camp Cook", text: "Cook 25 meals.", points: 10, goal: 25, progress: (p) => t(p, "cooked") },
  { id: "fish-all", category: "Professions", name: "One of Each", text: `Catch all ${FISH.length} kinds of fish.`, points: 10, goal: FISH.length, progress: (p) => FISH.filter((f) => t(p, `fish:${f}`) > 0).length },
  { id: "fishing-100", category: "Professions", name: "Master Angler", text: "Reach Fishing 100.", points: 25, title: "the Angler", goal: 100, progress: (p) => p.professions?.fishing ?? 0 },
  { id: "cooking-100", category: "Professions", name: "Master Cook", text: "Reach Cooking 100.", points: 25, title: "the Cook", goal: 100, progress: (p) => p.professions?.cooking ?? 0 },
  { id: "temper-3", category: "Professions", name: "Fine Edge", text: "Temper a piece of gear to +3.", points: 10, goal: 1, progress: (p) => t(p, "temperedFull") },
  { id: "gem-1", category: "Professions", name: "Well Set", text: "Set a gem in a piece of gear.", points: 10, goal: 1, progress: (p) => t(p, "gemsSet") },
  { id: "big-fish", category: "Professions", name: "This Big", text: "Land a fish at least three quarters as heavy as its kind ever grows.", points: 10, goal: 1, progress: (p) => t(p, "bigFish") },
  { id: "garden-50", category: "Professions", name: "Good Ground", text: "Pick 50 herbs from your beds in the camp garden.", points: 10, title: "the Gardener", goal: 50, progress: (p) => t(p, "gardened") },
  { id: "rain-fish", category: "Professions", name: "Already Wet", text: "Catch 10 fish in the rain.", points: 10, goal: 10, progress: (p) => t(p, "rainFish") },
  { id: "orders-5", category: "Professions", name: "Made to Order", text: "Fill 5 orders from the order book.", points: 10, goal: 5, progress: (p) => t(p, "orders") },
  { id: "orders-50", category: "Professions", name: "By Appointment", text: "Fill 50 orders from the order book.", points: 25, title: "the Maker", goal: 50, progress: (p) => t(p, "orders") },
  { id: "weigh-place", category: "Professions", name: "On the Scales", text: "Come in the first three of a week’s weigh-in.", points: 10, goal: 1, progress: (p) => t(p, "weighPlaced") },
  { id: "weigh-win", category: "Professions", name: "Pride of the Water", text: "Win 3 weigh-ins.", points: 25, title: "the Weighmaster", goal: 3, progress: (p) => t(p, "weighWon") },
  { id: "rich-1", category: "Professions", name: "More Where That Came From", text: "Work a rich seam, or pick a full bloom.", points: 10, goal: 1, progress: (p) => t(p, "rich") },
  { id: "rich-25", category: "Professions", name: "An Eye for It", text: "Find 25 rich seams and full blooms.", points: 25, title: "the Bountiful", goal: 25, progress: (p) => t(p, "rich") },
  // Social
  { id: "pace-50", category: "Social", name: "At Their Pace", text: "Bring down 50 creatures while keeping pace with a friend.", points: 10, goal: 50, progress: (p) => t(p, "paced") },
  { id: "pace-dungeon", category: "Social", name: "I’ll Be Right Behind You", text: "Finish 5 dungeons while keeping pace with a friend.", points: 25, title: "the Patient", goal: 5, progress: (p) => t(p, "pacedDungeons") },
  { id: "show-1", category: "Social", name: "Would You Look at That", text: "Show somebody what you’ve found.", points: 10, goal: 1, progress: (p) => t(p, "shown") },
  { id: "market-buy", category: "Social", name: "Just What I Was After", text: "Buy something from the market.", points: 10, goal: 1, progress: (p) => t(p, "marketBought") },
  { id: "market-sell", category: "Social", name: "Name Your Price", text: "Sell 20 things on the market.", points: 25, title: "the Merchant", goal: 20, progress: (p) => t(p, "marketSold") },
  { id: "call-5", category: "Social", name: "Come and Find Me", text: "Call friends to a dungeon’s door 5 times.", points: 10, goal: 5, progress: (p) => t(p, "called") },
  { id: "mend-5000", category: "Social", name: "Somebody Else’s Bruises", text: "Restore 5,000 health to other people.", points: 25, title: "the Mender", goal: 5000, progress: (p) => t(p, "mended") },
  { id: "guild-vault", category: "Social", name: "Into the Common Pot", text: "Put something in your guild’s vault.", points: 10, goal: 1, progress: (p) => t(p, "guildStored") },
  { id: "group", category: "Social", name: "Better Together", text: "Join a group.", points: 10, goal: 1, progress: (p) => t(p, "grouped") },
  { id: "pot", category: "Social", name: "Enough for Everyone", text: "Share a meal with your group beside a campfire.", points: 10, goal: 1, progress: (p) => t(p, "potsShared") },
  { id: "guild", category: "Social", name: "Sworn In", text: "Join a guild.", points: 10, goal: 1, progress: (p) => (p.guildId || p.guild ? 1 : 0) },
  { id: "guild-work", category: "Social", name: "Many Hands", text: "Earn a share of your guild’s weekly work.", points: 10, goal: 1, progress: (p) => t(p, "guildWork") },
  { id: "trade", category: "Social", name: "Fair Exchange", text: "Complete a trade with another player.", points: 10, goal: 1, progress: (p) => t(p, "trades") },
  { id: "mail", category: "Social", name: "Pen Pal", text: "Send a letter.", points: 10, goal: 1, progress: (p) => t(p, "mailSent") },
];
export const ACHIEVEMENT = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));
export const TITLES = Object.fromEntries(ACHIEVEMENTS.filter((a) => a.title).map((a) => [a.id, a.title]));
// "Name the Hero", but "Spirebreaker Name" reads oddly, so titles without "the" follow a comma.
export const titled = (name, title) => (!title ? name : title.startsWith("the ") ? `${name} ${title}` : `${name}, ${title}`);
