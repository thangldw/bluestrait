// Story mode: a short interactive film before each historical mission, then you fly that moment in the aircraft of the day.
// Midway (3-7 June 1942): times are local Midway times from the US Navy's combat narrative and NHHC H-Gram 006.
// Battle of Britain (July-September 1940): dates and figures from the RAF Benevolent Fund timeline and IWM (README, "Story sources").
//
// Scene `view`: "map" draws the campaign's chart; "sky" and "sea" grade the live 3D theatre behind the text.
import { MISSIONS } from "./missions.js";

export const STORY_DISCLAIMERS = {
  midway: {
    time: "1942", place: "Central Pacific", view: "map", mark: null,
    title: "This story is true.",
    body: "Each mission opens with a moment from the Battle of Midway, then you fly that moment in the aircraft of the day: Wildcats and Dauntlesses against Zeros, Vals and four carriers. The dates, times and numbers in these films come from US Navy histories. The flying is simplified.",
  },
  britain: {
    time: "1940", place: "Southern England", view: "map", mark: null,
    title: "This story is true.",
    body: "Each mission opens with a day from the Battle of Britain, then you fly it in a Spitfire or a Hurricane against Bf 109s, Stukas, Dorniers and Heinkels. Dates and figures come from the RAF Benevolent Fund and Imperial War Museums. The flying is simplified.",
  },
};
// The first historical campaign's disclaimer, kept for older imports.
export const STORY_DISCLAIMER = STORY_DISCLAIMERS.midway;

export const STORY = [
  {
    mission: "midway-sighting", campaign: "midway", chapter: "I", name: "The sighting",
    scenes: [
      { time: "May 1942", place: "Pearl Harbor", view: "map", mark: "pearl",
        title: "The Americans knew they were coming.",
        body: "Six months after Pearl Harbor, the Imperial Japanese Navy planned to take Midway atoll and draw out the US Pacific Fleet. US intelligence read enough of the plan to set a trap." },
      { time: "3 June · 09:25", place: "700 miles west of Midway", view: "sea", mark: "west",
        title: "A patrol plane finds ships in column.",
        body: "A PBY Catalina from Midway reported a group of large ships far to the west. It was most likely the invasion force, not the carriers. Those were still hidden to the north-west." },
      { time: "4 June · 05:52", place: "180 miles north-west", view: "sky", mark: "carriers",
        title: "\"Two carriers and main body.\"",
        body: "Before dawn the next morning, another Catalina found them: Admiral Nagumo's carrier force, closing on Midway." },
    ],
  },
  {
    mission: "midway-attack", campaign: "midway", chapter: "II", name: "Midway under attack",
    scenes: [
      { time: "4 June · 05:55", place: "Midway atoll", view: "map", mark: "midway",
        title: "The air-raid alarm sounds.",
        body: "More than a hundred Japanese aircraft were reported inbound: dive bombers, level bombers and Zero fighters." },
      { time: "4 June · 06:30", place: "Sand and Eastern Islands", view: "sky", mark: "midway",
        title: "The first bomb falls.",
        body: "Marine Fighting Squadron 221 met the raid with old Buffaloes and a few Wildcats. Of 27 fighters that engaged, 15 did not come back. The island's guns kept firing." },
    ],
  },
  {
    mission: "midway-torpedo", campaign: "midway", chapter: "III", name: "The torpedo squadrons",
    scenes: [
      { time: "4 June · 07:00", place: "Task Forces 16 and 17", view: "sea", mark: "us-carriers",
        title: "Three American carriers launch.",
        body: "Enterprise, Hornet and Yorktown sent their air groups toward the Japanese carriers. By 09:00, 152 aircraft were on their way, many of them lost or split into separate groups." },
      { time: "4 June · 09:20", place: "Over the Kidō Butai", view: "sky", mark: "carriers",
        title: "The torpedo bombers go in alone.",
        body: "Three torpedo squadrons attacked one after another, low and slow, with little fighter cover. Zeros fell on them. Of 41 torpedo planes, six survived. They scored no hits, but they pulled the Zeros down to the water." },
    ],
  },
  {
    mission: "midway-six-minutes", campaign: "midway", chapter: "IV", name: "Six minutes",
    scenes: [
      { time: "4 June · 10:20", place: "Over the Kidō Butai", view: "sky", mark: "carriers",
        title: "Dive bombers arrive overhead.",
        body: "By chance, 33 dive bombers from Enterprise and 17 from Yorktown reached the Japanese carriers at the same moment, high above fighters that were still down low." },
      { time: "4 June · 10:25", place: "Akagi, Kaga, Sōryū", view: "sea", mark: "carriers",
        title: "Three carriers burn.",
        body: "In a few minutes, Akagi, Kaga and Sōryū became flaming wrecks, their decks crowded with armed and fuelled aircraft. One carrier was left: Hiryū." },
    ],
  },
  {
    mission: "midway-hiryu", campaign: "midway", chapter: "V", name: "Hiryū",
    scenes: [
      { time: "4 June · 12:00", place: "USS Yorktown", view: "sea", mark: "us-carriers",
        title: "The last carrier strikes back.",
        body: "Hiryū's dive bombers found Yorktown and hit her. A second strike put two torpedoes into her that afternoon, and at 14:55 her crew was ordered to abandon ship." },
      { time: "4 June · 17:00", place: "North of Midway", view: "sky", mark: "carriers",
        title: "American dive bombers find Hiryū.",
        body: "A late-afternoon strike left the fourth carrier a flaming wreck. All four Japanese carriers were scuttled during the night." },
      { time: "7 June", place: "Central Pacific", view: "map", mark: "midway",
        title: "Yorktown goes down.",
        body: "A Japanese submarine torpedoed the damaged Yorktown and the destroyer Hammann on 6 June. Yorktown sank the next morning. Japan lost four carriers, a heavy cruiser, all 248 carrier aircraft and more than 3,000 men. The US lost Yorktown, Hammann, about 145 aircraft and 307 men." },
    ],
  },
  {
    mission: "britain-convoy", campaign: "britain", chapter: "I", name: "Kanalkampf",
    scenes: [
      { time: "June 1940", place: "The French coast", view: "map", mark: "france",
        title: "Britain stands alone.",
        body: "France had fallen. Across the Channel, the Luftwaffe moved into airfields within minutes of the English coast. Before any invasion, Germany needed control of the air." },
      { time: "10 July 1940", place: "The Channel", view: "sea", mark: "convoy",
        title: "The battle opens over the convoys.",
        body: "The first phase, the Kanalkampf, went after coastal convoys in the Channel. Stukas dived on the ships while Bf 109s waited above for the RAF fighters sent to protect them." },
    ],
  },
  {
    mission: "britain-radar", campaign: "britain", chapter: "II", name: "Eyes on the coast",
    scenes: [
      { time: "12 August 1940", place: "Kent and Sussex coast", view: "map", mark: "radar",
        title: "The Luftwaffe goes for the radar.",
        body: "Chain Home radar stations along the coast saw raids forming over France and gave Fighter Command time to scramble. On 12 August the Germans attacked them directly." },
      { time: "13 August 1940", place: "Over southern England", view: "sky", mark: "radar",
        title: "Adlertag: Eagle Day.",
        body: "The next day the main assault began: 1,485 German sorties against 727 from the RAF. Most radar stations were back on the air within hours, and the Germans soon stopped attacking them." },
    ],
  },
  {
    mission: "britain-hardest-day", campaign: "britain", chapter: "III", name: "The Hardest Day",
    scenes: [
      { time: "15 August 1940", place: "Southern England", view: "sky", mark: "kenley",
        title: "The airfields become the target.",
        body: "On 15 August the Luftwaffe flew more than 2,000 sorties, from as far as Norway, and lost 75 aircraft to the RAF's 34. Its target had become Fighter Command itself." },
      { time: "18 August 1940 · 13:00", place: "RAF Kenley", view: "map", mark: "kenley",
        title: "Low-level raiders over Kenley.",
        body: "Dorniers came in at treetop height while others bombed from above. All ten hangars at Kenley were destroyed. Biggin Hill was hit the same day." },
      { time: "18 August 1940", place: "Over England", view: "sky", mark: "kenley",
        title: "The Hardest Day.",
        body: "Both sides lost more aircraft than on any other day of the battle: 68 British, 69 German. The Stuka had proved so vulnerable that it was largely withdrawn from the fight." },
    ],
  },
  {
    mission: "britain-london", campaign: "britain", chapter: "IV", name: "Black Saturday",
    scenes: [
      { time: "20 August 1940", place: "House of Commons", view: "map", mark: "london",
        title: "\"Never in the field of human conflict…\"",
        body: "Churchill told Parliament that never had so much been owed by so many to so few. The airfields were close to breaking. Then the Luftwaffe changed its target." },
      { time: "7 September 1940 · late afternoon", place: "The Thames", view: "sky", mark: "london",
        title: "The bombers follow the river to London.",
        body: "Hundreds of bombers flew up the Thames to the docks at Woolwich, Beckton, West Ham and Thameshaven. Fires lit the way for a second raid that night. The Blitz had begun, and the airfields had time to recover." },
    ],
  },
  {
    mission: "britain-day", campaign: "britain", chapter: "V", name: "Battle of Britain Day",
    scenes: [
      { time: "15 September 1940 · morning", place: "No. 11 Group, Uxbridge", view: "map", mark: "london",
        title: "Every squadron is in the air.",
        body: "Two great waves came for London. The RAF met them with up to 17 squadrons at a time, Hurricanes going for the bombers while Spitfires fought the escorts." },
      { time: "15 September 1940 · afternoon", place: "Over London", view: "sky", mark: "london",
        title: "The formations break up.",
        body: "German crews had been told the RAF was nearly finished. Instead they met fighters all the way in and all the way out. 56 German aircraft were shot down that day." },
      { time: "17 September 1940", place: "Berlin", view: "map", mark: "france",
        title: "The invasion is postponed.",
        body: "Two days later Hitler put off Operation Sea Lion indefinitely. Daylight raids went on until 31 October, now the accepted end of the battle. The Blitz on Britain's cities went on into 1941." },
    ],
  },
];

const chapterFor = (mission) => STORY.find((c) => c.mission === MISSIONS[mission]?.id);

// The scenes a mission's film shows: the campaign's disclaimer before its first mission, then that mission's chapter.
export function filmFor(mission) {
  const chapter = chapterFor(mission);
  if (!chapter) return [];
  const first = MISSIONS.findIndex((m) => m.campaign === chapter.campaign) === mission;
  return [...(first ? [STORY_DISCLAIMERS[chapter.campaign]] : []), ...chapter.scenes.map((s) => ({ ...s, chapter: chapter.chapter, chapterName: chapter.name }))];
}
export { chapterFor };
