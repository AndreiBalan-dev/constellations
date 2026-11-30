import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

THREE.ColorManagement.enabled = false;

/* =========================================================================
   Settings
   ========================================================================= */

const qs = new URLSearchParams(location.search);
const DEV = qs.has('dev');
const JUMP = DEV ? qs.get('jump') : null;
const dev = { speed: DEV ? Number(qs.get('speed')) || 1 : 1, auto: DEV && (qs.has('auto') || !!JUMP) };
if (JUMP) dev.speed = 40;
let phase = 'intro';
function enter(name) {
  phase = name;
  if (JUMP && name === JUMP) {
    dev.speed = 1;
    dev.auto = false;
  }
}

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOUCH = matchMedia('(hover: none)').matches || (DEV && qs.has('touch'));
const LOW = (DEV && qs.has('low')) || matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 720;
const MAX_PR = Math.min(window.devicePixelRatio || 1, 2);
const PACE = reduceMotion ? 0.75 : 1;
const VERB = TOUCH ? 'Tap' : 'Click';

const $ = (s) => document.querySelector(s);
const root = document.documentElement;
if (TOUCH) root.classList.add('touch');
const el = {
  intro: $('#intro'),
  begin: $('#begin'),
  introLine: $('#intro-line'),
  hint: $('#hint'),
  plate: $('#plate'),
  name: $('#name'),
  note: $('#note'),
  closing: $('#closing'),
  target: $('#target'),
  action: $('#action'),
  sound: $('#sound'),
  toast: $('#toast'),
  secrets: $('#secrets'),
  arrow: $('#arrow'),
  stick: $('#stick'),
  knob: $('#knob'),
};
el.introLine.textContent = `${VERB} the star`;

/* =========================================================================
   The two of them. Star positions are percentages of each drawing.
   ========================================================================= */

const PEOPLE = {
  alexandra: {
    key: 'alexandra',
    name: 'Alexandra',
    src: 'assets/alexandra.webp',
    note: 'A new constellation. Its brightest star is Alpha Alexandrae.',
    colors: ['#ffb59e', '#ff7f8e', '#ffe2b0'],
    star: '#ffd9cc',
    tint: '#ffc6b8',
    glow: 'rgba(255, 112, 100, 0.5)',
    stars: [[48, 4], [22, 18], [5, 45], [12, 66], [76, 17], [95, 50], [88, 78], [40, 35], [57, 36], [46, 43], [45, 49], [45, 58], [46, 73], [5, 84], [94, 84]],
    small: [[37, 42], [63, 48]],
    lines: [[0, 1, 0], [0, 4, 0], [1, 2, 1], [4, 5, 1], [2, 3, 2], [5, 6, 2], [7, 8, 3], [7, 9, 4], [8, 9, 4], [9, 10, 5], [10, 11, 6], [11, 12, 7], [12, 13, 8], [12, 14, 8]],
    alpha: 0,
    mini: { id: 'glasses', shape: 'glasses', at: [104, 40], text: 'A pair of glasses, drawn in stars.' },
  },
  anisa: {
    key: 'anisa',
    name: 'Anisa',
    src: 'assets/anisa.webp',
    note: 'A new constellation. Its brightest star is Alpha Anisae.',
    colors: ['#ff9fd2', '#ff66b3', '#ffe9c4'],
    star: '#ffd6ec',
    tint: '#ffcbe7',
    glow: 'rgba(255, 86, 168, 0.5)',
    stars: [[50, 9], [24, 12], [16, 40], [6, 78], [70, 14], [79, 38], [47, 26], [63, 23], [59, 31], [61, 35], [58, 44], [68, 63], [30, 66], [88, 72]],
    small: [],
    lines: [[0, 1, 0], [0, 4, 0], [1, 2, 1], [4, 5, 1], [2, 3, 2], [5, 13, 2], [6, 7, 3], [6, 8, 4], [7, 8, 4], [8, 9, 5], [9, 10, 6], [10, 11, 7], [11, 12, 8], [11, 13, 8]],
    alpha: 0,
    mini: { id: 'cup', shape: 'cup', at: [-104, -36], text: 'A cup of something warm, drawn in stars.' },
  },
};

const SHAPES = {
  glasses: {
    stars: [[-0.95, 0.2], [-0.6, 0.44], [-0.22, 0.3], [-0.18, -0.12], [-0.55, -0.36], [-0.92, -0.12], [0.95, 0.2], [0.6, 0.44], [0.22, 0.3], [0.18, -0.12], [0.55, -0.36], [0.92, -0.12], [-1.34, 0.36], [1.34, 0.36]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 6], [2, 8], [0, 12], [6, 13]],
  },
  crown: {
    stars: [[-1, -0.5], [1, -0.5], [1.05, 0.3], [0.52, -0.02], [0, 0.62], [-0.52, -0.02], [-1.05, 0.3], [0, 0.9], [-1.08, 0.42], [1.08, 0.42]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]],
  },
  cup: {
    stars: [[-0.55, 0.42], [0.55, 0.42], [0.44, -0.42], [-0.44, -0.42], [0.55, 0.22], [0.86, 0.12], [0.8, -0.16], [0.47, -0.22], [-0.86, -0.58], [0.86, -0.58], [-0.12, 0.6], [-0.02, 0.82], [-0.14, 1.04], [0.18, 0.6], [0.28, 0.82], [0.16, 1.04]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [8, 9], [10, 11], [11, 12], [13, 14], [14, 15]],
  },
};

const who = (qs.get('for') || '').toLowerCase();
const ORDER = PEOPLE[who] ? [who] : ['alexandra', 'anisa'];

/* =========================================================================
   World layout
   ========================================================================= */

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const Y = v3(0, 1, 0);
const G_POS = v3(92, 122, 205);
const G_R = 10;
const I_POS = v3(200, 158, 160);
const I_R = 3.6;
const LIGHT_POS = v3(0, 4, 0);
const VANTAGE = 100 / 36;

function makeStage(V, dir, side) {
  const D = 100;
  const C = V.clone().addScaledVector(dir.clone().normalize(), D);
  const BZ = V.clone().sub(C).normalize();
  const BX = new THREE.Vector3().crossVectors(Y, BZ).normalize();
  const BY = new THREE.Vector3().crossVectors(BZ, BX).normalize();
  const S = V.clone().sub(C).applyAxisAngle(Y, side * 0.95).multiplyScalar(1.32).add(C);
  S.y += 14;
  return { V, C, BX, BY, BZ, D, H: 36, S };
}

const STAGES = [
  makeStage(v3(300, 175, 170), v3(1, 0.25, -0.15), 1),
  makeStage(v3(310, 205, 80), v3(0.8, 0.3, -0.5), -1),
];

/* =========================================================================
   Renderer and post
   ========================================================================= */

const canvas = $('#sky');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
} catch (err) {
  root.classList.add('no-gl-mode');
  throw err;
}
let pr = LOW ? Math.min(MAX_PR, 1.5) : MAX_PR;
renderer.setPixelRatio(pr);
renderer.setSize(innerWidth, innerHeight, false);
renderer.setClearColor(0x02030a, 1);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 6000);
const U = { time: { value: 0 }, build: { value: 0 }, rot: { value: 0 }, pr: { value: pr } };

const composerTarget = new THREE.WebGLRenderTarget(innerWidth * pr, innerHeight * pr, { type: THREE.HalfFloatType, samples: LOW ? 0 : 4 });
const composer = new EffectComposer(renderer, composerTarget);
composer.setPixelRatio(pr);
composer.setSize(innerWidth, innerHeight);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.62, 0.5, 0.42);
composer.addPass(bloom);
const finish = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(innerWidth, innerHeight) }, uGrain: { value: 0.022 }, uExposure: { value: 1.0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uTintAmt: { value: 0 } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec2 uRes;
    uniform float uGrain;
    uniform float uExposure;
    uniform vec3 uTint;
    uniform float uTintAmt;
    varying vec2 vUv;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      c += uTint * uTintAmt * 0.02;
      c *= mix(vec3(1.0), 0.72 + uTint * 0.48, uTintAmt * 0.45);
      c = aces(c * uExposure);
      vec2 q = vUv - 0.5;
      q.x *= uRes.x / uRes.y;
      float vig = 1.0 - smoothstep(0.35, 1.25, length(q));
      c *= mix(0.6, 1.0, vig);
      c += (hash(vUv * uRes + fract(uTime * 7.3) * 91.0) - 0.5) * uGrain;
      gl_FragColor = vec4(max(c, 0.0), 1.0);
    }`,
});
composer.addPass(finish);

/* =========================================================================
   Small helpers
   ========================================================================= */

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261130);
function gauss(r = rnd) {
  let u = 0;
  while (!u) u = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}
const lerp = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;
const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);
const ease = {
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  sine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  linear: (t) => t,
};
const col = (hex) => {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
};
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function pickWeighted(list) {
  const r = rnd();
  let acc = 0;
  for (const [v, w] of list) {
    acc += w;
    if (r <= acc) return v;
  }
  return list[list.length - 1][0];
}

function canvasTexture(size, draw) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  draw(cv.getContext('2d'), size);
  return new THREE.CanvasTexture(cv);
}

const glowTex = canvasTexture(128, (g, s) => {
  const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.14, 'rgba(255,255,255,0.6)');
  grd.addColorStop(0.4, 'rgba(255,255,255,0.14)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, s, s);
});

const ringTex = canvasTexture(256, (g, s) => {
  const grd = g.createRadialGradient(s / 2, s / 2, s * 0.3, s / 2, s / 2, s / 2);
  grd.addColorStop(0, 'rgba(255,255,255,0)');
  grd.addColorStop(0.72, 'rgba(255,255,255,0.05)');
  grd.addColorStop(0.9, 'rgba(255,255,255,0.85)');
  grd.addColorStop(0.95, 'rgba(255,255,255,0.3)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, s, s);
});

const cloudTex = canvasTexture(256, (g, s) => {
  const r = mulberry32(77);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 80; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.abs(gauss(r)) * s * 0.15;
    const x = s / 2 + Math.cos(a) * d;
    const y = s / 2 + Math.sin(a) * d * 0.75;
    const rad = s * (0.05 + r() * 0.15);
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, `rgba(255,255,255,${0.05 + r() * 0.08})`);
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.beginPath();
    g.arc(x, y, rad, 0, Math.PI * 2);
    g.fill();
  }
  g.globalCompositeOperation = 'destination-in';
  const m = g.createRadialGradient(s / 2, s / 2, s * 0.08, s / 2, s / 2, s / 2);
  m.addColorStop(0, 'rgba(0,0,0,1)');
  m.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = m;
  g.fillRect(0, 0, s, s);
});

const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

/* =========================================================================
   Shaders
   ========================================================================= */

const POINT_FRAG = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 p = gl_PointCoord - 0.5;
  float d2 = dot(p, p) * 4.0;
  float a = exp(-d2 * 9.0) + exp(-d2 * 2.6) * 0.2;
  a *= 1.0 - smoothstep(0.7, 1.0, d2);
  gl_FragColor = vec4(vColor, a * vAlpha);
}`;

const SPIKE_FRAG = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 p = gl_PointCoord - 0.5;
  float d2 = dot(p, p) * 4.0;
  float core = exp(-d2 * 26.0);
  float halo = exp(-d2 * 5.0) * 0.3;
  vec2 ap = abs(p);
  float spike = (exp(-ap.x * 70.0) * exp(-ap.y * 6.0) + exp(-ap.y * 70.0) * exp(-ap.x * 6.0)) * 0.55;
  float a = (core + halo + spike) * (1.0 - smoothstep(0.75, 1.0, d2));
  gl_FragColor = vec4(mix(vColor, vec3(1.0), clamp(core * 1.2, 0.0, 1.0)), a * vAlpha);
}`;

const NOISE = /* glsl */ `
float hash3(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float vnoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1.0, 0.0, 0.0)), f.x),
                 mix(hash3(i + vec3(0.0, 1.0, 0.0)), hash3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0.0, 0.0, 1.0)), hash3(i + vec3(1.0, 0.0, 1.0)), f.x),
                 mix(hash3(i + vec3(0.0, 1.0, 1.0)), hash3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
float fbm(vec3 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    s += a * vnoise(p);
    p = p * 2.03 + 0.17;
    a *= 0.5;
  }
  return s;
}`;

const SKY_FRAG = /* glsl */ `
${NOISE}
const mat3 ROT = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64);
float fbmR(vec3 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 6; i++) {
    s += a * vnoise(p);
    p = ROT * p * 2.02;
    a *= 0.5;
  }
  return s;
}
varying vec2 vUv;
void main() {
  float phi = (vUv.x - 0.5) * 6.2831853;
  float th = (vUv.y - 0.5) * 3.1415926;
  vec3 d = vec3(cos(th) * cos(phi), sin(th), cos(th) * sin(phi));
  vec3 p = d * 2.4;
  float w = fbmR(p + fbmR(p * 1.7 + 3.1) * 1.5);
  float band = exp(-pow(dot(d, normalize(vec3(0.25, 0.92, -0.3))) / 0.36, 2.0));
  float h = fbmR(p * 0.8 + 11.0);
  vec3 rose = vec3(0.36, 0.09, 0.11);
  vec3 blue = vec3(0.03, 0.1, 0.22);
  vec3 teal = vec3(0.02, 0.16, 0.2);
  vec3 gold = vec3(0.3, 0.17, 0.07);
  vec3 c0 = mix(blue, rose, smoothstep(0.38, 0.66, h));
  c0 = mix(c0, teal, smoothstep(0.55, 0.8, fbmR(p * 1.3 + 5.0)) * 0.7);
  float n = smoothstep(0.4, 0.88, w);
  vec3 c = c0 * n * (0.3 + 0.7 * band) * 0.62;
  c += gold * band * smoothstep(0.52, 0.92, w) * 0.3;
  c += vec3(0.08, 0.07, 0.1) * band * 0.35;
  float dust = smoothstep(0.52, 0.74, fbmR(p * 3.1 + 7.0));
  c *= 1.0 - dust * 0.4 * band;
  gl_FragColor = vec4(c, 1.0);
}`;

const REALM_FRAG = /* glsl */ `
${NOISE}
const mat3 ROT = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64);
float fbmR(vec3 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 6; i++) {
    s += a * vnoise(p);
    p = ROT * p * 2.02;
    a *= 0.5;
  }
  return s;
}
uniform vec3 uColA;
uniform vec3 uColB;
uniform float uSeed;
varying vec2 vUv;
void main() {
  float phi = vUv.x * 6.2831853;
  float th = (vUv.y - 0.5) * 3.1415926;
  vec3 d = vec3(cos(th) * cos(phi), sin(th), cos(th) * sin(phi));
  vec3 p = d * 2.0 + uSeed;
  float w = fbmR(p + fbmR(p * 1.6 + 2.0) * 1.4);
  float n = smoothstep(0.36, 0.86, w);
  float m = smoothstep(0.3, 0.72, fbmR(p * 0.9 + 4.0));
  vec3 c = mix(uColA, uColB, m) * n * 0.42;
  c *= 1.0 - smoothstep(0.55, 0.78, fbmR(p * 3.0 + 9.0)) * 0.5;
  gl_FragColor = vec4(c, 1.0);
}`;

const BG_VERT = /* glsl */ `
uniform float uTime;
uniform float uPR;
uniform float uAlpha;
attribute vec3 aColor;
attribute vec2 aLook;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aLook.x * uPR * 2.0;
  float tw = 0.62 + 0.38 * sin(uTime * (0.45 + aLook.y * 1.9) + aLook.y * 90.0);
  vAlpha = uAlpha * tw;
  vColor = aColor;
}`;

const GALAXY_VERT = /* glsl */ `
uniform float uTime;
uniform float uBuild;
uniform float uRot;
uniform float uPR;
uniform float uAlpha;
attribute vec4 aOrbit;
attribute vec2 aLook;
attribute vec3 aColor;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float g = smoothstep(aOrbit.w, aOrbit.w + 0.22, uBuild);
  float ge = 1.0 - pow(1.0 - g, 3.0);
  float r = aOrbit.x * mix(0.02, 1.0, ge);
  float th = aOrbit.y - uRot * (1.0 + (aLook.y - 0.5) * 0.08) + (1.0 - ge) * 2.6;
  vec3 p = vec3(cos(th) * r, aOrbit.z * ge, sin(th) * r);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = max(-mv.z, 0.001);
  float s = aLook.x * uPR * 240.0 / dist;
  gl_PointSize = clamp(s, 1.0, 18.0 * uPR);
  float tw = 0.84 + 0.16 * sin(uTime * (0.7 + aLook.y * 2.6) + aLook.y * 70.0);
  float born = g * (1.0 + 1.4 * g * (1.0 - g));
  vAlpha = uAlpha * born * tw * smoothstep(1.0, 9.0, dist) * clamp(s, 0.3, 1.0);
  vColor = aColor;
}`;

const LANE_FRAG = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 p = gl_PointCoord - 0.5;
  float d2 = dot(p, p) * 4.0;
  float a = exp(-d2 * 3.0) * (1.0 - smoothstep(0.6, 1.0, d2));
  gl_FragColor = vec4(vColor, a * vAlpha);
}`;

const NEBULA_VERT = /* glsl */ `
uniform float uBuild;
uniform float uRot;
uniform float uAlpha;
attribute vec4 iOrbit;
attribute vec2 iShape;
attribute vec3 iColor;
varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vUv = uv;
  float g = smoothstep(iOrbit.w, iOrbit.w + 0.25, uBuild);
  float th = iOrbit.y - uRot;
  vec3 c = vec3(cos(th) * iOrbit.x, iOrbit.z, sin(th) * iOrbit.x);
  float a = iShape.y - uRot;
  vec2 q = position.xy * iShape.x * mix(0.35, 1.0, g);
  vec2 qr = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
  vec4 world = modelMatrix * vec4(c + vec3(qr.x, 0.0, qr.y), 1.0);
  vec3 toCam = normalize(cameraPosition - world.xyz);
  vAlpha = uAlpha * g * smoothstep(0.03, 0.3, abs(toCam.y));
  vColor = iColor;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const NEBULA_FRAG = /* glsl */ `
uniform sampler2D uMap;
varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;
void main() {
  gl_FragColor = vec4(vColor, texture2D(uMap, vUv).a * vAlpha);
}`;

const FIGURE = /* glsl */ `
uniform vec3 uV;
uniform vec3 uC;
uniform vec3 uBX;
uniform vec3 uBY;
uniform float uH;
uniform float uFlatten;
vec3 figurePoint(vec2 c) { return uC + (c.x * uBX + c.y * uBY) * uH; }
vec3 scattered(vec2 c, float depth) {
  vec3 pf = figurePoint(c);
  return mix(uV + (pf - uV) * depth, pf, uFlatten);
}`;

const DUST_VERT = /* glsl */ `
${FIGURE}
uniform float uTime;
uniform float uPR;
uniform float uAlpha;
uniform float uSize;
uniform float uNear;
uniform vec3 uColA;
uniform vec3 uColB;
uniform vec3 uColC;
attribute vec2 aCoord;
attribute float aDepth;
attribute float aBright;
attribute vec4 aRand;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec3 p = scattered(aCoord, aDepth);
  float loose = (1.0 - uFlatten) * (1.0 - 0.85 * uNear);
  p += vec3(sin(uTime * 0.4 + aRand.x * 6.283), sin(uTime * 0.33 + aRand.y * 6.283), cos(uTime * 0.37 + aRand.z * 6.283)) * (0.1 + 0.9 * loose);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float k = mix(aDepth, 1.0, uFlatten);
  float s = uSize * (0.55 + aRand.w * 0.9) * k * uPR * 100.0 / max(-mv.z, 0.1);
  s *= 1.0 + step(0.975, aRand.w) * 1.4;
  gl_PointSize = clamp(s, 1.0, 40.0);
  float tw = 0.7 + 0.3 * sin(uTime * (1.1 + aRand.x * 2.6) + aRand.y * 40.0);
  vAlpha = uAlpha * tw * (0.55 + 0.45 * aBright) * (1.25 + 0.8 * uNear) * clamp(s, 0.35, 1.0);
  vec3 c = mix(uColA, uColB, aRand.z);
  vColor = mix(c, uColC, step(0.84, aRand.w));
}`;

const KEY_VERT = /* glsl */ `
${FIGURE}
uniform float uTime;
uniform float uPR;
uniform float uAlpha;
uniform float uPulse;
uniform float uScale;
uniform vec3 uTint;
attribute vec2 aCoord;
attribute float aDepth;
attribute float aKind;
attribute float aSeed;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec3 p = scattered(aCoord, aDepth);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float isA = step(0.5, aKind) * (1.0 - step(1.5, aKind));
  float isSmall = step(1.5, aKind);
  float base = mix(mix(8.5, 14.0, isA), 4.5, isSmall) * uScale;
  base *= 1.0 + isA * uPulse * (0.35 + 0.35 * sin(uTime * 3.0));
  float k = mix(aDepth, 1.0, uFlatten);
  gl_PointSize = clamp(base * k * uPR * 100.0 / max(-mv.z, 0.1), 2.0, 110.0);
  vAlpha = uAlpha * (0.82 + 0.18 * sin(uTime * 2.1 + aSeed * 30.0)) * mix(1.0, 0.7, isSmall);
  vColor = uTint;
}`;

const LINE_VERT = /* glsl */ `
${FIGURE}
uniform float uTime;
uniform float uPR;
uniform float uAlpha;
uniform float uDraw;
uniform vec3 uTint;
attribute vec2 aA;
attribute vec2 aB;
attribute float aT;
attribute float aStep;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec3 p = figurePoint(mix(aA, aB, aT));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float prog = clamp(uDraw - aStep, 0.0, 1.0);
  float started = step(0.0001, prog);
  float on = step(aT, prog) * started;
  float head = exp(-pow((aT - prog) * 9.0, 2.0)) * started * (1.0 - step(0.9999, prog));
  gl_PointSize = (1.7 + head * 2.6) * uPR;
  vAlpha = uAlpha * (on * 0.72 + head * 0.9);
  vColor = uTint;
}`;

const GLOW_VERT = /* glsl */ `
${FIGURE}
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(figurePoint(position.xy), 1.0);
}`;

const GLOW_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uTint;
uniform float uAlpha;
varying vec2 vUv;
void main() {
  float l = texture2D(uMap, vUv).r;
  float h = texture2D(uMap, vUv, 2.5).r;
  vec3 c = uTint * (l * 0.85 + h * 1.1) + vec3(l * 0.3);
  gl_FragColor = vec4(c, uAlpha);
}`;

const PLANET_VERT = /* glsl */ `
varying vec3 vN;
varying vec3 vObj;
varying vec3 vWorld;
varying vec2 vUv;
void main() {
  vObj = position;
  vUv = uv;
  vN = normalize(mat3(modelMatrix) * normal);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const PLANET_FRAG = /* glsl */ `
${NOISE}
uniform vec3 uLight;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC2;
uniform vec3 uAtmo;
uniform float uBands;
uniform float uSeed;
uniform float uTime;
uniform float uRadius;
uniform sampler2D uMap;
uniform float uHasMap;
varying vec3 vN;
varying vec3 vObj;
varying vec3 vWorld;
varying vec2 vUv;
void main() {
  vec3 N = normalize(vN);
  vec3 L = normalize(uLight - vWorld);
  vec3 V = normalize(cameraPosition - vWorld);
  vec3 c0;
  if (uHasMap > 0.5) {
    c0 = texture2D(uMap, vUv).rgb * 1.08;
  } else {
    vec3 o = vObj / uRadius;
    float turb = fbm(o * 3.0 + vec3(uSeed, 0.0, uTime * 0.015));
    float lat = o.y + (turb - 0.5) * 0.22;
    float b = sin(lat * uBands + uSeed) * 0.5 + 0.5;
    float b2 = sin(lat * uBands * 2.3 + 1.7) * 0.5 + 0.5;
    c0 = mix(uA, uB, b);
    c0 = mix(c0, uC2, b2 * 0.3 + smoothstep(0.58, 0.78, turb) * 0.45);
  }
  float ndl = dot(N, L);
  float lit = smoothstep(-0.12, 0.75, ndl);
  vec3 c = c0 * (0.02 + 1.15 * lit);
  vec3 Hh = normalize(L + V);
  c += vec3(1.0, 0.95, 0.9) * pow(max(dot(N, Hh), 0.0), 40.0) * 0.12 * lit;
  float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  float back = pow(max(dot(-V, L), 0.0), 3.0);
  c += uAtmo * rim * (smoothstep(-0.35, 0.4, ndl) * 0.85 + back * 0.8);
  gl_FragColor = vec4(c, 1.0);
}`;

const RING_VERT = /* glsl */ `
varying vec3 vWorld;
varying float vR;
void main() {
  vR = length(position.xy);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const RING_FRAG = /* glsl */ `
uniform vec3 uCenter;
uniform vec3 uLight;
uniform vec3 uColA;
uniform vec3 uColB;
uniform float uRadius;
uniform float uInner;
uniform float uOuter;
uniform float uShimmer;
uniform float uTime;
varying vec3 vWorld;
varying float vR;
float h1(float x) { return fract(sin(x * 127.1) * 43758.5453); }
float n1(float x) { float i = floor(x); float f = fract(x); return mix(h1(i), h1(i + 1.0), f * f * (3.0 - 2.0 * f)); }
void main() {
  float t = (vR - uInner) / (uOuter - uInner);
  float bands = n1(t * 34.0) * 0.55 + n1(t * 97.0) * 0.45;
  float a = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.88, 1.0, t)) * (0.2 + 0.8 * bands);
  a *= 1.0 - 0.8 * smoothstep(0.55, 0.58, t) * (1.0 - smoothstep(0.62, 0.65, t));
  vec3 L = normalize(uLight - uCenter);
  vec3 rel = vWorld - uCenter;
  float along = dot(rel, L);
  float perp = length(rel - L * along);
  float shadow = mix(1.0, 0.08, step(along, 0.0) * (1.0 - smoothstep(uRadius * 0.96, uRadius * 1.04, perp)));
  vec3 V = normalize(cameraPosition - vWorld);
  float fwd = pow(max(dot(-V, normalize(uLight - vWorld)), 0.0), 6.0);
  vec3 c = mix(uColA, uColB, bands) * shadow * (0.42 + 0.55 * fwd);
  c *= 1.0 + uShimmer * (0.8 + 0.6 * sin(vR * 2.2 - uTime * 9.0));
  gl_FragColor = vec4(c, a * 0.88);
}`;

const TRAIL_VERT = /* glsl */ `
uniform float uPR;
uniform float uAlpha;
uniform vec3 uHead;
uniform vec3 uTail;
uniform float uLen;
uniform float uSize;
attribute float aT;
attribute vec3 aJit;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec3 p = uHead + uTail * aT * uLen + aJit * aT * uLen * 0.06;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(mix(uSize, 1.0, aT) * uPR * 120.0 / max(-mv.z, 1.0), 1.0, 26.0);
  vAlpha = uAlpha * pow(1.0 - aT, 1.5);
  vColor = mix(vec3(1.0, 0.98, 0.94), vec3(0.62, 0.82, 1.0), aT);
}`;

const MOTE_VERT = /* glsl */ `
uniform vec3 uCam;
uniform float uBox;
uniform float uAlpha;
uniform float uPR;
uniform vec3 uColor;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec3 p = mod(position - uCam + uBox * 0.5, uBox) - uBox * 0.5 + uCam;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = -mv.z;
  gl_PointSize = clamp(1.4 * uPR * 40.0 / max(dist, 1.0), 0.8, 3.2 * uPR);
  vAlpha = uAlpha * (1.0 - smoothstep(25.0, 75.0, dist)) * smoothstep(1.0, 5.0, dist);
  vColor = uColor;
}`;

/* =========================================================================
   Builders
   ========================================================================= */

function bakeEquirect(fragmentShader, uniforms, w) {
  const rt = new THREE.WebGLRenderTarget(w, w / 2, { depthBuffer: false });
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader,
      depthTest: false,
      depthWrite: false,
    }),
  );
  const sc = new THREE.Scene();
  sc.add(quad);
  renderer.setRenderTarget(rt);
  renderer.render(sc, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1));
  renderer.setRenderTarget(null);
  quad.geometry.dispose();
  quad.material.dispose();
  return rt.texture;
}

function buildSky() {
  const t = bakeEquirect(SKY_FRAG, {}, LOW ? 1024 : 2048);
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}

const domeGeo = new THREE.SphereGeometry(1, 48, 32);
function buildDome(person, seed) {
  const map = bakeEquirect(REALM_FRAG, { uColA: { value: new THREE.Color(person.colors[1]) }, uColB: { value: new THREE.Color(person.colors[2]) }, uSeed: { value: seed } }, LOW ? 512 : 1024);
  const dome = new THREE.Mesh(
    domeGeo,
    new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, side: THREE.BackSide, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  dome.scale.setScalar(1300);
  dome.renderOrder = -1;
  dome.frustumCulled = false;
  dome.visible = false;
  return dome;
}

function buildBackground() {
  const N = LOW ? 4200 : 7000;
  const pos = new Float32Array(N * 3);
  const color = new Float32Array(N * 3);
  const look = new Float32Array(N * 2);
  const band = v3(0.25, 0.92, -0.3).normalize();
  const tones = [[col('#fff6ee'), 0.58], [col('#c8d6ff'), 0.2], [col('#ffe0b8'), 0.16], [col('#ffb8a0'), 0.06]];
  const v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    v.set(gauss(), gauss(), gauss()).normalize();
    let size = 0.55 + Math.pow(rnd(), 5) * 2.4;
    let b = 0.45 + rnd() * 0.55;
    if (rnd() < 0.4) {
      v.addScaledVector(band, -v.dot(band) * 0.88).normalize();
      size = 0.5 + rnd() * 0.8;
      b *= 0.6;
    }
    v.multiplyScalar(1500 + rnd() * 300);
    pos.set([v.x, v.y, v.z], i * 3);
    const c = pickWeighted(tones);
    color.set([c[0] * b, c[1] * b, c[2] * b], i * 3);
    look.set([size, rnd()], i * 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(color, 3));
  geo.setAttribute('aLook', new THREE.BufferAttribute(look, 2));
  const pts = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({ uniforms: { uTime: U.time, uPR: U.pr, uAlpha: { value: 0 } }, vertexShader: BG_VERT, fragmentShader: POINT_FRAG, ...ADD }),
  );
  pts.frustumCulled = false;
  pts.renderOrder = 0;

  // a few bright ones with diffraction spikes
  const B = 70;
  const bpos = new Float32Array(B * 3);
  const bcol = new Float32Array(B * 3);
  const blook = new Float32Array(B * 2);
  const spikeTones = [[col('#ffffff'), 0.5], [col('#cfe0ff'), 0.3], [col('#ffe6c8'), 0.2]];
  for (let i = 0; i < B; i++) {
    v.set(gauss(), gauss(), gauss()).normalize().multiplyScalar(1450);
    bpos.set([v.x, v.y, v.z], i * 3);
    const c = pickWeighted(spikeTones);
    const b = 0.6 + rnd() * 0.4;
    bcol.set([c[0] * b, c[1] * b, c[2] * b], i * 3);
    blook.set([5 + Math.pow(rnd(), 3) * 9, rnd()], i * 2);
  }
  const bgeo = new THREE.BufferGeometry();
  bgeo.setAttribute('position', new THREE.BufferAttribute(bpos, 3));
  bgeo.setAttribute('aColor', new THREE.BufferAttribute(bcol, 3));
  bgeo.setAttribute('aLook', new THREE.BufferAttribute(blook, 2));
  const bright = new THREE.Points(bgeo, new THREE.ShaderMaterial({ uniforms: pts.material.uniforms, vertexShader: BG_VERT, fragmentShader: SPIKE_FRAG, ...ADD }));
  bright.frustumCulled = false;
  bright.renderOrder = 0;
  pts.add(bright);
  return pts;
}

function buildGalaxy() {
  const N = LOW ? 56000 : 130000;
  const R = 125;
  const orbit = new Float32Array(N * 4);
  const look = new Float32Array(N * 2);
  const color = new Float32Array(N * 3);
  const bulge = ['#fff1da', '#ffd9a6', '#ffc27e'].map(col);
  const blue = col('#a9c1ff');
  const white = col('#e9eeff');
  const warm = col('#ffe0bd');
  const pinks = ['#ff7cb2', '#ff9cc6', '#ff6a98'].map(col);
  for (let i = 0; i < N; i++) {
    let r;
    let th;
    let y;
    let size;
    let c;
    let b;
    let birth;
    if (rnd() < 0.1) {
      r = Math.abs(gauss()) * 7.5 + rnd() * 2;
      th = rnd() * Math.PI * 2;
      y = gauss() * Math.max(0.6, 4.2 * Math.exp(-r / 5.5));
      size = 0.6 + Math.pow(rnd(), 5) * 1.8;
      c = bulge[(rnd() * 3) | 0];
      b = 0.12 + rnd() * 0.16;
      birth = rnd() * 0.1;
    } else {
      r = Math.min(R, 3 + -Math.log(1 - rnd() * 0.985) * 37);
      const arm = rnd() < 0.5 ? 0 : Math.PI;
      const spine = arm + Math.log(r / 3) / 0.4;
      const wide = rnd() < 0.22;
      const d = gauss() * (2.0 + 0.1 * r) * (wide ? 3.2 : 1);
      th = spine + d / Math.max(r, 3);
      y = gauss() * (0.6 + 2.4 * Math.exp(-r / 22));
      const inArm = Math.exp(-(d * d) / (2 * (2.4 + 0.08 * r) ** 2));
      const u = rnd();
      if (!wide && r > 16 && u < 0.045) {
        c = pinks[(rnd() * 3) | 0];
        size = 1.3 + rnd() * 2.0;
        b = 0.55 + rnd() * 0.3;
      } else if (u < 0.2 + inArm * 0.6) {
        c = mixc(blue, white, rnd());
        size = 0.55 + Math.pow(rnd(), 6) * 3.0;
        b = 0.32 + rnd() * 0.4;
      } else {
        c = mixc(warm, white, rnd() * 0.5);
        size = 0.5 + Math.pow(rnd(), 6) * 2.0;
        b = 0.18 + rnd() * 0.3;
      }
      birth = Math.min(0.78, 0.06 + 0.64 * Math.pow(r / R, 0.8) + rnd() * 0.1);
    }
    orbit.set([r, th, y, birth], i * 4);
    look.set([size, rnd()], i * 2);
    color.set([c[0] * b, c[1] * b, c[2] * b], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  geo.setAttribute('aOrbit', new THREE.BufferAttribute(orbit, 4));
  geo.setAttribute('aLook', new THREE.BufferAttribute(look, 2));
  geo.setAttribute('aColor', new THREE.BufferAttribute(color, 3));
  const pts = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { uTime: U.time, uBuild: U.build, uRot: U.rot, uPR: U.pr, uAlpha: { value: 1 } },
      vertexShader: GALAXY_VERT,
      fragmentShader: POINT_FRAG,
      ...ADD,
    }),
  );
  pts.frustumCulled = false;
  pts.renderOrder = 1;

  // dust lanes along the inner edge of each arm
  const M = LOW ? 1800 : 4200;
  const lo = new Float32Array(M * 4);
  const ll = new Float32Array(M * 2);
  const lc = new Float32Array(M * 3);
  for (let i = 0; i < M; i++) {
    const r = 12 + Math.pow(rnd(), 0.9) * 92;
    const arm = rnd() < 0.5 ? 0 : Math.PI;
    const spine = arm + Math.log(r / 3) / 0.4;
    const th = spine + (2.6 + 0.07 * r + gauss() * 1.4) / r;
    lo.set([r, th, gauss() * 0.5, Math.min(0.85, 0.2 + 0.62 * Math.pow(r / R, 0.8))], i * 4);
    ll.set([5 + rnd() * 6, rnd()], i * 2);
    lc.set([0.035, 0.022, 0.018], i * 3);
  }
  const lgeo = new THREE.BufferGeometry();
  lgeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M * 3), 3));
  lgeo.setAttribute('aOrbit', new THREE.BufferAttribute(lo, 4));
  lgeo.setAttribute('aLook', new THREE.BufferAttribute(ll, 2));
  lgeo.setAttribute('aColor', new THREE.BufferAttribute(lc, 3));
  const lanes = new THREE.Points(
    lgeo,
    new THREE.ShaderMaterial({
      uniforms: { uTime: U.time, uBuild: U.build, uRot: U.rot, uPR: U.pr, uAlpha: { value: 0.4 } },
      vertexShader: GALAXY_VERT,
      fragmentShader: LANE_FRAG,
      transparent: true,
      depthWrite: false,
    }),
  );
  lanes.frustumCulled = false;
  lanes.renderOrder = 2;
  pts.add(lanes);
  return pts;
}

function buildNebulae() {
  const count = LOW ? 46 : 80;
  const base = new THREE.PlaneGeometry(1, 1);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = base.index;
  geo.setAttribute('position', base.attributes.position);
  geo.setAttribute('uv', base.attributes.uv);
  const orbit = new Float32Array(count * 4);
  const shape = new Float32Array(count * 2);
  const color = new Float32Array(count * 3);
  const palette = [[col('#ff5c98'), 0.42], [col('#3f6dff'), 0.28], [col('#2bb0c6'), 0.12], [col('#ffb066'), 0.18]];
  for (let i = 0; i < count; i++) {
    const r = Math.min(115, 8 + -Math.log(1 - rnd() * 0.95) * 30);
    const arm = rnd() < 0.5 ? 0 : Math.PI;
    const th = arm + Math.log(Math.max(r, 3) / 3) / 0.4 + gauss() * 0.12;
    const near = r < 24;
    const c = near ? col('#ffb066') : pickWeighted(palette);
    const b = near ? 0.09 : 0.05 + rnd() * 0.06;
    orbit.set([r, th, gauss() * 1.2, Math.min(0.85, 0.25 + (0.55 * r) / 125 + rnd() * 0.08)], i * 4);
    shape.set([26 + rnd() * 38 + (near ? 20 : 0), rnd() * Math.PI * 2], i * 2);
    color.set([c[0] * b, c[1] * b, c[2] * b], i * 3);
  }
  geo.setAttribute('iOrbit', new THREE.InstancedBufferAttribute(orbit, 4));
  geo.setAttribute('iShape', new THREE.InstancedBufferAttribute(shape, 2));
  geo.setAttribute('iColor', new THREE.InstancedBufferAttribute(color, 3));
  geo.instanceCount = count;
  const mesh = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { uBuild: U.build, uRot: U.rot, uAlpha: { value: 1 }, uMap: { value: cloudTex } },
      vertexShader: NEBULA_VERT,
      fragmentShader: NEBULA_FRAG,
      side: THREE.DoubleSide,
      ...ADD,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return mesh;
}

function glowSprite(color, size, opacity) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(color), opacity, ...ADD }));
  s.scale.set(size, size, 1);
  s.renderOrder = 4;
  return s;
}

function planetMaterial(o) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uLight: { value: LIGHT_POS },
      uA: { value: new THREE.Color(o.a) },
      uB: { value: new THREE.Color(o.b) },
      uC2: { value: new THREE.Color(o.c) },
      uAtmo: { value: new THREE.Color(o.atmo) },
      uBands: { value: o.bands },
      uSeed: { value: o.seed },
      uTime: U.time,
      uRadius: { value: o.radius },
      uMap: { value: null },
      uHasMap: { value: 0 },
    },
    vertexShader: PLANET_VERT,
    fragmentShader: PLANET_FRAG,
  });
}

function buildPlanets() {
  const group = new THREE.Group();
  const tilt = new THREE.Group();
  tilt.position.copy(G_POS);
  tilt.rotation.set(0.38, 0, 0.42);
  const gas = new THREE.Mesh(
    new THREE.SphereGeometry(G_R, LOW ? 64 : 96, LOW ? 48 : 64),
    planetMaterial({ radius: G_R, a: '#e8c7a2', b: '#bf8577', c: '#6b4150', atmo: '#ffb08c', bands: 24, seed: 2.7 }),
  );
  tilt.add(gas);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(13, 23.5, 160, 1),
    new THREE.ShaderMaterial({
      uniforms: {
        uCenter: { value: G_POS },
        uLight: { value: LIGHT_POS },
        uColA: { value: new THREE.Color('#9c8270') },
        uColB: { value: new THREE.Color('#d8c3ad') },
        uRadius: { value: G_R },
        uInner: { value: 13 },
        uOuter: { value: 23.5 },
        uShimmer: { value: 0 },
        uTime: U.time,
      },
      vertexShader: RING_VERT,
      fragmentShader: RING_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 6;
  tilt.add(ring);
  group.add(tilt);

  const ice = new THREE.Mesh(
    new THREE.SphereGeometry(I_R, 64, 48),
    planetMaterial({ radius: I_R, a: '#0e3b57', b: '#5fb8d6', c: '#eaf7ff', atmo: '#86e0ff', bands: 9, seed: 7.3 }),
  );
  ice.position.copy(I_POS);
  group.add(ice);
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 32, 24),
    planetMaterial({ radius: 0.85, a: '#57514f', b: '#8c847f', c: '#c9c1ba', atmo: '#45454f', bands: 3, seed: 11 }),
  );
  group.add(moon);
  return { group, gas, ice, moon, ring };
}

function buildTrail(count, size) {
  const t = new Float32Array(count);
  const jit = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    t[i] = Math.pow(i / (count - 1), 1.3);
    jit.set([gauss(), gauss(), gauss()], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geo.setAttribute('aT', new THREE.BufferAttribute(t, 1));
  geo.setAttribute('aJit', new THREE.BufferAttribute(jit, 3));
  const pts = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { uPR: U.pr, uAlpha: { value: 0 }, uHead: { value: new THREE.Vector3() }, uTail: { value: new THREE.Vector3(1, 0, 0) }, uLen: { value: 40 }, uSize: { value: size } },
      vertexShader: TRAIL_VERT,
      fragmentShader: POINT_FRAG,
      ...ADD,
    }),
  );
  pts.frustumCulled = false;
  pts.renderOrder = 5;
  return pts;
}

function buildMotes() {
  const N = LOW ? 300 : 600;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N * 3; i++) pos[i] = (rnd() - 0.5) * 160;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({ uniforms: { uCam: { value: new THREE.Vector3() }, uBox: { value: 160 }, uAlpha: { value: 0 }, uPR: U.pr, uColor: { value: new THREE.Color(0.82, 0.88, 1) } }, vertexShader: MOTE_VERT, fragmentShader: POINT_FRAG, ...ADD }),
  );
  pts.frustumCulled = false;
  pts.renderOrder = 5;
  return pts;
}

/* ---------- a constellation: her drawing, scattered in depth ---------- */

function samplePortrait(img, count) {
  const w = 420;
  const h = Math.round((w * img.naturalHeight) / img.naturalWidth);
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, w, h);
  const data = g.getImageData(0, 0, w, h).data;
  const idx = [];
  const cum = [];
  let total = 0;
  for (let i = 0, n = w * h; i < n; i++) {
    const v = data[i * 4] / 255;
    if (v > 0.16) {
      total += v * v;
      idx.push(i);
      cum.push(total);
    }
  }
  const aspect = w / h;
  const coord = new Float32Array(count * 2);
  const bright = new Float32Array(count);
  for (let k = 0; k < count; k++) {
    const target = rnd() * total;
    let lo = 0;
    let hi = cum.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < target) lo = mid + 1;
      else hi = mid;
    }
    const i = idx[lo];
    coord[k * 2] = (((i % w) + rnd()) / w - 0.5) * 2 * aspect;
    coord[k * 2 + 1] = (0.5 - (Math.floor(i / w) + rnd()) / h) * 2;
    bright[k] = data[i * 4] / 255;
  }
  return { coord, bright };
}

function figureUniforms(u) {
  return { uV: u.uV, uC: u.uC, uBX: u.uBX, uBY: u.uBY, uH: u.uH, uFlatten: u.uFlatten, uTime: U.time, uPR: U.pr };
}

function keyStars(coords, kinds, depths, u, scale) {
  const n = coords.length;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('aCoord', new THREE.BufferAttribute(new Float32Array(coords.flat()), 2));
  geo.setAttribute('aDepth', new THREE.BufferAttribute(new Float32Array(depths), 1));
  geo.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(kinds), 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(coords.map(() => rnd())), 1));
  const pts = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { ...figureUniforms(u), uAlpha: u.uStars, uPulse: u.uPulse, uTint: u.uTint, uScale: { value: scale } },
      vertexShader: KEY_VERT,
      fragmentShader: SPIKE_FRAG,
      ...ADD,
    }),
  );
  pts.frustumCulled = false;
  pts.renderOrder = 10;
  return pts;
}

function dottedLines(segments, u) {
  const A = [];
  const B = [];
  const T = [];
  const S = [];
  for (const [a, b, step] of segments) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const dots = Math.max(6, Math.round(len / 0.026));
    for (let k = 0; k <= dots; k++) {
      A.push(a[0], a[1]);
      B.push(b[0], b[1]);
      T.push(k / dots);
      S.push(step);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(T.length * 3), 3));
  geo.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(A), 2));
  geo.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(B), 2));
  geo.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(T), 1));
  geo.setAttribute('aStep', new THREE.BufferAttribute(new Float32Array(S), 1));
  const pts = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({ uniforms: { ...figureUniforms(u), uAlpha: u.uLines, uDraw: u.uDraw, uTint: u.uTint }, vertexShader: LINE_VERT, fragmentShader: POINT_FRAG, ...ADD }),
  );
  pts.frustumCulled = false;
  pts.renderOrder = 9;
  return pts;
}

function buildConstellation(person, stage, img) {
  const aspect = img.naturalWidth / img.naturalHeight;
  const toCoord = ([px, py]) => [(px / 100 - 0.5) * 2 * aspect, (0.5 - py / 100) * 2];
  const tex = new THREE.Texture(img);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  const u = {
    uV: { value: stage.V.clone() },
    uC: { value: stage.C.clone() },
    uBX: { value: stage.BX.clone() },
    uBY: { value: stage.BY.clone() },
    uH: { value: stage.H },
    uFlatten: { value: 0 },
    uDust: { value: 0 },
    uStars: { value: 0 },
    uLines: { value: 0 },
    uGlow: { value: 0 },
    uDraw: { value: 0 },
    uPulse: { value: 0 },
    uNear: { value: 0 },
    uSize: { value: LOW ? 3.0 : 2.6 },
    uColA: { value: new THREE.Color(person.colors[0]) },
    uColB: { value: new THREE.Color(person.colors[1]) },
    uColC: { value: new THREE.Color(person.colors[2]) },
    uTint: { value: new THREE.Color(person.star) },
    uMap: { value: tex },
  };
  const group = new THREE.Group();

  const n = LOW ? 7000 : 12000;
  const s = samplePortrait(img, n);
  const depth = new Float32Array(n);
  const rand = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    depth[i] = 0.5 + rnd() * 1.1;
    rand.set([rnd(), rnd(), rnd(), rnd()], i * 4);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  dustGeo.setAttribute('aCoord', new THREE.BufferAttribute(s.coord, 2));
  dustGeo.setAttribute('aDepth', new THREE.BufferAttribute(depth, 1));
  dustGeo.setAttribute('aBright', new THREE.BufferAttribute(s.bright, 1));
  dustGeo.setAttribute('aRand', new THREE.BufferAttribute(rand, 4));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.ShaderMaterial({
      uniforms: { ...figureUniforms(u), uAlpha: u.uDust, uSize: u.uSize, uNear: u.uNear, uColA: u.uColA, uColB: u.uColB, uColC: u.uColC },
      vertexShader: DUST_VERT,
      fragmentShader: POINT_FRAG,
      ...ADD,
    }),
  );
  dust.frustumCulled = false;
  dust.renderOrder = 8;

  const coords = [...person.stars.map(toCoord), ...person.small.map(toCoord)];
  const kinds = [...person.stars.map((_, i) => (i === person.alpha ? 1 : 0)), ...person.small.map(() => 2)];
  const depths = kinds.map((k) => (k === 1 ? 1 : 0.55 + rnd() * 0.9));
  const stars = keyStars(coords, kinds, depths, u, 1);

  const segs = person.lines.map(([i, j, step]) => [toCoord(person.stars[i]), toCoord(person.stars[j]), step]);
  const lines = dottedLines(segs, u);
  const steps = Math.max(...person.lines.map((l) => l[2])) + 1;

  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(2 * aspect, 2),
    new THREE.ShaderMaterial({
      uniforms: { ...figureUniforms(u), uMap: u.uMap, uTint: u.uColA, uAlpha: u.uGlow },
      vertexShader: GLOW_VERT,
      fragmentShader: GLOW_FRAG,
      side: THREE.DoubleSide,
      ...ADD,
    }),
  );
  glow.frustumCulled = false;
  glow.renderOrder = 7;

  const beacon = glowSprite(person.star, 10, 0);
  const wisps = buildWisps(person, stage);
  const dome = buildDome(person, person.key === 'anisa' ? 7.3 : 2.1);
  group.add(glow, dust, lines, stars, beacon, dome, ...wisps);
  return {
    beacon,
    dome,
    wisps,
    realm: 0,
    entered: false,
    tint: new THREE.Color(person.colors[1]),
    key: person.key,
    person,
    stage,
    u,
    group,
    aspect,
    alphaCoord: toCoord(person.stars[person.alpha]),
    steps,
    found: false,
    visible: false,
    warm: 0,
  };
}

function buildWisps(person, stage) {
  const list = [];
  const toV = stage.V.clone().sub(stage.C).normalize();
  let tries = 0;
  while (list.length < (LOW ? 12 : 18) && tries++ < 300) {
    const dir = new THREE.Vector3(gauss(), gauss() * 0.7, gauss()).normalize();
    if (dir.dot(toV) > 0.5) continue;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, color: new THREE.Color(person.colors[list.length % 3]), opacity: 0, ...ADD }));
    s.position.copy(stage.C).addScaledVector(dir, 60 + rnd() * 130);
    const size = 80 + rnd() * 130;
    s.scale.set(size, size, 1);
    s.material.rotation = rnd() * Math.PI * 2;
    s.userData.base = 0.05 + rnd() * 0.06;
    s.renderOrder = 3;
    list.push(s);
  }
  return list;
}

function buildMiniFor(person, stage) {
  const C = stage.C.clone().addScaledVector(stage.BX, person.mini.at[0]).addScaledVector(stage.BY, person.mini.at[1]);
  return buildMini(SHAPES[person.mini.shape], C, stage.BX, stage.BY, 13, person.mini.id, person.mini.text);
}

function buildMini(def, C, BX, BY, H, id, text) {
  const u = {
    uV: { value: C.clone() },
    uC: { value: C },
    uBX: { value: BX.clone() },
    uBY: { value: BY.clone() },
    uH: { value: H },
    uFlatten: { value: 1 },
    uStars: { value: 0 },
    uLines: { value: 0 },
    uDraw: { value: 0 },
    uPulse: { value: 0 },
    uTint: { value: new THREE.Color('#fff0e4') },
  };
  const group = new THREE.Group();
  group.add(
    keyStars(def.stars, def.stars.map(() => 0), def.stars.map(() => 1), u, 0.62),
    dottedLines(def.lines.map(([i, j], k) => [def.stars[i], def.stars[j], k]), u),
  );
  return { id, text, center: C, u, group, steps: def.lines.length, found: false };
}

function figurePointJS(con, x, y, out) {
  const u = con.u;
  return out.copy(u.uC.value).addScaledVector(u.uBX.value, x * u.uH.value).addScaledVector(u.uBY.value, y * u.uH.value);
}
const m4 = new THREE.Matrix4();
function quatFromBasis(bx, by, bz) {
  return new THREE.Quaternion().setFromRotationMatrix(m4.makeBasis(bx, by, bz));
}
function basisQuat(con) {
  const bx = con.u.uBX.value;
  const by = con.u.uBY.value;
  return quatFromBasis(bx, by, new THREE.Vector3().crossVectors(bx, by));
}
function applyBasis(con, q) {
  con.u.uBX.value.set(1, 0, 0).applyQuaternion(q);
  con.u.uBY.value.set(0, 1, 0).applyQuaternion(q);
}
function vantage(con, out) {
  const n = new THREE.Vector3().crossVectors(con.u.uBX.value, con.u.uBY.value).normalize();
  return out.copy(con.u.uC.value).addScaledVector(n, con.u.uH.value * VANTAGE);
}

/* =========================================================================
   Sound: a slow pad, bells and air, all made in the browser
   ========================================================================= */

const Sound = (() => {
  let ctx = null;
  let master;
  let dry;
  let wet;
  let muted = false;
  let nextChord = 0;
  let chordIdx = 0;
  try {
    muted = localStorage.getItem('constellations:muted') === '1';
  } catch {
    /* storage can be unavailable */
  }
  const CHORDS = [
    [73.42, 110.0, 185.0, 277.18, 329.63],
    [61.74, 92.5, 146.83, 220.0, 277.18],
    [49.0, 98.0, 146.83, 185.0, 246.94],
    [55.0, 82.41, 164.81, 246.94, 329.63],
  ];
  const BELLS = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66, 1318.51, 1479.98, 1760.0, 1975.53];

  function impulse(sec, decay) {
    const len = Math.floor(ctx.sampleRate * sec);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }
  function noise(sec) {
    const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * sec), ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource();
    s.buffer = b;
    return s;
  }
  function out(node) {
    node.connect(dry);
    node.connect(wet);
  }
  function env(t0, peak, attack, decay) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
    return g;
  }
  function bell(freq, t0, peak = 0.06, decay = 3.2) {
    const g = env(t0, peak, 0.015, decay);
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq;
    o.connect(g);
    const g2 = env(t0, peak * 0.28, 0.01, decay * 0.35);
    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = freq * 2.76;
    o2.connect(g2);
    out(g);
    out(g2);
    o.start(t0);
    o2.start(t0);
    o.stop(t0 + decay + 0.1);
    o2.stop(t0 + decay + 0.1);
  }
  function air(t0, sec, from, to, peak, q = 1) {
    const n = noise(sec + 0.5);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(from, t0);
    f.frequency.exponentialRampToValueAtTime(to, t0 + sec);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + sec * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + sec + 0.4);
    n.connect(f);
    f.connect(g);
    out(g);
    n.start(t0);
    n.stop(t0 + sec + 0.5);
  }
  function pad(freqs, t0, dur) {
    freqs.forEach((f, i) => {
      const g = ctx.createGain();
      const peak = i === 0 ? 0.05 : 0.03;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + dur * 0.4);
      g.gain.linearRampToValueAtTime(peak * 0.8, t0 + dur * 0.7);
      g.gain.linearRampToValueAtTime(0, t0 + dur);
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.Q.value = 0.3;
      flt.frequency.setValueAtTime(480, t0);
      flt.frequency.linearRampToValueAtTime(1350, t0 + dur * 0.5);
      flt.frequency.linearRampToValueAtTime(560, t0 + dur);
      [-7, 6].forEach((det, k) => {
        const o = ctx.createOscillator();
        o.type = k ? 'sine' : 'triangle';
        o.frequency.value = f;
        o.detune.value = det;
        o.connect(flt);
        o.start(t0);
        o.stop(t0 + dur + 0.05);
      });
      flt.connect(g);
      out(g);
    });
  }
  function schedule() {
    if (!ctx || ctx.state !== 'running') return;
    while (nextChord < ctx.currentTime + 1.5) {
      pad(CHORDS[chordIdx % CHORDS.length], nextChord, 13);
      chordIdx++;
      nextChord += 9;
    }
    if (Math.random() < 0.26) bell(BELLS[(Math.random() * 7) | 0], ctx.currentTime + Math.random() * 0.3, 0.016, 3.6);
  }
  function applyMute(ramp = 0.4) {
    if (!ctx) return;
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(muted ? 0 : 0.85, t + ramp);
  }
  const now = () => ctx.currentTime;
  return {
    get muted() {
      return muted;
    },
    start() {
      if (ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.knee.value = 18;
      comp.ratio.value = 3;
      master.connect(comp);
      comp.connect(ctx.destination);
      const verb = ctx.createConvolver();
      verb.buffer = impulse(5.5, 2.6);
      wet = ctx.createGain();
      wet.gain.value = 0.6;
      wet.connect(verb);
      verb.connect(master);
      dry = ctx.createGain();
      dry.gain.value = 0.45;
      dry.connect(master);
      if (ctx.state === 'suspended') ctx.resume();
      applyMute(2);
      nextChord = ctx.currentTime + 0.4;
      setInterval(schedule, 400);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) ctx.suspend();
        else ctx.resume();
      });
    },
    swell() {
      if (!ctx) return;
      const t = now();
      air(t, 0.22, 3000, 400, 0.05, 0.7);
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(95, t + 0.18);
      o.frequency.exponentialRampToValueAtTime(36, t + 3.8);
      const g = env(t + 0.18, 0.34, 0.05, 4);
      o.connect(g);
      out(g);
      o.start(t + 0.18);
      o.stop(t + 4.4);
      air(t + 0.18, 5.5, 180, 3400, 0.1, 0.8);
      [293.66, 440, 587.33, 880].forEach((fr, i) => bell(fr, t + 0.24 + i * 0.09, 0.045, 6));
    },
    rise(sec) {
      if (!ctx) return;
      const t = now();
      air(t, sec, 260, 2600, 0.06, 1.2);
      [293.66, 369.99, 440, 587.33, 739.99, 880].forEach((fr, i) => bell(fr, t + sec * (0.15 + i * 0.13), 0.02, 3));
    },
    chime(i) {
      if (ctx) bell(BELLS[Math.min(i, BELLS.length - 1)], now(), 0.06, 3.2);
    },
    bloom() {
      if (!ctx) return;
      const t = now();
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => bell(f, t + i * 0.07, 0.05, 5));
    },
    enter() {
      if (!ctx) return;
      const t = now();
      air(t, 2.4, 300, 1200, 0.045, 0.7);
      [293.66, 440, 554.37, 739.99].forEach((f, i) => bell(f, t + 0.2 + i * 0.16, 0.03, 4.5));
    },
    warm(level) {
      if (ctx) bell(level ? 1174.66 : 880, now(), 0.035, 2.4);
    },
    sparkle() {
      if (!ctx) return;
      const t = now();
      [1174.66, 1479.98, 1760, 2349.32].forEach((f, i) => bell(f, t + i * 0.06, 0.035, 2.2));
    },
    whoosh() {
      if (ctx) air(now(), 0.9, 600, 2400, 0.05, 1.4);
    },
    purr() {
      if (!ctx) return;
      const t = now();
      [98, 146.83, 196].forEach((f) => {
        const o = ctx.createOscillator();
        o.type = 'triangle';
        o.frequency.value = f;
        const g = env(t, 0.07, 0.08, 1.8);
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 7;
        const lg = ctx.createGain();
        lg.gain.value = 0.03;
        lfo.connect(lg);
        lg.connect(g.gain);
        o.connect(g);
        out(g);
        o.start(t);
        lfo.start(t);
        o.stop(t + 2);
        lfo.stop(t + 2);
      });
    },
    whee() {
      if (!ctx) return;
      const t = now();
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(520, t);
      o.frequency.exponentialRampToValueAtTime(1560, t + 0.45);
      o.frequency.exponentialRampToValueAtTime(880, t + 0.9);
      const g = env(t, 0.05, 0.04, 1.1);
      o.connect(g);
      out(g);
      o.start(t);
      o.stop(t + 1.3);
    },
    toggle() {
      muted = !muted;
      try {
        localStorage.setItem('constellations:muted', muted ? '1' : '0');
      } catch {
        /* storage can be unavailable */
      }
      applyMute();
      return muted;
    },
  };
})();

/* =========================================================================
   Scene
   ========================================================================= */

scene.background = buildSky();
scene.backgroundIntensity = 0;
const bg = buildBackground();
bg.material.uniforms.uAlpha.value = 0.16;
const galaxy = buildGalaxy();
const nebulae = buildNebulae();
const core = glowSprite('#ffcf9a', 1, 0);
const flash = glowSprite('#fff4e8', 1, 0);
flash.visible = false;
const shock = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ringTex, color: 0xffe2c4, opacity: 0, ...ADD }));
shock.rotation.x = -Math.PI / 2;
shock.visible = false;
shock.renderOrder = 4;
const nova = glowSprite('#cfe2ff', 1, 0);
nova.visible = false;
const planets = buildPlanets();
const ringInv = new THREE.Quaternion();
const comet = buildTrail(90, 7);
const cometHead = glowSprite('#e8f4ff', 5, 0);
const shootTrail = buildTrail(34, 6);
const motes = buildMotes();
scene.add(bg, galaxy, nebulae, core, flash, shock, nova, planets.group, comet, cometHead, shootTrail, motes);
planets.ring.parent.updateMatrixWorld(true);
planets.ring.parent.getWorldQuaternion(ringInv).invert();

let constellations = [];
let minis = [];

/* =========================================================================
   Camera
   ========================================================================= */

function baseFov() {
  const a = innerWidth / innerHeight;
  const h = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(23)) / a));
  return clamp(Math.max(55, h), 55, 80);
}
function orbitPos(radius, elev, az, out) {
  return out.set(Math.sin(az) * Math.cos(elev) * radius, Math.sin(elev) * radius, Math.cos(az) * Math.cos(elev) * radius);
}
const _m = new THREE.Matrix4();
function lookQuat(pos, target, out) {
  _m.lookAt(pos, target, Y);
  return out.setFromRotationMatrix(_m);
}
function forwardOf(q, out) {
  return out.set(0, 0, -1).applyQuaternion(q);
}

const cam = {
  mode: 'cinema',
  pos: orbitPos(80, 1.25, -1, new THREE.Vector3()),
  look: new THREE.Vector3(),
  quat: new THREE.Quaternion(),
  fov: null,
  fovNow: 55,
  hold: null,
  frame: null,
};
const flight = { yaw: 0, pitch: 0, vel: new THREE.Vector3(), lookX: 0, lookY: 0, wheel: 0, speed: 0 };

/** Frame her portrait at its vantage point: the figure above, room for the name below. */
function framing(con) {
  const aspect = innerWidth / innerHeight;
  const u = con.u;
  const H = u.uH.value;
  const W = H * con.aspect;
  const D = H * VANTAGE;
  const topN = aspect < 1 ? 0.84 : 0.86;
  const botN = aspect < 1 ? -0.16 : -0.22;
  const hv = Math.max((2 * H) / (topN - botN), W / (0.86 * aspect));
  const s = topN * hv - H;
  return {
    fov: THREE.MathUtils.radToDeg(2 * Math.atan(hv / D)),
    look: u.uC.value.clone().addScaledVector(u.uBY.value, -s),
  };
}

let clock = 0;
const tweens = [];
function tween(dur, fn, easing = ease.inOut) {
  let rec;
  const p = new Promise((res) => {
    rec = { start: clock, dur: Math.max(0.0001, dur * PACE), fn, easing, res, dead: false };
    tweens.push(rec);
  });
  p.cancel = () => {
    rec.dead = true;
  };
  return p;
}
function stepTweens() {
  for (let i = tweens.length - 1; i >= 0; i--) {
    const t = tweens[i];
    if (t.dead) {
      tweens.splice(i, 1);
      t.res(false);
      continue;
    }
    const p = Math.min(1, (clock - t.start) / t.dur);
    t.fn(t.easing(p), p);
    if (p >= 1) {
      tweens.splice(i, 1);
      t.res(true);
    }
  }
}
const sleep = (s) => tween(s, () => {}, ease.linear);

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _d = new THREE.Vector3();
const _f = new THREE.Vector3();
const _r = new THREE.Vector3();
const _u = new THREE.Vector3();
const _e = new THREE.Euler();

function lookPoint(out, dist) {
  return out.copy(cam.pos).addScaledVector(forwardOf(cam.quat, _a), dist);
}

function enterFree() {
  forwardOf(cam.quat, _a);
  flight.yaw = Math.atan2(-_a.x, -_a.z);
  flight.pitch = Math.asin(clamp(_a.y, -1, 1));
  flight.vel.set(0, 0, 0);
  cam.mode = 'free';
  cam.fov = null;
  cam.hold = null;
  cam.frame = null;
  root.classList.add('flying');
  root.classList.remove('holding');
}

let autopilot = null;
function fly(points, looks, dur, { interruptible = true, fovTo = null, onStep = null } = {}) {
  const P = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const L = new THREE.CatmullRomCurve3(looks, false, 'centripetal');
  const fov0 = cam.fovNow;
  cam.mode = 'cinema';
  cam.hold = null;
  cam.frame = null;
  root.classList.remove('holding');
  const tw = tween(dur, (e, p) => {
    P.getPointAt(e, cam.pos);
    L.getPointAt(e, cam.look);
    cam.fov = lerp(fov0, fovTo ?? baseFov(), e);
    if (onStep) onStep(e, p);
  });
  const ap = { interruptible, silent: false, cancel: () => tw.cancel() };
  autopilot = ap;
  return tw.then((done) => {
    if (autopilot === ap) autopilot = null;
    if (!done && !ap.silent) enterFree();
    return done;
  });
}
function cancelAutopilot(silent) {
  if (!autopilot) return;
  const a = autopilot;
  autopilot = null;
  a.silent = silent;
  a.cancel();
}

/* =========================================================================
   Words on screen
   ========================================================================= */

let hintLock = false;
let hintMode = '';
function setHint(text) {
  if (text) {
    el.hint.textContent = text;
    el.hint.classList.add('on');
  } else {
    el.hint.classList.remove('on');
  }
}

let toastTimer = 0;
function toast(text) {
  el.toast.textContent = text;
  el.toast.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove('on'), 3600);
}

const secrets = new Set();
let secretTotal = 12;
function secret(id, text) {
  if (secrets.has(id)) return;
  secrets.add(id);
  toast(text);
  buzz(10);
  Sound.sparkle();
  el.secrets.textContent = `Secrets ${secrets.size}/${secretTotal}`;
  el.secrets.classList.add('on');
  if (secrets.size === secretTotal) setTimeout(() => toast("Every secret found. You're good at this."), 4200);
}

function showName(con) {
  root.style.setProperty('--tint', con.person.tint);
  root.style.setProperty('--tint-glow', con.person.glow);
  el.name.textContent = con.person.name;
  el.note.textContent = con.person.note;
  el.plate.classList.remove('on');
  void el.plate.offsetWidth;
  el.plate.classList.add('on');
}
function hideName() {
  el.plate.classList.remove('on');
}

let actionFn = null;
function showAction(label, fn) {
  el.action.textContent = label;
  actionFn = fn;
  el.action.classList.add('on');
  if (dev.auto) setTimeout(() => el.action.click(), 1500 / dev.speed);
}
function hideAction() {
  el.action.classList.remove('on');
  actionFn = null;
}
el.action.addEventListener('click', () => {
  const fn = actionFn;
  hideAction();
  el.action.blur();
  if (fn) fn();
});

/* =========================================================================
   The story, then the open sky
   ========================================================================= */

let spin = 0.22;
let spinTarget = 0.22;
let started = false;
let busy = false;
let finaleDone = false;
let finaleState = null;
const fx = { giant: 0, moon: 0, moonAngle: 0 };

async function bang() {
  started = true;
  Sound.start();
  Sound.swell();
  el.intro.classList.add('gone');
  setTimeout(() => el.sound.classList.add('on'), 2500);
  await sleep(0.2);
  flash.visible = true;
  shock.visible = true;
  tween(1.8, (e) => {
    const s = 4 + e * 150;
    flash.scale.set(s, s, 1);
    flash.material.opacity = 1.25 * (1 - e) * (1 - e);
  }, ease.out).then(() => {
    flash.visible = false;
  });
  tween(3.2, (e) => {
    const s = 6 + e * 300;
    shock.scale.set(s, s, 1);
    shock.material.opacity = 0.9 * (1 - e);
  }, ease.out).then(() => {
    shock.visible = false;
  });
  tween(10, (e) => {
    core.material.opacity = 0.42 * e;
    const s = 8 + 52 * e;
    core.scale.set(s, s, 1);
  }, ease.out);
  tween(12, (e) => {
    bg.material.uniforms.uAlpha.value = lerp(0.16, 1, e);
    scene.backgroundIntensity = e;
  });
  const camTw = tween(16, (e) => {
    orbitPos(lerp(80, 270, e), lerp(1.25, 0.54, e), lerp(-1, 0, e), cam.pos);
    cam.look.set(0, 0, 0);
  });
  await tween(15, (e) => {
    U.build.value = e;
    spinTarget = lerp(0.22, 0.035, e);
  }, (t) => 1 - Math.pow(1 - t, 1.7));
  await camTw;
}

async function dive() {
  const first = constellations[0];
  const st = first.stage;
  const P = [cam.pos.clone(), v3(55, 141, 247), v3(105, 139, 236), v3(150, 140, 214), v3(206, 158, 178), v3(262, 170, 200), st.S.clone()];
  const L = [v3(0, 0, 0), v3(30, 40, 70), G_POS.clone(), v3(180, 150, 150), I_POS.clone(), st.C.clone(), st.C.clone()];
  spinTarget = 0.012;
  await fly(P, L, 15, {
    interruptible: false,
    onStep: (e, p) => {
      const a = smooth(p, 0.5, 0.95);
      for (const c of constellations) {
        c.u.uPulse.value = 1;
        c.visible = p > 0.3;
      }
      for (const m of minis) m.u.uStars.value = a * 0.42;
      cometHead.material.opacity = a * 0.9;
      comet.material.uniforms.uAlpha.value = a * 0.85;
    },
  });
}

const freeNow = () => cam.mode === 'free' && !busy;

async function introHints() {
  hintLock = true;
  setHint(TOUCH ? 'Left thumb flies. Right thumb looks around.' : 'W A S D to fly. Drag to look around.');
  await sleep(5.5);
  hintLock = false;
  if (freeNow()) goalHint();
  else setHint('');
}

async function goalHint() {
  if (!freeNow() || !constellations.some((c) => !c.found)) return;
  hintLock = true;
  setHint(`Fly until her stars line up, or ${VERB.toLowerCase()} the brightest one.`);
  await sleep(8);
  hintLock = false;
  hintMode = '?';
  if (!freeNow()) setHint('');
}

const buzz = (ms) => {
  try {
    if (navigator.vibrate) navigator.vibrate(ms);
  } catch {
    /* not every phone allows it */
  }
};

const tintCol = new THREE.Color();
function updateRealms(dt) {
  let amt = 0;
  let wsum = 0;
  tintCol.setRGB(0, 0, 0);
  for (const c of constellations) {
    const d = cam.pos.distanceTo(finaleDone && c.found ? c.u.uC.value : c.stage.C);
    const target = c.visible ? 1 - smooth(d, 120, 300) : 0;
    c.realm += (target - c.realm) * (1 - Math.exp(-dt * 1.6));
    for (const w of c.wisps) w.material.opacity = w.userData.base * c.realm * (finaleDone ? 0 : 1);
    c.dome.visible = c.realm > 0.004;
    c.dome.material.opacity = c.realm * 0.72;
    c.dome.position.copy(camera.position);
    if (!c.found) {
      c.u.uDust.value = c.visible ? smooth(c.realm, 0.04, 0.6) : 0;
      c.u.uStars.value = c.visible ? 0.25 + 0.75 * smooth(c.realm, 0, 0.5) : 0;
      figurePointJS(c, c.alphaCoord[0], c.alphaCoord[1], c.beacon.position);
      c.beacon.material.opacity = c.visible ? 0.85 * (1 - smooth(c.realm, 0.3, 0.9)) : 0;
      const bs = clamp(d * 0.05, 6, 60);
      c.beacon.scale.set(bs, bs, 1);
      if (!c.entered && c.realm > 0.55 && cam.mode === 'free') {
        c.entered = true;
        Sound.enter();
        if (!hintLock) {
          hintLock = true;
          setHint(`Uncharted stars. Fly until they line up, or ${VERB.toLowerCase()} the brightest one.`);
          sleep(6).then(() => {
            hintLock = false;
            hintMode = '?';
          });
        }
      }
    } else {
      c.beacon.material.opacity = 0;
    }
    if (c.realm > 0.005) {
      tintCol.r += c.tint.r * c.realm;
      tintCol.g += c.tint.g * c.realm;
      tintCol.b += c.tint.b * c.realm;
      wsum += c.realm;
    }
    amt = Math.max(amt, c.realm);
  }
  if (wsum > 0) tintCol.multiplyScalar(1 / wsum);
  else tintCol.setRGB(1, 1, 1);
  finish.uniforms.uTint.value.copy(tintCol);
  finish.uniforms.uTintAmt.value = amt;
  motes.material.uniforms.uColor.value.setRGB(0.82, 0.88, 1).lerp(tintCol, amt * 0.7);
}

function nearestUnfound() {
  let best = null;
  let bd = Infinity;
  for (const c of constellations) {
    if (c.found || !c.visible) continue;
    const d = cam.pos.distanceTo(c.u.uC.value);
    if (d < bd) {
      bd = d;
      best = c;
    }
  }
  return best;
}

function offerNext() {
  const next = constellations.find((c) => !c.found);
  if (next) showAction('Find the next one', () => gotoNext(next));
  else if (!finaleDone) showAction('See the whole sky', finale);
  else showAction('Watch again', () => location.reload());
}

async function align(con) {
  const u = con.u;
  const C = u.uC.value.clone();
  const V = vantage(con, new THREE.Vector3());
  const from = cam.pos.clone().sub(C);
  if (from.lengthSq() < 1) from.copy(V).sub(C).multiplyScalar(1.3);
  const to = V.clone().sub(C);
  const r0 = from.length();
  const r1 = to.length();
  const dirFrom = from.clone().normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(dirFrom, to.clone().normalize());
  const qi = new THREE.Quaternion();
  const qt = new THREE.Quaternion();
  const look0 = lookPoint(new THREE.Vector3(), r0);
  const fov0 = cam.fovNow;
  const flat0 = u.uFlatten.value;
  const dur = clamp(3 + from.angleTo(to) * 2.4 + Math.abs(Math.log(r0 / r1)) * 1.5, 3.5, 7);
  Sound.rise(dur * PACE);
  cam.mode = 'cinema';
  cam.hold = null;
  await tween(dur, (e) => {
    qt.copy(qi).slerp(q, e);
    cam.pos.copy(dirFrom).applyQuaternion(qt).multiplyScalar(lerp(r0, r1, e)).add(C);
    const f = framing(con);
    cam.look.lerpVectors(look0, f.look, e);
    cam.fov = lerp(fov0, f.fov, e);
    u.uFlatten.value = Math.max(flat0, smooth(e, 0.72, 1));
  });
  cam.pos.copy(V);
  u.uFlatten.value = 1;
  cam.fov = null;
  cam.frame = con;
}

async function drawLines(con) {
  const u = con.u;
  const steps = con.steps;
  u.uLines.value = 1;
  let last = -1;
  await tween(steps * 0.34 + 0.4, (e) => {
    const d = e * steps;
    u.uDraw.value = d + 0.0001;
    const k = Math.floor(d);
    if (k !== last && k < steps) {
      last = k;
      Sound.chime(k);
    }
  }, ease.linear);
  u.uDraw.value = steps + 1;
  Sound.bloom();
  await tween(2.6, (e) => {
    u.uGlow.value = 0.6 * e;
    u.uLines.value = 1 - 0.5 * e;
    u.uDust.value = 1 - 0.3 * e;
  });
}

function hold(con) {
  cam.mode = 'hold';
  cam.hold = con;
  cam.frame = null;
  root.classList.add('holding');
  vantage(con, cam.pos);
  showName(con);
}

function exitHold() {
  if (cam.mode !== 'hold') return;
  hideName();
  enterFree();
}

async function discover(con) {
  if (busy || con.found || !started) return;
  busy = true;
  con.found = true;
  root.classList.add('holding');
  buzz(18);
  cancelAutopilot(true);
  hideAction();
  hideName();
  setHint('');
  hintLock = false;
  con.u.uPulse.value = 0;
  enter(`align-${con.key}`);
  await align(con);
  enter(`lines-${con.key}`);
  await drawLines(con);
  enter(`name-${con.key}`);
  hold(con);
  busy = false;
  await sleep(2.6);
  offerNext();
}

async function revisit(con) {
  if (busy) return;
  hideName();
  const V = vantage(con, new THREE.Vector3());
  const f = framing(con);
  const start = cam.pos.clone();
  const mid = start.clone().lerp(V, 0.5);
  mid.y += 20;
  Sound.whoosh();
  const done = await fly([start, mid, V], [lookPoint(new THREE.Vector3(), 80), con.u.uC.value.clone(), f.look], clamp(start.distanceTo(V) / 70, 2.5, 7), { fovTo: f.fov });
  if (done) hold(con);
}

async function gotoNext(con) {
  if (busy) return;
  hideName();
  const S = con.stage.S;
  const start = cam.pos.clone();
  const mid = start.clone().lerp(S, 0.5);
  mid.y += 25;
  Sound.whoosh();
  const done = await fly([start, mid, S.clone()], [lookPoint(new THREE.Vector3(), 80), con.u.uC.value.clone().lerp(start, 0.3), con.u.uC.value.clone()], clamp(start.distanceTo(S) / 45, 4, 9));
  if (done) {
    enterFree();
    goalHint();
  }
}

function finaleLayout(n) {
  const aspect = innerWidth / innerHeight;
  const portrait = aspect < 0.95;
  const F = portrait ? v3(0, 180, 460) : v3(0, 150, 380);
  const look = portrait ? v3(0, 110, 0) : v3(0, 92, 0);
  const fwd = look.clone().sub(F).normalize();
  const right = new THREE.Vector3().crossVectors(fwd, Y).normalize();
  const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
  const tv = Math.tan(THREE.MathUtils.degToRad(baseFov() / 2));
  const th = tv * aspect;
  const D = 320;
  const slots = n === 1 ? [[0, portrait ? 0.42 : 0.34]] : portrait ? [[0, 0.55], [0, 0.08]] : [[-0.4, 0.32], [0.4, 0.32]];
  const half = n === 1 ? (portrait ? 0.26 : 0.4) : portrait ? 0.2 : 0.36;
  const q = quatFromBasis(right, up, fwd.clone().negate());
  return {
    F,
    look,
    figures: slots.map(([nx, ny]) => ({
      C: F.clone().addScaledVector(fwd, D).addScaledVector(right, nx * th * D).addScaledVector(up, ny * tv * D),
      H: half * tv * D,
      q,
    })),
  };
}

function placeFinale(cons, lay) {
  cons.forEach((c, i) => {
    const t = lay.figures[i];
    c.u.uC.value.copy(t.C);
    applyBasis(c, t.q);
    c.u.uH.value = t.H;
  });
}

async function finale() {
  if (busy) return;
  busy = true;
  finaleDone = true;
  cancelAutopilot(true);
  hideAction();
  hideName();
  setHint('');
  enter('finale');
  const cons = constellations;
  const lay = finaleLayout(cons.length);
  const starts = cons.map((c) => ({ C: c.u.uC.value.clone(), q: basisQuat(c), H: c.u.uH.value }));
  const start = cam.pos.clone();
  const mid = start.clone().lerp(lay.F, 0.45);
  mid.y += 60;
  const qt = new THREE.Quaternion();
  spinTarget = 0.03;
  Sound.bloom();
  await fly([start, mid, lay.F.clone()], [lookPoint(new THREE.Vector3(), 100), lay.look.clone().lerp(start, 0.3), lay.look.clone()], 10, {
    interruptible: false,
    onStep: (e) => {
      const f = ease.inOut(clamp((e - 0.1) / 0.8, 0, 1));
      cons.forEach((c, i) => {
        const s = starts[i];
        const t = lay.figures[i];
        c.u.uC.value.lerpVectors(s.C, t.C, f);
        qt.slerpQuaternions(s.q, t.q, f);
        applyBasis(c, qt);
        c.u.uH.value = lerp(s.H, t.H, f);
      });
    },
  });
  finaleState = { cons };
  enterFree();
  el.closing.textContent = 'Now you know where to look.';
  el.closing.classList.add('on');
  setTimeout(() => el.closing.classList.remove('on'), 9000);
  busy = false;
  enter('end');
  await sleep(2.5);
  showAction('Watch again', () => location.reload());
}

async function findMini(m) {
  if (m.found) return;
  m.found = true;
  secret(m.id, m.text);
  m.u.uLines.value = 0.85;
  await tween(2.2, (e) => {
    m.u.uDraw.value = e * m.steps + 0.0001;
    m.u.uStars.value = lerp(0.42, 1, e);
  }, ease.linear);
  m.u.uDraw.value = m.steps + 1;
}

function catchComet() {
  secret('comet', 'You caught up with a comet.');
}
function waveNova() {
  secret('nova', 'A far star waved back.');
}

function wish() {
  shoot.alive = false;
  shootTrail.material.uniforms.uAlpha.value = 0;
  secret('wish', 'Wish saved. It stays between you and the sky.');
}
function pokeGiant() {
  fx.giant = 1;
  Sound.purr();
  secret('giant', 'It likes you.');
}
function pokeMoon() {
  fx.moon = 1;
  Sound.whee();
  secret('moon', 'Wheee.');
}

async function story() {
  await begun;
  enter('bang');
  await bang();
  await built;
  enter('dive');
  await dive();
  enter('free');
  enterFree();
  introHints();
}

/* =========================================================================
   Input
   ========================================================================= */

const keys = new Set();
const has = (k) => keys.has(k);
const MOVE = new Set(['w', 'a', 's', 'd', 'q', 'e', 'c', ' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
let typed = '';

function onUserMove() {
  if (!started) return;
  if (cam.mode === 'hold') exitHold();
  else if (cam.mode === 'cinema' && autopilot && autopilot.interruptible) cancelAutopilot(false);
}

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (e.target instanceof HTMLButtonElement && (k === 'enter' || k === ' ')) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (k.length === 1 && k >= 'a' && k <= 'z') {
    typed = (typed + k).slice(-12);
    for (const c of constellations) {
      if (typed.endsWith(c.key)) {
        typed = '';
        if (!c.found) discover(c);
        else revisit(c);
      }
    }
  }
  if (k === 'shift') {
    keys.add(k);
    return;
  }
  if (MOVE.has(k)) {
    keys.add(k);
    onUserMove();
    if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
  }
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());

addEventListener(
  'wheel',
  (e) => {
    if (!started) return;
    onUserMove();
    if (cam.mode !== 'free') return;
    flight.wheel += clamp(-e.deltaY, -300, 300) * 0.22;
    e.preventDefault();
  },
  { passive: false },
);

const pointer = { x: 0, y: 0 };
addEventListener(
  'pointermove',
  (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = -((e.clientY / innerHeight) * 2 - 1);
  },
  { passive: true },
);

const look = { id: null, x: 0, y: 0, sx: 0, sy: 0, t0: 0, moved: false };
const STICK_R = 46;
const stick = { x: 0, y: 0, id: null, cx: 0, cy: 0, t0: 0, moved: false, edge: 0 };
function stickMove(e) {
  let dx = e.clientX - stick.cx;
  let dy = e.clientY - stick.cy;
  const len = Math.hypot(dx, dy);
  if (!stick.moved && len > 10) {
    stick.moved = true;
    onUserMove();
  }
  if (len > STICK_R) {
    dx *= STICK_R / len;
    dy *= STICK_R / len;
  }
  stick.x = dx / STICK_R;
  stick.y = -dy / STICK_R;
  el.knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
}
function stickEnd(e) {
  if (e.type === 'pointerup' && !stick.moved && performance.now() - stick.t0 < 450) handleTap(e.clientX, e.clientY);
  stick.id = null;
  stick.x = 0;
  stick.y = 0;
  stick.edge = 0;
  el.stick.classList.remove('active');
  el.stick.style.left = '';
  el.stick.style.top = '';
  el.knob.style.transform = '';
}
canvas.addEventListener('pointerdown', (e) => {
  const flying = cam.mode === 'free' || cam.mode === 'hold';
  if (e.pointerType !== 'mouse' && flying && stick.id === null && e.clientX < innerWidth * 0.45) {
    stick.id = e.pointerId;
    stick.cx = e.clientX;
    stick.cy = e.clientY;
    stick.t0 = performance.now();
    stick.moved = false;
    el.stick.classList.add('active');
    el.stick.style.left = `${e.clientX}px`;
    el.stick.style.top = `${e.clientY}px`;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* capture can fail on some browsers */
    }
    return;
  }
  if (look.id !== null) return;
  look.id = e.pointerId;
  look.x = look.sx = e.clientX;
  look.y = look.sy = e.clientY;
  look.t0 = performance.now();
  look.moved = false;
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {
    /* capture can fail on some browsers */
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId === stick.id) {
    stickMove(e);
    return;
  }
  if (e.pointerId !== look.id) return;
  const dx = e.clientX - look.x;
  const dy = e.clientY - look.y;
  look.x = e.clientX;
  look.y = e.clientY;
  if (!look.moved && Math.hypot(e.clientX - look.sx, e.clientY - look.sy) > 10) {
    look.moved = true;
    onUserMove();
  }
  if (look.moved && cam.mode === 'free') {
    const k = (e.pointerType === 'mouse' ? 0.0032 : 0.005) * (camera.fov / 60);
    flight.lookX += dx * k;
    flight.lookY += dy * k;
  }
});
function endLook(e) {
  if (e.pointerId === stick.id) {
    stickEnd(e);
    return;
  }
  if (e.pointerId !== look.id) return;
  if (e.type === 'pointerup' && !look.moved && performance.now() - look.t0 < 500) handleTap(e.clientX, e.clientY);
  look.id = null;
}
canvas.addEventListener('pointerup', endLook);
canvas.addEventListener('pointercancel', endLook);

el.target.addEventListener('click', () => {
  const c = nearestUnfound();
  if (c) discover(c);
});
el.sound.setAttribute('aria-pressed', String(!Sound.muted));
el.sound.addEventListener('click', () => {
  el.sound.setAttribute('aria-pressed', String(!Sound.toggle()));
});

const _s = new THREE.Vector3();
function toScreen(p) {
  _c.copy(p).applyMatrix4(camera.matrixWorldInverse);
  if (_c.z > -0.5) return null;
  _s.copy(p).project(camera);
  if (Math.abs(_s.x) > 1.1 || Math.abs(_s.y) > 1.1) return null;
  return { x: (_s.x * 0.5 + 0.5) * innerWidth, y: (-_s.y * 0.5 + 0.5) * innerHeight };
}
function screenRadius(p, r) {
  const d = camera.position.distanceTo(p);
  return (r / d / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * (innerHeight / 2);
}

function handleTap(x, y) {
  if (!started || busy) return;
  let best = null;
  let bestScore = 1;
  const test = (p, radius, fn) => {
    const s = toScreen(p);
    if (!s) return;
    const d = Math.hypot(s.x - x, s.y - y) / radius;
    if (d < bestScore) {
      bestScore = d;
      best = fn;
    }
  };
  if (shoot.alive) test(shoot.head, 90, wish);
  if (nova.visible) test(nova.position, 90, waveNova);
  if (cometHead.material.opacity > 0.2) test(cometHead.position, 56, catchComet);
  for (const c of constellations) if (!c.found && c.visible) test(figurePointJS(c, c.alphaCoord[0], c.alphaCoord[1], _b), 64, () => discover(c));
  for (const m of minis) if (!m.found && m.u.uStars.value > 0.1) test(m.center, 90, () => findMini(m));
  test(G_POS, Math.max(44, screenRadius(G_POS, 15)), pokeGiant);
  test(I_POS, Math.max(40, screenRadius(I_POS, I_R * 1.4)), pokeMoon);
  test(planets.moon.position, 40, pokeMoon);
  for (const c of constellations) {
    if (c.found && !(cam.mode === 'hold' && cam.hold === c)) test(c.u.uC.value, Math.max(70, screenRadius(c.u.uC.value, c.u.uH.value)), () => revisit(c));
  }
  if (best) best();
}

/* =========================================================================
   Frame loop
   ========================================================================= */

function proximityScale() {
  let d = Math.max(0, cam.pos.length() - 125);
  for (const c of constellations) d = Math.min(d, cam.pos.distanceTo(c.u.uC.value) * 0.8);
  d = Math.min(d, cam.pos.distanceTo(G_POS) - G_R, cam.pos.distanceTo(I_POS) - I_R);
  return clamp(d / 110, 0.3, 1.8);
}

function collide() {
  for (const [p, r] of [[G_POS, G_R * 1.45], [I_POS, I_R * 1.6]]) {
    _a.copy(cam.pos).sub(p);
    const d = _a.length();
    if (d < r) {
      _a.normalize();
      cam.pos.copy(p).addScaledVector(_a, r);
      const vn = flight.vel.dot(_a);
      if (vn < 0) flight.vel.addScaledVector(_a, -vn);
    }
  }
  const R = cam.pos.length();
  if (R > 1100) cam.pos.multiplyScalar(1100 / R);
}

function updateFree(dt) {
  flight.yaw += flight.lookX;
  flight.pitch = clamp(flight.pitch + flight.lookY, -1.45, 1.45);
  flight.lookX = 0;
  flight.lookY = 0;
  _e.set(flight.pitch, flight.yaw, 0, 'YXZ');
  cam.quat.setFromEuler(_e);
  const f = (has('w') || has('arrowup') ? 1 : 0) - (has('s') || has('arrowdown') ? 1 : 0) + stick.y;
  const r = (has('d') || has('arrowright') ? 1 : 0) - (has('a') || has('arrowleft') ? 1 : 0) + stick.x;
  const up = (has('e') || has(' ') ? 1 : 0) - (has('q') || has('c') ? 1 : 0);
  _f.set(0, 0, -1).applyQuaternion(cam.quat);
  _r.set(1, 0, 0).applyQuaternion(cam.quat);
  _u.set(0, 1, 0).applyQuaternion(cam.quat);
  _d.set(0, 0, 0).addScaledVector(_f, f).addScaledVector(_r, r).addScaledVector(_u, up);
  if (_d.lengthSq() > 1) _d.normalize();
  stick.edge = Math.hypot(stick.x, stick.y) > 0.94 ? stick.edge + dt : 0;
  _d.multiplyScalar(52 * (has('shift') || stick.edge > 1 ? 3 : 1) * proximityScale());
  flight.vel.lerp(_d, 1 - Math.exp(-dt * 2.6));
  if (flight.wheel) {
    flight.vel.addScaledVector(_f, flight.wheel * proximityScale());
    flight.wheel = 0;
  }
  cam.pos.addScaledVector(flight.vel, dt);
  collide();
}

const par = { x: 0, y: 0 };
function updateCamera(dt) {
  let fovT;
  if (cam.mode === 'free') {
    updateFree(dt);
    fovT = baseFov() + clamp((flight.vel.length() - 60) / 120, 0, 1) * 9;
    cam.fovNow += (fovT - cam.fovNow) * (1 - Math.exp(-dt * 2.5));
  } else if (cam.mode === 'hold') {
    const f = framing(cam.hold);
    lookQuat(cam.pos, f.look, cam.quat);
    cam.fovNow = f.fov;
  } else {
    if (cam.frame) {
      const f = framing(cam.frame);
      cam.look.copy(f.look);
      cam.fovNow = f.fov;
    } else {
      cam.fovNow = cam.fov ?? baseFov();
    }
    lookQuat(cam.pos, cam.look, cam.quat);
  }
  flight.speed = cam.mode === 'free' ? flight.vel.length() : 0;

  camera.position.copy(cam.pos);
  camera.quaternion.copy(cam.quat);
  const aspect = innerWidth / innerHeight;
  if (Math.abs(camera.fov - cam.fovNow) > 0.001 || camera.aspect !== aspect) {
    camera.fov = cam.fovNow;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
  const amt = cam.mode === 'hold' ? 1.2 : cam.mode === 'cinema' && !busy ? 2.5 : 0;
  const k = 1 - Math.exp(-dt * 2.5);
  par.x += (pointer.x * (reduceMotion ? 0 : amt) - par.x) * k;
  par.y += (pointer.y * (reduceMotion ? 0 : amt) - par.y) * k;
  camera.updateMatrixWorld();
  if (Math.abs(par.x) + Math.abs(par.y) > 0.001) {
    _r.setFromMatrixColumn(camera.matrixWorld, 0);
    _u.setFromMatrixColumn(camera.matrixWorld, 1);
    camera.position.addScaledVector(_r, par.x).addScaledVector(_u, par.y * 0.6);
    camera.updateMatrixWorld();
  }
}

function checkWorld(dt) {
  if (!started) return;
  const free = cam.mode === 'free' && !busy;
  for (const c of constellations) {
    let near = 0;
    if (!c.found && c.visible) {
      _a.copy(cam.pos).sub(c.u.uC.value);
      const ang = _a.angleTo(_b.copy(c.stage.V).sub(c.stage.C));
      const ratio = _a.length() / c.stage.D;
      near = clamp(1 - ang / 0.75, 0, 1) * clamp(1 - Math.abs(Math.log(ratio)) / 1.2, 0, 1);
      if (free && ang < 0.17 && ratio > 0.55 && ratio < 1.6) discover(c);
    }
    c.u.uNear.value += (near - c.u.uNear.value) * (1 - Math.exp(-dt * 4));
    const level = c.u.uNear.value > 0.72 ? 2 : c.u.uNear.value > 0.42 ? 1 : 0;
    if (level > c.warm) Sound.warm(level - 1);
    c.warm = level;
  }
  if (free) {
    for (const m of minis) if (!m.found && cam.pos.distanceTo(m.center) < 55) findMini(m);
    if (cam.pos.length() < 20) secret('core', 'You found the middle of everything.');
    _a.copy(cam.pos).sub(G_POS).applyQuaternion(ringInv);
    const rr = Math.hypot(_a.x, _a.z);
    if (Math.abs(_a.y) < 2.2 && rr > 13 && rr < 23.5) secret('rings', 'You threaded the rings.');
    if (cam.pos.distanceTo(cometHead.position) < 24) catchComet();
    if (cam.pos.length() > 980) secret('edge', 'This is the edge. Everything good is back that way.');
    forwardOf(cam.quat, _f);
    if (cam.pos.y < -40 && Math.hypot(cam.pos.x, cam.pos.z) < 170 && _f.y > 0.35) secret('below', 'Even galaxies have an underside.');
  }
  if (cam.mode === 'free' && !busy && !hintLock) {
    let near = 0;
    for (const c of constellations) if (!c.found) near = Math.max(near, c.u.uNear.value);
    const mode = near > 0.72 ? 'almost' : near > 0.42 ? 'warmer' : '';
    if (mode !== hintMode) {
      hintMode = mode;
      setHint(mode === 'almost' ? 'Almost there.' : mode === 'warmer' ? 'Warmer.' : '');
    }
  }
}

let targetOn = false;
let arrowOn = false;
function updateGuides() {
  const g = cam.mode === 'free' && !busy ? nearestUnfound() : null;
  let showT = false;
  let showA = false;
  if (g) {
    figurePointJS(g, g.alphaCoord[0], g.alphaCoord[1], _b);
    _c.copy(_b).applyMatrix4(camera.matrixWorldInverse);
    _s.copy(_b).project(camera);
    const on = _c.z < 0 && Math.abs(_s.x) < 0.94 && Math.abs(_s.y) < 0.94;
    if (on) {
      showT = true;
      const x = (_s.x * 0.5 + 0.5) * innerWidth;
      const y = (-_s.y * 0.5 + 0.5) * innerHeight;
      el.target.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    } else {
      showA = true;
      const ang = Math.atan2(_c.y, _c.x);
      const rx = innerWidth / 2 - 40;
      const ry = innerHeight / 2 - 40;
      const x = innerWidth / 2 + Math.cos(ang) * rx;
      const y = innerHeight / 2 - Math.sin(ang) * ry;
      el.arrow.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(-ang).toFixed(3)}rad)`;
    }
  }
  if (showT !== targetOn) {
    targetOn = showT;
    el.target.classList.toggle('on', showT);
    el.target.setAttribute('aria-label', `${VERB} the brightest star`);
  }
  if (showA !== arrowOn) {
    arrowOn = showA;
    el.arrow.classList.toggle('on', showA);
  }
}

let plateTop = -1;
function updatePlate() {
  if (cam.mode !== 'hold') return;
  figurePointJS(cam.hold, 0, -1, _b).project(camera);
  const y = (-_b.y * 0.5 + 0.5) * innerHeight;
  const top = Math.round(Math.min(y + 18, innerHeight - 170));
  if (Math.abs(top - plateTop) >= 2) {
    plateTop = top;
    root.style.setProperty('--plate-top', `${top}px`);
  }
}

/* ---------- background life ---------- */

const shoot = { alive: false, t: 0, next: 7, head: new THREE.Vector3(), dir: new THREE.Vector3() };
const cometState = { angle: 0.6 };
const novaState = { t: -1, next: 28 };

function updateLife(dt) {
  // shooting stars, only once there's someone to wish
  const open = started && (cam.mode === 'free' || cam.mode === 'hold') && !busy;
  if (shoot.alive) {
    shoot.t += dt;
    shoot.head.addScaledVector(shoot.dir, 240 * dt);
    const u = shootTrail.material.uniforms;
    u.uHead.value.copy(shoot.head);
    u.uTail.value.copy(shoot.dir).negate();
    u.uLen.value = 60;
    u.uAlpha.value = smooth(shoot.t, 0, 0.12) * (1 - smooth(shoot.t, 0.8, 1.3));
    if (shoot.t > 1.3) {
      shoot.alive = false;
      u.uAlpha.value = 0;
    }
  } else if (open) {
    shoot.next -= dt;
    if (shoot.next <= 0) {
      shoot.next = 9 + Math.random() * 14;
      shoot.alive = true;
      shoot.t = 0;
      forwardOf(camera.quaternion, _f);
      _r.setFromMatrixColumn(camera.matrixWorld, 0);
      _u.setFromMatrixColumn(camera.matrixWorld, 1);
      shoot.head
        .copy(camera.position)
        .addScaledVector(_f, 300)
        .addScaledVector(_r, (Math.random() - 0.5) * 300)
        .addScaledVector(_u, 70 + Math.random() * 110);
      shoot.dir.copy(_r).multiplyScalar(Math.random() < 0.5 ? -1 : 1).addScaledVector(_u, -0.6).normalize();
    }
  }

  // a slow comet near the planets, its tail always pointing away from the galaxy's light
  cometState.angle += dt * 0.012;
  const ca = cometState.angle;
  cometHead.position.set(170 + Math.cos(ca) * 150, 190 + Math.sin(ca * 1.3) * 30, 110 + Math.sin(ca) * 150);
  const cu = comet.material.uniforms;
  cu.uHead.value.copy(cometHead.position);
  cu.uTail.value.copy(cometHead.position).sub(LIGHT_POS).normalize();
  cu.uLen.value = 46;

  // now and then, a far star flares and fades
  if (novaState.t >= 0) {
    novaState.t += dt;
    const p = novaState.t / 3.2;
    const a = Math.sin(Math.min(1, p) * Math.PI);
    nova.material.opacity = a * 0.9;
    nova.scale.setScalar(20 + 80 * a);
    if (p >= 1) {
      novaState.t = -1;
      nova.visible = false;
    }
  } else if (open) {
    novaState.next -= dt;
    if (novaState.next <= 0) {
      novaState.next = 30 + Math.random() * 40;
      novaState.t = 0;
      nova.visible = true;
      forwardOf(camera.quaternion, _f);
      _r.setFromMatrixColumn(camera.matrixWorld, 0);
      _u.setFromMatrixColumn(camera.matrixWorld, 1);
      nova.position
        .copy(camera.position)
        .addScaledVector(_f, 1200)
        .addScaledVector(_r, (Math.random() - 0.5) * 1100)
        .addScaledVector(_u, (Math.random() - 0.2) * 600);
    }
  }

  // space dust that streaks by when you fly
  const mu = motes.material.uniforms;
  mu.uCam.value.copy(camera.position);
  mu.uAlpha.value += (clamp(flight.speed / 45, 0, 1) * 0.75 - mu.uAlpha.value) * (1 - Math.exp(-dt * 3));

  // planets
  fx.giant *= Math.exp(-dt * 0.7);
  fx.moon *= Math.exp(-dt * 0.9);
  planets.gas.rotation.y += dt * (0.05 + fx.giant * 2.4);
  planets.ring.material.uniforms.uShimmer.value = fx.giant;
  fx.moonAngle += dt * (0.3 + fx.moon * 7);
  const ma = fx.moonAngle;
  planets.moon.position.set(I_POS.x + Math.cos(ma) * 7.5, I_POS.y + Math.sin(ma * 0.7) * 1.2 + fx.moon * 3 * Math.sin(ma * 2), I_POS.z + Math.sin(ma) * 7.5);
  planets.ice.rotation.y += dt * 0.08;
}

/* ---------- keep it smooth on every device ---------- */

const perf = { acc: 0, n: 0, grace: 3 };
function adapt(realDt) {
  perf.grace -= realDt;
  if (perf.grace > 0) return;
  perf.acc += realDt;
  perf.n++;
  if (perf.n < 90) return;
  const avg = perf.acc / perf.n;
  perf.acc = 0;
  perf.n = 0;
  let next = pr;
  if (avg > 0.026 && pr > 1) next = Math.max(1, pr - 0.25);
  else if (avg > 0.034 && pr <= 1 && bloom.enabled) {
    bloom.enabled = false;
    return;
  } else if (avg < 0.0125 && pr < MAX_PR) next = Math.min(MAX_PR, pr + 0.25);
  if (next !== pr) {
    pr = next;
    renderer.setPixelRatio(pr);
    composer.setPixelRatio(pr);
    composer.setSize(innerWidth, innerHeight);
    U.pr.value = pr;
    perf.grace = 1.5;
  }
}

let lastNow = performance.now();
function frame(now) {
  const real = Math.min(0.1, Math.max(0, (now - lastNow) / 1000));
  lastNow = now;
  const dt = Math.min(0.05, real) * dev.speed;
  clock += dt;
  U.time.value = clock;
  spin += (spinTarget - spin) * (1 - Math.exp(-dt * 1.2));
  U.rot.value += spin * dt;
  stepTweens();
  updateCamera(dt);
  bg.position.copy(camera.position);
  updateLife(dt);
  updateRealms(dt);
  checkWorld(dt);
  updateGuides();
  updatePlate();
  finish.uniforms.uTime.value = clock;
  composer.render(dt);
  adapt(real);
  requestAnimationFrame(frame);
}

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight, false);
  composer.setSize(innerWidth, innerHeight);
  finish.uniforms.uRes.value.set(innerWidth, innerHeight);
  if (finaleState) {
    const lay = finaleLayout(finaleState.cons.length);
    placeFinale(finaleState.cons, lay);
  }
});

/* =========================================================================
   Start: the page paints at once, the heavy parts load behind the first tap
   ========================================================================= */

function loadImage(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => res(img);
    img.onerror = () => rej(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

const begun = new Promise((res) => {
  el.begin.addEventListener('click', res, { once: true });
  if (dev.auto) setTimeout(res, 400);
});

const built = begun
  .then(() => Promise.all(ORDER.map((k) => loadImage(PEOPLE[k].src))))
  .then((imgs) => {
    constellations = ORDER.map((k, i) => buildConstellation(PEOPLE[k], STAGES[i], imgs[i]));
    minis = ORDER.map((k, i) => buildMiniFor(PEOPLE[k], STAGES[i]));
    minis.push(buildMini(SHAPES.crown, v3(0, 262, 64), v3(1, 0, 0), v3(0, 1, 0), 16, 'crown', 'A crown, for whoever found it.'));
    secretTotal = 9 + minis.length;
    constellations.forEach((c) => scene.add(c.group));
    minis.forEach((m) => scene.add(m.group));
  });

begun.then(() => {
  const loader = new THREE.TextureLoader();
  for (const [file, mesh] of [['assets/giant.webp', planets.gas], ['assets/ice.webp', planets.ice]]) {
    loader.load(file, (t) => {
      t.anisotropy = 8;
      mesh.material.uniforms.uMap.value = t;
      mesh.material.uniforms.uHasMap.value = 1;
    });
  }
});

cam.look.set(0, 0, 0);
requestAnimationFrame(frame);
story();

if (DEV) {
  window.__dev = Object.assign(dev, {
    state: () => ({
      phase,
      mode: cam.mode,
      clock: +clock.toFixed(2),
      build: +U.build.value.toFixed(3),
      cam: cam.pos.toArray().map((v) => +v.toFixed(1)),
      fov: +cam.fovNow.toFixed(1),
      pr,
      secrets: [...secrets],
      near: constellations.map((c) => +c.u.uNear.value.toFixed(2)),
    }),
    discover: (i) => discover(constellations[i]),
    finale: () => finale(),
    tap: (x, y) => handleTap(x, y),
    goto: (x, y, z, lx, ly, lz) => {
      cam.pos.set(x, y, z);
      lookQuat(cam.pos, v3(lx, ly, lz), cam.quat);
      enterFree();
    },
    keys,
    ringPoint: () => v3(18, 0, 0).applyQuaternion(ringInv.clone().invert()).add(G_POS).toArray(),
    stage: (i) => ({ V: STAGES[i].V.toArray(), C: STAGES[i].C.toArray() }),
  });
}
