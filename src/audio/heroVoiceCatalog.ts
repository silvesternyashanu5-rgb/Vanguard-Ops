export type HeroVoiceCategory = 'ultimate' | 'transform' | 'kill_quip';

export type GeminiVoicePreset = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export interface HeroVoiceLineSpec {
  text: string;
  style: string;
  category: HeroVoiceCategory;
}

export interface HeroAiVoicePersona {
  operatorId: string;
  voice: GeminiVoicePreset;
  personaName: string;
  lines: Record<string, HeroVoiceLineSpec>;
  prefetchKeys: string[];
}

/**
 * Shared allowlist & voice direction catalog for the top 8 heroes.
 * Original anime- and movie-inspired personas (no real voice actor cloning).
 * Used on both the server TTS proxy (/api/voice/:operatorId/:lineKey) and client mixer.
 */
export const TOP_8_HERO_VOICES: Record<string, HeroAiVoicePersona> = {
  saitama: {
    operatorId: 'saitama',
    voice: 'Charon',
    personaName: 'Deadpan Hero Turning Explosive',
    lines: {
      tier0_callout: {
        text: 'Killer Move... Serious Series...',
        style: 'Completely calm, unbothered, flat deadpan baritone with steady quiet focus.',
        category: 'ultimate',
      },
      tier0_scream: {
        text: '<breath> SERIOUS PUNCH!',
        style: 'Sudden thunderous, booming martial arts shout snapping from deadpan calm into earth-shattering heroic force.',
        category: 'ultimate',
      },
      tier1_scream: {
        text: '<breath> TERRA SERIOUS PUNCH!',
        style: 'Deep booming explosive warrior shout shaking the air.',
        category: 'ultimate',
      },
      tier2_scream: {
        text: '<breath> SERIOUS BLAST!',
        style: 'Sharp fierce explosive shout overflowing with kinetic power.',
        category: 'ultimate',
      },
      tier3_scream: {
        text: '<breath> SERIOUS TABLE FLIP!',
        style: 'Massive earth-shattering triumphant hero shout.',
        category: 'ultimate',
      },
      tier4_scream: {
        text: '<breath> OMNI SERIOUS PUNCH!',
        style: 'Colossal resonant martial arts bellow.',
        category: 'ultimate',
      },
      tier5_scream: {
        text: '<breath> SUPERNOVA SERIOUS PUNCH!',
        style: 'Overwhelming final bellow echoing with limitless strength.',
        category: 'ultimate',
      },
      tier0: {
        text: 'Killer Move... Serious Series... <breath> Serious Punch!',
        style: 'Start completely calm, bored, and flat deadpan, then drop suddenly into a booming, thunderous martial arts shout on Serious Punch.',
        category: 'ultimate',
      },
      tier1: {
        text: 'Limiter broken. Serious Series... Serious Punch!',
        style: 'Calm low baritone shifting instantly into explosive, earth-shaking intensity.',
        category: 'ultimate',
      },
      tier2: {
        text: 'Okay, getting serious now. Serious Blast!',
        style: 'Casual unbothered start escalating rapidly into fierce heroic projection.',
        category: 'ultimate',
      },
      tier3: {
        text: 'Serious Series... Serious Table Flip!',
        style: 'Deep grounded calm flipping into massive shattering power.',
        category: 'ultimate',
      },
      tier4: {
        text: 'Omni-Directional... Serious Punch!',
        style: 'Focused quiet whisper expanding into a colossal resonant shout.',
        category: 'ultimate',
      },
      tier5: {
        text: 'That is enough. Serious Punch!',
        style: 'Cold stoic deadpan followed by an overwhelming final bellow.',
        category: 'ultimate',
      },
      special: {
        text: 'Consecutive... Normal Punches!',
        style: 'Fast, crisp, effortlessly casual rapid-fire delivery.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Guess I should try a little harder.',
        style: 'Quiet, relaxed, slightly bored deadpan sigh with hidden power underneath.',
        category: 'transform',
      },
      transform_2: {
        text: 'Whoa, okay... now I am warmed up.',
        style: 'Light casual tone snapping into firm determination.',
        category: 'transform',
      },
      kill_1: {
        text: 'Oh... one punch again?',
        style: 'Surprised, mildly disappointed deadpan hero tone.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Nice try. Almost broke a sweat.',
        style: 'Relaxed, dryly humorous, effortless confidence.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['tier0_callout', 'tier0_scream'],
  },

  son_goku: {
    operatorId: 'son_goku',
    voice: 'Puck',
    personaName: 'High-Energy Martial Arts Warrior',
    lines: {
      kamehameha_callout: {
        text: 'Ka... me... ha... me...',
        style: 'Iconic slow rhythmic rising martial arts charge building extreme breathless tension syllable by syllable.',
        category: 'ultimate',
      },
      kamehameha_scream: {
        text: '<gasp> HAAAAAAAA!!',
        style: 'Maximum volume, explosive, piercing anime warrior energy blast scream unleashed with overwhelming power.',
        category: 'ultimate',
      },
      super_callout: {
        text: 'I will not hold back anymore! Feel this!',
        style: 'Fierce determined anime fighter powering up through heavy energy pressure.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<gasp> AAAAAAH! SUPER SAIYAN!!',
        style: 'Soaring, ferocious, adrenaline-drenched warrior transformation roar at peak intensity.',
        category: 'ultimate',
      },
      spirit_bomb_callout: {
        text: 'Everyone! Lend me your energy right now!',
        style: 'Urgent, bright, determined hero calling out to allies.',
        category: 'ultimate',
      },
      spirit_bomb_scream: {
        text: '<breath> Take this... SPIRIT BOOOOMB!!',
        style: 'Explosive triumphant energy-release battle scream.',
        category: 'ultimate',
      },
      super: {
        text: '<gasp> Aaaaah! This is... Super Saiyan awakening!',
        style: 'High-energy passionate anime warrior erupting from sharp breath into a soaring, roaring power-up shout.',
        category: 'ultimate',
      },
      kamehameha: {
        text: 'Ka... me... ha... me... <breath> HAAAA!',
        style: 'Iconic slow rhythmic rising charge building extreme tension, ending in a massive piercing heroic energy blast scream.',
        category: 'ultimate',
      },
      spirit_bomb: {
        text: 'Everyone, share your energy with me! Spirit Bomb!',
        style: 'Bright determined pleading cry exploding into triumphant booming power.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Here I go! Breaking past my limits!',
        style: 'Bright, fiery, breathless determination climbing sharply in energy.',
        category: 'transform',
      },
      transform_2: {
        text: 'I can feel the power surging! Aaaah!',
        style: 'Excited fierce anime warrior roar bursting with adrenaline.',
        category: 'transform',
      },
      kill_1: {
        text: 'Whoo! That was a great fight!',
        style: 'Cheerful, pumped-up, upbeat victorious martial artist.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Train harder and come back stronger!',
        style: 'Friendly energetic confident tone with a slight grin.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['kamehameha_callout', 'kamehameha_scream'],
  },

  satoru_gojo: {
    operatorId: 'satoru_gojo',
    voice: 'Zephyr',
    personaName: 'Cool Playful Unstoppable Genius',
    lines: {
      super_callout: {
        text: 'Nine ropes. Polarized light. <laugh> Crow and declaration...',
        style: 'Playful, effortless, silky teasing genius floating with absolute confidence.',
        category: 'ultimate',
      },
      super_scream: {
        text: 'Imaginary Technique... HOLLOW PURPLE!!',
        style: 'Sudden chilling, commanding, echoing detonation shout dripping with overwhelming authority.',
        category: 'ultimate',
      },
      super: {
        text: 'Nine ropes. Polarized light. <laugh> Hollow... Purple!',
        style: 'Smooth, effortless, playfully teasing baritone shifting smoothly into chilling absolute precision on Hollow Purple.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Relax... I am the strongest around here.',
        style: 'Laid-back, charming, smirking casual confidence with crisp articulation.',
        category: 'transform',
      },
      transform_2: {
        text: 'Eyes open. Infinity unlocked.',
        style: 'Cool calm composed edge with hypnotic silky authority.',
        category: 'transform',
      },
      kill_1: {
        text: 'Too slow! Try touching Infinity next time.',
        style: 'Light, breezy, playful mocking grin.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Huh... already over? That was easy.',
        style: 'Effortlessly amused, laid-back cool.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  yuji_itadori: {
    operatorId: 'yuji_itadori',
    voice: 'Puck',
    personaName: 'Fiery Gritty Young Brawler',
    lines: {
      super_callout: {
        text: 'Lock in! Pour every ounce of cursed energy right here...',
        style: 'Gritty, intense, breathless young brawler focusing through rising adrenaline.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<gasp> SPARKS OF BLACK... BLACK FLAAASH!!',
        style: 'Raw, explosive, hoarse anime impact scream bursting at full force.',
        category: 'ultimate',
      },
      shrine_callout: {
        text: 'No holding back now! Domain Expansion...',
        style: 'Fierce urgent determined brawler building overwhelming pressure.',
        category: 'ultimate',
      },
      shrine_scream: {
        text: '<breath> MALEVOLENT SHRIIINE!!',
        style: 'Fierce earth-shaking battle cry exploding with dark red energy.',
        category: 'ultimate',
      },
      super: {
        text: '<breath> Focus everything! Sparks of black... Black Flash!',
        style: 'Raw gritty teenage anime fighter pouring intense grit and desperate adrenaline into an explosive impact scream.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Cursed energy locked in! Let us finish this!',
        style: 'Fierce urgent determined brawler with punching rhythm.',
        category: 'transform',
      },
      transform_2: {
        text: 'I will not lose! Bring it on!',
        style: 'Hot-blooded, defiant, electric determination.',
        category: 'transform',
      },
      kill_1: {
        text: 'Right on the beat! Boom!',
        style: 'Pumped-up adrenaline rush, punchy youthful hype.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Did you feel that hit? Black Flash!',
        style: 'Energetic gritty fighter shouting with fierce victory.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  silvester_jais: {
    operatorId: 'silvester_jais',
    voice: 'Fenrir',
    personaName: 'Supreme Cosmic Sovereign',
    lines: {
      super_callout: {
        text: 'Fifteen forms converge... witness absolute sovereignty!',
        style: 'Deep, calm, regal cosmic emperor speaking with crushing gravity.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> OMEGA APOCALYPSE!!',
        style: 'Thunderous, booming sovereign roar shaking the heavens.',
        category: 'ultimate',
      },
      super: {
        text: 'Witness absolute sovereignty! <breath> Omega Apocalypse!',
        style: 'Deep commanding regal voice echoing with cosmic dominance and thunderous finality.',
        category: 'ultimate',
      },
      singularity: {
        text: 'Time bends before my will. Singularity!',
        style: 'Slow, deliberate, unstoppable royal power dropping deeply on Singularity.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Another crown awakens. Bow before me.',
        style: 'Majestic low commanding tone radiating calm supreme dominance.',
        category: 'transform',
      },
      transform_2: {
        text: 'Reality shifts at my command!',
        style: 'Epic sovereign proclamation brimming with cosmic electricity.',
        category: 'transform',
      },
      kill_1: {
        text: 'Absolute. Not a contest.',
        style: 'Cold poised sovereign dismissal.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Kneel. Another realm conquered.',
        style: 'Deep imperial authority with resonant gravitas.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  maxwell_shodron: {
    operatorId: 'maxwell_shodron',
    voice: 'Charon',
    personaName: 'Grand Archmage of the Aether',
    lines: {
      super_callout: {
        text: 'Arcane, Fire, Lightning, Frost, Void... reality is ink in my quill...',
        style: 'Poised, resonant grand archmage chanting with rising elemental power.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> ARCANE NOVA — CATACLYSM!!',
        style: 'Commanding, soaring sorcerer climax shout erupting into cosmic thunder.',
        category: 'ultimate',
      },
      super: {
        text: 'Five elements align! Behold... the Arcane Nova!',
        style: 'Poised, dramatic, resonant sorcerer voice swelling from mystical incantation to grand explosive majesty.',
        category: 'ultimate',
      },
      chrono: {
        text: 'Chronos Stasis... freeze in place!',
        style: 'Crisp commanding mystical spellcast with icy precision.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'The Aether answers my call.',
        style: 'Calm refined scholarly sorcerer tone charged with arcane wonder.',
        category: 'transform',
      },
      transform_2: {
        text: 'Shifting elements. Feel the surge!',
        style: 'Measured confident arcane master building power.',
        category: 'transform',
      },
      kill_1: {
        text: 'Written out of reality.',
        style: 'Cool, enigmatic, poetic sorcerer cadence.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Pure arcane precision.',
        style: 'Smooth confident mystical satisfaction.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  superman: {
    operatorId: 'superman',
    voice: 'Charon',
    personaName: 'Warm Heroic Steel Baritone',
    lines: {
      super_callout: {
        text: 'Yellow sun at full power... heat vision locked on...',
        style: 'Warm, noble, unwavering heroic movie baritone swelling with solar intensity.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> SOLAR FLAAARE!!',
        style: 'Fierce, resonant, heroic battle cry purging supernova solar energy.',
        category: 'ultimate',
      },
      super: {
        text: 'Heat vision locked... <breath> Solar Flare!',
        style: 'Warm, noble, unwavering heroic movie baritone rising into blinding solar intensity.',
        category: 'ultimate',
      },
      breath: {
        text: 'Hold steady. Arctic Super Breath!',
        style: 'Clear steady protector voice projecting heroic command.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Solar reserves rising. I am ready.',
        style: 'Calm reassuring strength with quiet steel beneath.',
        category: 'transform',
      },
      transform_2: {
        text: 'Never backing down. Up, up, and away!',
        style: 'Bright uplifting fearless heroic conviction.',
        category: 'transform',
      },
      kill_1: {
        text: 'Stand down. This fight is over.',
        style: 'Gentle yet firm unshakable hero authority.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Stay down for your own good.',
        style: 'Steady principled champion tone.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  thor_odinson: {
    operatorId: 'thor_odinson',
    voice: 'Fenrir',
    personaName: 'Thunderous Warrior King',
    lines: {
      super_callout: {
        text: 'Skies of Asgard... answer my call!',
        style: 'Booming, proud mythic thunder king summoning a colossal storm.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> BIFROST GOD BLAAAST!!',
        style: 'Massive, gravelly, triumphant warrior king battle roar over roaring thunder.',
        category: 'ultimate',
      },
      super: {
        text: 'By the storm of Asgard... <breath> Bifrost God Blast!',
        style: 'Booming, larger-than-life warrior king bellowing triumphantly over roaring thunder.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'The skies answer my hammer!',
        style: 'Jubilant, booming, storm-charged warrior pride.',
        category: 'transform',
      },
      transform_2: {
        text: 'Lightning courses through me! Hah!',
        style: 'Fierce hearty thunder god war-cry with gravelly delight.',
        category: 'transform',
      },
      kill_1: {
        text: 'Bring me another challenger!',
        style: 'Boisterous triumphant roaring warrior battle spirit.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Struck down by thunder!',
        style: 'Proud resonant mythic champion declaration.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  the_flash: {
    operatorId: 'the_flash',
    voice: 'Puck',
    personaName: 'Quippy Light-Speed Hero',
    lines: {
      super_callout: {
        text: 'Speed Force spinning up... try to keep up!',
        style: 'Fast, upbeat, razor-sharp heroic excitement crackling with electric energy.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> SPEED FORCE TORNADOOO!!',
        style: 'Explosive, supersonic heroic shout swirling with lightning and roaring wind.',
        category: 'ultimate',
      },
      super: {
        text: 'Hold on tight! <breath> Speed Force Tornado!',
        style: 'Quick-witted energetic young hero bursting into a roaring lightspeed vortex.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Let us turn up the speed a notch.',
        style: 'Breezy, confident, playful heroic grin.',
        category: 'transform',
      },
      transform_2: {
        text: 'Lightning in my veins! Catch me if you can!',
        style: 'Upbeat kinetic adrenaline burst.',
        category: 'transform',
      },
      kill_1: {
        text: 'Blink and you missed it!',
        style: 'Cheerful, witty, fast-talking victory quip.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Still got time for a snack.',
        style: 'Lighthearted effortless humor.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  iron_man: {
    operatorId: 'iron_man',
    voice: 'Charon',
    personaName: 'Witty Armored Genius',
    lines: {
      super_callout: {
        text: 'Routing all Arc Reactor power to the shoulder cannon...',
        style: 'Sharp, sarcastic, charismatic genius calm locking on target.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> PROTON CANNON... FIRE!!',
        style: 'Bold commanding action-hero call cutting cleanly over heavy artillery fire.',
        category: 'ultimate',
      },
      super: {
        text: 'Maximum reactor output. <breath> Proton Cannon, fire!',
        style: 'Smooth confident tech-billionaire wit snapping into intense command.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Armor online. Power at four hundred percent.',
        style: 'Crisp, sleek, lightly amused genius confidence.',
        category: 'transform',
      },
      transform_2: {
        text: 'Let us see what this upgrade can do.',
        style: 'Charismatic poised swagger.',
        category: 'transform',
      },
      kill_1: {
        text: 'And that is why I do not miss.',
        style: 'Dry, witty, effortless satisfaction.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Mark that one down as a clean win.',
        style: 'Smooth confident banter.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  doctor_strange: {
    operatorId: 'doctor_strange',
    voice: 'Fenrir',
    personaName: 'Composed Sorcerer Supreme',
    lines: {
      super_callout: {
        text: 'Step into the Mirror Dimension... Crimson Bands, bind!',
        style: 'Measured, velvety, commanding mystical authority.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> BY THE EYE OF AGAMOTTO!!',
        style: 'Resonant, echoing sorcerer decree booming across dimensions.',
        category: 'ultimate',
      },
      super: {
        text: 'Mirror Dimension locked. <breath> By the Eye of Agamotto!',
        style: 'Calm intellectual sorcerer rising smoothly into timeless mythic majesty.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Reality bends to my discipline.',
        style: 'Calm, sharp, scholarly mystic composure.',
        category: 'transform',
      },
      transform_2: {
        text: 'The Eldritch arts are awakened.',
        style: 'Deep resonant ceremonial command.',
        category: 'transform',
      },
      kill_1: {
        text: 'I saw fourteen million outcomes. None favored you.',
        style: 'Poised, dryly decisive mystic brilliance.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Balance is restored.',
        style: 'Quiet, authoritative finality.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  green_lantern: {
    operatorId: 'green_lantern',
    voice: 'Charon',
    personaName: 'Resolute Emerald Corps Ace',
    lines: {
      super_callout: {
        text: 'In brightest day, in blackest night... no evil shall escape my sight...',
        style: 'Steady, courageous, unbreakable pilot baritone building fierce willpower.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> BEWARE MY POWER!!',
        style: 'Booming triumphant heroic oath cry echoing with hard-light energy.',
        category: 'ultimate',
      },
      super: {
        text: 'Willpower locked. <breath> Beware my power!',
        style: 'Confident fearless ring-bearer rising into full emerald intensity.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Ring charged. Ready to build.',
        style: 'Crisp, confident, brave pilot readiness.',
        category: 'transform',
      },
      transform_2: {
        text: 'Fear has no power here.',
        style: 'Firm unshakable determination.',
        category: 'transform',
      },
      kill_1: {
        text: 'Sector clear. Next target.',
        style: 'Cool ace pilot confidence.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Green Lantern out.',
        style: 'Clean triumphant sign-off.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  shazam_champion: {
    operatorId: 'shazam_champion',
    voice: 'Puck',
    personaName: 'Joyful Thunder Champion',
    lines: {
      super_callout: {
        text: 'Wisdom of Solomon, power of Zeus... here it comes...',
        style: 'Bright, heroic, awestruck champion voice charging raw storm power.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> SHAZAAAAM!!',
        style: 'Earth-splitting mythic shout summoning living golden lightning.',
        category: 'ultimate',
      },
      super: {
        text: 'Feel the living lightning! <breath> Shazam!',
        style: 'Spirited bold young-at-heart hero bursting into booming thunder.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Okay, that lightning never gets old!',
        style: 'Upbeat playful superhero excitement.',
        category: 'transform',
      },
      transform_2: {
        text: 'Champion mode, engaged!',
        style: 'Bright eager heroic energy.',
        category: 'transform',
      },
      kill_1: {
        text: 'Whoa! Did you see that bolt?',
        style: 'Excited grin, youthful triumph.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Boom! Thunder delivered.',
        style: 'Playful cheerful confidence.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  batman: {
    operatorId: 'batman',
    voice: 'Fenrir',
    personaName: 'Gravelly Shadow Detective',
    lines: {
      super_callout: {
        text: 'Lights out. Release the swarm...',
        style: 'Low, raspy, ice-cold tactical whisper radiating absolute control.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> BATMOBILE... FULL THROTTLE!!',
        style: 'Sharp gravelly command cutting cleanly through roaring jet engines.',
        category: 'ultimate',
      },
      super: {
        text: 'Lights out. <breath> Release the bats!',
        style: 'Gravelly brooding vigilante calm with razor finality.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'I am the shadows.',
        style: 'Deep quiet menacing calm.',
        category: 'transform',
      },
      transform_2: {
        text: 'Countermeasures online.',
        style: 'Cold disciplined strategist tone.',
        category: 'transform',
      },
      kill_1: {
        text: 'Stay down. Gotham stays safe.',
        style: 'Grim decisive vigilante finality.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Calculated. Finished.',
        style: 'Quiet unflinching authority.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  wonder_woman: {
    operatorId: 'wonder_woman',
    voice: 'Kore',
    personaName: 'Noble Amazonian Warrior',
    lines: {
      super_callout: {
        text: 'By the Lasso of Truth and the wrath of Olympus...',
        style: 'Regal, fierce, resonant warrior-princess commanding divine power.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> FOR THEMYSCIRAAA!!',
        style: 'Soaring fierce Amazonian battle cry exploding as bracelets clash.',
        category: 'ultimate',
      },
      super: {
        text: 'Feel the wrath of Zeus! <breath> For Themyscira!',
        style: 'Noble commanding strength igniting into furious mythic thunder.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Stand with honor, or fall.',
        style: 'Calm majestic warrior resolve.',
        category: 'transform',
      },
      transform_2: {
        text: 'The gods guide my shield.',
        style: 'Bold proud mythic conviction.',
        category: 'transform',
      },
      kill_1: {
        text: 'Truth always prevails.',
        style: 'Poised triumphant warrior grace.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'You fought bravely. Rest now.',
        style: 'Honorable noble respect.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  aquaman: {
    operatorId: 'aquaman',
    voice: 'Fenrir',
    personaName: 'Boisterous Ocean King',
    lines: {
      super_callout: {
        text: 'Rise, tides of Atlantis... answer your king...',
        style: 'Deep, rugged, commanding sea-king rumble echoing over crashing waves.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> ATLANTEAN RAAAGE!!',
        style: 'Massive, roaring king-of-the-seas war cry unleashing the tsunami.',
        category: 'ultimate',
      },
      super: {
        text: 'The seven seas obey me! <breath> Atlantean Rage!',
        style: 'Bold swaggering ocean monarch exploding into fierce royal power.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Time to make some waves.',
        style: 'Rugged, cocky, fearless king energy.',
        category: 'transform',
      },
      transform_2: {
        text: 'You are in my ocean now!',
        style: 'Booming hearty royal grin.',
        category: 'transform',
      },
      kill_1: {
        text: 'Dragged straight to the deep.',
        style: 'Satisfied rugged monarch growl.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Yeah, that tide hits hard.',
        style: 'Boisterous triumphant laugh.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  spider_man: {
    operatorId: 'spider_man',
    voice: 'Puck',
    personaName: 'Quick-Witted Web Acrobat',
    lines: {
      super_callout: {
        text: 'Alright, Iron Spider waldoes online... watch out below!',
        style: 'Fast, upbeat, youthful hero banter bursting with kinetic agility.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> MAXIMUM SPIDER!!',
        style: 'Explosive, bright, determined mid-air battle cry launching a web-zip barrage.',
        category: 'ultimate',
      },
      super: {
        text: 'Web-storm locked! <breath> Maximum Spider!',
        style: 'Playful adrenaline surging into sharp acrobatic impact.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Suit sensors humming. Lets swing.',
        style: 'Bright confident friendly-neighborhood energy.',
        category: 'transform',
      },
      transform_2: {
        text: 'Spider-sense says... time to go big!',
        style: 'Lighthearted quick grin under pressure.',
        category: 'transform',
      },
      kill_1: {
        text: 'All wrapped up!',
        style: 'Cheeky cheerful victory quip.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'With great power comes great timing.',
        style: 'Warm witty youthful confidence.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  scarlet_witch: {
    operatorId: 'scarlet_witch',
    voice: 'Kore',
    personaName: 'Chaos Magic Sovereign',
    lines: {
      super_callout: {
        text: 'You have broken the rules of this reality...',
        style: 'Haunting, quiet, intensely controlled sorceress murmur vibrating with dark power.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> PURE CHAOS — REALITY ERASURE!!',
        style: 'Shattering, majestic crimson climax echoing with eerie harmonic force.',
        category: 'ultimate',
      },
      super: {
        text: 'The Hex is mine! <breath> Reality Erasure!',
        style: 'Intense tragic majesty erupting into overwhelming scarlet fury.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Chaos bends to my will.',
        style: 'Darkly calm, poised mystic authority.',
        category: 'transform',
      },
      transform_2: {
        text: 'No more illusions. Only red.',
        style: 'Cold haunting resolve.',
        category: 'transform',
      },
      kill_1: {
        text: 'Unmade.',
        style: 'Quiet eerie finality.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'What a waste of a universe.',
        style: 'Cool regal sorceress disdain.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  the_truth: {
    operatorId: 'the_truth',
    voice: 'Fenrir',
    personaName: 'All-Seeing Oracle of Judgment',
    lines: {
      super_callout: {
        text: 'No illusion survives the light... face the Astrolabe...',
        style: 'Ancient, serene, resonant oracle baritone echoing across mirrored halls.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> OMNISCIENT VERDICT!!',
        style: 'Thunderous divine proclamation ringing with crystalline judgment.',
        category: 'ultimate',
      },
      super: {
        text: 'Nothing stays hidden from The Truth! <breath> Omniscient Verdict!',
        style: 'Measured cosmic certainty surging into radiant unstoppable finality.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'The Veil opens.',
        style: 'Calm timeless clarity.',
        category: 'transform',
      },
      transform_2: {
        text: 'Every falsehood stands revealed.',
        style: 'Steady solemn oracle authority.',
        category: 'transform',
      },
      kill_1: {
        text: 'Judgment delivered.',
        style: 'Crisp unshakeable serenity.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Only The Truth endures.',
        style: 'Deep resonant timeless closure.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  heiliea_valkyrie: {
    operatorId: 'heiliea_valkyrie',
    voice: 'Zephyr',
    personaName: 'Radiant Starlight Valkyrie',
    lines: {
      super_callout: {
        text: 'Rise on wings of starlight... none shall fall tonight...',
        style: 'Warm, soaring, radiant angelic soprano swelling with celestial resolve.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> SERAPHIC STARFALL!!',
        style: 'Luminous, heroic heavens-splitting cry radiating golden light.',
        category: 'ultimate',
      },
      super: {
        text: 'Heavens open! <breath> Seraphic Starfall!',
        style: 'Graceful protective warmth erupting into dazzling sky-born majesty.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Wings of starlight, guide us.',
        style: 'Gentle bright celestial strength.',
        category: 'transform',
      },
      transform_2: {
        text: 'While I watch the sky, stand strong.',
        style: 'Inspiring warm Valkyrie courage.',
        category: 'transform',
      },
      kill_1: {
        text: 'Peace returns to the sky.',
        style: 'Serene radiant compassion.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Guided back to the stars.',
        style: 'Soft hopeful celestial cadence.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  the_baby: {
    operatorId: 'the_baby',
    voice: 'Puck',
    personaName: 'Tiny Cosmic Toddler Titan',
    lines: {
      super_callout: {
        text: 'Goo-goo... ga-ga... uh oh, my rattle is glowing!',
        style: 'Playful, squeaky, adorable toddler energy shifting suddenly into colossal cosmic rumble.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> WAAAAAH — COSMIC TANTRUM!!',
        style: 'Hilarious, booming, arena-shaking sonic toddler cry packed with epic bass.',
        category: 'ultimate',
      },
      super: {
        text: 'No nap time! <breath> Cosmic Tantrum!',
        style: 'Mischievous tiny giggly voice exploding into shocking superpower.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Zoom zoom! Catch me if you can!',
        style: 'Giggling hyper-fast toddler cheer.',
        category: 'transform',
      },
      transform_2: {
        text: 'Wait... why is the whole map shaking?',
        style: 'Cheeky innocent toddler surprise.',
        category: 'transform',
      },
      kill_1: {
        text: 'Oopsie! All gone!',
        style: 'Cute cheerful innocence after massive devastation.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Nap time for you!',
        style: 'Playful bouncy victory taunt.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  dre_titan: {
    operatorId: 'dre_titan',
    voice: 'Fenrir',
    personaName: 'Heavy Bass Arena Striker',
    lines: {
      super_callout: {
        text: 'Turn the sub all the way up... feel this frequency...',
        style: 'Smooth, deep, hyped-up studio MC baritone vibrating with bass confidence.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> DROP THE OMEGA MIXTAPE!!',
        style: 'Explosive, roaring arena-DJ climax shake unleashing massive sub-bass thunder.',
        category: 'ultimate',
      },
      super: {
        text: 'Soundcheck complete! <breath> Omega Bass Drop!',
        style: 'Confident rhythmic swagger exploding into seismic sonic force.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Equalizer locked. Bass climbing.',
        style: 'Cool focused studio groove.',
        category: 'transform',
      },
      transform_2: {
        text: 'Whole arena about to bounce!',
        style: 'Energized crowd-hyping charisma.',
        category: 'transform',
      },
      kill_1: {
        text: 'Knocked off the beat.',
        style: 'Smooth laid-back victory cool.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Too loud for you.',
        style: 'Deep grinning swagger.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  spectre_neon: {
    operatorId: 'spectre_neon',
    voice: 'Kore',
    personaName: 'Neon Cyber Phantom',
    lines: {
      super_callout: {
        text: 'Target acquired. Cloak engaged... zero traces left...',
        style: 'Sleek, icy, razor-sharp cyber assassin tone humming with stealth tension.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> ZERO TRACE — EMP COLLAPSE!!',
        style: 'Crisp electric climax cut slicing through digital static.',
        category: 'ultimate',
      },
      super: {
        text: 'Ghost protocol online! <breath> Zero Trace Overdrive!',
        style: 'Measured cool precision escalating into blinding neon speed.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'In the static now.',
        style: 'Quiet shadowy cyberpunk cool.',
        category: 'transform',
      },
      transform_2: {
        text: 'System breached. Moving.',
        style: 'Focused tactical whisper.',
        category: 'transform',
      },
      kill_1: {
        text: 'Signal terminated.',
        style: 'Flat icy cyber finality.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Never saw the flash.',
        style: 'Confident sharp phantom smirk.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  vanguard_recon: {
    operatorId: 'vanguard_recon',
    voice: 'Charon',
    personaName: 'Arctic Tactical Predator',
    lines: {
      super_callout: {
        text: 'Sonar locked. Dropping temperatures across the sector...',
        style: 'Stoic, frosty, disciplined polar recon baritone steady as steel.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> ARCTIC WHITEOUT!!',
        style: 'Commanding, sharp military battle cry roaring through howling blizzard winds.',
        category: 'ultimate',
      },
      super: {
        text: 'Cold precision never misses. <breath> Arctic Whiteout!',
        style: 'Calm tactical focus rising into relentless sub-zero dominance.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Radar ping sweeping.',
        style: 'Crisp composed field operator.',
        category: 'transform',
      },
      transform_2: {
        text: 'Storm front closing in.',
        style: 'Steady grim resolve.',
        category: 'transform',
      },
      kill_1: {
        text: 'Frozen in place.',
        style: 'Cool clipped tactical precision.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Sector secured.',
        style: 'Calm veteran closure.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  reaper_apex: {
    operatorId: 'reaper_apex',
    voice: 'Fenrir',
    personaName: 'Heavy Armored War Machine',
    lines: {
      super_callout: {
        text: 'Extermination protocol initialized. Rail turrets deploying...',
        style: 'Heavy, menacing, metallic war-mech monotone vibrating with lethal authority.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> TARGETS LOCKED — FIRE EVERYTHING!!',
        style: 'Massive, relentless thunderous machine roar unleashing orbital fire.',
        category: 'ultimate',
      },
      super: {
        text: 'Overdrive cannon armed. <breath> Extermination Protocol!',
        style: 'Calculated cold steel shifting into overwhelming barrage fury.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Reactor output at maximum.',
        style: 'Deep robotic heavy certainty.',
        category: 'transform',
      },
      transform_2: {
        text: 'No reload required.',
        style: 'Stark menacing efficiency.',
        category: 'transform',
      },
      kill_1: {
        text: 'Threat neutralized.',
        style: 'Cold clipped synthetic finality.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Sector wiped clean.',
        style: 'Heavy metallic authority.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  king_opm: {
    operatorId: 'king_opm',
    voice: 'Charon',
    personaName: 'Intimidating Deadpan Legend',
    lines: {
      super_callout: {
        text: 'Do you hear it? The King Engine is already roaring...',
        style: 'Deep, calm, stoic baritone radiating overwhelming quiet menace over pounding heartbeats.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> ULTIMATE HELLFIRE BURST WAVE-MOTION CANNOOON!!',
        style: 'Sudden booming, earth-shattering anime shout unleashing blinding golden hellfire.',
        category: 'ultimate',
      },
      super: {
        text: 'Hear the King Engine roar! <breath> Hellfire Wave-Motion Cannon!',
        style: 'Stoic intimidating rumble exploding into colossal anime finisher force.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Stay calm. Just stand tall.',
        style: 'Low deadpan gravelly calm with hidden tension.',
        category: 'transform',
      },
      transform_2: {
        text: 'The pressure alone is enough.',
        style: 'Deep confident intimidating presence.',
        category: 'transform',
      },
      kill_1: {
        text: 'Never stood a chance.',
        style: 'Calm stoic deadpan dismissal.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Another threat erased before I even blinked.',
        style: 'Low composed legendary poise.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  zenitsu_agatsuma: {
    operatorId: 'zenitsu_agatsuma',
    voice: 'Puck',
    personaName: 'Lightning-Fast Sleeping Swordsman',
    lines: {
      super_callout: {
        text: 'Focus on one single point... Thunder Breathing, Seventh Form...',
        style: 'Breathless, razor-sharp, dead-serious whisper humming with rising electric tension.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<gasp> FLAMING THUNDER GOOOOD!!',
        style: 'Piercing, supersonic anime warrior scream tearing across the sky like a lightning strike.',
        category: 'ultimate',
      },
      super: {
        text: 'Thunder Breathing Seventh Form... <gasp> Flaming Thunder God!',
        style: 'Calm concentrated breath exploding into blinding thunderous speed.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'One strike. Everything into one blade.',
        style: 'Fierce sharp breathing focus.',
        category: 'transform',
      },
      transform_2: {
        text: 'Sparks awake! Faster than sound!',
        style: 'High-energy electric adrenaline surge.',
        category: 'transform',
      },
      kill_1: {
        text: 'Did it happen already?!',
        style: 'Quick stunned cheerful relief.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Faster than lightning itself!',
        style: 'Upbeat triumphant anime swordsman.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  tanjiro_kamado: {
    operatorId: 'tanjiro_kamado',
    voice: 'Puck',
    personaName: 'Passionate Sun-Breathing Slayer',
    lines: {
      super_callout: {
        text: 'Keep breathing! Never give up... Hinokami Kagura!',
        style: 'Earnest, fiery, heroic young warrior surging with resolute warmth and grit.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> SUN HALO DRAGON HEAD DAAANCE!!',
        style: 'Blazing, heartfelt, arena-shaking battle cry igniting the sun dragon.',
        category: 'ultimate',
      },
      super: {
        text: 'Hinokami Kagura! <breath> Sun Halo Dragon Head Dance!',
        style: 'Passionate unwavering conviction erupting into blazing solar fury.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Water shifts into flame!',
        style: 'Focused determined swordsman intensity.',
        category: 'transform',
      },
      transform_2: {
        text: 'Feel the warmth of the sun!',
        style: 'Bright noble heroic resolve.',
        category: 'transform',
      },
      kill_1: {
        text: 'Rest in peace. Dawn is here.',
        style: 'Gentle compassionate warrior closure.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'No bond can ever be severed!',
        style: 'Resolute warm heroic pride.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  muzan_kibutsuji: {
    operatorId: 'muzan_kibutsuji',
    voice: 'Fenrir',
    personaName: 'Cold Immortal Demon King',
    lines: {
      super_callout: {
        text: 'Insects writhing in the dark... kneel before absolute perfection...',
        style: 'Silky, freezing, contemptuous deep baritone dripping with ancient arrogance.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> BLACK BLOOD SHOCKWAAAVE!!',
        style: 'Chilling, abyssal, overwhelming imperial roar shattering everything around.',
        category: 'ultimate',
      },
      super: {
        text: 'Cower before eternity! <breath> Black Blood Shockwave!',
        style: 'Cold terrifying elegance erupting into merciless domination.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Your blades cannot touch immortality.',
        style: 'Smooth chilling disdain.',
        category: 'transform',
      },
      transform_2: {
        text: 'Biokinesis unleashed.',
        style: 'Cold menacing sovereign certainty.',
        category: 'transform',
      },
      kill_1: {
        text: 'Utterly pathetic.',
        style: 'Icy, bored, aristocratic contempt.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Only perfection endures.',
        style: 'Deep resonant menacing finality.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  rimuru_tempest: {
    operatorId: 'rimuru_tempest',
    voice: 'Zephyr',
    personaName: 'Charismatic True Dragon Slime Sovereign',
    lines: {
      super_callout: {
        text: "I'm not a bad slime, slurp... Ciel, initiate Megiddo and lock on!",
        style: 'Bright, clever, youthful androgynous anime sovereign with effortless charm, shifting from playful calm to razor-sharp regal command.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> Devour them all! VOID GOD... AZATHOOOOOTH!!',
        style: 'Explosive, transcendent, luminous Demon Lord battle cry tearing across dimensions with cosmic majesty and fierce conviction.',
        category: 'ultimate',
      },
      super: {
        text: 'Gluttonous King Beelzebuth! <breath> Collapse into nothing... Void God Azathoth!',
        style: 'Confident, crystalline, unstoppable True Dragon energy rising from cool poise into breathtaking power.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Notice: Ultimate Skill Raphael... evolved to Ciel!',
        style: 'Serene, crisp, luminous crystalline intellect humming with divine precision.',
        category: 'transform',
      },
      transform_2: {
        text: "Veldora's Black Lightning... online!",
        style: 'Playful yet electric confidence bursting with tempest energy.',
        category: 'transform',
      },
      kill_1: {
        text: 'Wait, Ciel already solved that? Nice!',
        style: 'Cheerful, wry, lighthearted victor with bright youthful charm.',
        category: 'kill_quip',
      },
      kill_2: {
        text: "Don't worry, I'm not a bad slime!",
        style: 'Warm, cheeky, charismatic signature catchphrase.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  sung_jinwoo: {
    operatorId: 'sung_jinwoo',
    voice: 'Charon',
    personaName: 'Cold Sovereign Shadow Monarch',
    lines: {
      super_callout: {
        text: 'You fought well... now rise from the darkness and serve your king.',
        style: 'Ice-cold, deep, effortless, quietly terrifying baritone humming with calm absolute authority.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> ARISE!! My shadow legion... swallow them whole!',
        style: 'Deep, thunderous, bone-chilling Shadow Monarch command echoing through a darkened cathedral.',
        category: 'ultimate',
      },
      super: {
        text: 'Domain of the Monarch! <breath> ARISE, my shadow soldiers!',
        style: 'Measured lethal calm shattering into overwhelming sovereign dominion.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'System notification: Monarch Ascension complete.',
        style: 'Razor-sharp cold focus with faint regal resonance.',
        category: 'transform',
      },
      transform_2: {
        text: 'Igris. Beru. Advance.',
        style: 'Low, hushed, lethal battle command.',
        category: 'transform',
      },
      kill_1: {
        text: 'Too slow. Next shadow.',
        style: 'Dry, detached, quietly intimidating confidence.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'You are worthy to join my army.',
        style: 'Calm grave finality.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  naruto_uzumaki: {
    operatorId: 'naruto_uzumaki',
    voice: 'Fenrir',
    personaName: 'Fiery Seventh Hokage Jinchuriki',
    lines: {
      super_callout: {
        text: "I never go back on my word—that's my ninja way! Shadow Clone Jutsu!",
        style: 'Energetic, fiery, determined young shonen hero bursting with fearless grit and bright raspy conviction.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> Here we go, Kurama! Ultra-Big Ball... RASENSHURIKEN!!',
        style: 'Explosive, raw, triumphant anime battle cry roaring with burning orange chakra energy.',
        category: 'ultimate',
      },
      super: {
        text: 'Six Paths Sage Art! <breath> Kurama... Tailed Beast Bomb!!',
        style: 'Heroic, impassioned Hokage intensity rising from steady resolve into earth-shaking power.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Kurama! Lend me your chakra!',
        style: 'Fired-up shonen rallying shout.',
        category: 'transform',
      },
      transform_2: {
        text: 'Baryon Mode... full power!',
        style: 'Calm, solemn, razor-sharp heroic determination.',
        category: 'transform',
      },
      kill_1: {
        text: 'Believe it! Nobody beats Team Seven!',
        style: 'Upbeat, grinning, enthusiastic victory cheer.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Dattebayo! That was awesome!',
        style: 'Bright joyful burst of energy.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  monkey_d_luffy: {
    operatorId: 'monkey_d_luffy',
    voice: 'Puck',
    personaName: 'Joyful Sun God Nika Pirate Emperor',
    lines: {
      super_callout: {
        text: "Shishishi! Can you hear them? That's my peak—GEAR FIFTH!!",
        style: 'Wildly joyful, carefree, rubbery young pirate hero laughing freely with electrifying shonen charisma.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> Gum-Gum... BAJRANG... GUUUUN!!',
        style: 'Colossal, exhilarating, unstoppable Conqueror battle shout booming across the sky.',
        category: 'ultimate',
      },
      super: {
        text: 'Gear Second! Gear Fourth! <breath> Now THIS is freedom—Bajrang Gun!',
        style: 'Rapidly escalating ecstatic momentum erupting into joyous godlike power.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Gear Second... steam overdrive!',
        style: 'Eager, snappy, battle-hungry grin.',
        category: 'transform',
      },
      transform_2: {
        text: 'Drums of Liberation! Shishishi!',
        style: 'Playful booming laughter echoing with boundless freedom.',
        category: 'transform',
      },
      kill_1: {
        text: "I'm gonna be King of the Pirates!",
        style: 'Bold, radiant, triumphant shonen proclamation.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Aw man, that was so much fun!',
        style: 'Carefree laughing victory voice.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  garou_opm: {
    operatorId: 'garou_opm',
    voice: 'Fenrir',
    personaName: 'Gritty Cosmic Hero Hunter',
    lines: {
      super_callout: {
        text: 'Watch closely... Mode: Cosmic Fear perfected.',
        style: 'Low, raspy, feral confidence radiating overwhelming cosmic menace.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> GAMMA... RAY... BUUURST!!',
        style: 'World-shaking furious battle roar unleashing supernova radiation.',
        category: 'ultimate',
      },
      super: {
        text: 'Water Stream! Nuclear Fission! <breath> Gamma Ray Burst!',
        style: 'Intense escalating monster-hunter crescendo into apocalyptic power.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'My limiter is shattering... try and stop me!',
        style: 'Defiant, hungry, gravelly determination.',
        category: 'transform',
      },
      transform_2: {
        text: 'The universe flows through my fists.',
        style: 'Eerie calm dripping with cosmic dread.',
        category: 'transform',
      },
      kill_1: {
        text: 'Absolute evil always wins.',
        style: 'Cold menacing smirk.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Is that all you heroes have?',
        style: 'Dismissive fierce fighter taunt.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  sasuke_uchiha: {
    operatorId: 'sasuke_uchiha',
    voice: 'Charon',
    personaName: 'Cold Shadow Hokage Baritone',
    lines: {
      super_callout: {
        text: 'Vanish along with the thunderclap... Susanoo.',
        style: 'Cool, calm, razor-sharp baritone echoing with lethal quiet focus.',
        category: 'ultimate',
      },
      super_scream: {
        text: "<breath> INDRA'S... ARROOOW!!",
        style: 'Fierce piercing command cutting straight through roaring lightning.',
        category: 'ultimate',
      },
      super: {
        text: "Six Paths Rinnegan... behold Indra's Arrow!",
        style: 'Stoic deadly composure swelling into thundering finality.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'My eyes see through everything.',
        style: 'Quiet, cold, unwavering composure.',
        category: 'transform',
      },
      transform_2: {
        text: 'The lightning obeys my will.',
        style: 'Crisp electric precision.',
        category: 'transform',
      },
      kill_1: {
        text: 'Too slow. Already over.',
        style: 'Stoic understated dismissal.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Reduced to ash.',
        style: 'Soft cold deadly finality.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  anos_voldigoad: {
    operatorId: 'anos_voldigoad',
    voice: 'Fenrir',
    personaName: 'Regal Demon King of Tyranny',
    lines: {
      super_callout: {
        text: 'Did you really think killing me would be enough to make me die?',
        style: 'Amused, deep, supreme royal baritone radiating effortless godlike dominance.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> EGIL GRONE... ANGDROA!!',
        style: 'Apocalyptic, booming Demon King decree shaking creation itself.',
        category: 'ultimate',
      },
      super: {
        text: 'Reason breaks before Venuzdonoa! <breath> Egil Grone Angdroa!',
        style: 'Majestic amused tyrant escalating into cataclysmic finality.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'My Chaotic Eyes see your destruction.',
        style: 'Calm imperial menace.',
        category: 'transform',
      },
      transform_2: {
        text: 'Bow before the Demon King of Tyranny.',
        style: 'Grand resonant authority.',
        category: 'transform',
      },
      kill_1: {
        text: 'How amusingly fragile.',
        style: 'Playfully arrogant royal chuckle.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Erased from existence.',
        style: 'Deep effortless finality.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },

  itachi_uchiha: {
    operatorId: 'itachi_uchiha',
    voice: 'Charon',
    personaName: 'Quiet Crimson Crow Prodigy',
    lines: {
      super_callout: {
        text: 'Look into my eyes... You are already trapped inside my genjutsu.',
        style: 'Low, composed, sorrowful yet razor-sharp prodigy cadence with quiet menace.',
        category: 'ultimate',
      },
      super_scream: {
        text: '<breath> Mangekyo Sharingan... TSUKUYOMI!!',
        style: 'Resonant, chilling, authoritative Shinobi command echoing across crimson darkness.',
        category: 'ultimate',
      },
      super: {
        text: 'You are already inside my genjutsu... <breath> Tsukuyomi!',
        style: 'Calm detached Shinobi brilliance escalating into inescapable ocular dominance.',
        category: 'ultimate',
      },
      transform_1: {
        text: 'Scatter into a thousand crows... Susanoo awakens.',
        style: 'Measured stoic composure.',
        category: 'transform',
      },
      transform_2: {
        text: 'Blade of Totsuka and Yata Mirror... stand ready.',
        style: 'Quiet unwavering resolve.',
        category: 'transform',
      },
      kill_1: {
        text: 'Every jutsu has a weakness.',
        style: 'Calm analytical detachment.',
        category: 'kill_quip',
      },
      kill_2: {
        text: 'Forgive me... next time will be the same.',
        style: 'Soft, tragic Shinobi finality.',
        category: 'kill_quip',
      },
    },
    prefetchKeys: ['super_callout', 'super_scream'],
  },
};

export function hasAiVoicePersona(operatorId: string): boolean {
  return Boolean(TOP_8_HERO_VOICES[operatorId]);
}

export function getHeroVoiceSpec(
  operatorId: string,
  lineKey: string
): { voice: GeminiVoicePreset; text: string; style: string; category: HeroVoiceCategory } | null {
  const persona = TOP_8_HERO_VOICES[operatorId];
  if (!persona) return null;
  const spec = persona.lines[lineKey];
  if (!spec) return null;
  return {
    voice: persona.voice,
    text: spec.text,
    style: spec.style,
    category: spec.category,
  };
}

export function resolveHeroUltimateKey(operatorId: string, moveKey?: string): string | null {
  const persona = TOP_8_HERO_VOICES[operatorId];
  if (!persona) return null;
  if (moveKey && persona.lines[moveKey]?.category === 'ultimate') {
    return moveKey;
  }
  if (persona.lines.tier0) return 'tier0';
  if (persona.lines.super) return 'super';
  const firstUlt = Object.entries(persona.lines).find(([, v]) => v.category === 'ultimate');
  return firstUlt ? firstUlt[0] : null;
}

export function resolveHeroTwoStageKeys(
  operatorId: string,
  moveKey: string = 'super'
): { calloutKey: string | null; screamKey: string | null } {
  const persona = TOP_8_HERO_VOICES[operatorId];
  if (!persona) return { calloutKey: null, screamKey: null };

  const directCallout = `${moveKey}_callout`;
  const directScream = `${moveKey}_scream`;

  const calloutKey = persona.lines[directCallout]
    ? directCallout
    : persona.lines.tier0_callout && moveKey.startsWith('tier')
    ? 'tier0_callout'
    : persona.lines.super_callout
    ? 'super_callout'
    : resolveHeroUltimateKey(operatorId, moveKey);

  const screamKey = persona.lines[directScream]
    ? directScream
    : persona.lines.tier0_scream && moveKey.startsWith('tier')
    ? 'tier0_scream'
    : persona.lines.super_scream
    ? 'super_scream'
    : resolveHeroUltimateKey(operatorId, moveKey);

  return { calloutKey, screamKey };
}

export function listPrefetchKeysForHero(operatorId: string): string[] {
  return TOP_8_HERO_VOICES[operatorId]?.prefetchKeys || [];
}

export function getFallbackTextForLine(operatorId: string, lineKey: string): string | null {
  const spec = TOP_8_HERO_VOICES[operatorId]?.lines[lineKey];
  if (!spec) return null;
  // Strip inline TTS performance tags like <breath>, <gasp>, <laugh> for browser speechSynthesis fallback
  return spec.text.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}
