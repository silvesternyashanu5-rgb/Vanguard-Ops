export type VoiceGenderHint = 'male' | 'female' | 'child';

export interface VocalSyllableCue {
  /** F1/F2 vowel formants in Hz */
  formants: [number, number];
  /** Pitch multiplier relative to character base voice frequency */
  pitchMul: number;
  /** Syllable duration in seconds */
  dur: number;
  /** Delay from phrase start in seconds */
  offset: number;
}

export interface CharacterVoiceProfile {
  /** Spoken lines picked or indexed by move key / tier */
  lines: Record<string, string>;
  defaultLine: string;
  pitch: number; // 0.55..1.65
  rate: number; // 0.85..1.35
  gender: VoiceGenderHint;
  /** Formant base frequencies for instant Web Audio vocal roar/charge underlay */
  formantHz: [number, number];
  /** Acoustic mood */
  timbre: 'calm' | 'fierce' | 'royal' | 'cosmic' | 'playful' | 'dark';
  /** Optional multi-syllable vowel cadence for instant Web Audio vocal cry */
  cadence?: VocalSyllableCue[];
  /** Intense sustained anime battle roar cadence used during climax release/scream */
  screamCadence?: VocalSyllableCue[];
}

export const CHARACTER_ULTIMATE_VOICES: Record<string, CharacterVoiceProfile> = {
  saitama: {
    defaultLine: 'Killer Move: Serious Series... Serious Punch!',
    lines: {
      tier0: 'Killer Move: Serious Series... Serious Punch!',
      tier1: 'Limiter Broken! Terra... Serious Punch!',
      tier2: 'Serious Propellant... Serious Blast!',
      tier3: 'Serious Series... Serious Table Flip!',
      tier4: 'Omni-Directional... Serious Punch!',
      tier5: 'Supernova Erasure... Serious Punch!',
      special: 'Consecutive... Normal Punches!',
    },
    pitch: 0.78,
    rate: 0.96,
    gender: 'male',
    formantHz: [480, 1080],
    timbre: 'calm',
    cadence: [
      { formants: [460, 1040], pitchMul: 0.95, dur: 0.14, offset: 0.0 },
      { formants: [540, 1160], pitchMul: 1.05, dur: 0.14, offset: 0.16 },
      { formants: [680, 1240], pitchMul: 1.24, dur: 0.34, offset: 0.34 },
    ],
    screamCadence: [
      { formants: [640, 1180], pitchMul: 1.15, dur: 0.16, offset: 0.0 },
      { formants: [740, 1280], pitchMul: 1.38, dur: 0.65, offset: 0.12 },
    ],
  },
  son_goku: {
    defaultLine: 'Aaaah! This is... Super Saiyan!',
    lines: {
      super: 'Aaaah! This is... Super Saiyan Awakening!',
      spirit_bomb: 'Everyone, share your energy! Spirit Bomb!',
      kamehameha: 'Ka... me... ha... me... HAAAA!',
    },
    pitch: 1.06,
    rate: 1.10,
    gender: 'male',
    formantHz: [640, 1450],
    timbre: 'fierce',
    cadence: [
      { formants: [580, 1340], pitchMul: 1.0, dur: 0.11, offset: 0.0 },
      { formants: [460, 1780], pitchMul: 1.12, dur: 0.11, offset: 0.13 },
      { formants: [760, 1280], pitchMul: 1.38, dur: 0.42, offset: 0.27 },
    ],
    screamCadence: [
      { formants: [780, 1420], pitchMul: 1.28, dur: 0.22, offset: 0.0 },
      { formants: [840, 1520], pitchMul: 1.48, dur: 0.95, offset: 0.14 },
    ],
  },
  superman: {
    defaultLine: 'Taking to the sky! Orbital Heat Vision... Solar Flare!',
    lines: {
      super: 'Taking to the sky! Orbital Heat Vision... Solar Flare!',
      breath: 'Arctic Super Breath!',
    },
    pitch: 0.72,
    rate: 0.96,
    gender: 'male',
    formantHz: [420, 980],
    timbre: 'royal',
    cadence: [
      { formants: [420, 960], pitchMul: 0.94, dur: 0.16, offset: 0.0 },
      { formants: [620, 1140], pitchMul: 1.18, dur: 0.36, offset: 0.2 },
    ],
    screamCadence: [
      { formants: [620, 1180], pitchMul: 1.18, dur: 0.75, offset: 0.0 },
    ],
  },
  silvester_jais: {
    defaultLine: 'Witness absolute sovereignty! Omega Apocalypse!',
    lines: {
      super: 'Witness absolute sovereignty! Omega Apocalypse!',
      singularity: 'Time freezes! Hyperion Singularity!',
    },
    pitch: 0.68,
    rate: 0.94,
    gender: 'male',
    formantHz: [390, 920],
    timbre: 'royal',
    cadence: [
      { formants: [380, 900], pitchMul: 0.90, dur: 0.16, offset: 0.0 },
      { formants: [460, 1020], pitchMul: 1.04, dur: 0.18, offset: 0.18 },
      { formants: [540, 1100], pitchMul: 1.16, dur: 0.36, offset: 0.38 },
    ],
    screamCadence: [
      { formants: [540, 1080], pitchMul: 1.16, dur: 0.85, offset: 0.0 },
    ],
  },
  maxwell_shodron: {
    defaultLine: 'The elements obey me! Arcane Nova!',
    lines: {
      super: 'The elements obey me! Arcane Nova!',
      chrono: 'Chronos Stasis! Freeze in place!',
    },
    pitch: 0.84,
    rate: 1.02,
    gender: 'male',
    formantHz: [500, 1220],
    timbre: 'cosmic',
    cadence: [
      { formants: [490, 1180], pitchMul: 0.96, dur: 0.15, offset: 0.0 },
      { formants: [580, 1300], pitchMul: 1.12, dur: 0.18, offset: 0.17 },
      { formants: [640, 1360], pitchMul: 1.24, dur: 0.34, offset: 0.37 },
    ],
    screamCadence: [
      { formants: [640, 1340], pitchMul: 1.24, dur: 0.78, offset: 0.0 },
    ],
  },
  king_opm: {
    defaultLine: 'Hear the King Engine roar! Hellfire Wave-Motion Cannon!',
    lines: {
      super: 'Hear the King Engine roar! Hellfire Wave-Motion Cannon!',
      assist: 'Saitama, right now!',
    },
    pitch: 0.66,
    rate: 0.92,
    gender: 'male',
    formantHz: [370, 880],
    timbre: 'dark',
    cadence: [
      { formants: [360, 840], pitchMul: 0.88, dur: 0.18, offset: 0.0 },
      { formants: [440, 980], pitchMul: 1.02, dur: 0.22, offset: 0.21 },
      { formants: [540, 1140], pitchMul: 1.18, dur: 0.36, offset: 0.45 },
    ],
    screamCadence: [
      { formants: [580, 1180], pitchMul: 1.24, dur: 0.84, offset: 0.0 },
    ],
  },
  the_flash: {
    defaultLine: 'Catch the wind! Speed Force Tornado!',
    lines: {
      super: 'Catch the wind! Speed Force Tornado!',
    },
    pitch: 1.06,
    rate: 1.18,
    gender: 'male',
    formantHz: [620, 1480],
    timbre: 'fierce',
    cadence: [
      { formants: [600, 1440], pitchMul: 1.05, dur: 0.11, offset: 0.0 },
      { formants: [700, 1580], pitchMul: 1.24, dur: 0.12, offset: 0.13 },
      { formants: [820, 1660], pitchMul: 1.42, dur: 0.32, offset: 0.27 },
    ],
    screamCadence: [
      { formants: [780, 1580], pitchMul: 1.32, dur: 0.18, offset: 0.0 },
      { formants: [880, 1680], pitchMul: 1.52, dur: 0.65, offset: 0.14 },
    ],
  },
  green_lantern: {
    defaultLine: 'In brightest day! Sector Locked — Emerald Prison!',
    lines: {
      super: 'In brightest day! Sector Locked — Emerald Prison!',
    },
    pitch: 0.86,
    rate: 1.02,
    gender: 'male',
    formantHz: [490, 1140],
    timbre: 'royal',
    cadence: [
      { formants: [460, 1100], pitchMul: 0.94, dur: 0.15, offset: 0.0 },
      { formants: [540, 1220], pitchMul: 1.08, dur: 0.16, offset: 0.18 },
      { formants: [660, 1300], pitchMul: 1.24, dur: 0.38, offset: 0.36 },
    ],
    screamCadence: [
      { formants: [640, 1280], pitchMul: 1.22, dur: 0.72, offset: 0.0 },
    ],
  },
  shazam_champion: {
    defaultLine: 'SHAZAM! Strike of the Elders!',
    lines: {
      super: 'SHAZAM! Wrath of the Six Elders!',
    },
    pitch: 0.80,
    rate: 1.04,
    gender: 'male',
    formantHz: [520, 1260],
    timbre: 'fierce',
    cadence: [
      { formants: [540, 1420], pitchMul: 1.06, dur: 0.14, offset: 0.0 },
      { formants: [780, 1240], pitchMul: 1.32, dur: 0.38, offset: 0.16 },
    ],
    screamCadence: [
      { formants: [680, 1380], pitchMul: 1.26, dur: 0.22, offset: 0.0 },
      { formants: [820, 1480], pitchMul: 1.42, dur: 0.76, offset: 0.18 },
    ],
  },
  thor_odinson: {
    defaultLine: 'Bring me the storm! Bifrost Awakening!',
    lines: {
      super: 'By Odin’s throne... Bifrost Awakening!',
    },
    pitch: 0.68,
    rate: 0.94,
    gender: 'male',
    formantHz: [380, 910],
    timbre: 'royal',
    cadence: [
      { formants: [380, 890], pitchMul: 0.90, dur: 0.16, offset: 0.0 },
      { formants: [480, 1020], pitchMul: 1.08, dur: 0.22, offset: 0.18 },
      { formants: [580, 1140], pitchMul: 1.22, dur: 0.38, offset: 0.42 },
    ],
    screamCadence: [
      { formants: [580, 1120], pitchMul: 1.22, dur: 0.88, offset: 0.0 },
    ],
  },
  dre_titan: {
    defaultLine: 'Turn it all the way up! Omega Mixtape Finale!',
    lines: {
      super: 'Turn it all the way up! Omega Mixtape Finale!',
    },
    pitch: 0.76,
    rate: 1.04,
    gender: 'male',
    formantHz: [450, 1050],
    timbre: 'fierce',
    cadence: [
      { formants: [440, 1020], pitchMul: 0.96, dur: 0.14, offset: 0.0 },
      { formants: [580, 1200], pitchMul: 1.2, dur: 0.38, offset: 0.17 },
    ],
    screamCadence: [
      { formants: [620, 1240], pitchMul: 1.26, dur: 0.74, offset: 0.0 },
    ],
  },
  the_truth: {
    defaultLine: 'Every illusion shatters! Absolute Truth!',
    lines: {
      super: 'Every illusion shatters! Absolute Truth!',
    },
    pitch: 0.82,
    rate: 0.96,
    gender: 'male',
    formantHz: [470, 1180],
    timbre: 'cosmic',
    cadence: [
      { formants: [460, 1140], pitchMul: 0.92, dur: 0.18, offset: 0.0 },
      { formants: [600, 1320], pitchMul: 1.18, dur: 0.42, offset: 0.22 },
    ],
    screamCadence: [
      { formants: [620, 1340], pitchMul: 1.22, dur: 0.78, offset: 0.0 },
    ],
  },
  heiliea_valkyrie: {
    defaultLine: 'By radiant starlight! Celestial Nova!',
    lines: {
      super: 'By radiant starlight! Celestial Nova!',
    },
    pitch: 1.22,
    rate: 1.05,
    gender: 'female',
    formantHz: [740, 1680],
    timbre: 'royal',
    cadence: [
      { formants: [720, 1640], pitchMul: 1.0, dur: 0.16, offset: 0.0 },
      { formants: [860, 1820], pitchMul: 1.26, dur: 0.44, offset: 0.2 },
    ],
    screamCadence: [
      { formants: [880, 1860], pitchMul: 1.32, dur: 0.82, offset: 0.0 },
    ],
  },
  the_baby: {
    defaultLine: 'Waaaaah! Mega Crying Wave!',
    lines: {
      super: 'Goo goo ga ga! Mega Crying Wave!',
    },
    pitch: 1.56,
    rate: 1.16,
    gender: 'child',
    formantHz: [880, 1980],
    timbre: 'playful',
    cadence: [
      { formants: [860, 1920], pitchMul: 1.12, dur: 0.16, offset: 0.0 },
      { formants: [980, 2120], pitchMul: 1.36, dur: 0.46, offset: 0.18 },
    ],
    screamCadence: [
      { formants: [1040, 2240], pitchMul: 1.44, dur: 0.85, offset: 0.0 },
    ],
  },
  zenitsu_agatsuma: {
    defaultLine: 'Thunder Breathing Seventh Form... Flaming Thunder God!',
    lines: {
      super: 'Thunder Breathing Seventh Form... Flaming Thunder God!',
    },
    pitch: 1.14,
    rate: 1.14,
    gender: 'male',
    formantHz: [690, 1580],
    timbre: 'fierce',
    cadence: [
      { formants: [640, 1520], pitchMul: 1.04, dur: 0.14, offset: 0.0 },
      { formants: [780, 1680], pitchMul: 1.28, dur: 0.24, offset: 0.16 },
      { formants: [880, 1780], pitchMul: 1.44, dur: 0.36, offset: 0.42 },
    ],
    screamCadence: [
      { formants: [860, 1740], pitchMul: 1.42, dur: 0.82, offset: 0.0 },
    ],
  },
  tanjiro_kamado: {
    defaultLine: 'Hinokami Kagura... Sun Halo Dragon Head Dance!',
    lines: {
      super: 'Hinokami Kagura... Sun Halo Dragon Head Dance!',
    },
    pitch: 1.04,
    rate: 1.08,
    gender: 'male',
    formantHz: [610, 1420],
    timbre: 'fierce',
    cadence: [
      { formants: [590, 1380], pitchMul: 1.02, dur: 0.16, offset: 0.0 },
      { formants: [700, 1540], pitchMul: 1.2, dur: 0.24, offset: 0.18 },
      { formants: [800, 1660], pitchMul: 1.36, dur: 0.38, offset: 0.44 },
    ],
    screamCadence: [
      { formants: [780, 1620], pitchMul: 1.34, dur: 0.84, offset: 0.0 },
    ],
  },
  muzan_kibutsuji: {
    defaultLine: 'Kneel before eternity... Black Blood Shockwave!',
    lines: {
      super: 'Kneel before eternity... Black Blood Shockwave!',
    },
    pitch: 0.64,
    rate: 0.92,
    gender: 'male',
    formantHz: [360, 860],
    timbre: 'dark',
    cadence: [
      { formants: [350, 820], pitchMul: 0.88, dur: 0.2, offset: 0.0 },
      { formants: [460, 960], pitchMul: 1.08, dur: 0.42, offset: 0.24 },
    ],
    screamCadence: [
      { formants: [500, 1020], pitchMul: 1.16, dur: 0.86, offset: 0.0 },
    ],
  },
  iron_man: {
    defaultLine: 'Friday, max power... Mark 85 Proton Cannon!',
    lines: {
      super: 'Friday, max power... Mark 85 Proton Cannon!',
    },
    pitch: 0.92,
    rate: 1.08,
    gender: 'male',
    formantHz: [540, 1260],
    timbre: 'royal',
    cadence: [
      { formants: [520, 1220], pitchMul: 0.96, dur: 0.14, offset: 0.0 },
      { formants: [680, 1420], pitchMul: 1.22, dur: 0.36, offset: 0.18 },
    ],
    screamCadence: [
      { formants: [700, 1440], pitchMul: 1.24, dur: 0.72, offset: 0.0 },
    ],
  },
  spider_man: {
    defaultLine: 'Activate Instant Kill! Maximum Spider!',
    lines: {
      super: 'Activate Instant Kill! Maximum Spider!',
    },
    pitch: 1.14,
    rate: 1.14,
    gender: 'male',
    formantHz: [670, 1520],
    timbre: 'playful',
    cadence: [
      { formants: [640, 1480], pitchMul: 1.06, dur: 0.12, offset: 0.0 },
      { formants: [780, 1660], pitchMul: 1.32, dur: 0.32, offset: 0.15 },
    ],
    screamCadence: [
      { formants: [820, 1700], pitchMul: 1.38, dur: 0.68, offset: 0.0 },
    ],
  },
  doctor_strange: {
    defaultLine: 'By the Hosts of Hoggoth... Mirror Dimension!',
    lines: {
      super: 'By the Hosts of Hoggoth... Mirror Dimension!',
    },
    pitch: 0.78,
    rate: 0.96,
    gender: 'male',
    formantHz: [450, 1100],
    timbre: 'cosmic',
    cadence: [
      { formants: [440, 1080], pitchMul: 0.92, dur: 0.17, offset: 0.0 },
      { formants: [600, 1260], pitchMul: 1.16, dur: 0.42, offset: 0.2 },
    ],
    screamCadence: [
      { formants: [620, 1280], pitchMul: 1.2, dur: 0.76, offset: 0.0 },
    ],
  },
  scarlet_witch: {
    defaultLine: 'No more holding back... Chaos Nova!',
    lines: {
      super: 'No more holding back... Chaos Nova!',
    },
    pitch: 1.12,
    rate: 1.02,
    gender: 'female',
    formantHz: [700, 1620],
    timbre: 'cosmic',
    cadence: [
      { formants: [680, 1560], pitchMul: 1.0, dur: 0.16, offset: 0.0 },
      { formants: [820, 1760], pitchMul: 1.26, dur: 0.42, offset: 0.2 },
    ],
    screamCadence: [
      { formants: [860, 1820], pitchMul: 1.34, dur: 0.82, offset: 0.0 },
    ],
  },
  batman: {
    defaultLine: 'Swarm the skies. Bring in the Batmobile!',
    lines: {
      super: 'Swarm the skies. Bring in the Batmobile!',
    },
    pitch: 0.60,
    rate: 0.90,
    gender: 'male',
    formantHz: [340, 840],
    timbre: 'dark',
    cadence: [
      { formants: [320, 800], pitchMul: 0.86, dur: 0.2, offset: 0.0 },
      { formants: [420, 940], pitchMul: 1.04, dur: 0.4, offset: 0.24 },
    ],
    screamCadence: [
      { formants: [440, 960], pitchMul: 1.08, dur: 0.72, offset: 0.0 },
    ],
  },
  wonder_woman: {
    defaultLine: 'Athena guide my strike! Amazonian Shockwave!',
    lines: {
      super: 'Athena guide my strike! Amazonian Shockwave!',
    },
    pitch: 1.10,
    rate: 1.03,
    gender: 'female',
    formantHz: [680, 1580],
    timbre: 'royal',
    cadence: [
      { formants: [660, 1520], pitchMul: 1.02, dur: 0.16, offset: 0.0 },
      { formants: [820, 1740], pitchMul: 1.28, dur: 0.42, offset: 0.19 },
    ],
    screamCadence: [
      { formants: [840, 1780], pitchMul: 1.32, dur: 0.78, offset: 0.0 },
    ],
  },
  aquaman: {
    defaultLine: 'By the trident of Atlan... Ocean Tempest!',
    lines: {
      super: 'By the trident of Atlan... Ocean Tempest!',
    },
    pitch: 0.74,
    rate: 0.98,
    gender: 'male',
    formantHz: [420, 1020],
    timbre: 'royal',
    cadence: [
      { formants: [400, 980], pitchMul: 0.92, dur: 0.18, offset: 0.0 },
      { formants: [560, 1180], pitchMul: 1.2, dur: 0.44, offset: 0.22 },
    ],
    screamCadence: [
      { formants: [580, 1220], pitchMul: 1.24, dur: 0.8, offset: 0.0 },
    ],
  },
  rimuru_tempest: {
    defaultLine: 'Gluttonous King Beelzebuth! Collapse into nothing... Void God Azathoth!',
    lines: {
      super: 'Gluttonous King Beelzebuth! Collapse into nothing... Void God Azathoth!',
      super_callout: "I'm not a bad slime, slurp... Ciel, initiate Megiddo and lock on!",
      super_scream: 'Devour them all! VOID GOD... AZATHOTH!!',
      transform_1: 'Notice: Ultimate Skill Raphael... evolved to Ciel!',
      transform_2: "Veldora's Black Lightning... online!",
      kill_1: 'Wait, Ciel already solved that? Nice!',
      kill_2: "Don't worry, I'm not a bad slime!",
    },
    pitch: 1.18,
    rate: 1.06,
    gender: 'female',
    formantHz: [700, 1620],
    timbre: 'cosmic',
    cadence: [
      { formants: [680, 1540], pitchMul: 1.02, dur: 0.16, offset: 0.0 },
      { formants: [760, 1740], pitchMul: 1.14, dur: 0.22, offset: 0.18 },
      { formants: [640, 1480], pitchMul: 1.24, dur: 0.36, offset: 0.42 },
    ],
    screamCadence: [
      { formants: [720, 1660], pitchMul: 1.12, dur: 0.18, offset: 0.0 },
      { formants: [820, 1880], pitchMul: 1.32, dur: 0.52, offset: 0.2 },
    ],
  },
  sung_jinwoo: {
    defaultLine: 'Domain of the Monarch! ARISE, my shadow soldiers!',
    lines: {
      super: 'Domain of the Monarch! ARISE, my shadow soldiers!',
      super_callout: 'You fought well... now rise from the darkness and serve your king.',
      super_scream: 'ARISE!! My shadow legion... swallow them whole!',
      transform_1: 'System notification: Monarch Ascension complete.',
      transform_2: 'Igris. Beru. Advance.',
      kill_1: 'Too slow. Next shadow.',
      kill_2: 'You are worthy to join my army.',
    },
    pitch: 0.64,
    rate: 0.92,
    gender: 'male',
    formantHz: [360, 880],
    timbre: 'dark',
    cadence: [
      { formants: [390, 910], pitchMul: 0.86, dur: 0.18, offset: 0.0 },
      { formants: [540, 1120], pitchMul: 1.08, dur: 0.34, offset: 0.2 },
    ],
    screamCadence: [
      { formants: [350, 860], pitchMul: 0.82, dur: 0.14, offset: 0.0 },
      { formants: [620, 1260], pitchMul: 1.24, dur: 0.56, offset: 0.16 },
    ],
  },
  naruto_uzumaki: {
    defaultLine: 'Six Paths Sage Art! Ultra-Big Ball Rasenshuriken!',
    lines: {
      super: 'Believe it! Ultra-Big Ball Rasenshuriken!',
      super_callout: 'Shadow Clones, Kurama—lend me your strength! Believe it!',
      super_scream: 'Sage Art... ULTRA-BIG BALL RASENSHURIKEN!!',
    },
    pitch: 1.10,
    rate: 1.12,
    gender: 'male',
    formantHz: [660, 1500],
    timbre: 'fierce',
    cadence: [
      { formants: [620, 1440], pitchMul: 1.04, dur: 0.13, offset: 0.0 },
      { formants: [740, 1600], pitchMul: 1.18, dur: 0.16, offset: 0.15 },
      { formants: [840, 1700], pitchMul: 1.34, dur: 0.38, offset: 0.33 },
    ],
    screamCadence: [
      { formants: [760, 1580], pitchMul: 1.22, dur: 0.20, offset: 0.0 },
      { formants: [880, 1740], pitchMul: 1.44, dur: 0.88, offset: 0.16 },
    ],
  },
  monkey_d_luffy: {
    defaultLine: 'This is my peak! Gear Fifth... Bajrang Gun!',
    lines: {
      super: 'Gear Fifth! Gum-Gum... Bajrang Gun!',
      super_callout: 'Shishishi! My heartbeat is ringing—this is my peak!',
      super_scream: 'GUM-GUM... BAJRANG GUN!!',
    },
    pitch: 1.14,
    rate: 1.12,
    gender: 'male',
    formantHz: [680, 1540],
    timbre: 'fierce',
    cadence: [
      { formants: [660, 1480], pitchMul: 1.06, dur: 0.14, offset: 0.0 },
      { formants: [780, 1660], pitchMul: 1.24, dur: 0.18, offset: 0.16 },
      { formants: [880, 1760], pitchMul: 1.40, dur: 0.42, offset: 0.36 },
    ],
    screamCadence: [
      { formants: [780, 1620], pitchMul: 1.28, dur: 0.22, offset: 0.0 },
      { formants: [920, 1800], pitchMul: 1.48, dur: 0.92, offset: 0.16 },
    ],
  },
  satoru_gojo: {
    defaultLine: 'Throughout Heaven and Earth, I alone am the Honored One... Hollow Purple!',
    lines: {
      super: 'Imaginary Technique... Hollow Purple!',
    },
    pitch: 0.90,
    rate: 1.00,
    gender: 'male',
    formantHz: [520, 1240],
    timbre: 'calm',
    cadence: [
      { formants: [460, 1140], pitchMul: 0.96, dur: 0.15, offset: 0.0 },
      { formants: [540, 1280], pitchMul: 1.08, dur: 0.15, offset: 0.18 },
      { formants: [660, 1340], pitchMul: 1.22, dur: 0.36, offset: 0.36 },
    ],
    screamCadence: [
      { formants: [640, 1320], pitchMul: 1.22, dur: 0.8, offset: 0.0 },
    ],
  },
  yuji_itadori: {
    defaultLine: 'Sparks of Black... BLACK FLASH!',
    lines: {
      super: 'Lock in! Sparks of Black... BLACK FLASH!',
      shrine: 'Domain Expansion... Malevolent Shrine!',
      super_callout: 'Cursed energy locked to a millionth of a second... Sparks of Black!',
      super_scream: 'KOKUSEN... BLACK FLASH!!',
    },
    pitch: 0.98,
    rate: 1.10,
    gender: 'male',
    formantHz: [560, 1320],
    timbre: 'fierce',
    cadence: [
      { formants: [540, 1280], pitchMul: 1.0, dur: 0.13, offset: 0.0 },
      { formants: [640, 1400], pitchMul: 1.16, dur: 0.15, offset: 0.15 },
      { formants: [740, 1480], pitchMul: 1.32, dur: 0.36, offset: 0.32 },
    ],
    screamCadence: [
      { formants: [680, 1380], pitchMul: 1.24, dur: 0.18, offset: 0.0 },
      { formants: [780, 1500], pitchMul: 1.40, dur: 0.82, offset: 0.14 },
    ],
  },
  garou_opm: {
    defaultLine: 'Cosmic Fear Mode... Gamma Ray Burst!',
    lines: {
      super: 'Absolute evil awakens... Gamma Ray Burst!',
      super_callout: 'All the energy in the universe bends to my fist...',
      super_scream: 'COSMIC FEAR... GAMMA RAY BURST!!',
    },
    pitch: 0.78,
    rate: 1.05,
    gender: 'male',
    formantHz: [450, 1100],
    timbre: 'dark',
    cadence: [
      { formants: [440, 1060], pitchMul: 0.92, dur: 0.16, offset: 0.0 },
      { formants: [540, 1200], pitchMul: 1.10, dur: 0.18, offset: 0.18 },
      { formants: [640, 1320], pitchMul: 1.26, dur: 0.40, offset: 0.38 },
    ],
    screamCadence: [
      { formants: [560, 1180], pitchMul: 1.14, dur: 0.18, offset: 0.0 },
      { formants: [680, 1360], pitchMul: 1.32, dur: 0.86, offset: 0.15 },
    ],
  },
  anos_voldigoad: {
    defaultLine: 'Did you think killing me would stop me? Venuzdonoa!',
    lines: {
      super: 'Perish in seven flames! Egil Grone Angdroa!',
      super_callout: 'Did you really think killing me would be enough to make me die?',
      super_scream: 'EGIL GRONE... ANGDROA!!',
    },
    pitch: 0.72,
    rate: 0.96,
    gender: 'male',
    formantHz: [410, 990],
    timbre: 'royal',
    cadence: [
      { formants: [390, 940], pitchMul: 0.90, dur: 0.18, offset: 0.0 },
      { formants: [490, 1080], pitchMul: 1.06, dur: 0.22, offset: 0.20 },
      { formants: [580, 1180], pitchMul: 1.18, dur: 0.42, offset: 0.44 },
    ],
    screamCadence: [
      { formants: [520, 1100], pitchMul: 1.10, dur: 0.20, offset: 0.0 },
      { formants: [620, 1220], pitchMul: 1.24, dur: 0.88, offset: 0.18 },
    ],
  },
  itachi_uchiha: {
    defaultLine: 'You are already inside my genjutsu... Tsukuyomi!',
    lines: {
      super: 'You are already inside my genjutsu... Tsukuyomi!',
      super_callout: 'Look into my eyes... You are already trapped inside my genjutsu.',
      super_scream: 'Mangekyo Sharingan... TSUKUYOMI!!',
    },
    pitch: 0.76,
    rate: 0.93,
    gender: 'male',
    formantHz: [430, 1020],
    timbre: 'calm',
    cadence: [
      { formants: [410, 980], pitchMul: 0.92, dur: 0.18, offset: 0.0 },
      { formants: [480, 1100], pitchMul: 1.02, dur: 0.20, offset: 0.20 },
      { formants: [540, 1180], pitchMul: 1.12, dur: 0.40, offset: 0.42 },
    ],
    screamCadence: [
      { formants: [480, 1060], pitchMul: 1.04, dur: 0.20, offset: 0.0 },
      { formants: [580, 1220], pitchMul: 1.18, dur: 0.78, offset: 0.18 },
    ],
  },
  sasuke_uchiha: {
    defaultLine: 'Six Paths Lightning... Indra’s Arrow!',
    lines: {
      super: 'Witness Six Paths power... Indra’s Arrow!',
      super_callout: 'All tailed-beast lightning converges on my Susanoo bow...',
      super_scream: "SIX PATHS... INDRA'S ARROW!!",
    },
    pitch: 0.80,
    rate: 1.02,
    gender: 'male',
    formantHz: [460, 1120],
    timbre: 'dark',
    cadence: [
      { formants: [450, 1080], pitchMul: 0.94, dur: 0.15, offset: 0.0 },
      { formants: [560, 1240], pitchMul: 1.12, dur: 0.20, offset: 0.17 },
      { formants: [660, 1360], pitchMul: 1.28, dur: 0.38, offset: 0.39 },
    ],
    screamCadence: [
      { formants: [580, 1240], pitchMul: 1.16, dur: 0.18, offset: 0.0 },
      { formants: [700, 1400], pitchMul: 1.34, dur: 0.84, offset: 0.15 },
    ],
  },
  vanguard_recon: {
    defaultLine: 'Vanguard Overdrive! Arctic Blizzard engaged!',
    lines: {
      super: 'Vanguard Overdrive! Arctic Blizzard engaged!',
    },
    pitch: 0.88,
    rate: 1.05,
    gender: 'male',
    formantHz: [490, 1180],
    timbre: 'calm',
    cadence: [
      { formants: [480, 1140], pitchMul: 0.94, dur: 0.14, offset: 0.0 },
      { formants: [620, 1300], pitchMul: 1.16, dur: 0.34, offset: 0.18 },
    ],
    screamCadence: [
      { formants: [640, 1320], pitchMul: 1.18, dur: 0.66, offset: 0.0 },
    ],
  },
  spectre_neon: {
    defaultLine: 'Phantom Protocol! Target locked!',
    lines: {
      super: 'Phantom Protocol! Target locked!',
    },
    pitch: 0.94,
    rate: 1.08,
    gender: 'male',
    formantHz: [530, 1260],
    timbre: 'dark',
    cadence: [
      { formants: [500, 1220], pitchMul: 0.96, dur: 0.13, offset: 0.0 },
      { formants: [660, 1400], pitchMul: 1.2, dur: 0.32, offset: 0.16 },
    ],
    screamCadence: [
      { formants: [680, 1420], pitchMul: 1.24, dur: 0.64, offset: 0.0 },
    ],
  },
  reaper_apex: {
    defaultLine: 'Apex Overdrive Cannon! Maximum fire!',
    lines: {
      super: 'Apex Overdrive Cannon! Maximum fire!',
    },
    pitch: 0.70,
    rate: 0.98,
    gender: 'male',
    formantHz: [400, 960],
    timbre: 'dark',
    cadence: [
      { formants: [380, 920], pitchMul: 0.9, dur: 0.16, offset: 0.0 },
      { formants: [500, 1080], pitchMul: 1.14, dur: 0.38, offset: 0.2 },
    ],
    screamCadence: [
      { formants: [540, 1120], pitchMul: 1.2, dur: 0.74, offset: 0.0 },
    ],
  },
};

export function resolveCharacterVoice(
  operatorId: string,
  moveKey: string = 'super'
): { profile: CharacterVoiceProfile; line: string } {
  const profile = CHARACTER_ULTIMATE_VOICES[operatorId] || {
    defaultLine: 'Ultimate Power Unleashed!',
    lines: { super: 'Ultimate Power Unleashed!' },
    pitch: 0.92,
    rate: 1.04,
    gender: 'male',
    formantHz: [500, 1200],
    timbre: 'fierce',
  };
  const line = profile.lines[moveKey] || profile.lines.super || profile.defaultLine;
  return { profile, line };
}
