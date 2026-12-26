import { draftContext } from "./core/draft-context.js";
import { sanitizeReplyText } from "./core/reply-text.js";
import { getReplyTargetId, replyContextPayload } from "./core/post-context.js";
import { mountReplyMemory } from "./core/reply-memory.js";
import { mountReplyFeedback } from "./core/reply-feedback.js";

/**
 * OneReply — Chrome Side Panel Production Studio Engine
 * Full implementation: Real X post context, WebGL aurora shader,
 * live drafting, refinement, undo/redo history, dial synchronization,
 * and 90-day extension session authentication.
 */

const $ = (id) => document.getElementById(id);

// Avatar Colors Palette (Daylight editorial tones — zero purple/pink)
const AVATAR_COLORS = [
  "#112739",
  "#059669",
  "#B45309",
  "#1657A5",
  "#0369A1",
  "#0F766E",
  "#334155",
  "#475569",
];

function getAvatarColor(str) {
  if (!str) return AVATAR_COLORS[0];
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

// -----------------------------------------------------------------------------
// 1. SCOPED WEBGL AURORA / STUDIO MESH SHADER
// -----------------------------------------------------------------------------
const shell = $("sidebar-shell");
const canvas = $("shader-canvas");
let gl = null;

try {
  if (canvas) {
    gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      powerPreference: "high-performance",
    });
  }
} catch (e) {
  console.warn("WebGL not supported:", e);
}

const vertexShaderSource = `
  attribute vec2 a_position;
  void main() { gl_Position = vec4(a_position, 0.0, 1.0); }
`;

const fragmentShaderSource = `
  precision highp float;
  uniform vec2 u_resolution;
  uniform float u_phase;
  uniform vec2 u_mouse;
  uniform float u_theme;
  uniform float u_elevation;
  uniform float u_intensity;
  uniform float u_topShift;
  uniform float u_prism;
  uniform float u_dpr;

  vec4 permute(vec4 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
      const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
      const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
      vec3 i  = floor(v + dot(v, C.yyy));
      vec3 x0 = v - i + dot(i, C.xxx);
      vec3 g = step(x0.yzx, x0.xyz);
      vec3 l = 1.0 - g;
      vec3 i1 = min(g.xyz, l.zxy);
      vec3 i2 = max(g.xyz, l.zxy);
      vec3 x1 = x0 - i1 + C.xxx;
      vec3 x2 = x0 - i2 + C.yyy;
      vec3 x3 = x0 - D.yyy;
      i = mod(i, 289.0);
      vec4 p = permute(permute(permute(
                i.z + vec4(0.0, i1.z, i2.z, 1.0))
              + i.y + vec4(0.0, i1.y, i2.y, 1.0))
              + i.x + vec4(0.0, i1.x, i2.x, 1.0));
      float n_ = 1.0 / 7.0;
      vec3 ns = n_ * D.wyz - D.xzx;
      vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
      vec4 x_ = floor(j * ns.z);
      vec4 y_ = floor(j - 7.0 * x_);
      vec4 x = x_ * ns.x + ns.yyyy;
      vec4 y = y_ * ns.x + ns.yyyy;
      vec4 h = 1.0 - abs(x) - abs(y);
      vec4 b0 = vec4(x.xy, y.xy);
      vec4 b1 = vec4(x.zw, y.zw);
      vec4 s0 = floor(b0) * 2.0 + 1.0;
      vec4 s1 = floor(b1) * 2.0 + 1.0;
      vec4 sh = -step(h, vec4(0.0));
      vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
      vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
      vec3 p0 = vec3(a0.xy, h.x);
      vec3 p1 = vec3(a0.zw, h.y);
      vec3 p2 = vec3(a1.xy, h.z);
      vec3 p3 = vec3(a1.zw, h.w);
      vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
      p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
      vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
      m = m * m;
      return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

  void main() {
      vec2 uv = gl_FragCoord.xy / u_resolution.xy;
      float aspect = u_resolution.x / u_resolution.y;
      vec2 p = vec2((uv.x - 0.5) * aspect, uv.y);

      vec2 mouseOffset = (u_mouse - 0.5) * 0.08;
      float n1 = snoise(vec3(p.x * 1.25 + mouseOffset.x, p.y * 1.45 + u_phase * 0.45, u_phase * 0.55));
      float n2 = snoise(vec3(p.x * 2.2 - n1 * 0.5 - mouseOffset.y, p.y * 1.9 - u_phase * 0.35, u_phase * 0.72 + 4.2));
      float flow = (n1 * 0.58 + n2 * 0.42);

      float bottomCurve = sin(uv.x * 3.14159265) * 0.06;
      float distFromBottom = max(0.0, uv.y - bottomCurve - flow * 0.08);
      float bottomMask = exp(-distFromBottom * u_elevation);
      float bottomEdgeBloom = exp(-uv.y * (u_elevation * 1.55));

      float topCurve = sin(uv.x * 3.14159265) * 0.04;
      float distFromTop = max(0.0, (1.0 - uv.y) - topCurve - flow * 0.04);
      float centerFocus = 1.0 - smoothstep(0.0, 0.95, abs(uv.x - 0.5));
      float topClamp = smoothstep(0.62, 0.92, uv.y);
      float topMask = exp(-distFromTop * 7.2) * (0.58 + 0.42 * centerFocus) * topClamp;
      float topEdgeBloom = exp(-(1.0 - uv.y) * 14.0) * (0.65 + 0.35 * centerFocus);

      float activeMask = mix(bottomMask, topMask, u_topShift);
      float activeEdge = mix(bottomEdgeBloom, topEdgeBloom, u_topShift);

      float cellSize = 13.0 * max(u_dpr, 1.0);
      vec2 meshUV = fract(gl_FragCoord.xy / cellSize) - 0.5;
      float meshDot = 1.0 - smoothstep(0.030, 0.095, length(meshUV));
      float meshLines = max(1.0 - smoothstep(0.0, 0.030, abs(meshUV.x)), 1.0 - smoothstep(0.0, 0.030, abs(meshUV.y))) * 0.25;
      float meshPattern = (meshDot * 0.65 + meshLines * 0.75) * (0.75 + 0.25 * n2);
      float meshLight = clamp((activeMask * 1.05 + activeEdge * 0.78) * u_intensity, 0.0, 1.0);

      float waveA = smoothstep(-0.65, 0.75, n1 + sin(uv.x * 2.8 + u_phase * 1.1) * 0.25);
      float waveB = smoothstep(-0.45, 0.85, n2 + cos(uv.x * 2.1 - u_phase * 0.9) * 0.22);

      vec3 darkBase      = vec3(0.031, 0.043, 0.059);
      vec3 darkMidnight  = vec3(0.051, 0.086, 0.133);
      vec3 darkSapphire  = vec3(0.078, 0.165, 0.275);
      vec3 darkRoyalGlow = vec3(0.118, 0.306, 0.510);
      vec3 darkSky       = vec3(0.157, 0.384, 0.620);

      vec3 darkAurora = mix(darkMidnight, darkSapphire, waveA);
      darkAurora = mix(darkAurora, darkRoyalGlow, waveB * 0.42);
      darkAurora = mix(darkAurora, darkSky, u_prism * waveB * 0.35);

      float darkStrength = clamp(activeMask * u_intensity * 1.10, 0.0, 1.0);
      vec3 darkResult = mix(darkBase, darkAurora, darkStrength);
      darkResult += darkRoyalGlow * activeEdge * (0.28 + 0.10 * n2) * u_intensity;
      darkResult += vec3(0.48, 0.74, 0.96) * meshPattern * (0.012 + 0.095 * meshLight);

      vec3 lightBase       = vec3(0.969, 0.980, 0.992);
      vec3 lightSkyMist    = vec3(0.863, 0.933, 0.992);
      vec3 lightCobaltMist = vec3(0.776, 0.886, 0.984);
      vec3 lightCloudWash  = vec3(0.914, 0.961, 0.996);

      vec3 lightAurora = mix(lightSkyMist, lightCobaltMist, waveA);
      lightAurora = mix(lightAurora, lightCloudWash, (0.28 + u_prism * 0.42) * waveB);

      float lightStrength = clamp(activeMask * u_intensity * 1.05, 0.0, 1.0);
      vec3 lightResult = mix(lightBase, lightAurora, lightStrength);
      lightResult = mix(lightResult, lightCobaltMist * 0.96, activeEdge * (0.28 + 0.10 * n2) * u_intensity);
      lightResult = mix(lightResult, vec3(0.14, 0.35, 0.58), meshPattern * (0.010 + 0.070 * meshLight));

      vec3 color = mix(darkResult, lightResult, u_theme);
      color += (ign(gl_FragCoord.xy) - 0.5) / 255.0 * 1.4;
      gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
  }
`;

function createShader(glCtx, type, src) {
  const s = glCtx.createShader(type);
  glCtx.shaderSource(s, src);
  glCtx.compileShader(s);
  if (!glCtx.getShaderParameter(s, glCtx.COMPILE_STATUS)) {
    console.error(glCtx.getShaderInfoLog(s));
    return null;
  }
  return s;
}

let program = null;
let resolutionLoc,
  phaseLoc,
  mouseLoc,
  themeLoc,
  elevationLoc,
  intensityLoc,
  topShiftLoc,
  prismLoc,
  dprLoc;

try {
  if (gl) {
    const vs = createShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
    const fs = createShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);
    program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const posLoc = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    resolutionLoc = gl.getUniformLocation(program, "u_resolution");
    phaseLoc = gl.getUniformLocation(program, "u_phase");
    mouseLoc = gl.getUniformLocation(program, "u_mouse");
    themeLoc = gl.getUniformLocation(program, "u_theme");
    elevationLoc = gl.getUniformLocation(program, "u_elevation");
    intensityLoc = gl.getUniformLocation(program, "u_intensity");
    topShiftLoc = gl.getUniformLocation(program, "u_topShift");
    prismLoc = gl.getUniformLocation(program, "u_prism");
    dprLoc = gl.getUniformLocation(program, "u_dpr");
  }
} catch (err) {
  console.error("WebGL error:", err);
}

let isLightMode = false;
let targetTheme = 0.0,
  currentTheme = 0.0;
let targetElevation = 2.35,
  currentElevation = 2.35;
let targetIntensity = 0.82,
  currentIntensity = 0.82;
let targetTopShift = 0.05,
  currentTopShift = 0.05;
let targetSpeed = 0.18,
  currentSpeed = 0.18;
let targetPrism = 0.4,
  currentPrism = 0.4;
let typingBoost = 0.0;
let targetMouse = { x: 0.5, y: 0.5 },
  currentMouse = { x: 0.5, y: 0.5 };
let currentDpr = Math.min(window.devicePixelRatio || 1, 2);

function setShaderState(state) {
  if (state === "generating") {
    targetElevation = 1.75;
    targetIntensity = 1.3;
    targetTopShift = 1.0;
    targetSpeed = 0.48;
    targetPrism = 0.95;
  } else if (state === "focused") {
    targetElevation = 2.05;
    targetIntensity = 1.02;
    targetTopShift = 0.15;
    targetSpeed = 0.3;
    targetPrism = 0.64;
  } else {
    targetElevation = 2.35;
    targetIntensity = 0.82;
    targetTopShift = 0.05;
    targetSpeed = 0.18;
    targetPrism = 0.4;
  }
}

function resizeCanvas() {
  if (!shell || !canvas || !gl) return;
  const rect = shell.getBoundingClientRect();
  currentDpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.floor(rect.width * currentDpr));
  canvas.height = Math.max(1, Math.floor(rect.height * currentDpr));
  gl.viewport(0, 0, canvas.width, canvas.height);
}

window.addEventListener("resize", resizeCanvas);

if (shell) {
  shell.addEventListener("mousemove", (e) => {
    const rect = shell.getBoundingClientRect();
    targetMouse.x = (e.clientX - rect.left) / rect.width;
    targetMouse.y = 1.0 - (e.clientY - rect.top) / rect.height;
  });
}

let phase = 0.0,
  lastTime = performance.now();
function renderLoop(now) {
  const dt = Math.min((now - lastTime) * 0.001, 0.05);
  lastTime = now;

  currentTheme += (targetTheme - currentTheme) * 0.07;
  currentElevation += (targetElevation - currentElevation) * 0.05;
  currentIntensity += (targetIntensity - currentIntensity) * 0.05;
  currentTopShift += (targetTopShift - currentTopShift) * 0.045;
  currentSpeed += (targetSpeed - currentSpeed) * 0.06;
  currentPrism += (targetPrism - currentPrism) * 0.05;
  typingBoost *= 0.91;

  currentMouse.x += (targetMouse.x - currentMouse.x) * 0.05;
  currentMouse.y += (targetMouse.y - currentMouse.y) * 0.05;
  phase += dt * (currentSpeed + typingBoost * 0.45);

  if (gl && program) {
    gl.uniform2f(resolutionLoc, canvas.width, canvas.height);
    gl.uniform1f(phaseLoc, phase);
    gl.uniform2f(mouseLoc, currentMouse.x, currentMouse.y);
    gl.uniform1f(themeLoc, currentTheme);
    gl.uniform1f(elevationLoc, currentElevation);
    gl.uniform1f(intensityLoc, currentIntensity + typingBoost * 0.12);
    gl.uniform1f(topShiftLoc, currentTopShift);
    gl.uniform1f(prismLoc, Math.min(1.0, currentPrism + typingBoost * 0.3));
    gl.uniform1f(dprLoc, currentDpr);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  requestAnimationFrame(renderLoop);
}

// -----------------------------------------------------------------------------
// 2. THEME ENGINE (Dark / Light)
// -----------------------------------------------------------------------------
function applyTheme(isLight) {
  isLightMode = isLight;
  targetTheme = isLightMode ? 1.0 : 0.0;
  document.documentElement.classList.toggle("light", isLightMode);
  const sunIcon = $("icon-sun");
  const moonIcon = $("icon-moon");
  if (isLightMode) {
    if (sunIcon) sunIcon.classList.add("hidden");
    if (moonIcon) moonIcon.classList.remove("hidden");
  } else {
    if (moonIcon) moonIcon.classList.add("hidden");
    if (sunIcon) sunIcon.classList.remove("hidden");
  }
  updateCharMetrics();
}
function toggleTheme() {
  applyTheme(!isLightMode);
  try {
    chrome.storage?.local?.set({
      onereply_theme: isLightMode ? "light" : "dark",
    });
  } catch {}
}
$("theme-toggle")?.addEventListener("click", toggleTheme);
try {
  chrome.storage?.local?.get(["onereply_theme"], (res) => {
    if (res?.onereply_theme === "light") {
      currentTheme = 1;
      applyTheme(true);
    }
  });
} catch {}

// -----------------------------------------------------------------------------
// 2b. PLATFORM-AWARE SHORTCUT LABELS & CHIP-ROW FADES
// -----------------------------------------------------------------------------
const IS_MAC = /mac|iphone|ipad|ipod/i.test(
  (navigator.userAgentData && navigator.userAgentData.platform) ||
    navigator.platform ||
    navigator.userAgent ||
    "",
);

function applyPlatformShortcuts() {
  const insertBtn = $("insert-btn");
  if (insertBtn) {
    insertBtn.title = `Insert into X reply composer (${IS_MAC ? "⌘" : "Ctrl"}+Enter)`;
    insertBtn.setAttribute(
      "aria-keyshortcuts",
      IS_MAC ? "Meta+Enter" : "Control+Enter",
    );
  }

  const insertKbd = $("insert-kbd");
  if (insertKbd) insertKbd.textContent = IS_MAC ? "⌘↵" : "Ctrl ↵";

  const undoBtn = $("undo-btn");
  if (undoBtn)
    undoBtn.title = `Undo to previous revision (${IS_MAC ? "⌘Z" : "Ctrl+Z"})`;

  const redoBtn = $("redo-btn");
  if (redoBtn)
    redoBtn.title = `Redo to next revision (${IS_MAC ? "⇧⌘Z" : "Ctrl+Y"})`;
}

function updateChipsFade(row) {
  const maxScroll = row.scrollWidth - row.clientWidth;
  let fade = "";
  if (maxScroll > 2) {
    const atStart = row.scrollLeft <= 2;
    const atEnd = row.scrollLeft >= maxScroll - 2;
    fade = atStart ? "end" : atEnd ? "start" : "both";
  }
  if (fade) row.setAttribute("data-fade", fade);
  else row.removeAttribute("data-fade");
}

function initChipsFade() {
  document.querySelectorAll(".chips-scroll").forEach((row) => {
    updateChipsFade(row);
    row.addEventListener("scroll", () => updateChipsFade(row), {
      passive: true,
    });
    if (typeof ResizeObserver === "function") {
      new ResizeObserver(() => updateChipsFade(row)).observe(row);
    }
  });
}

applyPlatformShortcuts();
initChipsFade();

// -----------------------------------------------------------------------------
// 3. TOAST NOTIFICATION ENGINE
// -----------------------------------------------------------------------------
let toastTimer = null;
function showToast(msg) {
  const toast = $("toast");
  const toastText = $("toast-text");
  if (!toast) return;
  const text =
    typeof msg === "string"
      ? msg
      : msg?.message || "Something went wrong. Try again.";
  if (toastText) toastText.textContent = text;
  toast.classList.remove("opacity-0", "-translate-y-2");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.add("opacity-0", "-translate-y-2");
  }, 2200);
}

// -----------------------------------------------------------------------------
// 4. APPLICATION STATE & PERSISTED DIALS
// -----------------------------------------------------------------------------
let currentPost = null;
let currentPostId = null;
let postRevision = 0;
let lastDraftedPostId = null;
let draftHistory = [];
let historyIndex = -1;
let manualEditTimer = null;
let isGuest = true;
let accountReady = false;
let creditsLeft = 20;
let refineLeft = null;
const WEB_APP_URL =
  document.querySelector('meta[name="onereply-web-app-url"]')?.content ||
  "https://onereply.cc.cd";
let userPlan = "free";
let userEmail = "";
let isDrafting = false;
let draftGeneration = 0;
let hasVoiceProfile = false;
let liveWebAvailable = false;

const STORAGE_KEY = "onereply_adjust_params_v1";
const defaultParams = {
  mode: "auto",
  style: "Plain",
  length: "Short",
  tone: "Friendly",
  approach: "auto",
  features: {
    voice: true,
    emojis: true,
    human: true,
    context: true,
    algo: false,
    softPitch: false,
    liveWeb: false,
  },
};

let params = { ...defaultParams };

function preferenceAccountId(token) {
  try {
    const part = token.startsWith("onereply_ext_")
      ? token.slice("onereply_ext_".length).split(".")[0]
      : token.split(".")[1];
    return (
      JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/"))).sub || null
    );
  } catch {
    return null;
  }
}

function applySavedParamsObject(saved = {}) {
  params = {
    mode: saved.mode ?? (saved.tone ? "manual" : "auto"),
    style: ["Plain", "Sharp", "Expert"].includes(saved.style)
      ? saved.style
      : defaultParams.style,
    length: ["Short", "Medium", "Full"].includes(saved.length)
      ? saved.length
      : defaultParams.length,
    tone: ["Friendly", "Empathetic", "Witty", "Bold"].includes(saved.tone)
      ? saved.tone
      : defaultParams.tone,
    approach: ["auto", "value_first", "contrarian", "question"].includes(
      saved.approach || saved.tactic,
    )
      ? saved.approach || saved.tactic
      : defaultParams.approach,
    features: {
      voice:
        typeof saved.useMyVoice === "boolean"
          ? saved.useMyVoice
          : saved.features?.voice !== false,
      emojis:
        typeof saved.allowEmoji === "boolean"
          ? saved.allowEmoji
          : saved.features?.emojis !== false,
      human:
        typeof saved.humanTone === "boolean"
          ? saved.humanTone
          : saved.features?.human !== false,
      context:
        typeof saved.contextAware === "boolean"
          ? saved.contextAware
          : saved.features?.context !== false,
      algo:
        typeof saved.algoMode === "boolean"
          ? saved.algoMode
          : Boolean(saved.features?.algo),
      softPitch: saved.pitch === "soft" || Boolean(saved.features?.softPitch),
      liveWeb:
        typeof saved.liveWeb === "boolean"
          ? saved.liveWeb
          : typeof saved.features?.liveWeb === "boolean"
            ? saved.features.liveWeb
            : Boolean(params?.features?.liveWeb),
    },
  };
  if (typeof saved.autoStart === "boolean") {
    autoStartEnabled = saved.autoStart;
    renderAutoStartButton();
  }
}

function hydrateSavedParamsFromData(data) {
  const saved = data?.oneReplyDials || data?.[STORAGE_KEY] || {};
  const prevAutoStart = autoStartEnabled;
  applySavedParamsObject(saved);
  if (autoStartEnabled !== prevAutoStart) {
    chrome.storage?.local?.set?.({ oneReplyAutoStart: autoStartEnabled })?.catch?.(() => {});
  }
  return saved;
}

async function syncSavedParamsFromCloud(data) {
  try {
    const token = data?.clerk_token || data?.authToken || data?.token || "";
    const accountId = preferenceAccountId(token);
    const recent = data?.preferencesLastLoaded;
    const useLocal =
      accountId &&
      recent?.accountId === accountId &&
      Date.now() - recent.time < 60_000 &&
      data.oneReplyDials &&
      !data.pendingPreferences;

    if (!token || useLocal) return;

    const cloud = await chrome.runtime.sendMessage({
      type: "SYNC_PREFERENCES",
      action: "load",
    });
    if (!cloud?.success || !cloud.data) return;

    let saved = cloud.data;
    if (
      data?.pendingPreferences?.accountId &&
      data.pendingPreferences.accountId === accountId
    ) {
      saved = data.pendingPreferences.preferences;
      const synced = await chrome.runtime.sendMessage({
        type: "SYNC_PREFERENCES",
        action: "save",
        preferences: saved,
      });
      if (synced?.success) {
        await chrome.storage.local.remove("pendingPreferences");
      } else {
        showToast(
          `Settings are still on this device. Cloud sync failed${synced?.error ? `: ${String(synced.error).slice(0, 120)}` : "."}`,
        );
      }
    }

    const beforeSnapshot = JSON.stringify({ params, autoStartEnabled });
    applySavedParamsObject(saved);
    if (savedSheetParams) savedSheetParams = structuredClone(params);
    const afterSnapshot = JSON.stringify({ params, autoStartEnabled });
    await chrome.storage.local.set({
      oneReplyDials: saved,
      [STORAGE_KEY]: params,
      oneReplyAutoStart: autoStartEnabled,
      preferencesLastLoaded: { accountId, time: Date.now() },
    });
    if (beforeSnapshot !== afterSnapshot) {
      renderParamsUI();
      renderAngleSuggestions();
    }
  } catch {
    /* Use device settings while offline or signed out. */
  }
}

async function loadSavedParams() {
  try {
    const data = await chrome.storage?.local?.get([
      STORAGE_KEY,
      "oneReplyDials",
      "pendingPreferences",
      "preferencesLastLoaded",
      "clerk_token",
      "authToken",
      "token",
    ]);
    hydrateSavedParamsFromData(data);
    await chrome.storage.local.set({ [STORAGE_KEY]: params });
    await syncSavedParamsFromCloud(data);
  } catch {
    params = { ...defaultParams };
  }
}

async function saveParams() {
  try {
    await chrome.storage?.local?.set({
      [STORAGE_KEY]: params,
      oneReplyDials: {
        mode: params.mode,
        style: params.style,
        length: params.length,
        tone: params.tone,
        tactic: params.approach,
        allowEmoji: params.features.emojis,
        useMyVoice: params.features.voice,
        autoStart: autoStartEnabled,
        humanTone: params.features.human,
        contextAware: params.features.context,
        algoMode: params.features.algo,
        pitch: params.features.softPitch ? "soft" : "off",
        liveWeb: Boolean(params.features.liveWeb),
      },
    });

    // Also sync to backend preferences table asynchronously
    const preferences = {
      mode: params.mode,
      style: params.style,
      length: params.length,
      tone: params.tone,
      tactic: params.approach,
      allowEmoji: params.features.emojis,
      useMyVoice: params.features.voice,
      algoMode: params.features.algo,
      humanTone: params.features.human,
      contextAware: params.features.context,
      pitch: params.features.softPitch ? "soft" : "off",
      autoStart: autoStartEnabled,
    };
    const auth = await chrome.storage.local.get([
      "clerk_token",
      "authToken",
      "token",
    ]);
    const accountId = preferenceAccountId(
      auth.clerk_token || auth.authToken || auth.token || "",
    );
    await chrome.storage.local.set({
      pendingPreferences: { accountId, preferences },
    });
    const result = await chrome.runtime.sendMessage({
      type: "SYNC_PREFERENCES",
      action: "save",
      preferences,
    });
    if (!result?.success) {
      const reason = result?.error
        ? `: ${String(result.error).slice(0, 120)}`
        : ".";
      showToast(`Settings saved on this device. Cloud sync failed${reason}`);
    } else {
      const current = await chrome.storage.local.get("pendingPreferences");
      if (
        JSON.stringify(current.pendingPreferences) ===
        JSON.stringify({ accountId, preferences })
      ) {
        await chrome.storage.local.remove("pendingPreferences");
      }
    }
  } catch (error) {
    const reason =
      error instanceof Error ? `: ${error.message.slice(0, 120)}` : ".";
    showToast(`Settings saved on this device. Cloud sync failed${reason}`);
  }
}

// -----------------------------------------------------------------------------
// 5. DOM ELEMENTS & TEXTAREA METRICS
// -----------------------------------------------------------------------------
const draftTextarea = $("draft-textarea");
const showDraftFeedback = mountReplyFeedback($("draft-feedback"), (message, callback) => {
  chrome.runtime.sendMessage(message, result => callback(result, chrome.runtime.lastError?.message));
});
const angleInput = $("angle-input");
const angleSuggestionsTray = $("angle-suggestions-tray");
let isAngleFocused = false;

function updateCharMetrics() {
  if (!draftTextarea) return;
  const view = $("view-drafting");
  const empty = String(!draftTextarea.value.trim());
  if (view.dataset.empty !== empty) {
    view.dataset.empty = empty;
    syncAnglePlaceholder();
  }
  const len = draftTextarea.value.length;
  const max = 280;
  const ring = $("char-ring");
  const countEl = $("char-count");
  const circumference = 47.12;
  const progress = Math.min(len / max, 1);

  if (ring) {
    ring.style.strokeDashoffset = circumference * (1 - progress);
    ring.style.stroke =
      len > 260
        ? "#f87171"
        : len > 220
          ? "#fbbf24"
          : isLightMode
            ? "#1657a5"
            : "#7cc4fa";
  }
  if (countEl) {
    countEl.textContent = `${len}`;
    if (len > 280) countEl.classList.add("text-red-400");
    else countEl.classList.remove("text-red-400");
  }
}

draftTextarea?.addEventListener("input", () => {
  showDraftFeedback(undefined);
  typingBoost = Math.min(1.0, typingBoost + 0.25);
  updateCharMetrics();

  clearTimeout(manualEditTimer);
  manualEditTimer = setTimeout(() => {
    const currentText = draftTextarea.value.trim();
    if (
      currentText &&
      (draftHistory.length === 0 || currentText !== draftHistory[historyIndex]?.text)
    ) {
      commitDraftToHistory(currentText);
    }
  }, 600);
});

draftTextarea?.addEventListener("focus", () => {
  if (!isDrafting) setShaderState("focused");
});
draftTextarea?.addEventListener("blur", () => {
  if (!isDrafting) setShaderState("settled");
});

function autoResizeAngleInput() {
  if (!angleInput) return;
  angleInput.style.height = "auto";
  if (angleInput.scrollHeight) angleInput.style.height = Math.min(angleInput.scrollHeight, 72) + "px";
}

function syncAnglePlaceholder() {
  if (!angleInput) return;
  const hasExistingDraft = Boolean(draftTextarea?.value.trim());
  angleInput.placeholder = hasExistingDraft
    ? "Tweak this reply… (e.g. add emoji, softer)"
    : "Add your take before drafting (optional)";
  const trayTitle = $("angle-tray-title");
  if (trayTitle) {
    trayTitle.textContent = hasExistingDraft
      ? "Edit this reply"
      : "Add your take before drafting";
  }
  const submitBtn = $("angle-submit");
  if (submitBtn) {
    const label = hasExistingDraft
      ? "Refine this draft with your instruction (Enter)"
      : "Apply angle (Enter)";
    submitBtn.title = label;
    submitBtn.setAttribute("aria-label", label);
  }
}

// Contextual angle suggestion chips
function renderAngleSuggestions() {
  const list = $("angle-chips-list");
  if (!list) return;
  const hasExistingDraft = Boolean(draftTextarea?.value.trim());

  const suggestions = hasExistingDraft
    ? [
        { label: "Personal take", text: "From my own experience, " },
        { label: "Punchier", text: "Make it punchier with zero filler words" },
        {
          label: "Ask peer question",
          text: "End with a genuine curious question",
        },
        { label: "No emojis", text: "Rewrite cleanly with zero emojis" },
        {
          label: "Understated",
          text: "Understated and dry, no exclamation marks",
        },
      ]
    : [
        {
          label: "Personal experience",
          text: "From my own hands-on experience, ",
        },
        {
          label: "Nuanced pushback",
          text: "Offer a respectful counterpoint without being combative",
        },
        {
          label: "Builder perspective",
          text: "From the perspective of an active builder/developer",
        },
        {
          label: "No buzzwords",
          text: "Keep it grounded, avoid hype or corporate jargon",
        },
        { label: "Witty observation", text: "Keep it sharp and witty" },
      ];

  list.innerHTML = "";
  suggestions.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className =
      "pill interactive-btn px-2.5 py-1 rounded-[10px] text-[12px] font-medium t-muted-strong cursor-pointer";
    btn.textContent = item.label;
    btn.addEventListener("mousedown", (e) => {
      e.preventDefault();
      angleInput.value = item.text;
      autoResizeAngleInput();
      updateAngleTrayVisibility();
      angleInput.focus();
      angleInput.setSelectionRange(
        angleInput.value.length,
        angleInput.value.length,
      );
    });
    list.appendChild(btn);
  });
}

function updateAngleTrayVisibility() {
  if (!angleSuggestionsTray) return;
  // Keep quick-suggestion popup hidden for now so it never overlaps draft controls.
  angleSuggestionsTray.classList.add("hidden");
}

angleInput?.addEventListener("focus", () => {
  isAngleFocused = true;
  if (!isDrafting) setShaderState("focused");
  syncAnglePlaceholder();
  updateAngleTrayVisibility();
});

angleInput?.addEventListener("blur", () => {
  isAngleFocused = false;
  updateAngleTrayVisibility();
  if (!isDrafting) setShaderState("settled");
});

angleInput?.addEventListener("input", () => {
  typingBoost = Math.min(1.0, typingBoost + 0.3);
  autoResizeAngleInput();
  updateAngleTrayVisibility();
});

angleInput?.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    submitAngle();
  } else if (e.key === "Escape") {
    angleInput.blur();
  }
});

$("angle-submit")?.addEventListener("click", () => {
  submitAngle();
});

// Global Keyboard Shortcuts
document.addEventListener("keydown", (e) => {
  // Undo: ⌘Z / Ctrl+Z
  if ((e.metaKey || e.ctrlKey) && !e.altKey) {
    if (e.key === "z" || e.key === "Z") {
      if (e.shiftKey) {
        e.preventDefault();
        redoDraft();
      } else {
        e.preventDefault();
        undoDraft();
      }
      return;
    }
    if (e.key === "y" || e.key === "Y") {
      e.preventDefault();
      redoDraft();
      return;
    }
  }

  // Escape closes an open sheet before anything else consumes the key.
  if (e.key === "Escape") {
    if (!$("params-sheet")?.classList.contains("sheet-closed")) {
      e.preventDefault();
      toggleParamsSheet(false);
      return;
    }
    if (!$("account-sheet")?.classList.contains("sheet-closed")) {
      e.preventDefault();
      toggleAccountSheet(false);
      return;
    }
  }

  // Insert: ⌘↵ / Ctrl+Enter
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
    e.preventDefault();
    insertReply();
  }
});

// -----------------------------------------------------------------------------
// 6. DRAFT REVISION HISTORY (Undo / Redo)
// -----------------------------------------------------------------------------
function commitDraftToHistory(newText, outputId, take = draftHistory[historyIndex]?.take || "") {
  if (!newText || typeof newText !== "string") return;
  const trimmed = newText.trim();
  if (!trimmed) return;
  if (draftHistory.length > 0 && draftHistory[historyIndex]?.text === trimmed && draftHistory[historyIndex]?.outputId === outputId) return;

  // Discard forward redo history if branching
  draftHistory = draftHistory.slice(0, historyIndex + 1);
  draftHistory.push({ text: trimmed, outputId, take });
  historyIndex = draftHistory.length - 1;
  updateHistoryUI();
}

function undoDraft() {
  if (isDrafting || historyIndex <= 0) return;
  const currentVal = draftTextarea?.value.trim();
  if (currentVal && draftHistory[historyIndex]?.text !== currentVal) {
    commitDraftToHistory(currentVal);
  }
  historyIndex--;
  if (draftTextarea) draftTextarea.value = draftHistory[historyIndex]?.text || "";
  updateCharMetrics();
  updateHistoryUI();
  showToast(`Restored revision ${historyIndex + 1} of ${draftHistory.length}`);
}

function redoDraft() {
  if (isDrafting || historyIndex >= draftHistory.length - 1) return;
  historyIndex++;
  if (draftTextarea) draftTextarea.value = draftHistory[historyIndex]?.text || "";
  updateCharMetrics();
  updateHistoryUI();
  showToast(`Restored revision ${historyIndex + 1} of ${draftHistory.length}`);
}

$("forget-angle").addEventListener("click", () => {
  if (isDrafting) return;
  for (const entry of draftHistory) entry.take = "";
  if (angleInput) {
    angleInput.value = "";
    autoResizeAngleInput();
  }
  updateHistoryUI();
  showToast("Saved angle cleared");
});

function updateHistoryUI() {
  $("forget-angle").classList.toggle("hidden", !draftHistory[historyIndex]?.take);
  $("signal-meta").classList.toggle("hidden", Boolean(draftHistory[historyIndex]?.take));
  showDraftFeedback(draftHistory[historyIndex]?.outputId);
  const undoBtn = $("undo-btn");
  const redoBtn = $("redo-btn");
  const counter = $("history-counter");
  const total = Math.max(1, draftHistory.length);
  const current = draftHistory.length === 0 ? 0 : historyIndex + 1;

  if (counter) {
    counter.textContent = `${current}/${total}`;
    counter.title = `Revision ${current} of ${total}`;
  }
  if (undoBtn) {
    const canUndo = !isDrafting && historyIndex > 0;
    undoBtn.disabled = !canUndo;
  }
  if (redoBtn) {
    const canRedo = !isDrafting && historyIndex < draftHistory.length - 1;
    redoBtn.disabled = !canRedo;
  }
}

$("undo-btn")?.addEventListener("click", undoDraft);
$("redo-btn")?.addEventListener("click", redoDraft);

// -----------------------------------------------------------------------------
// 7. ACTIVE TAB COMMUNICATION & REAL X POST CONTEXT
// -----------------------------------------------------------------------------
async function getActiveTab() {
  const [tabCurrent] = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });
  if (tabCurrent && tabCurrent.url) return tabCurrent;
  const [tabLast] = await chrome.tabs.query({
    active: true,
    lastFocusedWindow: true,
  });
  if (tabLast && tabLast.url) return tabLast;
  return tabCurrent || tabLast;
}

async function sendTabMessage(tabId, message) {
  try {
    return await chrome.tabs.sendMessage(tabId, message);
  } catch {
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ["dist/content.js"],
      });
      await new Promise((r) => setTimeout(r, 150));
      return await chrome.tabs.sendMessage(tabId, message);
    } catch {
      throw new Error("Cannot connect to X page. Please refresh the X tab.");
    }
  }
}

function extractHeuristicTakeaway(text) {
  if (!text) return "Looking for active post on X...";
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const questionLine = lines.find((l) => l.includes("?"));
  if (questionLine) {
    let q = questionLine.replace(/^what\s+would\s+/i, "");
    if (q.length > 55) q = q.slice(0, 52) + "…";
    return q.endsWith("?") ? q : q + "?";
  }
  const first = lines[0];
  if (first.length <= 48) return first;
  return first.slice(0, 45) + "…";
}

function setDraftingControlsDisabled(disabled) {
  const generateBtn = $("generate-btn");
  if (generateBtn) {
    generateBtn.disabled = disabled;
    generateBtn.setAttribute("aria-busy", String(disabled));
    generateBtn.textContent = disabled ? "Drafting…" : "Draft reply";
  }
  const insertBtn = $("insert-btn");
  if (insertBtn) {
    insertBtn.disabled = disabled || isInsertingReply;
    insertBtn.setAttribute("aria-busy", String(disabled));
  }
  const copyBtn = $("copy-btn");
  if (copyBtn) copyBtn.disabled = disabled;
  const regenBtn = $("regen-btn");
  if (regenBtn) regenBtn.disabled = disabled;
  const angleSubmit = $("angle-submit");
  if (angleSubmit) angleSubmit.disabled = disabled;
  document.querySelectorAll("[data-refine]").forEach((button) => {
    button.disabled = disabled;
    if (!disabled) button.classList.remove("is-loading");
  });
  updateHistoryUI();
}

const NOTICE_X_ICON =
  '<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>';

function setNoticeCta({ label, target = "", action = "open-url", tabId = "", showXIcon = false, hidden = false }) {
  const cta = $("notice-cta");
  if (!cta) return;
  cta.classList.toggle("hidden", hidden);
  cta.dataset.action = action;
  if (target) cta.dataset.target = target;
  else delete cta.dataset.target;
  if (tabId) cta.dataset.tabId = String(tabId);
  else delete cta.dataset.tabId;
  cta.textContent = "";
  if (showXIcon) {
    cta.insertAdjacentHTML("beforeend", NOTICE_X_ICON);
  }
  const span = document.createElement("span");
  span.textContent = label;
  cta.appendChild(span);
}

const DEMO_TONE_REPLIES = {
  casual: "Give it five minutes before production wakes up.",
  witty: "Famous last words before a user finds a button you forgot existed.",
  bold: "Shipping at 2am takes guts. Just keep rollback one keystroke away.",
  question: "What broke first once real users clicked around?",
};

function setNoticeStatus(text, tone = "neutral") {
  const pill = $("notice-status-pill");
  const label = $("notice-status-text");
  if (!pill || !label) return;
  if (!text || tone === "hidden") {
    pill.classList.add("hidden");
    pill.removeAttribute("data-tone");
    return;
  }
  pill.classList.remove("hidden");
  pill.dataset.tone = tone;
  label.textContent = text;
}

function formatXTabLabel(tab) {
  const rawTitle = String(tab?.title || "")
    .replace(/^\(\d+\)\s*/, "")
    .replace(/\s+\/\s*(X|Twitter)\s*$/i, "")
    .trim();
  let pathLabel = "x.com";
  try {
    const parsed = new URL(tab?.url || "https://x.com");
    const statusMatch = parsed.pathname.match(/^\/([^/]+)\/status\/(\d+)/i);
    if (statusMatch) {
      pathLabel = `@${statusMatch[1]} · Post`;
    } else if (/^\/home/i.test(parsed.pathname)) {
      pathLabel = "Home timeline";
    } else if (/^\/notifications/i.test(parsed.pathname)) {
      pathLabel = "Notifications";
    } else if (/^\/i\/bookmarks/i.test(parsed.pathname)) {
      pathLabel = "Bookmarks";
    } else if (parsed.pathname && parsed.pathname !== "/") {
      pathLabel = `x.com${parsed.pathname}`;
    }
  } catch {
    pathLabel = "x.com";
  }
  return {
    title: rawTitle || pathLabel,
    sub: pathLabel,
  };
}

async function findOpenXTabs() {
  try {
    const tabs = await chrome.tabs?.query?.({
      url: ["https://x.com/*", "https://twitter.com/*"],
    });
    if (!Array.isArray(tabs) || tabs.length === 0) return [];
    return [...tabs].sort((a, b) => {
      const aPost = /\/status\/\d+/i.test(a.url || "") ? 1 : 0;
      const bPost = /\/status\/\d+/i.test(b.url || "") ? 1 : 0;
      return bPost - aPost;
    });
  } catch {
    return [];
  }
}

async function focusChromeTab(tabId) {
  try {
    const targetTab = await chrome.tabs.update(tabId, { active: true });
    if (targetTab?.windowId) {
      await chrome.windows?.update?.(targetTab.windowId, { focused: true });
    }
    await refreshPost(targetTab);
    return true;
  } catch {
    return false;
  }
}

function renderOpenXTabsList(tabs) {
  const wrapper = $("notice-open-tabs");
  const list = $("notice-open-tabs-list");
  if (!wrapper || !list) return;
  list.textContent = "";
  const visibleTabs = (tabs || []).slice(0, 2);
  if (visibleTabs.length === 0) {
    wrapper.classList.add("hidden");
    return;
  }
  for (const tab of visibleTabs) {
    if (!tab?.id) continue;
    const { title, sub } = formatXTabLabel(tab);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "notice-tab-item";
    btn.dataset.tabId = String(tab.id);

    const main = document.createElement("span");
    main.className = "notice-tab-main";

    const badge = document.createElement("span");
    badge.className = "notice-tab-badge";
    badge.setAttribute("aria-hidden", "true");
    badge.innerHTML = NOTICE_X_ICON;

    const meta = document.createElement("span");
    meta.className = "notice-tab-meta";

    const titleEl = document.createElement("span");
    titleEl.className = "notice-tab-title";
    titleEl.textContent = title;

    const subEl = document.createElement("span");
    subEl.className = "notice-tab-sub";
    subEl.textContent = sub;

    meta.append(titleEl, subEl);
    main.append(badge, meta);

    const jump = document.createElement("span");
    jump.className = "notice-tab-jump";
    jump.textContent = "Jump ↗";

    btn.append(main, jump);
    btn.addEventListener("click", async () => {
      const ok = await focusChromeTab(tab.id);
      if (!ok) chrome.tabs.create({ url: tab.url || "https://x.com/home" });
    });
    list.appendChild(btn);
  }
  wrapper.classList.toggle("hidden", list.children.length === 0);
}

function renderPost(post, { skipAutoStart = false, resetDraft = false, tabContext = null } = {}) {
  currentPost = post;
  $("context-card").classList.toggle("hidden", !post?.text);
  const newPostId =
    post?.id || post?.url || (post?.text ? post.text.slice(0, 50) : null);
  if (resetDraft || newPostId !== currentPostId) {
    currentPostId = newPostId;
    postRevision++;
    draftGeneration++;
    chrome.runtime.sendMessage({ type: "CANCEL_DRAFT" })?.catch?.(() => {});
    lastDraftedPostId = null;
    isDrafting = false;
    draftTextarea.readOnly = false;
    clearTimeout(manualEditTimer);
    draftHistory = [];
    historyIndex = -1;
    if (draftTextarea) draftTextarea.value = "";
    if (angleInput) angleInput.value = "";
    $("drafting-overlay")?.classList.add("hidden");
    if ($("draft-timing")) $("draft-timing").textContent = "";
    setDraftingControlsDisabled(false);
    showDraftFeedback(undefined);
    syncAnglePlaceholder();
    autoResizeAngleInput();
    updateAngleTrayVisibility();
    updateCharMetrics();
    setShaderState("settled");
  }

  const authorName = post?.authorName || post?.authorHandle || "Author";
  const authorHandle = post?.authorHandle ? `@${post.authorHandle}` : "";

  // 1. Author details
  const nameEl = $("author-name");
  if (nameEl) nameEl.textContent = authorName;

  const handleEl = $("author-handle");
  if (handleEl) handleEl.textContent = authorHandle || "";

  const avatar = $("author-avatar");
  if (avatar) {
    const initial = (
      authorName.replace(/^@/, "").trim()[0] || "A"
    ).toUpperCase();
    const fallbackColor = getAvatarColor(post?.authorHandle || authorName);

    const showFallback = () => {
      avatar.innerHTML = "";
      avatar.textContent = initial;
      avatar.style.backgroundColor = fallbackColor;
      avatar.removeAttribute("title");
    };

    if (post?.authorAvatarUrl) {
      avatar.innerHTML = "";
      avatar.textContent = "";
      avatar.style.backgroundColor = fallbackColor; // Seamless placeholder background while loading (avoids layout shift)
      avatar.title = authorName;

      const img = document.createElement("img");
      img.src = post.authorAvatarUrl;
      img.alt = authorName;
      img.className =
        "w-full h-full object-cover rounded-full pointer-events-none select-none";
      img.referrerPolicy = "no-referrer";

      img.onload = () => {
        avatar.style.backgroundColor = "transparent";
      };

      img.onerror = () => {
        showFallback();
      };

      avatar.appendChild(img);
    } else {
      showFallback();
    }
  }

  // 2. Post snippet & full text
  const snippet = $("post-snippet");
  if (snippet) snippet.textContent = extractHeuristicTakeaway(post?.text || "");

  const fullText = $("post-full-text");
  if (fullText) fullText.textContent = post?.text || "No post text detected.";

  const replyingHandle = $("replying-handle");
  if (replyingHandle)
    replyingHandle.textContent = authorHandle || "active post";

  // 3. Inline media indicator + metadata tags
  const mediaThumb = $("context-media-thumb");
  const mediaImages = Array.isArray(post?.images) && post.images.length > 0
    ? post.images
    : post?.imageUrl
      ? [post.imageUrl]
      : [];
  const hasMedia = Boolean(
    post?.isGif || post?.hasVideo || post?.hasImage || mediaImages.length > 0,
  );

  const mediaIconSvg = (kind) => {
    if (kind === "video") {
      return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
    }
    if (kind === "link") {
      return '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
    }
    if (kind === "quote") {
      return '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/></svg>';
    }
    if (kind === "replies") {
      return '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
    }
    return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>';
  };

  if (mediaThumb) {
    mediaThumb.innerHTML = "";
    if (hasMedia || post?.hasLink || post?.linkDomain || post?.linkUrl) {
      mediaThumb.classList.remove("hidden");
      const linked = Boolean(post?.hasLink || post?.linkDomain || post?.linkUrl);
      const mediaKind = linked ? (post.linkDomain || "Link") : post?.isGif
        ? "GIF"
        : post?.hasVideo
          ? "Video"
          : mediaImages.length > 1
            ? `${mediaImages.length} images`
            : "Image";
      const iconKind = linked ? "link" : post?.hasVideo || post?.isGif ? "video" : "image";
      mediaThumb.title = post?.linkDomain || `${mediaKind} attached in post context`;
      mediaThumb.innerHTML = `${mediaIconSvg(iconKind)}<span></span>`;
      mediaThumb.querySelector("span").textContent = mediaKind;
    } else {
      mediaThumb.classList.add("hidden");
    }
  }

  const tagsContainer = $("context-tags");
  if (tagsContainer) {
    tagsContainer.innerHTML = "";
    const appendIconTag = (kind, label) => {
      const tag = document.createElement("span");
      tag.className = "tag";
      tag.innerHTML = `${mediaIconSvg(kind)}<span></span>`;
      tag.querySelector("span").textContent = label;
      tagsContainer.appendChild(tag);
    };

    if (post?.isGif) {
      appendIconTag("video", "GIF");
    } else if (post?.hasVideo) {
      appendIconTag("video", "Video");
    } else if (post?.hasImage || mediaImages.length > 0) {
      appendIconTag(
        "image",
        mediaImages.length > 1 ? `${mediaImages.length} images` : "Image",
      );
    }
    if (post?.hasLink || post?.linkUrl) {
      appendIconTag("link", "Link attached");
    }
    if (post?.quoteContext) {
      appendIconTag("quote", "Quoted tweet");
    }
    if (post?.parentCount) {
      appendIconTag("replies", `${post.parentCount} earlier ${post.parentCount === 1 ? "post" : "posts"}`);
    }
    if (post?.threadComments && post.threadComments.length > 0) {
      appendIconTag("replies", `${post.threadComments.length} thread replies`);
    }
  }

  // 4. Link preview row
  const linkRow = $("context-link-row");
  const linkDomain = $("context-link-domain");
  const linkTitle = $("context-link-title");
  const linkAnchor = $("context-link-anchor");

  if (post?.linkUrl && linkRow) {
    linkRow.classList.remove("hidden");
    if (linkDomain)
      linkDomain.textContent =
        post.linkDomain || new URL(post.linkUrl).hostname;
    if (linkTitle)
      linkTitle.textContent =
        post.cardTitle || post.cardContext || "Attached resource";
    if (linkAnchor) linkAnchor.href = post.linkUrl;
  } else if (linkRow) {
    linkRow.classList.add("hidden");
  }

  // 5. Update notice overlay visibility
  const noticeOverlay = $("notice-overlay");
  const noticeOpenTabs = $("notice-open-tabs");
  const noticeDemo = $("notice-demo");
  const noticeQuickLinks = $("notice-quick-links");
  const retryBtn = $("btn-retry-post");

  retryBtn?.classList.add("hidden");
  noticeOpenTabs?.classList.add("hidden");
  noticeDemo?.classList.add("hidden");
  noticeQuickLinks?.classList.add("hidden");
  $("notice-upgrade-card")?.classList.add("hidden");
  $("notice-stage")?.classList.remove("hidden");
  if (!accountReady) {
    setNoticeStatus("Syncing workspace", "neutral");
    $("notice-title").textContent = "Loading account…";
    if ($("notice-sub")) $("notice-sub").textContent = "";
    setNoticeCta({ label: "", hidden: true });
    return;
  }
  if (isGuest) {
    if (noticeOverlay) {
      noticeOverlay.classList.remove("hidden");
      setNoticeStatus("20 free daily drafts", "neutral");
      $("notice-title").textContent = "Draft your first reply";
      $("notice-sub").textContent =
        "Sign in for 20 free AI actions a day. Review each reply before you post it on X.";
      setNoticeCta({
        label: "Sign in to OneReply",
        target: `${WEB_APP_URL.replace(/\/$/, "")}/dashboard`,
        action: "open-url",
      });
      $("btn-guest-paste-token")?.classList.remove("hidden");
    }
    if (draftTextarea) draftTextarea.classList.add("opacity-0");
  } else if (!post || !post.text) {
    if (accountReady && creditsLeft <= 0 && !draftTextarea?.value.trim()) {
      showDailyLimitNotice();
      return;
    }
    if (noticeOverlay) {
      noticeOverlay.classList.remove("hidden");
      $("btn-guest-paste-token")?.classList.add("hidden");
      if (tabContext?.isXTab && tabContext.connectionError) {
        setNoticeStatus("Reconnect needed", "warn");
        $("notice-title").textContent = "Reconnect to X";
        $("notice-sub").textContent =
          "Reload this X tab once so OneReply can read the active post.";
        setNoticeCta({
          label: "Reload X tab",
          action: "reload-tab",
          tabId: tabContext.tabId || "",
          showXIcon: true,
        });
        retryBtn?.classList.remove("hidden");
      } else if (tabContext?.isXTab) {
        setNoticeStatus("Listening on X", "neutral");
        $("notice-title").textContent = "Tap any post on X";
        $("notice-sub").textContent = autoStartEnabled
          ? "Open a thread or click the OneReply icon on any post to draft here."
          : "Open a thread or click the OneReply icon on any post, then scan this tab.";
        setNoticeCta({
          label: "Check active tab",
          action: "rescan",
        });
      } else {
        setNoticeStatus("Standing by", "neutral");
        $("notice-title").textContent = "Open a post on X";
        $("notice-sub").textContent =
          "Open any thread on X to start drafting in your voice.";
        setNoticeCta({
          label: "Open X",
          target: "https://x.com/home",
          action: "open-url",
          showXIcon: true,
        });
        const revisionAtCheck = postRevision;
        findOpenXTabs().then((openXTabs) => {
          if (
            revisionAtCheck !== postRevision ||
            isGuest ||
            (currentPost && currentPost.text) ||
            openXTabs.length === 0
          ) {
            return;
          }
          const primaryTab = openXTabs[0];
          const hasPost = /\/status\/\d+/i.test(primaryTab.url || "");
          setNoticeStatus(
            hasPost ? "X post open in Chrome" : "X tab ready in Chrome",
            "good",
          );
          renderOpenXTabsList(openXTabs);
          setNoticeCta({
            label: hasPost ? "Return to X post" : "Switch to X tab",
            action: "focus-x",
            tabId: primaryTab.id,
            showXIcon: true,
          });
        });
      }
    }
    if (draftTextarea) draftTextarea.classList.add("opacity-0");
  } else {
    if (accountReady && creditsLeft <= 0 && !draftTextarea?.value.trim()) {
      showDailyLimitNotice();
      return;
    }
    if (noticeOverlay) noticeOverlay.classList.add("hidden");
    $("btn-guest-paste-token")?.classList.add("hidden");
    if (draftTextarea) draftTextarea.classList.remove("opacity-0");

    // Auto-generate draft if this is a newly opened post and auto-generate is enabled
    if (
      inlineDraftReady &&
      !skipAutoStart &&
      autoStartEnabled &&
      newPostId &&
      newPostId !== lastDraftedPostId &&
      !draftTextarea?.value.trim() &&
      (!accountReady || creditsLeft > 0)
    ) {
      lastDraftedPostId = newPostId;
      generateReply();
    }
  }
}

// Auto-generate on open toggle (persisted in chrome.storage.local)
let autoStartEnabled = false;
function renderAutoStartButton() {
  const btn = $("btn-toggle-autostart");
  if (!btn) return;
  btn.setAttribute("aria-pressed", String(autoStartEnabled));
  btn.textContent = autoStartEnabled ? "On" : "Off";
}
chrome.storage?.local?.get?.(["oneReplyAutoStart"], (res) => {
  autoStartEnabled = Boolean(res?.oneReplyAutoStart);
  renderAutoStartButton();
});
$("btn-toggle-autostart")?.addEventListener("click", () => {
  autoStartEnabled = !autoStartEnabled;
  renderAutoStartButton();
  chrome.storage?.local?.set?.({ oneReplyAutoStart: autoStartEnabled });
  saveParams();
});

// Toggle Context Card Expand
$("btn-toggle-context")?.addEventListener("click", () => {
  const tray = $("context-expanded");
  if (!tray) return;
  const expanded = !tray.classList.toggle("hidden");
  $("btn-toggle-context")?.setAttribute("aria-expanded", String(expanded));
});

// Rescan Post Button
$("btn-retry-post").addEventListener("click", () => $("btn-rescan-post").click());
$("btn-rescan-post")?.addEventListener("click", async () => {
  showToast("Rescanning active X post...");
  await refreshPost();
});

let inlineDraftReady = false;
let refreshRequest = 0;

async function refreshPost(preloadedTab = null) {
  const request = ++refreshRequest;
  let activeXTabId = null;
  let isXTab = false;
  try {
    const tab = preloadedTab || (await getActiveTab());
    isXTab = Boolean(
      tab?.url && /^https:\/\/(x|twitter)\.com\//i.test(tab.url),
    );
    activeXTabId = tab?.id || null;
    if (tab?.id && isXTab) {
      const response = await sendTabMessage(tab.id, {
        type: "GET_POST",
        consumeInlineDraft: inlineDraftReady && !isDrafting,
      });
      if (request !== refreshRequest) return;
      const post = response?.post || (response?.text ? response : null);
      if (post && (post.text || post.id)) {
        renderPost(post, { skipAutoStart: response.startDraft });
        if (response.startDraft) {
          lastDraftedPostId = currentPostId;
          generateReply();
        }
        return;
      }
    }
  } catch (err) {
    if (request !== refreshRequest) return;
    renderPost(null, {
      tabContext: { isXTab, tabId: activeXTabId, connectionError: isXTab },
    });
    return;
  }
  if (request === refreshRequest) {
    renderPost(null, {
      tabContext: { isXTab, tabId: activeXTabId, connectionError: false },
    });
  }
}

// -----------------------------------------------------------------------------
// 8. DRAFT GENERATION ENGINE (Real Cloudflare Worker API)
// -----------------------------------------------------------------------------
function presentDraft(text, outputId, take) {
  text = sanitizeReplyText(text);
  draftTextarea.value = text;
  draftTextarea.scrollTop = 0;
  draftTextarea.classList.remove("opacity-0");
  updateCharMetrics();
  commitDraftToHistory(text, outputId, take);
}

function formatUtcResetCountdown() {
  const now = new Date();
  const nextMidnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0,
    0,
    0,
  );
  const diffMin = Math.max(1, Math.round((nextMidnight - now.getTime()) / 60000));
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  if (hrs > 0 && mins > 0) return `Resets in ${hrs}h ${mins}m · midnight UTC`;
  if (hrs > 0) return `Resets in ${hrs}h · midnight UTC`;
  return `Resets in ${mins}m · midnight UTC`;
}

function showDailyLimitNotice() {
  const overlay = $("notice-overlay");
  if (overlay) overlay.classList.remove("hidden");
  $("notice-open-tabs")?.classList.add("hidden");
  $("notice-demo")?.classList.add("hidden");
  $("notice-quick-links")?.classList.add("hidden");
  $("btn-retry-post")?.classList.add("hidden");
  $("btn-guest-paste-token")?.classList.add("hidden");
  if (draftTextarea) draftTextarea.classList.add("opacity-0");

  const billingUrl = `${WEB_APP_URL.replace(/\/$/, "")}/dashboard?tab=billing`;
  const upgradeCard = $("notice-upgrade-card");
  const resetEl = $("notice-upgrade-reset");
  const stageEl = $("notice-stage");

  if (userPlan === "pro") {
    stageEl?.classList.remove("hidden");
    upgradeCard?.classList.add("hidden");
    setNoticeStatus("Daily limit reached", "warn");
    if ($("notice-title"))
      $("notice-title").textContent = "All 500 replies used today";
    if ($("notice-sub"))
      $("notice-sub").textContent = formatUtcResetCountdown();
    setNoticeCta({
      label: "View billing & usage",
      target: billingUrl,
      action: "open-url",
    });
    return;
  }

  stageEl?.classList.add("hidden");
  upgradeCard?.classList.remove("hidden");
  if (resetEl) resetEl.textContent = `Free limit ${formatUtcResetCountdown().toLowerCase()}`;
  setNoticeStatus("20 of 20 used today", "warn");
  if ($("notice-title"))
    $("notice-title").textContent = "Keep replying with Creator";
  if ($("notice-sub"))
    $("notice-sub").textContent =
      "You’ve used today’s 20 free replies. Upgrade to keep drafting right away.";
  setNoticeCta({
    label: "Upgrade to Creator →",
    target: billingUrl,
    action: "open-url",
  });
}

function beginDraftEdit() {
  clearTimeout(manualEditTimer);
  const text = draftTextarea.value.trim();
  if (text && text !== draftHistory[historyIndex]?.text) commitDraftToHistory(text);
  draftTextarea.readOnly = true;
  isDrafting = true;
  setDraftingControlsDisabled(true);
}

async function generateReply(customAngle = null) {
  if (isGuest) {
    showToast("Please sign in to OneReply to draft replies");
    return;
  }
  if (!currentPost || !currentPost.text) {
    showToast("Open any X post first to draft");
    return;
  }
  if (accountReady && creditsLeft <= 0) {
    showDailyLimitNotice();
    showToast("Today's drafting limit is used. Resets at midnight UTC.");
    return;
  }
  if (isDrafting) return;
  beginDraftEdit();
  const rawContext = draftContext(draftHistory, historyIndex, customAngle || angleInput?.value || "");
  const hasExplicitAngle = Boolean((customAngle || angleInput?.value || "").trim());
  // When the user gives an explicit instruction/angle, only reference the latest draft
  // so earlier discarded revisions never mislead the new generation.
  const context = hasExplicitAngle
    ? { ...rawContext, previousDrafts: rawContext.previousDrafts.slice(-1) }
    : rawContext;
  const generation = ++draftGeneration;
  const revision = postRevision;
  const requestId = crypto.randomUUID();
  if ($("status-pill-text")) $("status-pill-text").textContent = "Reading this post...";
  if ($("draft-timing")) $("draft-timing").textContent = "Reading...";

  // Refresh the exact context used by this request, including changes saved
  // from the dashboard while the side panel was already open.
  try {
    const tab = await getActiveTab();
    if (tab?.id && /^https:\/\/(x|twitter)\.com\//i.test(tab.url || "")) {
      await sendTabMessage(tab.id, {
        type: "SET_CONTEXT_AWARENESS",
        enabled: params.features.context,
      });
      const response = await sendTabMessage(tab.id, { type: "GET_POST" });
      if (revision === postRevision && response?.post && response.post.id === currentPostId)
        renderPost(response.post);
    }
  } catch {
    /* Keep the context already captured for this post. */
  }

  if (generation !== draftGeneration || revision !== postRevision) return;
  setShaderState("generating");

  const draftingOverlay = $("drafting-overlay");
  const noticeOverlay = $("notice-overlay");
  const statusPillText = $("status-pill-text");
  const timingEl = $("draft-timing");
  const insertBtn = $("insert-btn");

  if (noticeOverlay) noticeOverlay.classList.add("hidden");
  if (draftTextarea) draftTextarea.classList.add("opacity-0");
  if (draftingOverlay) draftingOverlay.classList.remove("hidden");
  const isVideoContext = Boolean(currentPost?.hasVideo || currentPost?.isGif);
  const isLiveWebActive = Boolean(liveWebAvailable && params.features.liveWeb);
  if (statusPillText)
    statusPillText.textContent = customAngle
      ? "Using your angle..."
      : isVideoContext
        ? "Drafting from post text..."
        : isLiveWebActive
          ? "Searching live web (few sec extra)..."
          : "Writing the reply...";
  if (timingEl)
    timingEl.textContent = isLiveWebActive
      ? "Searching web..."
      : "Drafting...";

  const startTime = performance.now();

  const payload = {
    ...replyContextPayload(currentPost),
    ...context,
    mode: params.mode,
    tone: params.tone,
    style: params.style,
    length: params.length,
    allowEmoji: params.features.emojis,
    useMyVoice: params.features.voice,
    tactic: params.approach,
    pitch: params.features.softPitch ? "soft" : "off",
    spin: "steady",
    algoMode: params.features.algo,
    humanTone: params.features.human,
    contextAware: params.features.context,
    liveWeb: isLiveWebActive,
  };

  let contextTabId = null;
  if (params.features.context) {
    try {
      const tab = await getActiveTab();
      if (revision === postRevision && tab?.id && /^https:\/\/(x|twitter)\.com\//i.test(tab.url || "")) {
        contextTabId = tab.id;
        await sendTabMessage(tab.id, {
          type: "SHOW_GENERATION_CONTEXT",
          enabled: true,
          postId: currentPostId,
          comments: payload.threadComments.slice(0, 10),
        });
      }
    } catch {
      /* Generation still works if the X tab is unavailable. */
    }
  }

  if (generation !== draftGeneration || revision !== postRevision) return;
  chrome.runtime.sendMessage({ type: "GENERATE_REPLY", requestId, ...payload }, (res) => {
    const runtimeError = chrome.runtime.lastError?.message;
    if (contextTabId)
      sendTabMessage(contextTabId, { type: "CLEAR_GENERATION_CONTEXT" }).catch(
        () => {},
      );
    if (generation !== draftGeneration || revision !== postRevision) return;
    isDrafting = false;
    draftTextarea.readOnly = false;
    setShaderState("settled");
    if (draftingOverlay) draftingOverlay.classList.add("hidden");
    setDraftingControlsDisabled(false);

    const error = runtimeError || res?.error || (res?.cancelled && "Draft cancelled");
    if (error) {
      if (timingEl) timingEl.textContent = "Failed";
      showToast(error);
      if (String(error).includes("Daily generation allowance reached")) {
        creditsLeft = 0;
        updateCreditsUI();
        showDailyLimitNotice();
        return;
      }
      if (draftTextarea) draftTextarea.classList.remove("opacity-0");
      return;
    }

    const replyText = String(res?.text || "").trim();
    if (!replyText) {
      if (timingEl) timingEl.textContent = "Failed";
      if (draftTextarea) draftTextarea.classList.remove("opacity-0");
      showToast("The draft came back empty. Try again.");
      return;
    }
    const elapsed = ((performance.now() - startTime) / 1000).toFixed(1);
    if (timingEl) timingEl.textContent = `${elapsed}s`;

    presentDraft(replyText, res.outputId, payload.take);
    if (res?.usage && typeof res.usage.remaining === "number") {
      creditsLeft = res.usage.remaining;
      updateCreditsUI();
      updateUsageBadge();
    } else if (creditsLeft > 0) {
      creditsLeft--;
      updateCreditsUI();
    }
  });
}

// -----------------------------------------------------------------------------
// 9. DRAFT REFINEMENT ENGINE
// -----------------------------------------------------------------------------
async function refineDraft(mode, instruction = "") {
  if (isDrafting) return;
  if (isGuest || !currentPost) {
    showToast("Active post & sign-in required");
    return;
  }
  if (accountReady && typeof refineLeft === "number" && refineLeft <= 0) {
    showToast("Daily refinement allowance reached. Resets at midnight UTC.");
    return;
  }
  const currentDraft = draftTextarea?.value.trim();
  if (!currentDraft) {
    showToast("Draft a reply first to refine it");
    return;
  }

  beginDraftEdit();
  const generation = ++draftGeneration;
  const revision = postRevision;
  setShaderState("generating");
  const startTime = performance.now();
  const timingEl = $("draft-timing");
  const draftingOverlay = $("drafting-overlay");
  const insertBtn = $("insert-btn");
  const refineChips = [...document.querySelectorAll("[data-refine]")];
  const activeChip = refineChips.find((b) => b.dataset.refine === mode);

  // Release the editor on both success and failure.
  const finishRefine = () => {
    isDrafting = false;
    draftTextarea.readOnly = false;
    setDraftingControlsDisabled(false);
  };

  const isVideoContext = Boolean(currentPost?.hasVideo || currentPost?.isGif);
  const isLiveWebActive = Boolean(liveWebAvailable && params.features.liveWeb);
  const statusPillText = $("status-pill-text");
  if (statusPillText) {
    statusPillText.textContent = isLiveWebActive
      ? "Refining with live web (few sec extra)..."
      : "Refining reply...";
  }
  if (timingEl)
    timingEl.textContent = isLiveWebActive
      ? "Searching web..."
      : "Refining...";
  if (draftingOverlay) draftingOverlay.classList.remove("hidden");
  if (draftTextarea) draftTextarea.classList.add("opacity-0");
  refineChips.forEach((b) => {
    b.classList.toggle("is-loading", b === activeChip);
  });

  const payload = {
    draft: currentDraft,
    action: mode,
    take: instruction || undefined,
    ...replyContextPayload(currentPost),
    length: params.length,
    allowEmoji: params.features.emojis,
    useMyVoice: params.features.voice,
    algoMode: params.features.algo,
    humanTone: params.features.human,
    contextAware: params.features.context,
    liveWeb: isLiveWebActive,
    // Only send the currently visible draft — never older discarded revisions.
    previousDrafts: [currentDraft],
  };

  chrome.runtime.sendMessage({ type: "REFINE_REPLY", requestId: crypto.randomUUID(), ...payload }, (res) => {
    const error = chrome.runtime.lastError?.message || res?.error;
    if (generation !== draftGeneration || revision !== postRevision) return;
    setShaderState("settled");
    if (draftingOverlay) draftingOverlay.classList.add("hidden");

    const newText = res?.text?.trim();
    if (error || !newText) {
      if (timingEl) timingEl.textContent = "Failed";
      if (draftTextarea) draftTextarea.classList.remove("opacity-0");
      finishRefine();
      if (String(error).includes("Daily refinement allowance reached")) {
        refineLeft = 0;
      }
      showToast(error || "The edit returned no text. Try again.");
      return;
    }

    const elapsed = ((performance.now() - startTime) / 1000).toFixed(1);
    if (timingEl) timingEl.textContent = `${elapsed}s`;

    finishRefine();
    presentDraft(newText, res.outputId);
    if (res?.usage && typeof res.usage.remaining === "number") {
      refineLeft = res.usage.remaining;
    } else if (typeof refineLeft === "number" && refineLeft > 0) {
      refineLeft--;
    }
    if (mode === "custom" && instruction) {
      showToast("Edited with your instruction");
    } else {
      showToast(`Refined: ${mode}`);
    }
  });
}

document.querySelectorAll("[data-refine]").forEach((btn) => {
  btn.addEventListener("click", () => {
    refineDraft(btn.dataset.refine);
  });
});

// -----------------------------------------------------------------------------
// 10. ANGLE SUBMIT ENGINE
// -----------------------------------------------------------------------------
function submitAngle() {
  const text = angleInput?.value.trim();
  if (!text) {
    angleInput?.focus();
    return;
  }
  // With a draft on screen, this instruction edits that draft. Without one, it
  // sets the angle for a new draft.
  if (draftTextarea?.value.trim()) {
    refineDraft("custom", text);
    return;
  }
  generateReply(text);
}

// -----------------------------------------------------------------------------
// 11. INSERT & COPY ACTIONS
// -----------------------------------------------------------------------------
let isInsertingReply = false;
async function insertReply() {
  if (isInsertingReply || isDrafting) return;
  const text = draftTextarea?.value.trim();
  if (!text) {
    showToast("No draft to insert");
    return;
  }

  const revision = postRevision;
  const postId = currentPostId;
  const opId = `op_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  console.log(`[OneReply][${opId}] Insert button clicked`);

  isInsertingReply = true;
  const insertBtn = $("insert-btn");
  if (insertBtn) insertBtn.disabled = true;

  try {
    const tab = await getActiveTab();
    if (revision !== postRevision) return;
    if (tab && tab.id) {
      const res = await sendTabMessage(tab.id, {
        type: "INSERT_REPLY",
        replaceExisting: true,
        postId,
        text,
        opId,
      });

      if (revision !== postRevision) return;
      console.log(`[OneReply][${opId}] Insertion response:`, res);

      const label = $("insert-label");
      if (res?.fallbackCopied) {
        showToast("Copied draft to clipboard (paste into X)");
      } else if (res?.reason === "already_present") {
        showToast("Draft already in reply composer");
        if (label) label.textContent = "Inserted ✓";
        setTimeout(() => {
          if (label) label.textContent = "Insert into reply";
        }, 1500);
      } else if (res?.success && res.inserted && res.verified) {
        if (label) label.textContent = "Inserted ✓";
        showToast("Inserted into X reply composer");
        setTimeout(() => {
          if (label) label.textContent = "Insert into reply";
        }, 1800);
      } else {
        showToast(res?.error || "Could not insert into X");
      }
    } else {
      showToast("Open an X post first");
    }
  } catch (err) {
    console.error(`[OneReply][${opId}] Insertion error:`, err.message);
    showToast(err.message || "Could not insert into X");
  } finally {
    // Release the insertion lock after frame settles to prevent bounce
    setTimeout(() => {
      isInsertingReply = false;
      if (insertBtn) insertBtn.disabled = isDrafting;
    }, 200);
  }
}

$("insert-btn")?.addEventListener("click", insertReply);

function copyReply() {
  const text = draftTextarea?.value;
  if (!text) return;

  const copyIcon = $("copy-icon");
  const checkIcon = $("copy-check-icon");

  navigator.clipboard
    .writeText(text)
    .then(() => {
      if (copyIcon) copyIcon.classList.add("hidden");
      if (checkIcon) checkIcon.classList.remove("hidden");
      showToast("Copied draft to clipboard");
      setTimeout(() => {
        if (copyIcon) copyIcon.classList.remove("hidden");
        if (checkIcon) checkIcon.classList.add("hidden");
      }, 1800);
    })
    .catch(() => {
      showToast("Failed to copy");
    });
}

$("copy-btn")?.addEventListener("click", copyReply);

$("generate-btn").addEventListener("click", () => {
  generateReply(angleInput?.value.trim() || null);
});

$("regen-btn")?.addEventListener("click", () => {
  generateReply();
});

// -----------------------------------------------------------------------------
// 12. ADJUST PARAMS SHEET (Dials & Sliders)
// -----------------------------------------------------------------------------
let lastSheetTrigger = null;
let savedSheetParams = null;

function toggleParamsSheet(forceState) {
  const sheet = $("params-sheet");
  const backdrop = $("sheet-backdrop");
  const chevron = $("adjust-chevron");
  if (!sheet || !backdrop) return;

  const shouldOpen =
    typeof forceState === "boolean"
      ? forceState
      : sheet.classList.contains("sheet-closed");

  $("adjust-trigger")?.setAttribute("aria-expanded", String(shouldOpen));
  $("preset-summary-pill")?.setAttribute("aria-expanded", String(shouldOpen));

  if (shouldOpen) {
    savedSheetParams ??= structuredClone(params);
    if (!sheet.contains(document.activeElement))
      lastSheetTrigger = document.activeElement;
    backdrop.classList.remove("hidden");
    sheet.classList.remove("sheet-closed");
    sheet.classList.add("sheet-open");
    if (chevron) chevron.style.transform = "rotate(180deg)";
    requestAnimationFrame(() => {
      updateActiveIndicators();
      $("btn-close-sheet")?.focus({ preventScroll: true });
    });
  } else {
    if (savedSheetParams) {
      params = savedSheetParams;
      savedSheetParams = null;
      renderParamsUI();
    }
    resetReplyMemory();
    backdrop.classList.add("hidden");
    sheet.classList.remove("sheet-open");
    sheet.classList.add("sheet-closed");
    if (chevron) chevron.style.transform = "rotate(0deg)";
    if (lastSheetTrigger instanceof HTMLElement) {
      lastSheetTrigger.focus({ preventScroll: true });
      lastSheetTrigger = null;
    }
  }
}

$("adjust-trigger")?.addEventListener("click", () => toggleParamsSheet());
$("preset-summary-pill")?.addEventListener("click", () =>
  toggleParamsSheet(true),
);
$("sheet-backdrop")?.addEventListener("click", () => {
  toggleParamsSheet(false);
  toggleAccountSheet(false);
});
$("btn-close-sheet")?.addEventListener("click", () => toggleParamsSheet(false));
$("sheet-drag-handle")?.addEventListener("click", () =>
  toggleParamsSheet(false),
);

function isParamsModified() {
  return (
    params.mode !== defaultParams.mode ||
    params.style !== defaultParams.style ||
    params.length !== defaultParams.length ||
    params.tone !== defaultParams.tone ||
    params.approach !== defaultParams.approach ||
    Object.keys(defaultParams.features).some(
      (k) => params.features[k] !== defaultParams.features[k],
    )
  );
}

function renderParamsUI() {
  const auto = params.mode === "auto";
  $("manual-dials")?.classList.toggle("hidden", auto);
  document.querySelectorAll("[data-reply-mode]").forEach(btn =>
    btn.setAttribute("aria-pressed", String(btn.dataset.replyMode === params.mode)));
  if ($("reply-mode-hint")) $("reply-mode-hint").textContent = auto
    ? "Match tone, length and approach to each post. Your take comes first."
    : "Choose how your replies sound. Auto keeps these settings for later.";
  document.querySelectorAll('[data-feat="human"],[data-feat="algo"],[data-feat="softPitch"]').forEach(btn =>
    btn.classList.toggle("hidden", auto));
  const modified = isParamsModified();
  const toneDisplayMap = {
    Friendly: "Casual",
    Casual: "Casual",
    Empathetic: "Warm",
    Warm: "Warm",
    Witty: "Witty",
    Bold: "Direct",
    Direct: "Direct",
  };
  const toneLabel = toneDisplayMap[params.tone] || params.tone;
  const summaryParts = auto ? ["Auto", "Match the post"] : [params.style, toneLabel, params.length];
  if (!auto && params.approach !== "auto") {
    const approachLabels = {
      value_first: "Agree & add",
      contrarian: "Contrarian",
      question: "Ask question",
    };
    summaryParts.push(approachLabels[params.approach] || params.approach);
  }
  if (liveWebAvailable && params.features.liveWeb) {
    summaryParts.push("Web");
  }
  const labelEl = $("preset-inline-label");
  if (labelEl) labelEl.textContent = summaryParts.join(" · ");

  const styleHints = {
    Plain: "Natural & conversational",
    Sharp: "Punchy, crisp & concise",
    Expert: "Insightful & authoritative",
  };
  const lengthHints = {
    Short: "~70 chars",
    Medium: "~145 chars",
    Full: "~240 chars",
  };
  if ($("style-hint"))
    $("style-hint").textContent = styleHints[params.style] || "";
  if ($("length-hint"))
    $("length-hint").textContent = lengthHints[params.length] || "";

  $("sheet-modified-dot")?.classList.toggle("hidden", !modified);
  const resetBtn = $("btn-reset-params");
  if (resetBtn) resetBtn.dataset.enabled = String(modified);

  // Style buttons
  document.querySelectorAll("#seg-style .seg-btn").forEach((btn) => {
    btn.dataset.active = String(btn.dataset.value === params.style);
  });
  // Length buttons
  document.querySelectorAll("#seg-length .len-btn").forEach((btn) => {
    btn.dataset.active = String(btn.dataset.len === params.length);
  });
  // Tone buttons
  document.querySelectorAll("#seg-tone .seg-btn").forEach((btn) => {
    btn.dataset.active = String(btn.dataset.value === params.tone);
  });

  updateActiveIndicators();

  // Approach radio pills
  document.querySelectorAll("#pill-approach .choice-pill").forEach((btn) => {
    btn.setAttribute(
      "aria-checked",
      String(btn.dataset.approach === params.approach),
    );
  });

  // Feature toggle pills
  const liveWebBtn = $("feat-live-web");
  if (liveWebBtn) {
    liveWebBtn.classList.toggle("hidden", !liveWebAvailable);
  }
  const visibleToggles = [...document.querySelectorAll(".feat-toggle[data-feat]")].filter(
    (btn) => !btn.classList.contains("hidden"),
  );
  const activeCount = visibleToggles.filter((btn) =>
    Boolean(params.features[btn.dataset.feat]),
  ).length;
  if ($("options-count"))
    $("options-count").textContent = `${activeCount} of ${visibleToggles.length} active`;

  document.querySelectorAll(".feat-toggle[data-feat]").forEach((btn) => {
    btn.setAttribute(
      "aria-pressed",
      String(Boolean(params.features[btn.dataset.feat])),
    );
  });
}

function updateActiveIndicators() {
  document.querySelectorAll(".seg").forEach((seg) => {
    const indicator = seg.querySelector(".seg-indicator");
    const activeBtn = seg.querySelector('.seg-btn[data-active="true"]');
    if (!indicator || !activeBtn) return;
    const w = activeBtn.offsetWidth;
    const left = activeBtn.offsetLeft;
    if (w > 0) {
      indicator.style.width = `${w}px`;
      indicator.style.transform = `translateX(${left}px)`;
    }
  });
}

function setupSegmentedHover() {
  if (typeof ResizeObserver !== "undefined") {
    const segObserver = new ResizeObserver(() => updateActiveIndicators());
    document
      .querySelectorAll(".seg")
      .forEach((seg) => segObserver.observe(seg));
  }
  window.addEventListener("resize", updateActiveIndicators);

  document.querySelectorAll(".seg").forEach((seg) => {
    const hoverBox = seg.querySelector(".seg-hover-box");
    const buttons = seg.querySelectorAll(".seg-btn");
    if (!hoverBox || !buttons.length) return;

    buttons.forEach((btn) => {
      btn.addEventListener("mouseenter", () => {
        const isActive = btn.dataset.active === "true";
        if (!isActive) {
          const w = btn.offsetWidth;
          const left = btn.offsetLeft;
          if (w > 0) {
            hoverBox.style.width = `${w}px`;
            hoverBox.style.transform = `translateX(${left}px)`;
          }
          hoverBox.style.opacity = "1";
        } else {
          hoverBox.style.opacity = "0";
        }
      });
    });

    seg.addEventListener("mouseleave", () => {
      hoverBox.style.opacity = "0";
    });

    // Hide hover effect immediately when a tab is selected, so it doesn't
    // linger until the mouse leaves the segment.
    seg.addEventListener("click", () => {
      hoverBox.style.opacity = "0";
    });
  });
}

document.querySelectorAll("[data-reply-mode]").forEach(btn => {
  btn.addEventListener("click", () => {
    params.mode = btn.dataset.replyMode;
    renderParamsUI();
    requestAnimationFrame(updateActiveIndicators);
  });
});

// Attach dial click handlers
document.querySelectorAll("#seg-style .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    params.style = btn.dataset.value;
    renderParamsUI();
  });
});

document.querySelectorAll("#seg-length .len-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    params.length = btn.dataset.len;
    renderParamsUI();
  });
});

document.querySelectorAll("#seg-tone .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    params.tone = btn.dataset.value;
    renderParamsUI();
  });
});

document.querySelectorAll("#pill-approach .choice-pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    params.approach = btn.dataset.approach;
    renderParamsUI();
  });
});

document.querySelectorAll(".feat-toggle[data-feat]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const feat = btn.dataset.feat;
    params.features[feat] = !params.features[feat];
    renderParamsUI();
  });
});

$("btn-reset-params")?.addEventListener("click", () => {
  params = structuredClone(defaultParams);
  renderParamsUI();
  showToast("Defaults restored. Save to keep them.");
});

$("apply-params-btn")?.addEventListener("click", async () => {
  savedSheetParams = null;
  toggleParamsSheet(false);
  await saveParams();
  try {
    const tab = await getActiveTab();
    if (tab?.id && /^https:\/\/(x|twitter)\.com\//i.test(tab.url || "")) {
      await sendTabMessage(tab.id, {
        type: "SET_CONTEXT_AWARENESS",
        enabled: params.features.context,
      });
      const response = await sendTabMessage(tab.id, { type: "GET_POST" });
      if (response?.post && response.post.id === currentPost?.id)
        currentPost = response.post;
    }
  } catch {
    /* The existing post context remains available. */
  }
});

// -----------------------------------------------------------------------------
// 13. ACCOUNT MENU & AUTHENTICATION SYNC (90-Day Extension Tokens)
// -----------------------------------------------------------------------------
let lastAccountTrigger = null;
const resetReplyMemory = $("reply-memory")
  ? mountReplyMemory($("reply-memory"))
  : () => {};

function toggleAccountSheet(forceState, focusTarget = $("btn-close-account-sheet"), trigger = document.activeElement) {
  const sheet = $("account-sheet");
  const backdrop = $("sheet-backdrop");
  const content = $("account-sheet-content");
  if (!sheet || !backdrop || !content) return;

  const shouldOpen =
    typeof forceState === "boolean"
      ? forceState
      : sheet.classList.contains("sheet-closed");

  $("account-avatar-btn")?.setAttribute("aria-expanded", String(shouldOpen));
  $("credits-pill")?.setAttribute("aria-expanded", String(shouldOpen));

  if (shouldOpen) {
    if (!sheet.contains(trigger)) lastAccountTrigger = trigger;
    backdrop.classList.remove("hidden");
    sheet.inert = false;
    sheet.classList.remove("sheet-closed");
    sheet.classList.add("sheet-open");
    content.scrollTop = 0;
    requestAnimationFrame(() => {
      if (sheet.inert || !focusTarget) return;
      focusTarget.focus({ preventScroll: true });
      if (!content.contains(focusTarget)) return;
      const bounds = content.getBoundingClientRect();
      const target = focusTarget.getBoundingClientRect();
      if (target.bottom > bounds.bottom) {
        content.scrollTop += target.bottom - bounds.bottom + 12;
      }
    });
  } else {
    resetReplyMemory();
    backdrop.classList.add("hidden");
    sheet.inert = true;
    sheet.classList.remove("sheet-open");
    sheet.classList.add("sheet-closed");
    if (lastAccountTrigger instanceof HTMLElement) {
      lastAccountTrigger.focus({ preventScroll: true });
      lastAccountTrigger = null;
    }
  }
}

$("account-avatar-btn")?.addEventListener("click", () => toggleAccountSheet());
$("guest-avatar")?.addEventListener("click", () => {
  toggleAccountSheet(true, $("input-manual-token"));
});
$("credits-pill")?.addEventListener("click", () => toggleAccountSheet());
$("btn-close-account-sheet")?.addEventListener("click", () =>
  toggleAccountSheet(false),
);
$("btn-guest-paste-token")?.addEventListener("click", () => {
  toggleAccountSheet(true, $("input-manual-token"));
});

$("notice-cta")?.addEventListener("click", async () => {
  const cta = $("notice-cta");
  const action = cta?.dataset.action || "open-url";
  const tabId = Number(cta?.dataset.tabId || 0);
  if (action === "rescan") {
    await refreshPost();
    return;
  }
  if (action === "reload-tab" && tabId) {
    try {
      await chrome.tabs.reload(tabId);
      setTimeout(() => refreshPost(), 900);
      return;
    } catch {
      /* Fall back to opening X below. */
    }
  }
  if (action === "focus-x" && tabId) {
    if (await focusChromeTab(tabId)) return;
  }
  chrome.tabs.create({
    url:
      cta?.dataset.target ||
      `${WEB_APP_URL.replace(/\/$/, "")}/dashboard`,
  });
});

document.querySelectorAll("[data-demo-tone]").forEach((tabBtn) => {
  tabBtn.addEventListener("click", () => {
    const toneKey = tabBtn.dataset.demoTone;
    const reply = DEMO_TONE_REPLIES[toneKey];
    if (!reply) return;
    document.querySelectorAll("[data-demo-tone]").forEach((btn) => {
      const active = btn === tabBtn;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    const replyEl = $("notice-demo-reply");
    if (replyEl) {
      replyEl.style.opacity = "0.35";
      requestAnimationFrame(() => {
        replyEl.textContent = reply;
        replyEl.style.opacity = "1";
      });
    }
  });
});

document.querySelectorAll("[data-x-url]").forEach((pill) => {
  pill.addEventListener("click", async () => {
    const url = pill.dataset.xUrl;
    if (!url) return;
    try {
      const tab = await getActiveTab();
      if (tab?.id && tab.url && /^https:\/\/(x|twitter)\.com\//i.test(tab.url)) {
        await chrome.tabs.update(tab.id, { url });
        return;
      }
    } catch {
      /* Open a new tab if active tab lookup fails. */
    }
    chrome.tabs.create({ url });
  });
});
$("btn-open-web-dashboard")?.addEventListener("click", () => {
  chrome.tabs.create({ url: `${WEB_APP_URL.replace(/\/$/, "")}/dashboard` });
});

$("btn-sync-session")?.addEventListener("click", async () => {
  showToast("Syncing session with open tabs...");
  try {
    const tabs = await chrome.tabs.query({
      url: [`${WEB_APP_URL.replace(/\/$/, "")}/*`],
    });
    if (!tabs || tabs.length === 0) {
      chrome.tabs.create({
        url: `${WEB_APP_URL.replace(/\/$/, "")}/dashboard`,
      });
      return;
    }
    for (const t of tabs) {
      if (t.id)
        chrome.tabs
          .sendMessage(t.id, { type: "TRIGGER_ONEREPLY_SYNC" })
          .catch(() => {});
    }
    setTimeout(updateUsageBadge, 800);
  } catch {
    updateUsageBadge();
  }
});

async function submitManualToken() {
  const input = $("input-manual-token");
  const btn = $("btn-save-manual-token");
  const token = input?.value.trim() || "";
  if (!token) {
    showToast("Paste your token from Dashboard first");
    input?.focus();
    return;
  }
  if (btn) btn.disabled = true;
  chrome.runtime.sendMessage(
    { type: "SAVE_MANUAL_TOKEN", token },
    async (res) => {
      if (btn) btn.disabled = false;
      if (!res?.success) {
        showToast(res?.error || "Could not verify token");
        return;
      }
      if (input) input.value = "";
      toggleAccountSheet(false);
      await updateUsageBadge();
      showToast(
        res.offline ? "Token saved (API offline)" : "Extension connected",
      );
    },
  );
}

$("btn-save-manual-token")?.addEventListener("click", submitManualToken);
$("input-manual-token")?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    submitManualToken();
  }
});

$("btn-sign-out")?.addEventListener("click", async () => {
  await chrome.storage.local.remove([
    "clerk_token",
    "authToken",
    "token",
    "user_email",
    "user_name",
    "user_image_url",
  ]);
  toggleAccountSheet(false);
  await updateUsageBadge();
  showToast("Signed out");
});

function updateCreditsUI() {
  const creditsText = $("credits-text");
  const creditsPill = $("credits-pill");
  const showUpgradeCue = !isGuest && userPlan !== "pro" && creditsLeft <= 0;
  if (creditsText) {
    creditsText.textContent = showUpgradeCue ? "0 left · Upgrade" : `${creditsLeft} left`;
  }
  creditsPill?.classList.toggle("credits-pill-upgrade", showUpgradeCue);
}

function applyUsageData(u) {
  const signedInEl = $("account-signed-in");
  const guestEl = $("account-guest");
  const planBadge = $("plan-badge");
  const creditsText = $("credits-text");
  const avatarImg = $("account-avatar-img");
  const avatarLetter = $("account-avatar-letter");
  const menuEmail = $("account-menu-email");
  const menuPlan = $("account-menu-plan");
  const menuQuota = $("account-menu-quota");

  accountReady = true;
  $("account-loading")?.classList.add("hidden");

  isGuest = Boolean(u.isGuest);
  userPlan = u.plan || "free";
  userEmail = u.userEmail || "";
  const userName = u.userName || "";
  const userImageUrl = u.userImageUrl || "";
  const limit = u.limit ?? 20;
  const used = u.generationCount || 0;
  creditsLeft =
    typeof u.remaining === "number"
      ? u.remaining
      : Math.max(0, limit - used);
  refineLeft =
    typeof u.limits?.refine?.remaining === "number"
      ? u.limits.refine.remaining
      : null;
  const nextLiveWeb = Boolean(u.features?.liveWebSearch);
  if (!nextLiveWeb && params.features.liveWeb) {
    params.features.liveWeb = false;
  }
  if (nextLiveWeb !== liveWebAvailable) {
    liveWebAvailable = nextLiveWeb;
    renderParamsUI();
  }

  if (!isGuest && creditsLeft <= 0 && !draftTextarea?.value.trim()) {
    showDailyLimitNotice();
  }

  if (isGuest) {
    signedInEl?.classList.add("hidden");
    guestEl?.classList.remove("hidden");
    $("btn-sign-out")?.classList.add("hidden");
  } else {
    signedInEl?.classList.remove("hidden");
    guestEl?.classList.add("hidden");
    $("btn-sign-out")?.classList.remove("hidden");
  }

  if (planBadge) planBadge.textContent = userPlan === "pro" ? "Creator" : "Free";
  updateCreditsUI();
  if (avatarImg && userImageUrl) {
    if (avatarImg.getAttribute("src") !== userImageUrl) {
      avatarImg.src = userImageUrl;
    }
    avatarImg.classList.remove("hidden");
    avatarLetter?.classList.add("hidden");
  } else {
    avatarImg?.classList.add("hidden");
    avatarLetter?.classList.remove("hidden");
    if (avatarLetter) {
      const initialSource =
        userName ||
        userEmail ||
        (u.userId && !u.userId.startsWith("guest")
          ? u.userId.replace(/^user_/, "")
          : "D");
      avatarLetter.textContent = (initialSource[0] || "D").toUpperCase();
    }
  }
  if (menuEmail) {
    menuEmail.textContent =
      userEmail ||
      userName ||
      (u.userId && !u.userId.startsWith("guest")
        ? `Account (${u.userId.slice(0, 12)}...)`
        : "OneReply Account");
  }
  if (menuPlan) menuPlan.textContent = (userPlan || "free").toUpperCase();
  if (menuQuota) {
    menuQuota.textContent = [
      `${used} / ${limit} AI actions used`,
      u.limits?.refine ? `${u.limits.refine.used} / ${u.limits.refine.effectiveLimit} draft refinements used` : null,
      u.limits?.voice_analysis ? `${u.limits.voice_analysis.used} / ${u.limits.voice_analysis.effectiveLimit} voice processing used` : null,
      "Resets at midnight UTC",
    ].filter(Boolean).join(" · ");
  }
}

function applyGuestState(errorMsg = "") {
  const signedInEl = $("account-signed-in");
  const guestEl = $("account-guest");
  const creditsText = $("credits-text");
  const menuEmail = $("account-menu-email");
  const menuPlan = $("account-menu-plan");
  const menuQuota = $("account-menu-quota");

  accountReady = true;
  $("account-loading")?.classList.add("hidden");
  isGuest = true;
  signedInEl?.classList.add("hidden");
  guestEl?.classList.remove("hidden");
  $("btn-sign-out")?.classList.add("hidden");
  if (creditsText) creditsText.textContent = "Sign in";
  if (menuEmail) menuEmail.textContent = "Guest session";
  if (menuPlan) menuPlan.textContent = "GUEST";
  if (menuQuota) {
    menuQuota.textContent =
      errorMsg || "Sign in or paste your Dashboard token to unlock 20 daily credits.";
  }
}

let inFlightUsageRefresh = null;

async function updateUsageBadge() {
  if (inFlightUsageRefresh) return inFlightUsageRefresh;

  inFlightUsageRefresh = (async () => {
    const hadCachedAccount = accountReady && !isGuest;
    const res = await chrome.runtime.sendMessage({ type: "GET_USAGE" }).catch(() => null);

    if (res?.success && res.usage) {
      applyUsageData(res.usage);
    } else if (!hadCachedAccount || res?.authError) {
      applyGuestState(res?.error);
    } else {
      // Preserve cached signed-in UI on transient offline/network blips unless token was cleared.
      const auth = await chrome.storage?.local?.get(["clerk_token", "authToken", "token"]).catch(() => ({}));
      const hasToken = Boolean(auth?.clerk_token || auth?.authToken || auth?.token);
      if (!hasToken) {
        applyGuestState(res?.error);
      }
    }

    // Refresh post notice overlay
    renderPost(currentPost, { skipAutoStart: !inlineDraftReady });
  })().finally(() => {
    inFlightUsageRefresh = null;
  });

  return inFlightUsageRefresh;
}

// -----------------------------------------------------------------------------
// 14. IN-PANEL VIEW NAVIGATION & VOICE STUDIO (REPLIES-ONLY)
// -----------------------------------------------------------------------------
const MAX_VOICE_REPLIES = 100;
const scanTabs = { replies: null };
const scanErrors = { replies: "" };
let isScanningReplies = false;
let repliesPreviewVisible = true;
let isEditingProfile = false;
let isBuildingVoiceProfile = false;

function showView(viewName) {
  if (viewName === "voice") {
    $("view-drafting")?.classList.add("hidden");
    $("view-voice")?.classList.remove("hidden");
    refreshVoiceStudio();
    checkProfileTabGuard();
    requestAnimationFrame(() => {
      updateActiveIndicators();
      requestAnimationFrame(updateActiveIndicators);
    });
  } else {
    $("view-voice")?.classList.add("hidden");
    $("view-drafting")?.classList.remove("hidden");
    updateVoiceHeaderPill();
    refreshPost();
    requestAnimationFrame(() => {
      updateActiveIndicators();
      requestAnimationFrame(updateActiveIndicators);
    });
  }
}

$("voice-pill")?.addEventListener("click", () => {
  showView("voice");
});

$("btnBackToReply")?.addEventListener("click", () => {
  showView("drafting");
});

$("btnBackToReplyBottom")?.addEventListener("click", () => {
  showView("drafting");
});

function applyVoiceHeaderPill(profileStrRaw) {
  const profileStr = String(profileStrRaw || "").trim();
  hasVoiceProfile = Boolean(profileStr);

  const dot = $("voice-dot");
  const text = $("voice-text");

  if (dot && text) {
    if (hasVoiceProfile) {
      dot.style.background = "var(--good)";
      text.textContent = "Voice";
    } else {
      dot.style.background = "var(--warn)";
      text.textContent = "Set up voice";
    }
  }
}

async function updateVoiceHeaderPill() {
  const data = await chrome.storage?.local?.get([
    "voiceProfile",
    "voiceProfileMarkdown",
  ]);
  applyVoiceHeaderPill(data?.voiceProfile || data?.voiceProfileMarkdown || "");
}

// Segmented Tab Switching (Replies / Profile)
function switchStudioTab(tabName) {
  const isReplies = tabName !== "profile";
  const isProfile = !isReplies;

  $("studioReplies")?.classList.toggle("hidden", !isReplies);
  $("studioProfile")?.classList.toggle("hidden", !isProfile);

  $("studioTabReplies")?.setAttribute("data-active", String(isReplies));
  $("studioTabProfile")?.setAttribute("data-active", String(isProfile));
  $("studioTabReplies")?.setAttribute("aria-selected", String(isReplies));
  $("studioTabProfile")?.setAttribute("aria-selected", String(isProfile));

  requestAnimationFrame(() => {
    updateActiveIndicators();
  });
}

$("studioTabReplies")?.addEventListener("click", () =>
  switchStudioTab("replies"),
);
$("studioTabProfile")?.addEventListener("click", () =>
  switchStudioTab("profile"),
);
$("btnGoScanReplies")?.addEventListener("click", () =>
  switchStudioTab("replies"),
);
$("btnContinueToProfile")?.addEventListener("click", () => {
  switchStudioTab("profile");
  requestAnimationFrame(() => $("btnBuildProfile")?.focus());
});

// Arrow-key navigation across the studio tablist
$("seg-studio")?.addEventListener("keydown", (e) => {
  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
  const tabIds = ["studioTabReplies", "studioTabProfile"];
  const tabs = tabIds.map((id) => $(id)).filter(Boolean);
  const index = tabs.indexOf(document.activeElement);
  if (index === -1) return;
  e.preventDefault();
  const step = e.key === "ArrowRight" ? 1 : tabs.length - 1;
  const next = tabs[(index + step) % tabs.length];
  next.focus();
  next.click();
});

// Auto-Detect & Persist User Handle
async function resolveUserHandle(activeTabInfo = null) {
  if (activeTabInfo?.loggedInHandle) {
    const handle = activeTabInfo.loggedInHandle.replace(/^@/, "");
    await chrome.storage.local.set({ ownerHandle: handle });
    return handle;
  }
  const stored = await chrome.storage.local.get(["ownerHandle"]);
  if (stored.ownerHandle) {
    return stored.ownerHandle.replace(/^@/, "");
  }
  return "";
}

// Navigation to X profile tabs
async function navigateToXTab(subpath) {
  const tab = await getActiveTab();
  let tabInfo = null;

  if (tab?.id && tab.url && /^https?:\/\/(x|twitter)\.com\//.test(tab.url)) {
    try {
      tabInfo = await sendTabMessage(tab.id, { type: "CHECK_PROFILE_TAB" });
    } catch {
      const el = $(subpath === "" ? "postsScanStatus" : "repliesScanStatus");
      if (el) el.textContent = "Refresh the X page to reconnect OneReply, then try again.";
      return;
    }
  }

  // On X, use the current account rather than a handle cached before an account switch.
  const handle = /^https?:\/\/(x|twitter)\.com\//.test(tab?.url || "") && !tabInfo?.loggedInHandle
    ? ""
    : await resolveUserHandle(tabInfo);

  if (handle) {
    const status = $(subpath === "" ? "postsScanStatus" : "repliesScanStatus");
    if (status) status.textContent = "";
    const targetUrl = `https://x.com/${handle}${subpath}`;
    if (tab?.id && tab.url && /^https?:\/\/(x|twitter)\.com\//.test(tab.url)) {
      await chrome.tabs.update(tab.id, { url: targetUrl });
    } else {
      await chrome.tabs.create({ url: targetUrl });
    }
  } else {
    const statusHint = subpath === "" ? "postsScanStatus" : "repliesScanStatus";
    const el = $(statusHint);
    if (el) el.textContent = tabInfo?.isProfile
      ? "Can't verify this profile yet. Wait for X to load, then try again."
      : "Sign in to X and open your profile, then try again.";
  }
}

$("btnNavPosts")?.addEventListener("click", () => navigateToXTab(""));
$("btnNavReplies")?.addEventListener("click", () =>
  navigateToXTab("/with_replies"),
);

// Voice Studio Tab Guard & Status Checking
let profileCheck = 0;
async function checkProfileTabGuard() {
  const request = ++profileCheck;
  const tab = await getActiveTab();
  const stored = await chrome.storage.local.get([
    "adoptedPosts",
    "adoptedReplies",
    "ownerHandle",
  ]);
  if (request !== profileCheck) return;
  const hasPosts = (stored.adoptedPosts || []).length > 0;
  const hasReplies = (stored.adoptedReplies || []).length > 0;
  const savedHandle = stored.ownerHandle
    ? `@${stored.ownerHandle.replace(/^@/, "")}`
    : "";

  if (!tab?.url || !/^https?:\/\/(x|twitter)\.com\//.test(tab.url)) {
    setTrackAGuard(
      false,
      hasPosts
        ? `${stored.adoptedPosts.length} posts saved${savedHandle ? ` · ${savedHandle}` : ""}`
        : "Open X Profile Posts to scan",
    );
    setTrackBGuard(
      false,
      hasReplies
        ? `${stored.adoptedReplies.length} replies saved${savedHandle ? ` · ${savedHandle}` : ""}`
        : "Switch to X Profile Replies to scan",
    );
    return;
  }

  try {
    const info = await sendTabMessage(tab.id, { type: "CHECK_PROFILE_TAB" });

    if (request !== profileCheck) return;
    if (info?.loggedInHandle) {
      for (const id of ["postsScanStatus", "repliesScanStatus"]) {
        const status = $(id);
        if (/^(Can't verify this profile|Sign in to X and open|Refresh the X page)/.test(status?.textContent || "")) {
          status.textContent = "";
        }
      }
      const handle = info.loggedInHandle;
      await chrome.storage.local.set({ ownerHandle: handle });
      if (request !== profileCheck) return;
      const badge = $("studioHandleBadge");
      if (badge) {
        badge.textContent = `@${handle.replace(/^@/, "")}`;
        badge.classList.remove("hidden");
      }
    }

    if (!info?.isProfile) {
      setTrackAGuard(
        false,
        hasPosts
          ? `${stored.adoptedPosts.length} posts saved${savedHandle ? ` · ${savedHandle}` : ""}`
          : "Open X Profile Posts to scan",
      );
      setTrackBGuard(
        false,
        hasReplies
          ? `${stored.adoptedReplies.length} replies saved${savedHandle ? ` · ${savedHandle}` : ""}`
          : "Switch to X Profile Replies to scan",
      );
      return;
    }

    const profileHandle = String(info.username || "")
      .replace(/^@/, "")
      .toLowerCase();
    const signedInHandle = String(info.loggedInHandle || "")
      .replace(/^@/, "")
      .toLowerCase();
    if (!signedInHandle || profileHandle !== signedInHandle) {
      setTrackAGuard(false, "Open your own X Profile → Posts to scan");
      setTrackBGuard(false, "Open your own X Profile → Replies to scan");
      return;
    }

    if (info.activeTab === "posts") {
      setTrackAGuard(true, `Ready to scan @${info.username}'s posts`);
    } else {
      setTrackAGuard(
        false,
        hasPosts
          ? `${stored.adoptedPosts.length} posts saved · @${info.username}`
          : "Open X Profile Posts tab to scan",
      );
    }

    if (info.activeTab === "replies") {
      setTrackBGuard(true, `Ready to scan @${info.username}'s replies`);
    } else {
      setTrackBGuard(
        false,
        hasReplies
          ? `${stored.adoptedReplies.length} replies saved · @${info.username}`
          : "Switch to X Profile Replies tab to scan",
      );
    }
  } catch {
    if (request !== profileCheck) return;
    setTrackAGuard(
      false,
      hasPosts
        ? `${stored.adoptedPosts.length} posts saved${savedHandle ? ` · ${savedHandle}` : ""}`
        : "Open X Profile Posts to scan",
    );
    setTrackBGuard(
      false,
      hasReplies
        ? `${stored.adoptedReplies.length} replies saved${savedHandle ? ` · ${savedHandle}` : ""}`
        : "Switch to X Profile Replies to scan",
    );
  }
}

function setTrackAGuard(ready, message) {
  const dot = $("trackADot");
  const text = $("trackAText");
  if (dot) dot.style.background = ready ? "var(--good)" : "var(--warn)";
  if (text) text.textContent = message;
  const btn = $("btnScanPosts");
  if (btn && !isScanningPosts) {
    btn.disabled = !ready;
  }
}

function setTrackBGuard(ready, message) {
  const dot = $("trackBDot");
  const text = $("trackBText");
  if (dot) dot.style.background = ready ? "var(--good)" : "var(--warn)";
  if (text) text.textContent = message;
  const btn = $("btnScanReplies");
  if (btn && !isScanningReplies) {
    btn.disabled = !ready;
  }
}

function updateVoiceFooter(replyCount, hasProfile, isStale = false) {
  if ($("voice-footer-label")) {
    $("voice-footer-label").textContent =
      `${replyCount} ${replyCount === 1 ? "reply" : "replies"} · ${isStale ? "New scan ready" : hasProfile ? "Profile active" : replyCount > 0 ? "Ready to build" : "No profile yet"}`;
  }
  if ($("voice-footer-dot")) {
    $("voice-footer-dot").style.background =
      hasProfile && !isStale ? "var(--good)" : "var(--warn)";
  }
}

function renderVoiceStudioFromData(data) {
  const replies = data.adoptedReplies || data.voiceReplies || [];
  const handle = data.ownerHandle
    ? `@${data.ownerHandle.replace(/^@/, "")}`
    : "";
  const hasProfile = Boolean(data.voiceProfile && data.voiceProfile.trim());
  const builtAt = Math.max(
    Number(data.voiceProfileBuiltAt || 0),
    Number(data.voiceProfileUpdatedAt || 0),
  );
  const scannedAt = Number(data.repliesLastScannedAt || 0);
  const builtCount = typeof data.voiceProfileBuiltReplyCount === "number" ? data.voiceProfileBuiltReplyCount : null;
  const isProfileStale = Boolean(
    hasProfile &&
      replies.length > 0 &&
      scannedAt > 0 &&
      (!builtAt || scannedAt > builtAt),
  );

  if ($("repliesCountBadge"))
    $("repliesCountBadge").textContent = `${replies.length} / ${MAX_VOICE_REPLIES}`;
  if ($("repliesProgressFill")) {
    const pct = Math.min(100, Math.round((replies.length / MAX_VOICE_REPLIES) * 100));
    $("repliesProgressFill").style.width = `${pct}%`;
  }
  if ($("studioRepliesCount"))
    $("studioRepliesCount").textContent = String(replies.length);
  if ($("voice-stat-replies"))
    $("voice-stat-replies").textContent = `${replies.length} / ${MAX_VOICE_REPLIES}`;

  updateVoiceFooter(replies.length, hasProfile, isProfileStale);
  $("studioProfileStaleDot")?.classList.toggle("hidden", !isProfileStale);
  $("voiceStaleBanner")?.classList.toggle("hidden", !isProfileStale);
  $("profileVersionBadge")?.classList.toggle("hidden", !isProfileStale);
  if ($("voiceStaleText") && isProfileStale) {
    $("voiceStaleText").textContent =
      builtCount && builtCount !== replies.length
        ? `Saved profile was built from ${builtCount} replies. Rebuild to include your latest ${replies.length} replies.`
        : `Saved profile is from an earlier scan. Rebuild when ready to include your latest ${replies.length} replies.`;
  }

  const handleBadge = $("studioHandleBadge");
  if (handleBadge) {
    if (handle) {
      handleBadge.textContent = handle;
      handleBadge.classList.remove("hidden");
    } else {
      handleBadge.classList.add("hidden");
    }
  }

  if (!isScanningReplies && $("repliesScanStatus")) {
    $("repliesScanStatus").textContent = scanErrors.replies || (
      replies.length > 0
        ? ""
        : "Open your X Replies tab, then click Scan replies.");
  }

  const nextBtn = $("btnContinueToProfile");
  const nextLabel = $("btnContinueToProfileLabel");
  const scanBtn = $("btnScanReplies");
  const isFull = replies.length >= MAX_VOICE_REPLIES;
  if (nextBtn) {
    nextBtn.classList.toggle("hidden", replies.length === 0);
    nextBtn.classList.toggle("btn-primary", isFull);
    nextBtn.classList.toggle("tile", !isFull);
    nextBtn.classList.toggle("t-fg", !isFull);
    if (nextLabel) {
      nextLabel.textContent = isFull
        ? (hasProfile ? "All 100 scanned · Update voice profile" : "All 100 scanned · Build voice profile")
        : (hasProfile ? "Next: Update voice profile" : "Next: Build voice profile");
    }
  }
  if (scanBtn && !isScanningReplies) {
    scanBtn.classList.toggle("btn-primary", !isFull);
    scanBtn.classList.toggle("tile", isFull);
    scanBtn.classList.toggle("t-muted-strong", isFull);
    const span = scanBtn.querySelector("span");
    if (span) span.textContent = isFull ? "Rescan replies" : "Scan replies";
  }
  const goScanBtn = $("btnGoScanReplies");
  if (goScanBtn) {
    goScanBtn.textContent = isFull ? "Rescan fresh" : "Scan replies";
  }

  renderRepliesPreview(replies, handle);

  const buildBtn = $("btnBuildProfile");
  const buildStatus = $("buildProfileStatus");
  if (buildBtn) {
    buildBtn.disabled =
      replies.length === 0 || isBuildingVoiceProfile || isEditingProfile;
    if (!isBuildingVoiceProfile) {
      const label = $("btnBuildProfileLabel") || buildBtn.querySelector("span");
      if (label) {
        label.textContent = isProfileStale
          ? "Rebuild voice profile"
          : hasProfile
            ? "Rebuild voice profile"
            : "Build voice profile";
      }
    }
  }
  if (buildStatus && !isBuildingVoiceProfile && !buildStatus.dataset.result) {
    buildStatus.textContent =
      replies.length === 0
        ? "Scan at least one reply first to build your voice profile."
        : isProfileStale
          ? ""
          : `${replies.length} ${replies.length === 1 ? "reply" : "replies"} ready to build your voice profile.`;
  }

  if (!isEditingProfile) updateProfileView(data.voiceProfile);

  if ($("txtVoiceNotes")) {
    const notes = data.voiceNotes ?? data.customInstructions ?? "";
    $("txtVoiceNotes").value = notes;
    if ($("customRulesCount"))
      $("customRulesCount").textContent = `${notes.length} / 5000`;
  }
}

const VOICE_STORAGE_KEYS = [
  "adoptedPosts",
  "adoptedReplies",
  "voicePosts",
  "voiceReplies",
  "voiceProfile",
  "voiceProfileUpdatedAt",
  "voiceProfileBuiltAt",
  "voiceProfileBuiltReplyCount",
  "repliesLastScannedAt",
  "customInstructions",
  "voiceNotes",
  "ownerHandle",
];

// Refresh Studio Views & Data (renders instantly from local storage, syncs cloud in background)
async function refreshVoiceStudio() {
  const localData = await chrome.storage.local.get(VOICE_STORAGE_KEYS);
  renderVoiceStudioFromData(localData);

  syncVoiceFromCloud({ force: false }).then(async (changed) => {
    if (!changed) return;
    const updatedData = await chrome.storage.local.get(VOICE_STORAGE_KEYS);
    renderVoiceStudioFromData(updatedData);
    applyVoiceHeaderPill(updatedData.voiceProfile || "");
  }).catch(() => {});
}

async function syncVoiceFromCloud({ force = true } = {}) {
  try {
    const localState = await chrome.storage.local.get([
      "voiceProfile",
      "customInstructions",
      "voiceLastLoaded",
      "clerk_token",
      "authToken",
      "token",
    ]);
    const token = localState.clerk_token || localState.authToken || localState.token || "";
    if (!token) return false;
    const accountId = preferenceAccountId(token);
    if (
      !force &&
      accountId &&
      localState.voiceLastLoaded?.accountId === accountId &&
      Date.now() - localState.voiceLastLoaded.time < 60_000
    ) {
      return false;
    }

    const result = await new Promise((resolve) =>
      chrome.runtime.sendMessage(
        { type: "SYNC_VOICE", action: "load" },
        resolve,
      ),
    );
    const cloud = result?.data;
    if (!result?.success || !cloud) return false;

    let changed = false;
    if (!cloud.profileMarkdown && !cloud.customGuidance) {
      if (localState.voiceProfile || localState.customInstructions) {
        await syncVoiceToCloud();
      }
    } else {
      const updates = {};
      if (cloud.profileMarkdown && cloud.profileMarkdown !== localState.voiceProfile) {
        updates.voiceProfile = cloud.profileMarkdown;
        changed = true;
      }
      if (cloud.customGuidance && cloud.customGuidance !== localState.customInstructions) {
        updates.customInstructions = cloud.customGuidance;
        changed = true;
      }
      if (Object.keys(updates).length > 0) {
        await chrome.storage.local.set(updates);
      }
    }

    await chrome.storage.local.set({
      voiceLastLoaded: { accountId, time: Date.now() },
    });
    return changed;
  } catch {
    /* Offline: keep the extension-local voice settings. */
    return false;
  }
}

async function syncVoiceToCloud() {
  try {
    const local = await chrome.storage.local.get([
      "voiceProfile",
      "customInstructions",
    ]);
    const result = await new Promise((resolve) =>
      chrome.runtime.sendMessage(
        {
          type: "SYNC_VOICE",
          action: "save",
          profileMarkdown: local.voiceProfile || "",
          customGuidance: local.customInstructions || "",
        },
        resolve,
      ),
    );
    if (!result?.success) {
      showToast(`Voice profile saved on this device. Cloud sync failed${result?.error ? `: ${String(result.error).slice(0, 120)}` : "."}`);
      return false;
    }
    return true;
  } catch {
    showToast("Voice profile saved on this device. Cloud sync is unavailable.");
    return false;
  }
}

// Sample Preview Renderers & Management
function escapeHTML(str) {
  const p = document.createElement("p");
  p.textContent = str || "";
  return p.innerHTML;
}

function renderPostsPreview(posts, handle) {
  const container = $("postsPreviewContainer");
  const list = $("postsPreviewList");
  const countEl = $("postsPreviewCount");

  if (!container || !list) return;

  if (countEl) countEl.textContent = `${posts.length} / 40`;

  if (!posts || posts.length === 0) {
    container.classList.add("hidden");
    list.innerHTML = "";
    return;
  }

  container.classList.remove("hidden");
  list.innerHTML = "";

  posts.forEach((item, index) => {
    const rawText = item.text || (typeof item === "string" ? item : "");
    const charCount = rawText.length;

    const row = document.createElement("div");
    row.className = "voice-item";
    row.innerHTML = `
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <span class="pill font-mono-num text-[12px] px-2 py-0.5 rounded-full font-semibold t-fg">#${String(index + 1).padStart(2, "0")}</span>
          <span class="text-[12px] font-mono-num t-faint">${charCount} chars</span>
        </div>
        <button class="voice-remove interactive-btn" type="button" title="Remove sample" aria-label="Remove sample">
          <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M6 18L18 6M6 6l12 12"/></svg>
        </button>
      </div>
      <div class="voice-item-text select-text">${escapeHTML(rawText)}</div>
    `;

    row.querySelector(".voice-remove").onclick = async (e) => {
      e.stopPropagation();
      const updated = posts.filter((_, i) => i !== index);
      await chrome.storage.local.set({ adoptedPosts: updated });
      refreshVoiceStudio();
    };

    list.appendChild(row);
  });
}

function renderRepliesPreview(replies, handle) {
  const container = $("repliesPreviewContainer");
  const list = $("repliesPreviewList");
  const countEl = $("repliesPreviewCount");

  if (!container || !list) return;

  if (countEl) countEl.textContent = `${replies.length} / ${MAX_VOICE_REPLIES}`;

  if (!replies || replies.length === 0) {
    container.classList.add("hidden");
    list.innerHTML = "";
    return;
  }

  container.classList.remove("hidden");
  list.innerHTML = "";

  replies.forEach((item, index) => {
    const rawText = item.text || (typeof item === "string" ? item : "");
    const charCount = rawText.length;

    const row = document.createElement("div");
    row.className = "voice-item";
    row.innerHTML = `
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="voice-item-index">${String(index + 1).padStart(2, "0")}</span>
          <span class="voice-item-meta">${charCount} chars</span>
          ${item.reactingToMedia ? '<span class="tag text-[9.5px] py-0 px-1.5">Media</span>' : ""}
        </div>
        <button class="voice-remove interactive-btn" type="button" title="Remove sample" aria-label="Remove sample">
          <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M6 18L18 6M6 6l12 12"/></svg>
        </button>
      </div>
      <div class="voice-item-text select-text">${escapeHTML(rawText)}</div>
    `;

    row.querySelector(".voice-remove").onclick = async (e) => {
      e.stopPropagation();
      const updated = replies.filter((_, i) => i !== index);
      await chrome.storage.local.set({ adoptedReplies: updated });
      refreshVoiceStudio();
    };

    list.appendChild(row);
  });
}

$("btnTogglePostsPreview")?.addEventListener("click", () => {
  postsPreviewVisible = !postsPreviewVisible;
  $("postsPreviewList")?.classList.toggle("hidden", !postsPreviewVisible);
  if ($("btnTogglePostsPreview")) {
    $("btnTogglePostsPreview").textContent = postsPreviewVisible
      ? "Hide samples"
      : "Show samples";
    $("btnTogglePostsPreview").setAttribute(
      "aria-expanded",
      String(postsPreviewVisible),
    );
  }
});

$("btnToggleRepliesPreview")?.addEventListener("click", () => {
  repliesPreviewVisible = !repliesPreviewVisible;
  $("repliesPreviewList")?.classList.toggle("hidden", !repliesPreviewVisible);
  if ($("btnToggleRepliesPreview")) {
    $("btnToggleRepliesPreview").textContent = repliesPreviewVisible
      ? "Hide"
      : "Show";
    $("btnToggleRepliesPreview").setAttribute(
      "aria-expanded",
      String(repliesPreviewVisible),
    );
  }
});

// Scan & Clear Posts Handlers
$("btnScanPosts")?.addEventListener("click", async () => {
  const tab = await getActiveTab();
  if (!tab?.id) return;

  if (isScanningPosts) {
    if ($("postsScanStatus"))
      $("postsScanStatus").textContent = "Stopping scan…";
    try {
      await chrome.tabs.sendMessage(scanTabs.posts, { type: "STOP_SCAN" });
    } catch {}
    return;
  }

  scanTabs.posts = tab.id;
  scanErrors.posts = "";
  isScanningPosts = true;
  const btn = $("btnScanPosts");
  if (btn) {
    btn.textContent = "Stop scan";
    btn.classList.add("scanning");
  }
  if ($("postsScanStatus"))
    $("postsScanStatus").textContent = "Scanning visible posts on X…";

  try {
    const response = await sendTabMessage(tab.id, {
      type: "START_SCAN",
      kind: "posts",
      limit: 40,
    });

    if (response?.error) {
      scanErrors.posts = response.error;
    } else if (response?.posts) {
      if (response.username) {
        await chrome.storage.local.set({ ownerHandle: response.username });
      }

      const stored = await chrome.storage.local.get([
        "adoptedPosts",
        "voicePosts",
      ]);
      const currentList = stored.adoptedPosts || stored.voicePosts || [];

      const map = new Map();
      currentList.forEach((item) => {
        const id = item.id || item.url || item;
        map.set(id, item);
      });
      response.posts.forEach((item) => {
        if (map.size < 40) {
          map.set(item.id, item);
        }
      });

      const updated = [...map.values()].slice(0, 40);
      await chrome.storage.local.set({ adoptedPosts: updated });

      postsPreviewVisible = true;
      $("postsPreviewList")?.classList.remove("hidden");
      if ($("btnTogglePostsPreview"))
        $("btnTogglePostsPreview").textContent = "Hide";
    }
  } catch (err) {
    scanErrors.posts = err.message || "Scan interrupted.";
  } finally {
    scanTabs.posts = null;
    isScanningPosts = false;
    if (btn) {
      btn.textContent = "Scan posts";
      btn.classList.remove("scanning");
    }
    refreshVoiceStudio();
  }
});

$("btnClearPosts")?.addEventListener("click", async () => {
  scanErrors.posts = "";
  await chrome.storage.local.remove(["adoptedPosts", "voicePosts"]);
  refreshVoiceStudio();
});

// Scan & Clear Replies Handlers
$("btnScanReplies")?.addEventListener("click", async () => {
  const tab = await getActiveTab();
  if (!tab?.id) return;

  if (isScanningReplies) {
    if ($("repliesScanStatus"))
      $("repliesScanStatus").textContent = "Stopping scan…";
    try {
      await chrome.tabs.sendMessage(scanTabs.replies, { type: "STOP_SCAN" });
    } catch {}
    return;
  }

  scanTabs.replies = tab.id;
  scanErrors.replies = "";
  isScanningReplies = true;
  const btn = $("btnScanReplies");
  if (btn) {
    btn.textContent = "Stop scan";
    btn.classList.add("scanning");
  }
  if ($("repliesScanStatus"))
    $("repliesScanStatus").textContent = "Scanning replies on X…";

  try {
    const replyLimit = typeof MAX_VOICE_REPLIES === "number" ? MAX_VOICE_REPLIES : 100;
    const response = await sendTabMessage(tab.id, {
      type: "START_SCAN",
      kind: "replies",
      limit: replyLimit,
    });

    if (response?.error) {
      scanErrors.replies = response.error;
    } else if (response?.posts) {
      if (response.username) {
        await chrome.storage.local.set({ ownerHandle: response.username });
      }

      const stored = await chrome.storage.local.get([
        "adoptedReplies",
        "voiceReplies",
      ]);
      const currentList = stored.adoptedReplies || stored.voiceReplies || [];

      const map = new Map();
      currentList.forEach((item) => {
        const id = item.id || item.url || item;
        map.set(id, item);
      });
      response.posts.forEach((item) => {
        if (map.size < replyLimit) {
          map.set(item.id, item);
        }
      });

      const updated = [...map.values()].slice(0, replyLimit);
      await chrome.storage.local.set({
        adoptedReplies: updated,
        repliesLastScannedAt: Date.now(),
      });

      repliesPreviewVisible = true;
      $("repliesPreviewList")?.classList.remove("hidden");
      if ($("btnToggleRepliesPreview"))
        $("btnToggleRepliesPreview").textContent = "Hide";
    }
  } catch (err) {
    scanErrors.replies = err.message || "Scan interrupted.";
  } finally {
    scanTabs.replies = null;
    isScanningReplies = false;
    if (btn) {
      btn.textContent = "Scan replies";
      btn.classList.remove("scanning");
    }
    refreshVoiceStudio();
  }
});

$("btnClearReplies")?.addEventListener("click", async () => {
  scanErrors.replies = "";
  await chrome.storage.local.remove(["adoptedReplies", "voiceReplies"]);
  refreshVoiceStudio();
});

// Profile Markdown Formatter
function renderMarkdownVoiceProfile(text) {
  if (!text) return "";
  const lines = text.split("\n");
  let html = '<div class="voice-profile-rendered">';
  let inList = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) {
      if (inList) {
        html += "</div>";
        inList = false;
      }
      continue;
    }

    if (/^#{1,6}\s/.test(line) || /^\*\*[^*]+\*\*$/.test(line)) {
      if (inList) {
        html += "</div>";
        inList = false;
      }
      const title = escapeHTML(
        line.replace(/^#+\s*/, "").replace(/^\*\*(.+)\*\*$/, "$1"),
      );
      html += `<div class="voice-profile-heading mt-1">${title}</div>`;
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      if (!inList) {
        html += '<div class="voice-profile-list">';
        inList = true;
      }
      const item = escapeHTML(line.replace(/^[-*]\s*/, ""));
      html += `<div class="voice-profile-item">${item}</div>`;
    } else if (line.startsWith(">")) {
      if (inList) {
        html += "</div>";
        inList = false;
      }
      const quote = escapeHTML(
        line.replace(/^>\s*/, "").replace(/^\*([^*]+)\*$/, "$1"),
      );
      html += `<blockquote class="voice-profile-quote">${quote}</blockquote>`;
    } else {
      if (inList) {
        html += "</div>";
        inList = false;
      }
      html += `<p class="leading-relaxed">${escapeHTML(line)}</p>`;
    }
  }

  if (inList) html += "</div>";
  html += "</div>";
  return html;
}

// Profile View, Inline Edit & Synthesis Handlers
function updateProfileView(profileText) {
  const card = $("profileViewCard");
  const txt = $("txtVoiceProfile");
  const editBtn = $("btnEditProfile");
  const meta = $("profileMeta");
  const val = (profileText || "").trim();

  if (txt && !isEditingProfile) txt.value = val;

  if (val) {
    if (card) {
      card.innerHTML = renderMarkdownVoiceProfile(val);
      card.classList.remove("empty");
    }
    if (editBtn) editBtn.classList.remove("hidden");
    if (meta) {
      meta.className = "w-2 h-2 rounded-full shrink-0";
      meta.style.background = "var(--good)";
      meta.title = "Voice profile active";
      meta.textContent = "";
    }
  } else {
    if (card) {
      card.innerHTML = `
        <div class="voice-empty">
          <svg style="width:20px;height:20px;flex:none" class="t-faint mb-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6">
            <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
          </svg>
          <span class="text-[11.5px] font-medium t-muted-strong">No voice profile built yet</span>
          <span class="text-[10px] t-faint max-w-[240px]">Scan your X replies first, then click 'Build voice profile'.</span>
        </div>
      `;
      card.classList.add("empty");
    }
    if (editBtn) editBtn.classList.add("hidden");
    if (meta) {
      meta.className = "w-2 h-2 rounded-full shrink-0";
      meta.style.background = "var(--warn)";
      meta.title = "No voice profile built yet";
      meta.textContent = "";
    }
  }

  renderVoiceEditMode();
}

function renderVoiceEditMode() {
  $("profileViewCard").hidden = isEditingProfile;
  $("txtVoiceProfile").hidden = !isEditingProfile;
  $("btnCancelProfileEdit").hidden = !isEditingProfile;
  $("btnEditProfile").textContent = isEditingProfile ? "Save" : "Edit";
}

let profileBeforeEdit = "";

$("btnCancelProfileEdit")?.addEventListener("click", () => {
  isEditingProfile = false;
  updateProfileView(profileBeforeEdit);
  $("btnBuildProfile").disabled = buildWasDisabledBeforeEdit;
  $("btnEditProfile").focus();
});

let buildWasDisabledBeforeEdit = false;
$("btnEditProfile")?.addEventListener("click", async () => {
  if (isBuildingVoiceProfile) return;
  const txt = $("txtVoiceProfile");
  const editBtn = $("btnEditProfile");
  const cancelBtn = $("btnCancelProfileEdit");
  const buildBtn = $("btnBuildProfile");

  if (!isEditingProfile) {
    profileBeforeEdit = txt.value;
    buildWasDisabledBeforeEdit = buildBtn.disabled;
    buildBtn.disabled = true;
    isEditingProfile = true;
    renderVoiceEditMode();
    txt.focus();
    txt.setSelectionRange(0, 0);
    return;
  }

  const profile = txt.value.trim();
  if (!profile) {
    showToast("Enter a profile or cancel your edits.");
    txt.focus();
    return;
  }

  editBtn.disabled = cancelBtn.disabled = txt.readOnly = true;
  try {
    await chrome.storage.local.set({
      voiceProfile: profile,
      voiceProfileUpdatedAt: Date.now(),
    });
    isEditingProfile = false;
    updateProfileView(profile);
    buildBtn.disabled = buildWasDisabledBeforeEdit;
    editBtn.focus();
    updateVoiceHeaderPill();
    await syncVoiceToCloud();
    refreshVoiceStudio();
    showToast("Voice profile saved ✓");
  } catch {
    showToast("Could not save your voice profile. Try again.");
  } finally {
    editBtn.disabled = cancelBtn.disabled = txt.readOnly = false;
    if (!isEditingProfile) editBtn.focus();
  }
});

$("voice-review-reply-memory")?.addEventListener("click", (event) => {
  const memory = $("reply-memory");
  toggleAccountSheet(true, memory.querySelector("summary"), event.currentTarget);
  memory.open = true;
});

$("btnBuildProfile")?.addEventListener("click", async () => {
  const btn = $("btnBuildProfile");
  const status = $("buildProfileStatus");
  const memoryOption = $("voice-include-reply-memory");
  if (isBuildingVoiceProfile || isEditingProfile) return;
  isBuildingVoiceProfile = true;
  const includeReplyMemory = memoryOption?.checked === true;
  if (memoryOption) memoryOption.disabled = true;

  if (btn) {
    btn.disabled = true;
    btn.setAttribute("aria-busy", "true");
    btn.innerHTML =
      '<span class="voice-loading-spinner" aria-hidden="true"></span><span>Reading your examples…</span>';
  }
  if (status) {
    delete status.dataset.result;
    status.style.removeProperty("color");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.innerHTML =
      '<span class="voice-progress-track" aria-hidden="true"><span></span></span><span>Analyzing your replies and writing notes. This can take a little while…</span>';
    status.classList.add("voice-progress-status");
  }

  try {
    const data = await chrome.storage.local.get([
      "adoptedReplies",
      "voiceReplies",
      "voiceNotes",
      "customInstructions",
    ]);

    const replies = (data.adoptedReplies || data.voiceReplies || []).slice(
      0,
      MAX_VOICE_REPLIES,
    );

    if (replies.length === 0) {
      throw new Error(
        "Scan at least one reply first before building your profile.",
      );
    }

    const progress = status?.querySelector("span:last-child");
    if (progress) {
      progress.textContent = `Analyzing ${replies.length} ${replies.length === 1 ? "reply" : "replies"}. Your current profile stays active until the new one is ready.`;
    }
    const response = await new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(
        {
          type: "ANALYZE_VOICE",
          posts: [],
          replies,
          notes: data.voiceNotes ?? data.customInstructions ?? "",
          includeReplyMemory: false,
        },
        (res) => {
          if (chrome.runtime.lastError)
            reject(new Error(chrome.runtime.lastError.message));
          else if (res?.error) {
            const msg =
              typeof res.error === "string"
                ? res.error
                : res.error?.message || "Couldn't build your voice profile. Please retry.";
            reject(new Error(msg));
          } else resolve(res);
        },
      );
    });

    let profile = (response?.profile || "").trim();
    const fenceMatch = profile.match(
      /^```(?:markdown)?\s*\n?([\s\S]*?)\n?```$/i,
    );
    if (fenceMatch) {
      profile = fenceMatch[1].trim();
    }

    if (!profile)
      throw new Error("Voice synthesis returned an empty profile. Try again.");

    const builtNow = Date.now();
    await chrome.storage.local.set({
      voiceProfile: profile,
      voiceProfileUpdatedAt: builtNow,
      voiceProfileBuiltAt: builtNow,
      voiceProfileBuiltReplyCount: replies.length,
    });
    const synced = await syncVoiceToCloud();

    isEditingProfile = false;
    updateProfileView(profile);
    updateVoiceFooter(replies.length, true, false);
    $("studioProfileStaleDot")?.classList.add("hidden");
    $("voiceStaleBanner")?.classList.add("hidden");
    $("profileVersionBadge")?.classList.add("hidden");
    if (status) {
      status.dataset.result = "success";
      const saved = synced
        ? "Voice profile saved"
        : "Voice profile saved on this device";
      status.textContent = `${saved}.`;
      status.classList.remove("voice-progress-status");
    }
    showToast("Voice profile built ✓");
    updateVoiceHeaderPill();
  } catch (err) {
    const message = err.message || "Failed to synthesize profile.";
    if (status) {
      status.textContent = /fetch|network|failed to fetch|offline/i.test(
        message,
      )
        ? "Couldn’t reach OneReply. Your samples are saved. Check your connection and retry."
        : message;
      status.dataset.result = "error";
      status.style.color = "var(--warn)";
      status.classList.remove("voice-progress-status");
    }
  } finally {
    isBuildingVoiceProfile = false;
    if (memoryOption) {
      memoryOption.disabled = false;
      memoryOption.checked = false;
    }
    if (btn) {
      btn.disabled = false;
      btn.removeAttribute("aria-busy");
      btn.innerHTML =
        '<svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 10V3L4 14h7v7l9-11h-7z" /></svg><span id="btnBuildProfileLabel">Rebuild voice profile</span>';
    }
    refreshVoiceStudio();
  }
});

$("btnSaveRules")?.addEventListener("click", async () => {
  const notes = $("txtVoiceNotes") ? $("txtVoiceNotes").value : "";
  await chrome.storage.local.set({
    voiceNotes: notes,
    customInstructions: notes,
  });
  await syncVoiceToCloud();
  const feedback = $("saveRulesFeedback");
  if (feedback) feedback.textContent = "Rules saved ✓";
  showToast("Voice notes saved ✓");
  setTimeout(() => {
    if (feedback) feedback.textContent = "";
  }, 2500);
});

$("txtVoiceNotes")?.addEventListener("input", () => {
  const len = $("txtVoiceNotes").value.length;
  if ($("customRulesCount"))
    $("customRulesCount").textContent = `${len} / 5000`;
});

// Reactive Tab change listeners for Voice Studio
chrome.tabs?.onActivated?.addListener(() => {
  refreshRequest++;
  renderPost(null);
  const voiceView = $("view-voice");
  if (voiceView && !voiceView.classList.contains("hidden")) {
    checkProfileTabGuard();
  } else {
    refreshPost();
  }
});

chrome.tabs?.onUpdated?.addListener((_tabId, changeInfo, tab) => {
  if (!tab?.active) return;
  if (changeInfo.url && currentPostId) {
    const url = new URL(changeInfo.url);
    if (getReplyTargetId(url.pathname, url.search) !== currentPostId) renderPost(null);
  }
  if (changeInfo.status === "complete" || changeInfo.url) {
    const voiceView = $("view-voice");
    if (voiceView && !voiceView.classList.contains("hidden")) {
      checkProfileTabGuard();
    } else {
      refreshPost(tab);
    }
  }
});

// -----------------------------------------------------------------------------
// 15. INITIALIZATION
// -----------------------------------------------------------------------------
// Listen for background post context broadcast
chrome.runtime.onMessage.addListener((message, sender) => {
  if (message?.type === "VOICE_SCAN_PROGRESS") {
    const { kind, count, limit } = message;
    if (!sender.tab?.id || scanTabs[kind] !== sender.tab.id) return;
    const badge = $(kind + "CountBadge");
    const counter = $(kind === "posts" ? "studioPostsCount" : "studioRepliesCount");
    const status = $(kind + "ScanStatus");
    if (badge) badge.textContent = `${count} / ${limit}`;
    if (counter) counter.textContent = String(count);
    if (status) status.textContent = `Found ${count} ${kind}. Stop to save these samples now.`;
    return;
  }
  if (message?.type === "ONEREPLY_USAGE_CHANGED") updateUsageBadge();
  if (message?.type === "INLINE_DRAFT_READY" && inlineDraftReady) {
    getActiveTab().then((tab) => {
      if (tab?.id !== sender.tab?.id) return;
      // A new inline click selects a different post. Switch to it even if a draft is in flight.
      refreshPost();
    }).catch(() => {});
  }
  if (message?.type === "POST_CONTEXT") {
    getActiveTab().then((tab) => {
      if (tab?.id === sender.tab?.id) renderPost(message.post || null);
    }).catch(() => {});
  }
  if (message?.type === "VOICE_UPDATED") {
    if (!isEditingProfile) refreshVoiceStudio();
  }
  if (message?.type === "PREFERENCES_UPDATED" && message.preferences) {
    const saved = message.preferences;
    applySavedParamsObject(saved);
    if (savedSheetParams) savedSheetParams = structuredClone(params);
    if (typeof saved.autoStart === "boolean") {
      autoStartEnabled = saved.autoStart;
      renderAutoStartButton();
      chrome.storage?.local?.set?.({ oneReplyAutoStart: autoStartEnabled });
    }
    chrome.storage.local.set({ oneReplyDials: saved, [STORAGE_KEY]: params });
    renderParamsUI();
  }
});

// Listen for storage changes (e.g. auth token synced from tab or settings changed)
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (["clerk_token", "authToken", "token"].some(key => {
    const change = changes[key];
    return change && preferenceAccountId(change.oldValue) !== preferenceAccountId(change.newValue);
  })) {
    resetReplyMemory();
    renderPost(currentPost, { skipAutoStart: true, resetDraft: true });
    showDraftFeedback(undefined);
  }
  if (
    changes.clerk_token ||
    changes.authToken ||
    changes.token ||
    changes.user_email ||
    changes.user_name ||
    changes.user_image_url
  ) {
    updateUsageBadge();
    if (changes.clerk_token?.newValue || changes.authToken?.newValue || changes.token?.newValue) {
      syncVoiceFromCloud({ force: true })
        .then(async (changed) => {
          if (!changed) return;
          const fresh = await chrome.storage.local.get(["voiceProfile", "voiceProfileMarkdown"]);
          applyVoiceHeaderPill(fresh?.voiceProfile || fresh?.voiceProfileMarkdown || "");
        })
        .catch(() => {});
    }
  }
  if (changes.oneReplyShowInline) {
    renderInlineToggle(changes.oneReplyShowInline.newValue !== false);
  }
});

async function initializePanel() {
  for (const font of document.querySelectorAll("link[data-panel-font]")) {
    if (font.sheet) font.media = "all";
    else font.addEventListener("load", () => { font.media = "all"; }, { once: true });
  }

  if (gl && program) {
    resizeCanvas();
    requestAnimationFrame((now) => {
      renderLoop(now);
      canvas.style.visibility = "visible";
    });
  }

  switchStudioTab("replies");
  setupSegmentedHover();

  // Hydrate all local state + query active tab in parallel (~2-5ms, zero network block).
  const [localData, activeTab] = await Promise.all([
    chrome.storage?.local
      ?.get([
        STORAGE_KEY,
        "oneReplyDials",
        "pendingPreferences",
        "preferencesLastLoaded",
        "oneReplyAutoStart",
        "clerk_token",
        "authToken",
        "token",
        "user_email",
        "user_name",
        "user_image_url",
        "cachedUsage",
        "voiceProfile",
        "voiceProfileMarkdown",
        "voiceLastLoaded",
      ])
      .catch(() => ({})),
    getActiveTab().catch(() => null),
  ]);

  const token = localData?.clerk_token || localData?.authToken || localData?.token || "";
  const accountId = preferenceAccountId(token) || "guest";

  if (localData?.cachedUsage?.usage && localData.cachedUsage.accountId === accountId) {
    applyUsageData(localData.cachedUsage.usage);
  }

  hydrateSavedParamsFromData(localData);
  applyVoiceHeaderPill(localData?.voiceProfile || localData?.voiceProfileMarkdown || "");
  renderParamsUI();
  renderAngleSuggestions();
  inlineDraftReady = true;

  // Detect active X post immediately without waiting on remote APIs.
  const postPromise = refreshPost(activeTab);

  // Revalidate usage, preferences, and voice profile silently in the background.
  updateUsageBadge().catch(() => {});
  syncSavedParamsFromCloud(localData).catch(() => {});
  if (token) {
    syncVoiceFromCloud({ force: false })
      .then(async (changed) => {
        if (!changed) return;
        const fresh = await chrome.storage.local.get(["voiceProfile", "voiceProfileMarkdown"]);
        applyVoiceHeaderPill(fresh?.voiceProfile || fresh?.voiceProfileMarkdown || "");
      })
      .catch(() => {});
  }

  await postPromise;
}

initializePanel().catch((error) => console.error("Panel initialization failed:", error));

const inlineToggle = $("btn-toggle-inline");
function renderInlineToggle(enabled) {
  if (!inlineToggle) return;
  inlineToggle.setAttribute("aria-pressed", String(enabled));
  inlineToggle.textContent = enabled ? "On" : "Off";
}
chrome.storage.local.get("oneReplyShowInline").then((data) => renderInlineToggle(data.oneReplyShowInline !== false));
inlineToggle?.addEventListener("click", async () => {
  const enabled = inlineToggle.getAttribute("aria-pressed") !== "true";
  renderInlineToggle(enabled);
  await chrome.storage.local.set({ oneReplyShowInline: enabled });
});
