// Campaigns and their missions. MISSIONS is the flat list (index = mission id used for unlocks, stars and films);
// campaign order is kept so older saves (indexes 0-4, the Blue Strait campaign) still line up.
//
// A wave lists what spawns: air (fighters), aces, ships, boss, carriers, bombers. `fighter` and `bomber` name the
// aircraft ids (aircraft.js) for that campaign. Totals per wave must fit in CFG.maxEnemies.
// `goal` changes how a mission is won or lost:
//   default            win when the last wave is cleared
//   target             bombers fly at { x, z, name }; more than `allowed` getting through loses the mission
//   timer              win after `seconds` spent meeting the condition (`near` the carrier force, or `below` an altitude)
// `fleet` places ships and carriers in a group at { x, z } heading `heading` (radians) instead of scattering them.
// `decor` carriers are there to be found, not sunk: they cannot be destroyed and do not count as hostiles.

export const CAMPAIGNS = [
  { id: "strait", name: "Blue Strait", year: "Fiction", theatre: "strait", aircraft: [0, 1, 2, 3], fighter: null, bomber: null,
    blurb: "An invented strait and modern jets. No film; just flying." },
  { id: "midway", name: "Midway", year: "1942", theatre: "pacific", aircraft: [4, 5], fighter: 6, bomber: 7,
    blurb: "June 1942. Wildcats and Dauntlesses against Zeros, Vals and four carriers." },
  { id: "britain", name: "Battle of Britain", year: "1940", theatre: "channel", aircraft: [8, 9], fighter: 10, bomber: 13,
    blurb: "Summer 1940. Spitfires and Hurricanes against the Luftwaffe over the Channel and London." },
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
  { id: "midway-hiryu", campaign: "midway", name: "Hiryū", aircraft: 5,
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
  { id: "britain-london", campaign: "britain", name: "Black Saturday", aircraft: 8,
    brief: "7 September: the bombers have switched to London. They are following the Thames to the docks.",
    goal: { type: "target", target: { x: -700, z: 1000, name: "LONDON DOCKS" }, allowed: 3 },
    waves: [{ bombers: 6, air: 3 }, { bombers: 6, air: 4 }] },
  { id: "britain-day", campaign: "britain", name: "Battle of Britain Day", aircraft: 8,
    brief: "15 September: two great waves in one day. Break up every formation before it reaches London.",
    goal: { type: "target", target: { x: -700, z: 1000, name: "LONDON" }, allowed: 3 },
    waves: [{ bombers: 6, air: 3 }, { bombers: 5, aces: 2, air: 2 }, { bombers: 7, air: 3 }] },
];

export const waveUnits = (w) => (w.air || 0) + (w.aces || 0) + (w.ships || 0) + (w.boss || 0) + (w.carriers || 0) + (w.bombers || 0);
export const campaignOf = (mission) => CAMPAIGNS.find((c) => c.id === MISSIONS[mission]?.campaign) || CAMPAIGNS[0];
export const missionsOf = (campaignId) => MISSIONS.map((m, i) => ({ ...m, index: i })).filter((m) => m.campaign === campaignId);
