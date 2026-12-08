import * as THREE from 'three';
import { ENGINE_CONFIG, PALETTE } from './shotScript.js';
import { SERIES_EPISODES, getEpisodeById, getActiveShotForEpisode } from './episodes.js';
import { clothUniforms, createGoldenHourEnvironment, createSkyDome } from './materials.js';
import { createSufiGundam } from './characters/sufiGundam.js';
import { createElderSufi } from './characters/elderSufi.js';
import { createCourtyardScene } from './scenes/courtyard.js';
import { createDesertRidgeScene } from './scenes/desertRidge.js';
import { createCosmicCalligraphyScene } from './scenes/cosmicCalligraphy.js';
import { createDuskOverlookScene } from './scenes/duskOverlook.js';
import {
  createTectonicsBRoll,
  createOpticsBRoll,
  createOrbitBRoll,
  createHeartLightBRoll,
  createShieldTauhidBRoll,
  createBalanceWingsBRoll,
  createImanBatteryBRoll,
} from './scenes/brollScenes.js';
import { createPostProcessing } from './postprocessing.js';
import { ProceduralAudioEngine, VOICE_STYLES } from './audio.js';
import { exportDeterministicWebM } from './exporter.js';

// --- DOM ELEMENTS ---
const canvas = document.getElementById('stage-canvas');
const progressBar = document.getElementById('progress-bar');
const seriesBadge = document.getElementById('series-badge');
const captionEl = document.getElementById('caption-overlay');
const narrationEl = document.getElementById('narration-subtitle');
const episodeSelect = document.getElementById('episode-select');
const episodeMeta = document.getElementById('episode-meta');
const shotJumpRow = document.getElementById('shot-jump-row');
const btnPlay = document.getElementById('btn-play');
const btnNarration = document.getElementById('btn-narration');
const btnMute = document.getElementById('btn-mute');
const voiceStyleSelect = document.getElementById('voice-style');
const voiceSelect = document.getElementById('voice-select');
const btnTestVoice = document.getElementById('btn-test-voice');
const voiceStatusEl = document.getElementById('voice-status');
const btnExport = document.getElementById('btn-export');
const btnCopyIG = document.getElementById('btn-copy-ig');
const scrubber = document.getElementById('timeline-scrubber');
const timeReadout = document.getElementById('time-readout');
const shotBadge = document.getElementById('shot-badge');
const sceneSelect = document.getElementById('scene-select');
const exportStatus = document.getElementById('export-status');

// --- RENDERER ---
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(1);
renderer.setSize(ENGINE_CONFIG.width, ENGINE_CONFIG.height, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = ENGINE_CONFIG.toneMappingExposure;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// --- SCENE, SKY DOME, IBL & FOG ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdcc39e);
scene.fog = new THREE.FogExp2(0xdcc39e, 0.014);

const envMaps = createGoldenHourEnvironment(renderer);
scene.environment = envMaps.golden;
scene.environmentIntensity = 0.58;

const skyDome = createSkyDome();
scene.add(skyDome.mesh);

// --- CAMERA (9:16 vertical hero framing, fov 42 deg) ---
const camera = new THREE.PerspectiveCamera(42, ENGINE_CONFIG.width / ENGINE_CONFIG.height, 0.1, 120);
camera.position.set(0, 1.54, 4.65);

// --- CHIAROSCURO GOLDEN-HOUR LIGHTING ---
const az = THREE.MathUtils.degToRad(52);
const el = THREE.MathUtils.degToRad(22);
const sunDist = 18;
const keyLight = new THREE.DirectionalLight(0xffdda6, 3.8);
keyLight.position.set(
  Math.cos(el) * Math.sin(az) * sunDist,
  Math.sin(el) * sunDist,
  Math.cos(el) * Math.cos(az) * sunDist
);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 40;
keyLight.shadow.camera.left = -6;
keyLight.shadow.camera.right = 6;
keyLight.shadow.camera.top = 6;
keyLight.shadow.camera.bottom = -2;
keyLight.shadow.bias = -0.0003;
keyLight.shadow.normalBias = 0.025;
keyLight.shadow.radius = 2.4;
scene.add(keyLight);

const hemiLight = new THREE.HemisphereLight(PALETTE.skyFill, PALETTE.groundBounce, 0.44);
scene.add(hemiLight);

const rimLight = new THREE.DirectionalLight(PALETTE.rimWarm, 1.45);
rimLight.position.set(-4.5, 4.2, -5.5);
scene.add(rimLight);

// --- CHARACTERS ---
const gundam = createSufiGundam();
gundam.root.position.set(-0.52, 0, 0.05);
gundam.root.rotation.y = 0.24;
scene.add(gundam.root);

const elder = createElderSufi();
elder.root.position.set(0.58, 0, 0.14);
elder.root.rotation.y = -0.30;
scene.add(elder.root);

// --- ARCHITECTURAL & EDUCATIONAL B-ROLL SETS ---
const scenes = {
  S1: createCourtyardScene(),
  S2: createDesertRidgeScene(),
  S3: createCosmicCalligraphyScene(),
  S4: createDuskOverlookScene(),
  B1_TECTONICS: createTectonicsBRoll(),
  B2_OPTICS: createOpticsBRoll(),
  B3_ORBIT: createOrbitBRoll(),
  B_HEART_LIGHT: createHeartLightBRoll(),
  B_SHIELD_TAUHID: createShieldTauhidBRoll(),
  B_BALANCE_WINGS: createBalanceWingsBRoll(),
  B_IMAN_BATTERY: createImanBatteryBRoll(),
};

Object.values(scenes).forEach((s) => {
  s.group.visible = false;
  scene.add(s.group);
});

// --- POST-PROCESSING & AUDIO ---
const post = createPostProcessing(renderer, scene, camera);
const audio = new ProceduralAudioEngine();

// --- STATE ---
let activeEpisode = SERIES_EPISODES[0];
let currentTime = 0.0;
let isPlaying = true;
let sceneOverride = 'AUTO';
let lastFrameMs = performance.now();
let shotButtons = [];

function populateVoiceControls() {
  voiceStyleSelect.innerHTML = '';
  VOICE_STYLES.forEach((s) => {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = s.label;
    voiceStyleSelect.appendChild(opt);
  });
  voiceStyleSelect.value = audio.voiceStyleId;

  const refreshVoiceList = (voices) => {
    const prev = audio.selectedVoiceURI || 'AUTO';
    voiceSelect.innerHTML = '';
    const autoOpt = document.createElement('option');
    autoOpt.value = 'AUTO';
    autoOpt.textContent = 'Auto (Best Malay / ID Voice)';
    voiceSelect.appendChild(autoOpt);

    const list = voices || audio.getAvailableVoices(activeEpisode.lang || 'ms-MY');
    list.forEach((v) => {
      const opt = document.createElement('option');
      opt.value = v.voiceURI || v.name;
      const l = (v.lang || '').toLowerCase();
      const tag = l.startsWith('ms') || l.startsWith('id') ? '[MY/ID] ' : '';
      opt.textContent = `${tag}${v.name} (${v.lang})`;
      voiceSelect.appendChild(opt);
    });
    voiceSelect.value = [...voiceSelect.options].some((o) => o.value === prev) ? prev : 'AUTO';
  };

  audio.onVoicesChanged = refreshVoiceList;
  audio.onVoiceStatus = (msg, state) => {
    if (!voiceStatusEl) return;
    voiceStatusEl.textContent = msg;
    voiceStatusEl.className = `voice-status ${state === 'speaking' ? 'speaking' : state === 'warn' ? 'warn' : ''}`.trim();
  };
  refreshVoiceList(audio.getAvailableVoices(activeEpisode.lang || 'ms-MY'));
}

function populateEpisodeSelect() {
  episodeSelect.innerHTML = '';
  SERIES_EPISODES.forEach((ep) => {
    const opt = document.createElement('option');
    opt.value = ep.id;
    opt.textContent = `${ep.episodeCode}: ${ep.title}`;
    episodeSelect.appendChild(opt);
  });
  episodeSelect.value = activeEpisode.id;
}

function buildShotButtons(episode) {
  shotJumpRow.innerHTML = '';
  shotButtons = [];
  episode.shots.forEach((shot) => {
    const btn = document.createElement('button');
    btn.textContent = shot.label || shot.id;
    btn.dataset.shotId = shot.id;
    btn.addEventListener('click', () => {
      audio.ensureContext();
      currentTime = shot.start + 0.05;
      audio.resetTriggers();
      renderAtTime(currentTime);
      // Always speak this beat (including B-roll), even if currently paused as a preview.
      audio.updateNarration(shot, activeEpisode.id, isPlaying, activeEpisode.lang || 'ms-MY', { force: true });
    });
    shotJumpRow.appendChild(btn);
    shotButtons.push(btn);
  });
}

function selectEpisode(id) {
  activeEpisode = getEpisodeById(id);
  currentTime = 0.0;
  scrubber.max = activeEpisode.duration;
  scrubber.value = 0;
  seriesBadge.textContent = `SUFI GUNDAM • ${activeEpisode.episodeCode}`;
  episodeMeta.textContent = `IG Reels • 1080×1920 (9:16) • 24 fps • ${activeEpisode.duration.toFixed(0)}s`;
  buildShotButtons(activeEpisode);
  audio.resetTriggers();
  audio.stopNarration();
  renderAtTime(0);
  if (isPlaying && activeEpisode.shots.length > 0) {
    audio.updateNarration(activeEpisode.shots[0], activeEpisode.id, true, activeEpisode.lang || 'ms-MY', {
      force: true,
    });
  }
}

function applySceneAtmosphere(sceneKey) {
  Object.entries(scenes).forEach(([k, s]) => {
    s.group.visible = k === sceneKey;
  });

  const useSky = sceneKey === 'S1' || sceneKey === 'S2' || sceneKey === 'S4';
  skyDome.mesh.visible = useSky;

  if (sceneKey === 'S1') {
    scene.background.setHex(0xdcc39e);
    scene.fog.color.setHex(0xe5cb9f);
    scene.fog.density = 0.014;
    scene.environment = envMaps.golden;
    scene.environmentIntensity = 0.58;
  } else if (sceneKey === 'S2') {
    scene.background.setHex(0xd6b07c);
    scene.fog.color.setHex(0xd6b07c);
    scene.fog.density = 0.022;
    scene.environment = envMaps.golden;
    scene.environmentIntensity = 0.58;
  } else if (sceneKey === 'S3') {
    scene.background.setHex(0x1b3f35);
    scene.fog.color.setHex(0x285947);
    scene.fog.density = 0.012;
    scene.environment = envMaps.golden;
    scene.environmentIntensity = 0.45;
  } else if (sceneKey === 'S4') {
    scene.background.setHex(0x141b2d);
    scene.fog.color.setHex(0x1a243b);
    scene.fog.density = 0.020;
    scene.environment = envMaps.dusk;
    scene.environmentIntensity = 0.65;
  } else if (sceneKey === 'B1_TECTONICS') {
    scene.background.setHex(0x1c0d08);
    scene.fog.color.setHex(0x28120a);
    scene.fog.density = 0.025;
    scene.environment = envMaps.golden;
    scene.environmentIntensity = 0.65;
  } else if (sceneKey === 'B2_OPTICS') {
    scene.background.setHex(0x0d1730);
    scene.fog.color.setHex(0x111f3d);
    scene.fog.density = 0.018;
    scene.environment = envMaps.dusk;
    scene.environmentIntensity = 0.7;
  } else if (sceneKey === 'B3_ORBIT') {
    scene.background.setHex(0x091322);
    scene.fog.color.setHex(0x0a1829);
    scene.fog.density = 0.016;
    scene.environment = envMaps.dusk;
    scene.environmentIntensity = 0.75;
  } else if (sceneKey === 'B_HEART_LIGHT' || sceneKey === 'B_IMAN_BATTERY') {
    scene.background.setHex(0x091c16);
    scene.fog.color.setHex(0x0d281f);
    scene.fog.density = 0.018;
    scene.environment = envMaps.dusk;
    scene.environmentIntensity = 0.72;
  } else if (sceneKey === 'B_SHIELD_TAUHID' || sceneKey === 'B_BALANCE_WINGS') {
    scene.background.setHex(0x111524);
    scene.fog.color.setHex(0x171d33);
    scene.fog.density = 0.018;
    scene.environment = envMaps.dusk;
    scene.environmentIntensity = 0.75;
  }
}

function updateCaptionDOM(text, mood = 'edu') {
  if (!text) {
    captionEl.style.display = 'none';
    return;
  }
  captionEl.style.display = 'flex';
  captionEl.className = mood === 'humor' ? 'mood-humor' : mood === 'cta' ? 'mood-cta' : 'mood-edu';

  const words = text.split(' ');
  const mid = Math.ceil(words.length / 2);
  const line1 = words.slice(0, mid).join(' ');
  const line2 = words.slice(mid).join(' ');
  captionEl.innerHTML = line2
    ? `<span class="pill-line">${line1}</span><span class="pill-line">${line2}</span>`
    : `<span class="pill-line">${line1}</span>`;
}

function updateNarrationDOM(text) {
  if (!text) {
    narrationEl.style.display = 'none';
    return;
  }
  narrationEl.style.display = 'block';
  narrationEl.textContent = text;
}

/**
 * Deterministic render at exact timeline timestamp t (seconds)
 */
function renderAtTime(t) {
  const shot = getActiveShotForEpisode(activeEpisode, t);
  const shotLocalT = Math.max(0, t - shot.start);
  const activeSceneKey = sceneOverride === 'AUTO' ? shot.scene : sceneOverride;

  applySceneAtmosphere(activeSceneKey);
  if (skyDome.mesh.visible) {
    skyDome.update(t, activeSceneKey);
  }

  clothUniforms.uTime.value = t;

  const isCutawayOrBRoll = activeSceneKey === 'S3' || activeSceneKey.startsWith('B');
  const showChars = !isCutawayOrBRoll;
  gundam.root.visible = showChars;
  elder.root.visible = showChars;

  if (showChars) {
    gundam.update(t, shot.action, shotLocalT);
    elder.update(t, shot.action, shotLocalT);
  }

  // Update active environment / B-roll
  if (scenes[activeSceneKey] && scenes[activeSceneKey].update) {
    const quakeShot = activeEpisode.shots.find((s) => s.cameraMove && s.cameraMove.type === 'locked_with_trauma');
    const qStart = quakeShot ? quakeShot.cameraMove.traumaStart : 5.25;
    const qEnd = quakeShot ? quakeShot.cameraMove.traumaEnd : 6.85;
    scenes[activeSceneKey].update(t, qStart, qEnd);
  }

  // Camera Direction & Trauma
  const camCfg = shot.cameraMove;
  if (activeSceneKey === 'S3') {
    const u = THREE.MathUtils.clamp((t - shot.start) / (shot.end - shot.start), 0, 1);
    const zoomScale = 1.0 + 0.18 * (Math.pow(2, u) - 1);
    camera.fov = 46 / zoomScale;
    camera.position.set(0, 1.85, 7.0);
    camera.lookAt(0, 2.05, -2.0);
    camera.rotation.z = 0;
    camera.updateProjectionMatrix();
  } else if (activeSceneKey.startsWith('B')) {
    const bPos =
      activeSceneKey === 'B1_TECTONICS'
        ? [0, 2.25, 5.2]
        : activeSceneKey === 'B2_OPTICS'
        ? [0, 1.5, 5.4]
        : activeSceneKey === 'B3_ORBIT'
        ? [0, 2.35, 5.2]
        : [0, 1.35, 5.1];
    const bTgt =
      activeSceneKey === 'B1_TECTONICS'
        ? [0, 0.25, 0]
        : activeSceneKey === 'B2_OPTICS'
        ? [0, 1.25, 0]
        : activeSceneKey === 'B3_ORBIT'
        ? [0, 0.35, 0]
        : [0, 1.05, 0];

    camera.fov = 44;
    camera.position.set(
      bPos[0] + Math.sin(t * 0.65) * 0.28,
      bPos[1] + Math.cos(t * 0.5) * 0.12,
      bPos[2]
    );
    camera.lookAt(bTgt[0], bTgt[1], bTgt[2]);
    camera.rotation.z = 0;
    camera.updateProjectionMatrix();
  } else {
    const pos = camCfg.position || [0, 1.54, 4.65];
    const tgt = camCfg.target || [0, 1.38, 0];
    camera.fov = camCfg.fov || 42;

    let pushZ = 0;
    if (camCfg.type === 'close_push' || camCfg.type === 'hero_low') {
      const u = THREE.MathUtils.clamp((t - shot.start) / Math.max(0.1, shot.end - shot.start), 0, 1);
      pushZ = -0.14 * u;
    }

    camera.position.set(pos[0], pos[1], pos[2] + pushZ);
    camera.lookAt(tgt[0], tgt[1], tgt[2]);

    if (camCfg.type === 'locked_with_trauma' && t >= camCfg.traumaStart && t <= camCfg.traumaEnd) {
      const progress = (t - camCfg.traumaStart) / (camCfg.traumaEnd - camCfg.traumaStart);
      const decay = Math.pow(1 - progress, 1.4);
      const shakeX = (Math.sin(t * 58.0) * 0.6 + Math.cos(t * 97.0) * 0.4) * 0.032 * decay;
      const shakeY = (Math.cos(t * 64.0) * 0.6 + Math.sin(t * 89.0) * 0.4) * 0.032 * decay;
      const roll = Math.sin(t * 47.0) * THREE.MathUtils.degToRad(camCfg.maxRollDeg || 0.6) * decay;

      camera.position.x += shakeX;
      camera.position.y += shakeY;
      camera.rotation.z += roll;
    }
    camera.updateProjectionMatrix();
  }

  updateCaptionDOM(shot.caption, shot.captionMood || 'edu');
  updateNarrationDOM(shot.narration);
  shotButtons.forEach((b) => {
    b.classList.toggle('active', b.dataset.shotId === shot.id);
  });
  progressBar.style.width = `${Math.min(100, (t / activeEpisode.duration) * 100)}%`;
  shotBadge.textContent = `${shot.id.toUpperCase()} • ${activeSceneKey}`;
  timeReadout.textContent = `${t.toFixed(2)}s / ${activeEpisode.duration.toFixed(2)}s (F${Math.round(
    t * ENGINE_CONFIG.fps
  )})`;
  scrubber.value = t;

  post.render(t);
  return shot;
}

// --- MAIN LOOP ---
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.max(0, Math.min(0.05, (now - lastFrameMs) / 1000));
  lastFrameMs = now;

  if (isPlaying) {
    const prevT = currentTime;
    currentTime += dt;
    if (currentTime >= activeEpisode.duration) {
      currentTime = 0;
      audio.resetTriggers();
    }
    audio.update(prevT, currentTime, activeEpisode.shots);
    const shot = renderAtTime(currentTime);
    audio.updateNarration(shot, activeEpisode.id, isPlaying, activeEpisode.lang || 'ms-MY');
  }
}

// --- UI CONTROLS ---
episodeSelect.addEventListener('change', () => {
  selectEpisode(episodeSelect.value);
});

btnPlay.addEventListener('click', () => {
  audio.ensureContext();
  isPlaying = !isPlaying;
  btnPlay.textContent = isPlaying ? 'Pause' : 'Play';
  if (isPlaying) {
    if (!audio.muted) audio.startMusicBed();
    const shot = getActiveShotForEpisode(activeEpisode, currentTime);
    audio.updateNarration(shot, activeEpisode.id, true, activeEpisode.lang || 'ms-MY');
  } else {
    audio.stopMusicBed();
    audio.stopNarration();
  }
});

btnNarration.addEventListener('click', () => {
  audio.setNarrationEnabled(!audio.narrationEnabled);
  btnNarration.textContent = audio.narrationEnabled ? 'Voice: ON' : 'Voice: OFF';
  btnNarration.classList.toggle('primary', audio.narrationEnabled);
  if (audio.narrationEnabled && isPlaying) {
    const shot = getActiveShotForEpisode(activeEpisode, currentTime);
    audio.updateNarration(shot, activeEpisode.id, true, activeEpisode.lang || 'ms-MY');
  }
});

btnMute.addEventListener('click', () => {
  audio.ensureContext();
  audio.setMuted(!audio.muted);
  btnMute.textContent = audio.muted ? 'Audio: OFF' : 'Audio: ON';
  if (!audio.muted && isPlaying) {
    audio.startMusicBed();
    const shot = getActiveShotForEpisode(activeEpisode, currentTime);
    audio.updateNarration(shot, activeEpisode.id, true, activeEpisode.lang || 'ms-MY', { force: true });
  }
});

voiceStyleSelect.addEventListener('change', () => {
  audio.ensureContext();
  audio.setVoiceStyle(voiceStyleSelect.value);
  const shot = getActiveShotForEpisode(activeEpisode, currentTime);
  if (audio.narrationEnabled && !audio.muted) {
    if (isPlaying) {
      audio.updateNarration(shot, activeEpisode.id, true, activeEpisode.lang || 'ms-MY', { force: true });
    } else {
      audio.previewVoice(activeEpisode.lang || 'ms-MY');
    }
  }
});

voiceSelect.addEventListener('change', () => {
  audio.ensureContext();
  audio.setSelectedVoice(voiceSelect.value);
  const shot = getActiveShotForEpisode(activeEpisode, currentTime);
  if (audio.narrationEnabled && !audio.muted) {
    if (isPlaying) {
      audio.updateNarration(shot, activeEpisode.id, true, activeEpisode.lang || 'ms-MY', { force: true });
    } else {
      audio.previewVoice(activeEpisode.lang || 'ms-MY');
    }
  }
});

btnTestVoice.addEventListener('click', () => {
  audio.ensureContext();
  if (!audio.narrationEnabled) {
    audio.setNarrationEnabled(true);
    btnNarration.textContent = 'Voice: ON';
    btnNarration.classList.add('primary');
  }
  if (audio.muted) {
    audio.setMuted(false);
    btnMute.textContent = 'Audio: ON';
  }
  audio.previewVoice(activeEpisode.lang || 'ms-MY');
});

scrubber.addEventListener('input', () => {
  isPlaying = false;
  btnPlay.textContent = 'Play';
  audio.stopMusicBed();
  audio.stopNarration();
  currentTime = parseFloat(scrubber.value);
  audio.resetTriggers();
  renderAtTime(currentTime);
});

scrubber.addEventListener('change', () => {
  if (audio.narrationEnabled && !audio.muted) {
    const shot = getActiveShotForEpisode(activeEpisode, currentTime);
    audio.updateNarration(shot, activeEpisode.id, false, activeEpisode.lang || 'ms-MY', { force: true });
  }
});

sceneSelect.addEventListener('change', () => {
  audio.ensureContext();
  sceneOverride = sceneSelect.value;
  if (sceneOverride !== 'AUTO' && (sceneOverride.startsWith('B') || sceneOverride === 'S3')) {
    const matchingShot = activeEpisode.shots.find((s) => s.scene === sceneOverride);
    if (matchingShot) {
      currentTime = matchingShot.start + 0.05;
      audio.resetTriggers();
    }
  }
  const activeShot = renderAtTime(currentTime);
  if (audio.narrationEnabled && !audio.muted && sceneOverride !== 'AUTO') {
    audio.updateNarration(activeShot, activeEpisode.id, isPlaying, activeEpisode.lang || 'ms-MY', { force: true });
  }
});

btnCopyIG.addEventListener('click', async () => {
  const scriptLines = activeEpisode.shots
    .map((s) => `[${s.start.toFixed(1)}s-${s.end.toFixed(1)}s] (${s.scene}) ${s.narration || s.caption}`)
    .join('\n');
  const fullCopy = `${activeEpisode.igPostCaption}\n\n--- SCRIPT ---\n${scriptLines}`;
  try {
    await navigator.clipboard.writeText(fullCopy);
    exportStatus.textContent = 'Copied IG caption + script to clipboard!';
  } catch (_) {
    exportStatus.textContent = 'Clipboard blocked — script logged to console.';
    console.log(fullCopy);
  }
});

btnExport.addEventListener('click', async () => {
  const wasPlaying = isPlaying;
  isPlaying = false;
  btnPlay.textContent = 'Play';
  audio.stopMusicBed();
  audio.stopNarration();
  btnExport.disabled = true;

  const totalFrames = Math.round(activeEpisode.duration * ENGINE_CONFIG.fps);
  exportStatus.textContent = `Capturing ${totalFrames} frames @ 24fps (1080×1920)...`;

  await exportDeterministicWebM({
    webglCanvas: canvas,
    episode: activeEpisode,
    renderAtTime: (t) => renderAtTime(t),
    audioEngine: audio,
    onProgress: (frame, total) => {
      exportStatus.textContent = `Rendering frame ${frame}/${total} (${Math.round((frame / total) * 100)}%)`;
    },
  });

  exportStatus.textContent = `Exported ${activeEpisode.episodeCode} (.webm saved)`;
  btnExport.disabled = false;
  if (wasPlaying) {
    isPlaying = true;
    btnPlay.textContent = 'Pause';
    if (!audio.muted) audio.startMusicBed();
  }
});

// Unlock WebAudio & SpeechSynthesis on first user interaction if autoplay blocked speech
function handleFirstUserUnlock() {
  audio.ensureContext();
  if (isPlaying && !audio.muted) {
    audio.startMusicBed();
    if (audio.needsUserGesture || (!audio.isSpeaking && !audio.lastSpokenShotKey)) {
      const shot = getActiveShotForEpisode(activeEpisode, currentTime);
      audio.updateNarration(shot, activeEpisode.id, true, activeEpisode.lang || 'ms-MY', { force: true });
    }
  }
}
document.addEventListener('pointerdown', handleFirstUserUnlock, { passive: true });
document.addEventListener('keydown', handleFirstUserUnlock, { passive: true });

// Initialize UI & start loop
populateVoiceControls();
populateEpisodeSelect();
selectEpisode(activeEpisode.id);
requestAnimationFrame(animate);
