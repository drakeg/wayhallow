# Wayhallow

<!-- madmallard-badges:start -->
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white) ![Docker Compose](https://img.shields.io/badge/Docker%20Compose-2496ED?logo=docker&logoColor=white) ![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=white) ![Node.js 22](https://img.shields.io/badge/Node.js-22-5FA04E?logo=nodedotjs&logoColor=white) ![Three.js](https://img.shields.io/badge/Three.js-000000?logo=threedotjs&logoColor=white) ![Electron](https://img.shields.io/badge/Electron-47848F?logo=electron&logoColor=white) ![Platforms](https://img.shields.io/badge/platforms-macOS%20%7C%20Windows%20%7C%20Linux-informational)

[![ci](https://github.com/drakeg/wayhallow/actions/workflows/ci.yml/badge.svg)](https://github.com/drakeg/wayhallow/actions/workflows/ci.yml) [![codeql](https://github.com/drakeg/wayhallow/actions/workflows/codeql.yml/badge.svg)](https://github.com/drakeg/wayhallow/actions/workflows/codeql.yml) [![release](https://github.com/drakeg/wayhallow/actions/workflows/release.yml/badge.svg)](https://github.com/drakeg/wayhallow/actions/workflows/release.yml) [![License](https://img.shields.io/github/license/drakeg/wayhallow)](https://github.com/drakeg/wayhallow/blob/HEAD/LICENSE) [![Release](https://img.shields.io/github/v/release/drakeg/wayhallow)](https://github.com/drakeg/wayhallow/releases/latest) [![Issues](https://img.shields.io/github/issues/drakeg/wayhallow)](https://github.com/drakeg/wayhallow/issues) [![Release date](https://img.shields.io/github/release-date/drakeg/wayhallow)](https://github.com/drakeg/wayhallow/releases/latest) [![Downloads](https://img.shields.io/github/downloads/drakeg/wayhallow/total)](https://github.com/drakeg/wayhallow/releases) [![Pull requests](https://img.shields.io/github/issues-pr/drakeg/wayhallow)](https://github.com/drakeg/wayhallow/pulls) [![Last commit](https://img.shields.io/github/last-commit/drakeg/wayhallow)](https://github.com/drakeg/wayhallow/commits/main) [![Commit activity](https://img.shields.io/github/commit-activity/m/drakeg/wayhallow)](https://github.com/drakeg/wayhallow/pulse)
<!-- madmallard-badges:end -->

An original online fantasy RPG for you and your friends. Four classes, eleven zones and quests up to level 35, eleven dungeons, two ten-player raids, a roaming world boss, six professions, guilds, mail, trading and achievements. Host it on your own computer or play on a friend's server. Open source under the MIT License.

*Formerly called Hearthwild (renamed in v0.27.0).*

**[Watch the trailer](docs/press/wayhallow-trailer.mp4)** · [Screenshots and press kit](docs/press/README.md)

## Quick start

| I want to… | Do this |
|---|---|
| **Play** | Download the installer for your system from the [latest release](https://github.com/drakeg/wayhallow/releases/latest): macOS (Apple Silicon or Intel), Windows or Linux. The app runs its own server, so friends can join you. |
| **Try the free edition** | Download a `Wayhallow-Free-…` file from the same release: the Stillwood and the Amber Downs, the Hollow Crypt and the Barrow of Harrow Hill, up to level 10, where your first talent and mount arrive. It installs alongside the full game with its own save. |
| **Host for my home network** | `docker compose up -d --build`, then open `http://<this computer's address>:4180` from any device on the network. Add `WAYHALLOW_DEMO=1` to run the free edition instead. |
| **Run from source** | Node.js 22 or later: `npm start`, then open http://127.0.0.1:4180. No `npm install` or build step is needed. |
| **Contribute** | Read [CONTRIBUTING](CONTRIBUTING.md) and [AGENTS](AGENTS.md); see [SPRINTS](SPRINTS.md) and the [BACKLOG](BACKLOG.md) for what's next. |

The installers aren't signed by a registered developer yet. On macOS, right-click the installer and choose **Open**. On Windows, choose **More info → Run anyway** if SmartScreen appears. You need a keyboard, a mouse and a browser or computer with WebGL 2.

## The game

- **Accounts and characters:** make an account with a username and password, then up to twelve characters, each a **Warrior**, **Rogue**, **Warlock** or **Druid** of the **Dawnward** or the **Mossbound**. Each class has its own abilities, a spellbook (**P**), talents at levels 10, 20, 30 and 35, Rank II abilities from level 22, and a new ability at level 32.
- **The world:** about 4 km across. The Stillwood (levels 1–6) is in the middle, with four zones around it, the Outer Ring (levels 20–30) beyond, and the Shardfields (levels 31–35) against the south wall. Every zone has a town with a provisioner, a quest giver and a graveyard. Get around on foot, by **riding** (from level 10, and faster from level 25), on **caravans** between towns, or with your **waystone** (**H**).

  | Zone | Levels | Town |
  |---|---|---|
  | The Stillwood | 1–6 | Wayfarer’s Camp |
  | The Amber Downs | 6–10 | Harrowford |
  | Saltreed Marsh | 9–13 | Reedwatch |
  | Frostmere Vale | 12–16 | Hollowfrost Lodge |
  | Greyspire Crags | 15–20 | Cragmoor Hold |
  | The Emberwaste | 20–23 | Cinderhold |
  | Gloamwood | 22–25 | Duskhollow |
  | The Sunscar Dunes | 24–27 | Sunmere |
  | Starfall Reach | 27–30 | Starfall Rest |
  | The Wraithmoor | 28–30 | Lanternwatch |
  | The Shardfields | 31–35 | Brightcairn |

- **Dungeons:** each group gets its own copy. Talk to the watcher at the door for its quest, then press **F** at the door. Bosses have attacks to dodge, casts to interrupt, and Epic loot. Or press **O** for the **Dungeon Finder**, which builds a group (tank, healer and three damage) and takes you straight in.

  | Dungeon | Zone | Levels |
  |---|---|---|
  | The Hollow Crypt | The Stillwood | 4–6 |
  | The Barrow of Harrow Hill | The Amber Downs | 9–11 |
  | The Drowned Chapel | Saltreed Marsh | 12–14 |
  | Glassmere Depths | Frostmere Vale | 15–17 |
  | The Hollow Peak | Greyspire Crags | 19–21 |
  | The Cinderforge | The Emberwaste | 22–24 |
  | Thornheart Hollow | Gloamwood | 24–26 |
  | Tomb of the Sun-King | The Sunscar Dunes | 26–28 |
  | The Shattered Observatory | Starfall Reach | 29–31 |
  | The Gravelight Catacombs | The Wraithmoor | 31–33 |
  | The Heartglass Delve | The Shardfields | 33–35 |

- **Raids** (level 33+, tuned for level 35, up to ten players, three bosses each): **The Sundered Spire** in Starfall Reach and **The Molten Crown** in the Emberwaste. Type `/raid` to turn your group into a raid, or queue in the Dungeon Finder.
- **World boss:** **Gharrowmaw, the Wandering Colossus**, roams the Outer Ring. It is tuned for a level-35 group. Everyone online hears when it wakes, and everyone who helps bring it down earns an Epic.
- **Professions:** at Wayfarer’s Camp, Herbalist Mira teaches **Herbalism** and **Alchemy**, Smith Bran Hollis teaches **Mining** and **Blacksmithing**, and Angler Josse Tarrow teaches **Fishing** and **Cooking**. Every zone has its own herb, and most have an ore (the Shardfields’ Rosecore makes the best forged gear, at Blacksmithing 95); turn on **Herbs & ore** on the map (**M**) to find them. Fish beside any pond, lake or mere (**F**). Brew potions, forge Rare gear and cook meals in Professions (**K**); a meal leaves you well fed, with extra health and damage for half an hour, and a philtre from Alchemy adds to that. Blacksmiths can also **temper** gear up to +3 from their bags, or **salvage** it for ore.
- **Together:**
  - **groups** of five (`/invite Name`, `/p` for party chat, `/ready` for a ready check, `/share` to offer a quest you’re on, `/ping` to mark a spot on everyone’s map, `/assist` to target what someone’s fighting, `/follow` to walk after them, `/call Name` to bring someone to the dungeon door you’re standing at). Druids can heal anyone in the group, and anybody can help up someone who has fallen;
  - **guilds** (charter from Registrar Corwin Hale; **J** for the roster and the week’s shared work, `/g` for guild chat, and a shared vault at any merchant);
  - **mail** at any provisioner's mailbox;
  - **face-to-face trading** (right-click a player, or `/trade Name`);
  - **chat** that only your own faction can read;
  - `/who` lists your faction's adventurers online, and `/roll` (or `/roll 6`) rolls dice for your group;
  - `/r` replies to your last whisper, `/ignore` hides someone, `/afk` and `/dnd` mark you away or busy, and `/played` shows your time played. `/friend` keeps a friends list, `/me` sends an emote, `/inspect` shows someone's level and gear, and `/reset` says when dailies and weeklies come back. `/stuck` gets you free if you can’t move, and `/help` lists every command.
- **Sound:** music written by the game as you play, with its own mood in every zone and a drumbeat that rises in combat, plus ambient sound and effects. Set the volumes in the game menu (**Esc**).
- **At the level cap:** experience you can no longer use turns into gold, and there are five **daily quests** (the Cairn’s Watch and Cut Back the Glass in Brightcairn, Keep the Lamps Lit and Douse the Dark in Lanternwatch, Hold the Reach at Starfall Rest; seven more in towns from Harrowford to Sunmere open from level 7, and three at Wayfarer’s Camp from levels 3, 4 and 7) and four **weekly quests** that reset each Monday (Three Names at camp, from level 8; the Crown’s Tithe and the Spire’s Due for the raids, and the Colossus Bounty for Gharrowmaw).
- **The vault:** every merchant opens the same storage, with forty slots plus up to 500 of each herb, ore and fish.
- **Treasure maps:** found on creatures and in fishing lines. Read one, follow the ✕ on your map and press **F** to dig.
- **Companions:** eleven small creatures to find, one for each zone. Call one with `/pet` or from your character sheet (**C**). The longer you walk out together, the more it brings you.
- **Wayside shrines:** one hidden in every zone, each with a daily blessing for experience and gold. `/shrines` points the way.
- **The peddler:** Tibb Fennimore at Wayfarer’s Camp sells something different every day.
- **Matched sets and outfits:** gear that belongs together gives a bonus, and you can save outfits to change in one go.
- **The bestiary (Y):** the more of a creature you beat out in the open, the harder you hit it there.
- **The surveyor’s journal:** twenty-two lost pages, two in every zone, telling one story. `/journal` points the way.
- **Bounties:** three a day from Orla Finch at Wayfarer’s Camp, matched to your level.
- **Ashen war bands:** raiders who plant a banner in a zone until somebody breaks it.
- **The deep descent:** at level 35, take any dungeon again at full strength for a tempered Epic (`/deep`). Each week brings a different omen.
- **Strays:** somebody lost in every zone each day, to walk home on foot. `/strays` points the way.
- **Gems:** knocked loose while mining, and set in your gear for damage, health or armor.
- **After dark:** creatures out in the open are worth 25% more at night, and notice you sooner.
- **Records:** the heaviest fish (`/records`) and your best dungeon times (`/times`).
- **Trial stones:** one in every zone, with three waves of creatures to beat each day. `/trials` points the way.
- **Weather:** rain, snow, fog, sandstorms and more, each with a small effect. `/weather` says what’s next.
- **Campfires:** `/campfire` lights one to rest and eat by, for you and anyone passing. A cooked meal there feeds your group too.
- **The camp garden:** plant herbs with Posy Underhill and pick them six hours later.
- **Linnet Wren’s round:** seven quests across the land, from Wayfarer’s Camp and back.
- **The fight meter:** `/fight` shows who did what in your last fight.
- **Standing:** every town remembers what you’ve done for it, and takes up to 20% off. `/standing` says how each one sees you.
- **Parcels:** caravan masters have three a day to carry to other towns, for full pay if you take them yourself.
- **Strongboxes:** one hidden in every dungeon, somewhere different each day.
- **Wisps:** pale lights that turn up after dark and want following.
- **Practice posts:** straw figures at Wayfarer’s Camp to try your abilities on.
- **What the Glass Remembers:** six quests for levels 29 to 35, starting in Lanternwatch.
- **The Drowned Bell:** six quests for levels 11 to 20, starting in Reedwatch.
- **A Place Laid:** six quests for levels 20 to 27, starting in Cinderhold.
- **Grizzled creatures:** something you’ve beaten may come back tougher, and worth a good deal more.
- **The weigh-in:** a fishing contest every week, judged by how big each fish is for its kind. `/weighin` shows who’s ahead.
- **`/today`:** what’s left to do today and this week, all in one place.
- **The order book:** one thing a day to make for the quartermaster at Wayfarer’s Camp, from each craft you know.
- **Lanterns:** a light to carry after dark and underground.
- **The zone ledger (Y):** what’s left to do in every zone, with gold for finishing one.
- **The stirring lands:** two zones a day give 50% more experience and gold for kills. `/stirring` says which.
- **Named creatures:** every zone has one, with its own lair and an Epic trophy. `/named` lists them and marks the ones you have brought down.
- **Rested experience:** time in town or logged out builds up rest, and kills give double experience while it lasts.
- **The market:** put gear, supplies, herbs, ore or fish up for sale at any merchant, at your own price. The gold comes by mail.
- **Rich seams and full blooms:** now and then a vein or a herb comes back bigger and shining, and gives four times as much.
- **Telling blows:** named creatures come down where you were standing. Step out of the ring, or stun them first.
- **The Last Eight Bars:** six quests for levels 6 to 10, starting in Harrowford.
- **`/spoils`:** every Epic a boss or a named creature could give you, and which you already have.
- **Photographs:** `/photo` hides everything but the world. **Enter** keeps the picture.
- **Keeping pace:** `/pace Name` brings you down to a lower-level friend’s strength, and pays you experience as if you were that level.
- **Running courses:** seven flags in every zone, on foot or from the saddle, for bronze, silver or gold. `/courses` points the way.
- **Two sets of talents:** change between them in any town, at camp or beside a campfire.
- **Map notes:** your own words on your own map, from the map or with `/note`.
- **`/show`:** hold up something you’ve found for your group, or whoever’s near.
- **`/bosses`:** what every boss does, and what to do about it.
- **Whoever Keeps the Lamp:** six quests for levels 1 to 5, starting at Wayfarer’s Camp.
- **Text size:** three sizes, in the game menu (**Esc**).
- **Achievements (Y):** 107 goals across the whole game. Forty-nine of them unlock a **title** for your nameplate.

## Controls

These are the usual keys. Change most of them under **Keys** in the game menu (**Esc**).

| Key | Action |
|---|---|
| **W A S D** / arrows | Move and turn (Q/E strafe; hold the right mouse button to steer with the camera) |
| **Mouse** | Left-click to target, right-click to attack, talk, gather or loot; drag to look; wheel to zoom |
| **1–0, −, =, G** | Action bar (**5** toggles auto-attack; **G** is the level-32 ability) |
| **Tab** | Target the nearest enemy |
| **F** | Talk, gather, loot everything close by, help up the fallen, enter a dungeon, dig up treasure, touch a shrine or trial stone, start a running course, open a strongbox, pick up a page, lead a stray home, or fish beside water |
| **Space** | Jump |
| **R** / Num Lock | Autorun |
| **U** | Mount or dismount |
| **N** | Light or put out your lantern |
| **F1**–**F5** | Druids: choose whom you heal, yourself (**F1**) or someone in your group |
| **H** | Waystone home |
| **V** | Camera: orbit, follow, first person |
| **B / I** | Bags |
| **C** | Character |
| **P** | Spellbook and talents |
| **K** | Professions |
| **M** | Map |
| **L** | Quests |
| **J** | Guild |
| **O** | Dungeon Finder |
| **Y** | Achievements |
| **Enter** | Chat |
| **Esc** | Close windows, then the game menu |

## Hosting

### The desktop app

The app runs its own server. Open **Server → Server Manager…** (⇧⌘M on a Mac, Ctrl+Shift+M elsewhere) to:
- start, stop and restart it, and see who's online;
- share it with your network on a port you choose;
- send announcements, kick or ban players, and reset passwords;
- back up the world.

Friends sign in over HTTPS when you share, so you choose a certificate and key there. Settings live in `server-config.json` in the app's data folder.

### Docker or source

| Setting | Meaning | Default |
|---|---|---|
| `HOST` | Address to listen on: `0.0.0.0` for your whole network | `127.0.0.1` (Docker: `0.0.0.0`) |
| `PORT` | Port | `4180` |
| `DATA_DIR` | Where the world is saved | `data/` (Docker: the `hearthwild-data` volume) |
| `TLS_CERT`, `TLS_KEY` | Certificate and key files; needed for signing in from other devices | none |
| `WAYHALLOW_DEMO` (or the older `HEARTHWILD_DEMO`) | `1` runs the free edition (two zones, up to level 10) | `0` |
| `WAYHALLOW_CHARTER_SIGNATURES` (or `HEARTHWILD_…`) | Signatures a new guild charter needs | `2` |

Plain HTTP works for play on the same computer. From other devices, accounts need HTTPS: set `TLS_CERT` and `TLS_KEY`, and friends open `https://<your address>:4180`. Run only one server per save folder.

### Saves and recovery

**Coming from Hearthwild?** The first time Wayhallow starts, the desktop app copies your Hearthwild world, Server Manager settings and sign-ins into its own folder, and leaves the old folder as a backup with a note in it. The Docker setup keeps using the same `hearthwild-data` volume, and the older `HEARTHWILD_*` settings still work. On a Mac, the new app installs as *Wayhallow* beside the old *Hearthwild* app, which you can delete once Wayhallow is running.

The world is saved to `world.json` in the data folder every few seconds and on shutdown, written to a temporary file and then renamed. Back it up with the server stopped, or use **Back up now** in the Server Manager.

If someone forgets their password, the host can reset it in the Server Manager. Without the app, stop the server and run `node server/reset-password.js USERNAME SAVE_FOLDER`; it keeps a backup and signs out old sessions.

## Development

- Plain Node 22 on the server and browser JavaScript with [three.js](https://threejs.org/) (vendored) on the client; Electron for the desktop app. No runtime npm dependencies.
- `npm test` runs every test (Node's built-in test runner) and `npm run check` checks syntax. CI runs both on every pull request, along with a Docker build and CodeQL.
- Work is planned in one-week sprints: see [SPRINTS](SPRINTS.md), [BACKLOG](BACKLOG.md) and [`docs/agile/`](docs/agile/README.md). [SPEC.md](SPEC.md) and [ROADMAP.md](ROADMAP.md) describe the design.
- Releases are automatic when the version in `package.json` changes on `main` (see [RELEASES](RELEASES.md)), and every change is listed in [CHANGELOG.md](CHANGELOG.md).

## License

Copyright © 2026 Greg Drake / Mad Mallard.

Wayhallow's original code is released under the **MIT License**: see [`LICENSE`](LICENSE). You may use, copy, change and distribute it, including commercially, as long as the copyright notice and license text are kept. It comes with no warranty.

Releases up to and including 0.25.1 were published under the GNU AGPL v3 or later, and those copies keep that license.

Using a world run by the project? See the [privacy policy](PRIVACY.md) and [terms of use](TERMS.md).

Third-party assets keep their own licenses, listed in [`public/models/CREDITS.md`](public/models/CREDITS.md) (CC0 and CC-BY). The bundled three.js library is also MIT-licensed.
