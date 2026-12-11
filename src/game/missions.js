// Campaigns and their missions. MISSIONS is the flat list (index = mission id used for unlocks, stars and films);
// campaign order is kept so older saves (indexes 0-4, the Blue Strait campaign) still line up.
//
// A wave lists what spawns: air (fighters), aces, ships, boss, carriers, bombers. `fighter` and `bomber` name the
// aircraft ids (aircraft.js) for that campaign. Totals per wave must fit in CFG.maxEnemies.
// `goal` changes how a mission is won or lost:
//   default            win when the last wave is cleared
//   target             bombers fly at { x, z, name }; more than `allowed` getting through loses the mission
// `time`: "day" (default), "dawn", "dusk" or "night", on a campaign or a mission.
// `bomberAlt` sets the bombers' cruise height (low for torpedo and strafing runs). Campaign `speed` scales enemy speed.
//   timer              win after `seconds` spent meeting the condition (`near` the carrier force, or `below` an altitude)
// `fleet` places ships and carriers in a group at { x, z } heading `heading` (radians) instead of scattering them.
// `decor` carriers are there to be found, not sunk: they cannot be destroyed and do not count as hostiles.

export const CAMPAIGNS = [
  { id: "strait", name: "Blue Strait", year: "Fiction", theatre: "strait", aircraft: [0, 1, 2, 3], fighter: null, bomber: null,
    blurb: "An invented strait and modern jets. No film; just flying." },
  { id: "midway", name: "Midway", year: "1942", theatre: "pacific", aircraft: [4, 5], fighter: 6, bomber: 7, speed: 0.72,
    blurb: "June 1942. Wildcats and Dauntlesses against Zeros, Vals and four carriers." },
  { id: "britain", name: "Battle of Britain", year: "1940", theatre: "channel", aircraft: [8, 9], fighter: 10, bomber: 13, speed: 0.72,
    blurb: "Summer 1940. Spitfires and Hurricanes against the Luftwaffe over the Channel and London." },
  { id: "pearl", name: "Pearl Harbor", year: "1941", theatre: "oahu", aircraft: [22], fighter: 6, bomber: 7, speed: 0.72,
    blurb: "7 December 1941, Oahu. A handful of P-40s get off the ground against the Japanese carrier strike." },
  { id: "kure", name: "Kure", year: "1945", theatre: "seto", time: "dawn", aircraft: [19], fighter: 20, bomber: 21, speed: 0.72,
    blurb: "19 March 1945, Japan's Inland Sea. Shiden-Kai of the 343rd Air Group meet the US carrier strike on Kure." },
  { id: "bodenplatte", name: "Bodenplatte", year: "1945", theatre: "lowlands", aircraft: [24], fighter: 25, bomber: 25, speed: 0.72,
    blurb: "New Year's Day 1945, Belgium. The Luftwaffe's last great raid comes in low over the snow at the Allied airfields." },
  { id: "korea", name: "MiG Alley", year: "1950", theatre: "yalu", aircraft: [17], fighter: 18, bomber: 18, speed: 0.85,
    blurb: "Korea, 1950-51. The first battles between swept-wing jets, along the Yalu River." },
  { id: "hanoi", name: "Hanoi Sky", year: "1972", theatre: "delta", time: "night", aircraft: [14], fighter: 15, bomber: 16, speed: 0.95,
    blurb: "December 1972, the Red River delta. MiG-21s of the Vietnam People's Air Force go up against the B-52 raids on Hanoi." },
  { id: "aurora", name: "Aurora Front", year: "2081", theatre: "arctic", time: "night", aircraft: [26, 27], fighter: 28, bomber: 29, boss: 29, speed: 1.12,
    blurb: "Fiction. A rogue drone swarm has woken on the polar ice. Two prototype fighters go north to stop it." },
  { id: "neon", name: "Neon Skyline", year: "2099", theatre: "megacity", time: "night", aircraft: [26, 27], fighter: 28, bomber: 29, boss: 29, speed: 1.12,
    blurb: "Fiction. The swarm has reached the sea city of New Kaigan. Fight between the towers." },
];

const MIDWAY = { x: 0, z: 150 };

export const MISSIONS = [
  // --- Blue Strait (fiction, modern jets)
  { id: "first-contact", campaign: "strait", name: "First Contact", brief: "Two flights are probing the strait. Turn them back.", waves: [{ air: 2 }, { air: 3 }] },
  { id: "picket-line", campaign: "strait", name: "Picket Line", brief: "Patrol boats are spotting for the fighters. Sink the pickets, then clear the sky.", waves: [{ air: 1, ships: 2 }, { air: 3, ships: 2 }] },
  { id: "ace-hunt", campaign: "strait", name: "Ace Hunt", brief: "Their best pilots are up. Aces turn harder and take more hits.", waves: [{ air: 3, aces: 1 }, { air: 2, aces: 2 }, { air: 3, aces: 2 }] },
  { id: "convoy-strike", campaign: "strait", name: "Convoy Strike", brief: "A flak-armed convoy is crossing under fighter cover. Stay out of the flak cones.", waves: [{ air: 2, ships: 4 }, { air: 3, aces: 1, ships: 3 }] },
  { id: "strait-crown", campaign: "strait", name: "Strait Crown", brief: "Their flagship fighter leads the last push. Strip its escort, then bring it down.", waves: [{ air: 3, aces: 2 }, { air: 2, aces: 2, ships: 2 }, { air: 2, aces: 1, boss: 1 }] },

  // --- Midway, 3-7 June 1942 (one mission per film chapter)
  { id: "midway-sighting", campaign: "midway", name: "The Sighting", aircraft: 4,
    brief: "Find the carrier force north-west of Midway and keep it in sight for 40 seconds while Zeros try to drive you off.",
    fleet: { x: -500, z: -1000, heading: 2.3 }, goal: { type: "timer", seconds: 40, near: 900, label: "SHADOWING" },
    waves: [{ carriers: 2, decor: true, air: 2 }, { air: 3 }] },
  { id: "midway-attack", campaign: "midway", name: "Midway Under Attack", aircraft: 4,
    brief: "Dive bombers with Zero escort are heading for Midway atoll. Stop the bombers before they reach the islands.",
    goal: { type: "target", target: { ...MIDWAY, name: "MIDWAY" }, allowed: 3 },
    waves: [{ bombers: 4, air: 2 }, { bombers: 5, air: 3 }] },
  { id: "midway-torpedo", campaign: "midway", name: "The Torpedo Squadrons", aircraft: 4,
    brief: "Pull the Zeros down to the water. Stay below 160 for 45 seconds in total while they chase you.",
    goal: { type: "timer", seconds: 45, below: 160, label: "LOW LEVEL" },
    waves: [{ air: 4 }, { air: 4, aces: 1 }] },
  { id: "midway-six-minutes", campaign: "midway", name: "Six Minutes", aircraft: 5,
    brief: "In the Dauntless, dive on the carriers and drop your bombs. Three carriers, light fighter cover, heavy flak.",
    fleet: { x: 0, z: -900, heading: 2.6 },
    waves: [{ carriers: 3, air: 2 }] },
  { id: "midway-hiryu", campaign: "midway", time: "dusk", name: "Hiryū", aircraft: 5,
    brief: "Hiryū's Vals are going for Yorktown. Break up the strike with your Dauntless's guns, then find Hiryū and put your bombs on her.",
    fleet: { x: 300, z: -1000, heading: 2.1 },
    goal: { type: "target", target: { x: 200, z: 700, name: "YORKTOWN" }, allowed: 2 },
    waves: [{ bombers: 5, air: 2 }, { carriers: 1, air: 3 }] },

  // --- Battle of Britain, 10 July - 15 September 1940
  { id: "britain-convoy", campaign: "britain", name: "Kanalkampf", aircraft: 9,
    brief: "Stukas with Bf 109 cover are diving on a coastal convoy in the Channel. Keep them off the ships.",
    bomber: 11, goal: { type: "target", target: { x: 300, z: -1100, name: "CONVOY" }, allowed: 2 },
    waves: [{ bombers: 4, air: 2 }, { bombers: 4, air: 3 }] },
  { id: "britain-radar", campaign: "britain", name: "Eyes on the Coast", aircraft: 8,
    brief: "The Luftwaffe is going for the Chain Home radar masts on the cliffs. Without them the RAF is blind.",
    bomber: 11, goal: { type: "target", target: { x: -500, z: -350, name: "RADAR" }, allowed: 2 },
    waves: [{ bombers: 5, air: 2 }, { bombers: 4, air: 4 }] },
  { id: "britain-hardest-day", campaign: "britain", name: "The Hardest Day", aircraft: 9,
    brief: "18 August: bombers are heading for the fighter airfields at Kenley and Biggin Hill. Defend the airfield.",
    bomber: 12, goal: { type: "target", target: { x: 600, z: 500, name: "AIRFIELD" }, allowed: 3 },
    waves: [{ bombers: 4, air: 3 }, { bombers: 5, air: 3 }, { bombers: 4, aces: 2, air: 2 }] },
  { id: "britain-london", campaign: "britain", time: "dusk", name: "Black Saturday", aircraft: 8,
    brief: "7 September: the bombers have switched to London. They are following the Thames to the docks.",
    goal: { type: "target", target: { x: -700, z: 1000, name: "LONDON DOCKS" }, allowed: 3 },
    waves: [{ bombers: 6, air: 3 }, { bombers: 6, air: 4 }] },
  { id: "britain-day", campaign: "britain", name: "Battle of Britain Day", aircraft: 8,
    brief: "15 September: two great waves in one day. Break up every formation before it reaches London.",
    goal: { type: "target", target: { x: -700, z: 1000, name: "LONDON" }, allowed: 3 },
    waves: [{ bombers: 6, air: 3 }, { bombers: 5, aces: 2, air: 2 }, { bombers: 7, air: 3 }] },

  // --- Pearl Harbor, 7 December 1941 (Oahu theatre: Pearl Harbor at 0,650; Wheeler at -100,100; Hickam at 300,900)
  { id: "pearl-row", campaign: "pearl", name: "Battleship Row", aircraft: 22,
    brief: "07:55. Torpedo bombers are coming in low across the harbour at the battleships. Get among them before they drop.",
    bomber: 23, bomberAlt: 95, goal: { type: "target", target: { x: 60, z: 650, name: "BATTLESHIP ROW" }, allowed: 3 },
    waves: [{ bombers: 5, air: 2 }, { bombers: 5, air: 3 }] },
  { id: "pearl-haleiwa", campaign: "pearl", name: "Haleiwa", aircraft: 22,
    brief: "Two P-40s got off a small field on the north shore. Zeros and Vals are strafing Wheeler and Ewa. Take them on.",
    waves: [{ air: 3 }, { air: 2, aces: 1 }, { air: 4 }] },
  { id: "pearl-second-wave", campaign: "pearl", name: "Second Wave", aircraft: 22,
    brief: "The second wave is diving on Hickam and the ships. Stop the Vals before they reach Hickam Field.",
    goal: { type: "target", target: { x: 300, z: 900, name: "HICKAM" }, allowed: 3 },
    waves: [{ bombers: 5, air: 2 }, { bombers: 5, aces: 1, air: 2 }] },

  // --- Kure, 19 March 1945 (Seto theatre: Kure harbour at 200,700; Matsuyama at -600,-200)
  { id: "kure-matsuyama", campaign: "kure", name: "Over Matsuyama", aircraft: 19,
    brief: "06:50. US Hellcats are sweeping the airfields. The 343rd is already up and waiting above them.",
    waves: [{ air: 3 }, { air: 4 }, { air: 3, aces: 1 }] },
  { id: "kure-harbour", campaign: "kure", name: "Kure Harbour", aircraft: 19,
    brief: "Helldivers are diving on the warships at Kure. Break them up before they reach the harbour.",
    goal: { type: "target", target: { x: 200, z: 700, name: "KURE" }, allowed: 3 },
    waves: [{ bombers: 5, air: 2 }, { bombers: 6, air: 3 }] },
  { id: "kure-last", campaign: "kure", name: "Hold the Sky", aircraft: 19,
    brief: "Stay over Kure for 60 seconds while the strike keeps coming. Their best pilots are in this wave.",
    fleet: { x: 200, z: 700, heading: 0 }, goal: { type: "timer", seconds: 60, near: 700, label: "HOLDING" },
    waves: [{ air: 3, aces: 1 }, { air: 2, aces: 2 }] },

  // --- Bodenplatte, 1 January 1945 (Lowlands theatre: Asch airfield at 100,600; Eindhoven at -700,900)
  { id: "boden-asch", campaign: "bodenplatte", name: "Asch", aircraft: 24,
    brief: "09:20. Mustangs are on the runway at Asch when Fw 190s come in at treetop height. Get up and stop the strafing runs.",
    bomberAlt: 90, goal: { type: "target", target: { x: 100, z: 600, name: "ASCH" }, allowed: 3 },
    waves: [{ bombers: 5, air: 1 }, { bombers: 5, air: 2 }] },
  { id: "boden-eindhoven", campaign: "bodenplatte", name: "Eindhoven", aircraft: 24,
    brief: "Another wave is heading north-west for Eindhoven. Bf 109s are flying cover.",
    fighter: 10, bomberAlt: 90, goal: { type: "target", target: { x: -700, z: 900, name: "EINDHOVEN" }, allowed: 3 },
    waves: [{ bombers: 5, air: 2 }, { bombers: 6, air: 3 }] },
  { id: "boden-home", campaign: "bodenplatte", name: "Hangover Raid", aircraft: 24,
    brief: "The raiders are turning for home with their best pilots covering them. Clear the sky.",
    waves: [{ air: 4 }, { air: 3, aces: 2 }] },

  // --- MiG Alley, Korea 1950-51 (Yalu theatre: the river along z = -600; Sinuiju at -900,-400)
  { id: "korea-first", campaign: "korea", name: "First Jet Fight", aircraft: 17,
    brief: "17 December 1950. The new Sabres fly slow over Sinuiju to lure the MiGs up. Here they come.",
    waves: [{ air: 2 }, { air: 3 }, { air: 3 }] },
  { id: "korea-black-thursday", campaign: "korea", name: "Black Thursday", aircraft: 17,
    brief: "23 October 1951. Dozens of MiGs are going for a B-29 formation. Get between them and the bombers.",
    bomberAlt: 300, goal: { type: "target", target: { x: 300, z: 500, name: "B-29s" }, allowed: 3 },
    waves: [{ bombers: 6, air: 2 }, { bombers: 6, air: 3 }] },
  { id: "korea-honchos", campaign: "korea", name: "Honchos", aircraft: 17,
    brief: "The MiG pilots with the most experience fly high and hit hard. Stay over the river for a minute.",
    fleet: { x: -300, z: -500, heading: 0 }, goal: { type: "timer", seconds: 60, near: 700, label: "PATROL" },
    waves: [{ air: 2, aces: 2 }, { air: 2, aces: 3 }] },

  // --- Hanoi, December 1972 (Delta theatre: Hanoi at 0,700; Yen Vien rail yard at -300,450)
  { id: "hanoi-first-night", campaign: "hanoi", order: 1000, name: "18 December", aircraft: 14,
    brief: "The first B-52 waves are inbound for Hanoi with Phantom escorts. Stop the bombers.",
    goal: { type: "target", target: { x: 0, z: 700, name: "HANOI" }, allowed: 3 },
    waves: [{ bombers: 3, air: 2 }, { bombers: 4, air: 2 }] },
  { id: "hanoi-yen-vien", campaign: "hanoi", order: 1002, name: "Yen Vien", aircraft: 14,
    brief: "The rail yard at Yen Vien north of the city is the target tonight. Phantoms are flying cover.",
    goal: { type: "target", target: { x: -300, z: 450, name: "YEN VIEN" }, allowed: 2 },
    waves: [{ bombers: 4, air: 2 }, { bombers: 4, air: 3 }] },
  { id: "hanoi-27-december", campaign: "hanoi", order: 1004, name: "27 December", aircraft: 14,
    brief: "Phạm Tuân's night. The biggest escort yet: fight through the Phantoms and reach the B-52s.",
    goal: { type: "target", target: { x: 0, z: 700, name: "HANOI" }, allowed: 2 },
    waves: [{ bombers: 4, aces: 1, air: 2 }, { bombers: 4, aces: 1, air: 2 }] },

  // --- Aurora Front, 2081 (fiction; arctic theatre: relay station at 0,700)
  { id: "aurora-whiteout", campaign: "aurora", name: "Whiteout", aircraft: 26,
    brief: "Drone swarms over the ice. They are small and quick, and there are a lot of them.",
    waves: [{ air: 5 }, { air: 6 }, { air: 5, aces: 2 }] },
  { id: "aurora-relay", campaign: "aurora", name: "Relay Station", aircraft: 27,
    brief: "Hive carriers are going for the last relay station on the ice. Without it the north goes dark.",
    goal: { type: "target", target: { x: 0, z: 700, name: "RELAY" }, allowed: 2 },
    waves: [{ bombers: 3, air: 4 }, { bombers: 4, air: 4 }] },
  { id: "aurora-hive", campaign: "aurora", name: "The Hive", aircraft: 26,
    brief: "The swarm's queen has come out to fight. Clear its guard, then bring it down.",
    waves: [{ air: 4, aces: 2 }, { air: 3, aces: 2, boss: 1 }] },

  // --- Neon Skyline, 2099 (fiction; megacity theatre: the arcology at 0,700)
  { id: "neon-rush-hour", campaign: "neon", time: "dusk", name: "Rush Hour", aircraft: 27,
    brief: "Drones are loose between the towers. Clear the sky above New Kaigan.",
    waves: [{ air: 5 }, { air: 4, aces: 2 }, { air: 6 }] },
  { id: "neon-arcology", campaign: "neon", name: "Arcology", aircraft: 26,
    brief: "Hive carriers are heading for the central arcology, ten million people. Stop every one you can.",
    goal: { type: "target", target: { x: 0, z: 700, name: "ARCOLOGY" }, allowed: 2 },
    waves: [{ bombers: 4, air: 4 }, { bombers: 4, aces: 2, air: 2 }] },
  { id: "neon-crown", campaign: "neon", name: "Neon Crown", aircraft: 26,
    brief: "Hold the sky over the city for 60 seconds while the swarm throws everything at you.",
    fleet: { x: 0, z: 700, heading: 0 }, goal: { type: "timer", seconds: 60, near: 650, label: "HOLDING" },
    waves: [{ air: 5, aces: 1 }, { air: 4, aces: 2, boss: 1 }] },

  // --- Missions 4 and 5 of the newer campaigns (added later; appended so saved stars keep their indexes)
  { id: "pearl-nevada", campaign: "pearl", name: "Nevada's Run", aircraft: 22,
    brief: "The battleship Nevada is under way and heading for the harbour mouth. Dive bombers want to sink her in the channel. Keep them off her.",
    goal: { type: "target", target: { x: 40, z: 900, name: "NEVADA" }, allowed: 2 },
    waves: [{ bombers: 5, air: 2, aces: 1 }, { bombers: 6, air: 2, aces: 1 }] },
  { id: "pearl-no-third-wave", campaign: "pearl", name: "No Third Wave", aircraft: 22,
    brief: "The raiders are forming up to fly back to their carriers, and their best pilots are covering them. Last fight of the day.",
    waves: [{ air: 3, aces: 1 }, { air: 3, aces: 2 }, { air: 2, aces: 3 }] },
  { id: "kure-july", campaign: "kure", time: "day", name: "Kure, July", aircraft: 19,
    brief: "24 July 1945. The carriers are back, bigger than in March, and the battleships at Kure are the target.",
    goal: { type: "target", target: { x: 200, z: 700, name: "KURE" }, allowed: 2 },
    waves: [{ bombers: 6, air: 2, aces: 1 }, { bombers: 6, air: 2, aces: 2 }] },
  { id: "kure-bungo", campaign: "kure", time: "day", name: "Bungo Strait", aircraft: 19,
    brief: "The 343rd's veterans meet the American fighters over the Bungo Strait. Few of their leaders are left. Clear the sky.",
    waves: [{ air: 3, aces: 2 }, { air: 2, aces: 3 }, { air: 2, aces: 4 }] },
  { id: "boden-ardennes", campaign: "bodenplatte", name: "Over the Ardennes", aircraft: 24,
    brief: "The weather has cleared over the Bulge. Cover the ground attack for a minute while German fighters try to break in.",
    fighter: 10, fleet: { x: 0, z: 100, heading: 0 }, goal: { type: "timer", seconds: 60, near: 700, label: "COVER" },
    waves: [{ air: 3, aces: 1 }, { air: 3, aces: 2 }] },
  { id: "boden-jets", campaign: "bodenplatte", name: "Schwalbe", aircraft: 24,
    brief: "Me 262 jets are over the front, faster than anything you fly. Catch them in the turn, or when they slow down to land.",
    fighter: 30, waves: [{ air: 2, aces: 1 }, { air: 2, aces: 2 }, { air: 2, aces: 3 }] },
  { id: "korea-suiho", campaign: "korea", name: "Suiho Dam", aircraft: 17,
    brief: "23 June 1952. The biggest strike of the war is going for the Sui-ho power plant on the Yalu. Hold the MiGs off it for a minute.",
    fleet: { x: -400, z: -500, heading: 0 }, goal: { type: "timer", seconds: 60, near: 650, label: "COVER" },
    waves: [{ air: 3, aces: 2 }, { air: 3, aces: 2 }] },
  { id: "korea-last-summer", campaign: "korea", name: "Last Summer", aircraft: 17,
    brief: "1953. The best pilots on both sides are in the air over the river. The armistice is weeks away.",
    waves: [{ air: 2, aces: 3 }, { air: 2, aces: 3 }, { air: 1, aces: 5 }] },
  { id: "hanoi-20-december", campaign: "hanoi", order: 1001, name: "20 December", aircraft: 14,
    brief: "The bombers are flying the same routes as the first nights. Meet them before Hanoi.",
    goal: { type: "target", target: { x: 0, z: 700, name: "HANOI" }, allowed: 3 },
    waves: [{ bombers: 4, air: 2 }, { bombers: 4, air: 2 }] },
  { id: "hanoi-26-december", campaign: "hanoi", order: 1003, name: "26 December", aircraft: 14,
    brief: "After Christmas the B-52s come back all at once, from every direction, in fifteen minutes. Stop as many as you can.",
    goal: { type: "target", target: { x: 0, z: 700, name: "HANOI" }, allowed: 3 },
    waves: [{ bombers: 4, air: 2 }, { bombers: 5, air: 2 }] },
  { id: "aurora-storm", campaign: "aurora", name: "Polar Storm", aircraft: 27,
    brief: "The swarm is using a storm for cover. Hold over the relay for a minute while it comes at you from everywhere.",
    fleet: { x: 0, z: 700, heading: 0 }, goal: { type: "timer", seconds: 60, near: 650, label: "HOLDING" },
    waves: [{ air: 5, aces: 2 }, { air: 4, aces: 3 }] },
  { id: "aurora-crown", campaign: "aurora", name: "Crown of Ice", aircraft: 26,
    brief: "A second queen, bigger than the first, with her guard around her. End it.",
    waves: [{ air: 4, aces: 3 }, { air: 3, aces: 3, boss: 1 }] },
  { id: "neon-blackout", campaign: "neon", name: "Blackout", aircraft: 27,
    brief: "The swarm has cut the power. Hive carriers are heading for the arcology in the dark between the towers.",
    goal: { type: "target", target: { x: 0, z: 700, name: "ARCOLOGY" }, allowed: 1 },
    waves: [{ bombers: 4, air: 3, aces: 1 }, { bombers: 5, air: 2, aces: 2 }] },
  { id: "neon-last-light", campaign: "neon", name: "Last Light", aircraft: 26,
    brief: "Everything the swarm has left, and its queen. The city is watching.",
    waves: [{ air: 4, aces: 3 }, { air: 3, aces: 3, boss: 1 }, { air: 2, aces: 4, boss: 1 }] },
];

export const waveUnits = (w) => (w.air || 0) + (w.aces || 0) + (w.ships || 0) + (w.boss || 0) + (w.carriers || 0) + (w.bombers || 0);
export const campaignOf = (mission) => CAMPAIGNS.find((c) => c.id === MISSIONS[mission]?.campaign) || CAMPAIGNS[0];
// Missions of a campaign in play order: `order` when a later-added mission belongs earlier in the story, else list order.
export const missionsOf = (campaignId) => MISSIONS.map((m, i) => ({ ...m, index: i })).filter((m) => m.campaign === campaignId).sort((a, b) => (a.order ?? a.index) - (b.order ?? b.index));
// 0 for a campaign's first mission, 1 for the second... Enemies get tougher with it (model.js).
export const tierOf = (mission) => { const m = MISSIONS[mission]; return m ? missionsOf(m.campaign).findIndex((q) => q.index === mission) : 0; };
