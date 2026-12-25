// Story mode: a short interactive film before each historical mission, then you fly that moment in the aircraft of the day.
// Midway (3-7 June 1942): times are local Midway times from the US Navy's combat narrative and NHHC H-Gram 006.
// Battle of Britain (July-September 1940): dates and figures from the RAF Benevolent Fund timeline and IWM.
// Pearl Harbor, Kure, Bodenplatte, Korea and Hanoi: US Air Force, Army, Smithsonian and other sources listed in docs/STORY_SOURCES.md.
// Aurora Front and Neon Skyline are fiction and say so.
//
// Scene `view`: "map" draws the campaign's chart; "sky" and "sea" grade the live 3D theatre behind the text.
import { MISSIONS, missionsOf } from "./missions.js";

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
  pearl: { time: "1941", place: "Oahu, Hawaii", view: "sky", mark: null, title: "This story is true.", body: "Each mission opens with a moment from the attack on Pearl Harbor, 7 December 1941, then you fly it in a P-40 against Zeros, Vals and Kates. Times and numbers come from US Air Force and Army histories. The flying is simplified." },
  kure: { time: "1945", place: "Inland Sea, Japan", view: "sky", mark: null, title: "This story is true.", body: "Each mission opens with a moment from 19 March 1945, when US carrier aircraft struck Kure and the 343rd Air Group rose to meet them. You fly the Shiden-Kai. The flying is simplified." },
  bodenplatte: { time: "1945", place: "Belgium and the Netherlands", view: "sky", mark: null, title: "This story is true.", body: "Each mission opens with a moment from Operation Bodenplatte, the Luftwaffe's attack on Allied airfields on 1 January 1945. You fly a P-51 Mustang. The flying is simplified." },
  korea: { time: "1950", place: "North Korea", view: "sky", mark: null, title: "This story is true.", body: "Each mission opens with a moment from the first jet-against-jet air war, over the Yalu River. You fly the F-86 Sabre against the MiG-15. Claims from both sides are disputed; the films say so where it matters. The flying is simplified." },
  hanoi: { time: "1972", place: "Hanoi", view: "sky", mark: null, title: "This story is true.", body: "Each mission opens with a moment from the December 1972 bombing of Hanoi, which Vietnam calls Điện Biên Phủ trên không. You fly a MiG-21 of the Vietnam People's Air Force. Where US and Vietnamese records differ, the films give both. The raids were at night, and so are the missions. The flying is simplified." },
  aurora: { time: "2081", place: "Polar ice", view: "sky", mark: null, title: "This story is fiction.", body: "Nothing in Aurora Front happened. The aircraft, the swarm and the places are invented." },
  neon: { time: "2099", place: "New Kaigan", view: "sky", mark: null, title: "This story is fiction.", body: "Nothing in Neon Skyline happened. New Kaigan, its towers and its swarm are invented." },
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
  {
    mission: "pearl-row", campaign: "pearl", chapter: "I", name: "Battleship Row",
    scenes: [
      { time: "7 December 1941 · 07:55", place: "Pearl Harbor, Oahu", view: "sea", mark: null, title: "A Sunday morning.", body: "Japanese carrier aircraft struck Pearl Harbor at 07:55. Torpedo bombers came in low across the harbour at the battleships moored along Ford Island." },
      { time: "7 December 1941 · 08:00", place: "The airfields", view: "sky", mark: null, title: "Caught on the ground.", body: "Wheeler, Hickam and Bellows were hit in the same minutes. Of 188 American aircraft in Hawaii, almost all were destroyed, 155 of them on the ground." },
    ],
  },
  {
    mission: "pearl-haleiwa", campaign: "pearl", chapter: "II", name: "Haleiwa",
    scenes: [
      { time: "About 08:00", place: "Wheeler Field", view: "sky", mark: null, title: "Two pilots drive north.", body: "Second Lieutenants George Welch and Kenneth Taylor of the 47th Pursuit Squadron drove about ten miles to a small strip at Haleiwa, where their P-40s had not been touched." },
      { time: "7 December 1941", place: "Over Ewa and Wheeler", view: "sky", mark: null, title: "Two planes against many.", body: "They took off in partially armed P-40s and went for the raiders. Welch was credited with four victories. Army pilots flew 25 sorties that day and were credited with ten Japanese aircraft." },
    ],
  },
  {
    mission: "pearl-second-wave", campaign: "pearl", chapter: "III", name: "Second Wave",
    scenes: [
      { time: "7 December 1941", place: "Hickam Field", view: "sea", mark: null, title: "The second wave.", body: "A second wave of dive bombers and fighters followed the first, going again for the ships and the airfields. At Hickam, bombers burned on the flight line and in their hangars." },
      { time: "7 December 1941", place: "Pearl Harbor", view: "sky", mark: null, title: "Less than two hours.", body: "The attack was over in less than two hours. Japan lost 29 of the 350 aircraft it sent. The next day, the United States declared war on Japan." },
    ],
  },
  {
    mission: "kure-matsuyama", campaign: "kure", chapter: "I", name: "Over Matsuyama",
    scenes: [
      { time: "14 March 1945", place: "Ulithi", view: "sea", mark: null, title: "Task Force 58 sails.", body: "Fifteen US carriers in four task groups left Ulithi on 14 March to strike the Japanese home islands before the invasion of Okinawa." },
      { time: "19 March 1945 · from 06:18", place: "Over Shikoku", view: "sky", mark: null, title: "The 343rd is waiting.", body: "Fighter sweeps launched for the Kure airfields at 06:18. About 40 fighters of the 343rd Air Group met 20 Hellcats of VBF-17. In 25 minutes, six American and four Japanese pilots were lost." },
    ],
  },
  {
    mission: "kure-harbour", campaign: "kure", chapter: "II", name: "Kure Harbour",
    scenes: [
      { time: "19 March 1945 · morning", place: "Kure", view: "sea", mark: null, title: "What is left of the fleet.", body: "Kure held the battleships Yamato, Haruna, Hyūga and Ise, the carriers Amagi and Katsuragi and the cruiser Ōyodo. Helldivers and Avengers dived through heavy anti-aircraft fire." },
      { time: "19 March 1945", place: "Kure", view: "sky", mark: null, title: "Damaged, not sunk.", body: "Flak brought down 11 Helldivers and 2 Avengers. Several warships were damaged; none was sunk." },
    ],
  },
  {
    mission: "kure-last", campaign: "kure", chapter: "III", name: "Hold the Sky",
    scenes: [
      { time: "19 March 1945 · 07:08", place: "Off Shikoku", view: "sea", mark: null, title: "The fleet is hit back.", body: "Japanese aircraft found the carriers. At 07:08 two bombs hit Franklin as she launched her second strike. Hundreds of her crew were killed." },
      { time: "19 March 1945", place: "Over the Inland Sea", view: "sky", mark: null, title: "The day's count.", body: "In the fighter battles of the day, 25 Japanese and 14 American aircraft were shot down. US troops landed on Okinawa less than two weeks later." },
    ],
  },
  {
    mission: "boden-asch", campaign: "bodenplatte", chapter: "I", name: "Asch",
    scenes: [
      { time: "1 January 1945", place: "The Low Countries", view: "sky", mark: null, title: "Operation Bodenplatte.", body: "On New Year's morning the Luftwaffe sent hundreds of fighters at low level against Allied airfields in Belgium, the Netherlands and France, all at once." },
      { time: "1 January 1945", place: "Asch, Belgium", view: "sky", mark: null, title: "Caught taking off.", body: "At Asch, JG 11's Fw 190s and Bf 109s arrived as American fighters were getting airborne. The Americans claimed 35 victories and lost one P-47." },
    ],
  },
  {
    mission: "boden-eindhoven", campaign: "bodenplatte", chapter: "II", name: "Eindhoven",
    scenes: [
      { time: "1 January 1945", place: "Eindhoven", view: "sky", mark: null, title: "More than a dozen airfields.", body: "Eindhoven, Volkel, Brussels, Antwerp, St. Trond and others were hit within the same hour. Hundreds of Allied aircraft were destroyed or damaged on the ground." },
      { time: "1 January 1945", place: "The Low Countries", view: "sky", mark: null, title: "Aircraft, not pilots.", body: "Most of the Allied losses were aircraft parked on the ground, and aircraft could be replaced." },
    ],
  },
  {
    mission: "boden-home", campaign: "bodenplatte", chapter: "III", name: "Hangover Raid",
    scenes: [
      { time: "1 January 1945", place: "Over the front", view: "sky", mark: null, title: "The way home.", body: "Many raiders were shot down on the way home, some by their own anti-aircraft guns, which had not been told about the operation." },
      { time: "1 January 1945", place: "Germany", view: "sky", mark: null, title: "A cost it could not pay.", body: "213 German pilots were killed, missing or captured, with 21 more wounded. The Luftwaffe never mounted an attack on this scale again." },
    ],
  },
  {
    mission: "korea-first", campaign: "korea", chapter: "I", name: "First Jet Fight",
    scenes: [
      { time: "November 1950", place: "North Korea", view: "sky", mark: null, title: "A new fighter appears.", body: "In late 1950 the Soviet-built MiG-15 appeared over Korea and attacked the B-29s and their escorts. The first F-86 Sabres reached Kimpo near Seoul on 15 December." },
      { time: "17 December 1950", place: "Near Sinuiju", view: "sky", mark: null, title: "Swept wing against swept wing.", body: "The Sabres flew slowly to lure the MiGs up. Col. Bruce Hinton of the 336th claimed a MiG about ten miles south-east of Sinuiju, in the first known fight between swept-wing jets." },
    ],
  },
  {
    mission: "korea-black-thursday", campaign: "korea", chapter: "II", name: "Black Thursday",
    scenes: [
      { time: "23 October 1951", place: "Namsi", view: "sky", mark: null, title: "The bombers come north.", body: "A formation of B-29s with fighter escort headed for the new airfield at Namsi. A large force of MiGs came up from across the Yalu to meet them." },
      { time: "23 October 1951", place: "MiG Alley", view: "sky", mark: null, title: "Black Thursday.", body: "Several B-29s were lost or badly damaged. Soon afterwards, daylight B-29 raids into MiG Alley stopped." },
    ],
  },
  {
    mission: "korea-honchos", campaign: "korea", chapter: "III", name: "Honchos",
    scenes: [
      { time: "1951-1953", place: "The Yalu River", view: "sky", mark: null, title: "MiG Alley.", body: "The north-west corner of Korea along the Yalu became MiG Alley. MiGs climbed from bases across the river in China, where UN pilots were not allowed to follow." },
      { time: "1953", place: "Korea", view: "sky", mark: null, title: "Two sets of numbers.", body: "The US credited Sabre pilots with almost 800 victories for fewer than 80 Sabres lost. Soviet and Chinese records dispute these figures." },
    ],
  },
  {
    mission: "hanoi-first-night", campaign: "hanoi", chapter: "I", name: "18 December",
    scenes: [
      { time: "18 December 1972", place: "Hanoi", view: "sky", mark: null, title: "The B-52s come.", body: "On the night of 18 December waves of B-52s began bombing targets around Hanoi and Haiphong. The US called it Linebacker II; Vietnam calls it Điện Biên Phủ trên không." },
      { time: "December 1972", place: "Hanoi", view: "sky", mark: null, title: "Fighters and missiles together.", body: "MiG pilots shadowed the bomber streams and passed their height to the missile batteries on the ground." },
    ],
  },
  {
    mission: "hanoi-yen-vien", campaign: "hanoi", chapter: "III", name: "Yen Vien",
    scenes: [
      { time: "December 1972", place: "Yên Viên", view: "sky", mark: null, title: "Night after night.", body: "The raids went on almost every night, against rail yards like Yên Viên, depots, power plants and airfields." },
      { time: "24 December 1972", place: "Hanoi", view: "sky", mark: null, title: "A pause for Christmas.", body: "By the pause for Christmas, eleven B-52s had been shot down. The bombers changed their tactics and came back on 26 December." },
    ],
  },
  {
    mission: "hanoi-27-december", campaign: "hanoi", chapter: "V", name: "27 December",
    scenes: [
      { time: "27 December 1972", place: "Over north-west Vietnam", view: "sky", mark: null, title: "Phạm Tuân's night.", body: "Vietnam credits MiG-21 pilot Phạm Tuân with shooting down a B-52 that night. US records attribute their B-52 losses to missiles." },
      { time: "29 December 1972", place: "Hanoi", view: "sky", mark: null, title: "The raids end.", body: "The bombing ended on 29 December. US records list 15 B-52s lost; Vietnam's count is higher. The Paris Peace Accords were signed a month later." },
    ],
  },
  {
    mission: "aurora-whiteout", campaign: "aurora", chapter: "I", name: "Whiteout",
    scenes: [
      { time: "2081", place: "The polar ice", view: "sky", mark: null, title: "The swarm wakes.", body: "A drone swarm built to map the ice stopped answering its makers. Then it started building more of itself." },
    ],
  },
  {
    mission: "aurora-relay", campaign: "aurora", chapter: "II", name: "Relay Station",
    scenes: [
      { time: "2081", place: "Relay Station Nord", view: "sky", mark: null, title: "The last link.", body: "The relay on the ice is all that connects the northern towns to the south. The swarm has worked that out." },
    ],
  },
  {
    mission: "aurora-hive", campaign: "aurora", chapter: "III", name: "The Hive",
    scenes: [
      { time: "2081", place: "Under the aurora", view: "sky", mark: null, title: "The queen.", body: "Something large is moving under the aurora, and the swarm is gathering around it." },
    ],
  },
  {
    mission: "neon-rush-hour", campaign: "neon", chapter: "I", name: "Rush Hour",
    scenes: [
      { time: "2099", place: "New Kaigan", view: "sky", mark: null, title: "Over the city.", body: "The swarm crossed the sea in one night. By morning it was in the skyways of New Kaigan." },
    ],
  },
  {
    mission: "neon-arcology", campaign: "neon", chapter: "II", name: "Arcology",
    scenes: [
      { time: "2099", place: "The central arcology", view: "sky", mark: null, title: "Ten million people.", body: "Hive carriers are heading for the arcology at the city's heart. It holds ten million people." },
    ],
  },
  {
    mission: "neon-crown", campaign: "neon", chapter: "III", name: "Neon Crown",
    scenes: [
      { time: "2099", place: "New Kaigan", view: "sky", mark: null, title: "Hold until dawn.", body: "The city's shields need one more minute to come up. Hold the sky until they do." },
    ],
  },
  {
    mission: "pearl-nevada", campaign: "pearl", chapter: "IV", name: "Nevada's Run",
    scenes: [
      { time: "7 December 1941 · second wave", place: "The harbour channel", view: "sea", mark: null, title: "One battleship under way.", body: "Nevada was the only battleship to get under way. Second-wave dive bombers went after her, hoping to sink her in the channel and block the harbour. Her crew beached her at Hospital Point instead." },
    ],
  },
  {
    mission: "pearl-no-third-wave", campaign: "pearl", chapter: "V", name: "No Third Wave",
    scenes: [
      { time: "7 December 1941 · afternoon", place: "North of Oahu", view: "sea", mark: null, title: "The carriers turn away.", body: "By early afternoon the Japanese carriers had recovered their aircraft. Admiral Nagumo decided against a third strike and turned for home. The fuel tanks and repair yards at Pearl Harbor were left untouched." },
    ],
  },
  {
    mission: "kure-july", campaign: "kure", chapter: "IV", name: "Kure, July",
    scenes: [
      { time: "24 and 28 July 1945", place: "Kure", view: "sea", mark: null, title: "The carriers come back.", body: "US carrier aircraft returned to Kure in July. The battleships Haruna, Ise and Hyūga and the carrier Amagi were sunk or left resting on the harbour bottom." },
    ],
  },
  {
    mission: "kure-bungo", campaign: "kure", chapter: "V", name: "Bungo Strait",
    scenes: [
      { time: "24 July 1945", place: "Bungo Strait", view: "sky", mark: null, title: "The veterans go up.", body: "The 343rd met the American fighters over the Bungo Strait. It lost several of its most experienced pilots that day, and there was no one left to replace them." },
    ],
  },
  {
    mission: "boden-ardennes", campaign: "bodenplatte", chapter: "IV", name: "Over the Ardennes",
    scenes: [
      { time: "January 1945", place: "The Ardennes", view: "sky", mark: null, title: "Clear skies over the Bulge.", body: "Through January, whenever the weather allowed, Allied fighter-bombers attacked the German forces pulling back out of the Battle of the Bulge." },
    ],
  },
  {
    mission: "boden-jets", campaign: "bodenplatte", chapter: "V", name: "Schwalbe",
    scenes: [
      { time: "Early 1945", place: "Over Germany", view: "sky", mark: null, title: "The first jet fighter.", body: "The Me 262 was the first jet fighter in combat and much faster than any Allied fighter. Allied pilots learned to catch it as it slowed down to take off or land." },
    ],
  },
  {
    mission: "korea-suiho", campaign: "korea", chapter: "IV", name: "Suiho Dam",
    scenes: [
      { time: "23 June 1952", place: "The Yalu", view: "sky", mark: null, title: "Turning out the lights.", body: "Hundreds of US Air Force, Navy and Marine aircraft attacked the Sui-ho hydroelectric plant on the Yalu and other power stations in the North. Sabres flew cover against the MiGs." },
    ],
  },
  {
    mission: "korea-last-summer", campaign: "korea", chapter: "V", name: "Last Summer",
    scenes: [
      { time: "1953", place: "MiG Alley", view: "sky", mark: null, title: "The last aces.", body: "Captain Joseph McConnell became the top US ace of the war in May 1953 with 16 victories. The armistice was signed on 27 July 1953." },
    ],
  },
  {
    mission: "hanoi-20-december", campaign: "hanoi", chapter: "II", name: "20 December",
    scenes: [
      { time: "20 December 1972", place: "Hanoi", view: "sky", mark: null, title: "The worst night for the bombers.", body: "On the third night the B-52s flew the same routes and timing as before. Six of them were shot down, more than on any other night of the campaign." },
    ],
  },
  {
    mission: "hanoi-26-december", campaign: "hanoi", chapter: "IV", name: "26 December",
    scenes: [
      { time: "26 December 1972", place: "Hanoi and Haiphong", view: "sky", mark: null, title: "Fifteen minutes.", body: "After the Christmas pause, 120 B-52s struck Hanoi and Haiphong within about fifteen minutes, coming in from several directions at once." },
    ],
  },
  {
    mission: "aurora-storm", campaign: "aurora", chapter: "IV", name: "Polar Storm",
    scenes: [
      { time: "2081", place: "Relay Station Nord", view: "sky", mark: null, title: "Weather as a weapon.", body: "The swarm has learned to hide in storms. The relay picks it up only when it is already overhead." },
    ],
  },
  {
    mission: "aurora-crown", campaign: "aurora", chapter: "V", name: "Crown of Ice",
    scenes: [
      { time: "2081", place: "The pole", view: "sky", mark: null, title: "A second queen.", body: "The first queen was not the last. The second is bigger, and every drone left on the ice is around her." },
    ],
  },
  {
    mission: "neon-blackout", campaign: "neon", chapter: "IV", name: "Blackout",
    scenes: [
      { time: "2099", place: "New Kaigan", view: "sky", mark: null, title: "The lights go out.", body: "The swarm cut the city's power at midnight. Only the arcology still has its lights on, and the swarm is heading for them." },
    ],
  },
  {
    mission: "neon-last-light", campaign: "neon", chapter: "V", name: "Last Light",
    scenes: [
      { time: "2099", place: "Above the arcology", view: "sky", mark: null, title: "Everything it has left.", body: "The swarm has thrown everything it has left at the city, its queen included. Ten million people are watching the sky." },
    ],
  },
];

const chapterFor = (mission) => STORY.find((c) => c.mission === MISSIONS[mission]?.id);

// The scenes a mission's film shows: the campaign's disclaimer before its first mission, then that mission's chapter.
export function filmFor(mission) {
  const chapter = chapterFor(mission);
  if (!chapter) return [];
  const first = missionsOf(chapter.campaign)[0]?.index === mission;
  // `key` lets the interface find a scene's translation (i18n.js tc("scenes") / tc("disclaimers"))
  return [...(first ? [{ ...STORY_DISCLAIMERS[chapter.campaign], key: `disc:${chapter.campaign}` }] : []), ...chapter.scenes.map((s, k) => ({ ...s, key: `${chapter.mission}#${k}`, chapter: chapter.chapter, chapterName: chapter.name }))];
}
export { chapterFor };
