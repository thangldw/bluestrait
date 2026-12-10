// Story mode: a short interactive film before each campaign mission, told from the Battle of Midway (3–7 June 1942).
// Times are local Midway times as given by the US Navy's combat narrative and NHHC H-Gram 006 (see README, "Story sources").
// The history is real; the jets you then fly are not. The opening card says so.
//
// Scene `view`: "map" draws the chart of the central Pacific; "sky" and "sea" grade the live 3D strait behind the text.

export const STORY_DISCLAIMER = {
  time: "1942", place: "Central Pacific", view: "map", mark: null,
  title: "This story is true. The aircraft are not.",
  body: "Each mission opens with a moment from the Battle of Midway. Blue Strait then replays that moment with modern jets over an invented strait. The dates, times and numbers in these films come from US Navy histories.",
};

export const STORY = [
  {
    chapter: "I", name: "The sighting",
    quiz: [
      { q: "How did the Americans know an attack on Midway was coming?", options: ["Their intelligence had read enough of the Japanese plan", "A Japanese defector warned them", "Radar on Midway saw the fleet leave Japan"], answer: 0, why: "US intelligence read enough of the plan to set a trap." },
      { q: "What did the first PBY sighting on 3 June most likely find?", options: ["The four Japanese carriers", "The invasion force, not the carriers", "The US carrier task forces"], answer: 1, why: "The ships 700 miles west were most likely the invasion force; the carriers were still hidden." },
    ],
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
    chapter: "II", name: "Midway under attack",
    quiz: [
      { q: "When did the first bomb fall on Midway on 4 June?", options: ["05:55", "06:30", "10:25"], answer: 1, why: "The alarm sounded at 05:55 and the first bomb fell at 06:30." },
      { q: "How many of VMF-221's 27 engaged fighters did not come back?", options: ["5", "15", "27"], answer: 1, why: "Of 27 fighters that engaged, 15 were missing." },
    ],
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
    chapter: "III", name: "The torpedo squadrons",
    quiz: [
      { q: "Of 41 American torpedo planes, how many survived their attacks?", options: ["Six", "Twenty", "Thirty-five"], answer: 0, why: "Only six survived, and they scored no hits." },
      { q: "What did the torpedo attacks achieve despite scoring no hits?", options: ["They sank Hiryū", "They pulled the Zeros down to low altitude", "They forced the Japanese to retreat at once"], answer: 1, why: "The Zeros came down to the water, leaving the sky above open for the dive bombers." },
    ],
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
    chapter: "IV", name: "Six minutes",
    quiz: [
      { q: "Which ship was the only Japanese carrier left after the 10:20 attack?", options: ["Akagi", "Kaga", "Hiryū"], answer: 2, why: "Akagi, Kaga and Sōryū were wrecked; Hiryū was left." },
      { q: "Why were the Japanese carriers so vulnerable at that moment?", options: ["Their decks were crowded with armed and fuelled aircraft", "They had run out of fuel", "They were at anchor at Midway"], answer: 0, why: "Armed and fuelled aircraft on deck turned each hit into a fire." },
    ],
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
    chapter: "V", name: "Hiryū",
    quiz: [
      { q: "Which American carrier did Hiryū's aircraft hit?", options: ["Enterprise", "Hornet", "Yorktown"], answer: 2, why: "Hiryū's two strikes hit Yorktown; her crew abandoned ship at 14:55." },
      { q: "How many carriers did Japan lose at Midway?", options: ["One", "Two", "Four"], answer: 2, why: "All four carriers were lost, with all 248 of their aircraft." },
    ],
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
];

// Quick check after a film: two questions answered only from what the film just said.
export const quizFor = (mission) => STORY[mission]?.quiz ?? [];
export const QUIZ_XP = 50;   // per correct answer

// The scenes a mission's film shows: the disclaimer first in the first mission, then that mission's chapter.
export function filmFor(mission) {
  const chapter = STORY[mission];
  if (!chapter) return [];
  return [...(mission === 0 ? [STORY_DISCLAIMER] : []), ...chapter.scenes.map((s) => ({ ...s, chapter: chapter.chapter, chapterName: chapter.name }))];
}
