/**
 * Sufi Gundam / Sacred Mecha — Deterministic Shot Script & Timeline Config
 *
 * Add or modify shot objects in `SHOT_SCRIPT` to script new episodes/scenes:
 * {
 *   id: string,
 *   start: number (seconds),
 *   end: number (seconds),
 *   scene: 'S1' | 'S2' | 'S3' | 'S4',
 *   characters: string[],
 *   cameraMove: { type, ... },
 *   action: string,
 *   caption: string,
 *   sfx: Array<{ time: number, type: 'whoosh' | 'ding' | 'rumble' | 'pop' }>
 * }
 */

export const ENGINE_CONFIG = {
  width: 1080,
  height: 1920,
  fps: 24,
  duration: 8.0, // 8.00s demo = 192 deterministic frames
  toneMappingExposure: 1.05,
  bloom: {
    threshold: 0.98,
    strength: 0.32,
    radius: 0.38,
  },
  grainAmount: 0.025,
};

export const PALETTE = {
  sandstoneOchre: 0xd8b98a,
  deepEmerald: 0x0f5e3c,
  crimsonVelvet: 0x8a1c24,
  antiqueGold: 0xd4af37,
  mechaOffWhite: 0xeae6df,
  cobaltBlue: 0x1e4d8c,
  cyanVisor: 0x38f2ff,
  zakuRedEye: 0xff3b30,
  emeraldSun: 0x10b981,
  keyLightWarm: 0xffe2b0,
  skyFill: 0x9ec5e8,
  groundBounce: 0x8c6a4a,
  rimWarm: 0xffd08a,
};

export const SHOT_SCRIPT = [
  {
    id: 'shot-1-hook',
    start: 0.0,
    end: 2.6,
    scene: 'S1',
    characters: ['sufiGundam', 'elderSufi'],
    cameraMove: {
      type: 'locked',
      fov: 42,
      position: [0.0, 1.54, 4.65],
      target: [0.0, 1.38, 0.0],
    },
    action: 'explanatory_gesture',
    caption: 'the last Sufi Gundam Master discusses how the Sun rising from East...',
    sfx: [{ time: 1.55, type: 'whoosh' }],
  },
  {
    id: 'shot-2-cutaway',
    start: 2.6,
    end: 4.6,
    scene: 'S3',
    characters: [],
    cameraMove: {
      type: 'exp_zoom',
      fov: 46,
      position: [0.0, 1.8, 7.2],
      target: [0.0, 2.05, -2.0],
      scaleStart: 1.0,
      scaleEnd: 1.18,
    },
    action: 'cosmic_mandala',
    caption: '...creates a greater gravitational juzbah',
    sfx: [{ time: 2.72, type: 'ding' }],
  },
  {
    id: 'shot-3-payoff',
    start: 4.6,
    end: 8.0,
    scene: 'S1',
    characters: ['sufiGundam', 'elderSufi'],
    cameraMove: {
      type: 'locked_with_trauma',
      fov: 42,
      position: [0.0, 1.54, 4.65],
      target: [0.0, 1.38, 0.0],
      traumaStart: 5.25,
      traumaEnd: 6.55,
      maxOffsetPx: 12,
      maxRollDeg: 0.6,
    },
    action: 'payoff_earthquake_bow',
    caption: 'hence the earthquake is felt',
    sfx: [
      { time: 5.26, type: 'rumble' },
      { time: 6.85, type: 'pop' },
    ],
  },
];

export function getActiveShot(t) {
  for (let i = 0; i < SHOT_SCRIPT.length; i++) {
    const shot = SHOT_SCRIPT[i];
    if (t >= shot.start && t < shot.end) return shot;
  }
  return SHOT_SCRIPT[SHOT_SCRIPT.length - 1];
}
