"use client";

import React, { useEffect, useRef } from "react";

const MAX_SHADER_DPR = 1.5;
const FRAME_INTERVAL_MS = 1000 / 30;

export function AuroraShaderBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let gl: WebGLRenderingContext | null = null;
    try {
      gl = canvas.getContext("webgl", {
        alpha: false,
        antialias: false,
        powerPreference: "high-performance",
      });
    } catch (e) {
      console.warn("WebGL not supported for Aurora background:", e);
      return;
    }

    if (!gl) return;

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
          float n1 = snoise(vec3(p.x * 1.15 + mouseOffset.x, p.y * 1.35 + u_phase * 0.35, u_phase * 0.45));
          float n2 = snoise(vec3(p.x * 2.0 - n1 * 0.4 - mouseOffset.y, p.y * 1.7 - u_phase * 0.28, u_phase * 0.62 + 4.2));
          float flow = (n1 * 0.58 + n2 * 0.42);

          // Top horizon curve illumination
          float topCurve = sin(uv.x * 3.14159265) * 0.06;
          float distFromTop = max(0.0, (1.0 - uv.y) - topCurve - flow * 0.05);
          float centerFocus = 1.0 - smoothstep(0.0, 0.85, abs(uv.x - 0.5));
          float topClamp = smoothstep(0.40, 0.95, uv.y);
          float topMask = exp(-distFromTop * 4.2) * (0.55 + 0.45 * centerFocus) * topClamp;
          float topEdgeBloom = exp(-(1.0 - uv.y) * 8.0) * (0.65 + 0.35 * centerFocus);

          // Bottom ambient glow
          float bottomCurve = sin(uv.x * 3.14159265) * 0.04;
          float distFromBottom = max(0.0, uv.y - bottomCurve - flow * 0.06);
          float bottomMask = exp(-distFromBottom * u_elevation);
          float bottomEdgeBloom = exp(-uv.y * (u_elevation * 1.2));

          float activeMask = mix(bottomMask, topMask, u_topShift);
          float activeEdge = mix(bottomEdgeBloom, topEdgeBloom, u_topShift);

          // Tech mesh grid pattern
          float cellSize = 22.0 * max(u_dpr, 1.0);
          vec2 meshUV = fract(gl_FragCoord.xy / cellSize) - 0.5;
          float meshDot = 1.0 - smoothstep(0.025, 0.085, length(meshUV));
          float meshLines = max(1.0 - smoothstep(0.0, 0.025, abs(meshUV.x)), 1.0 - smoothstep(0.0, 0.025, abs(meshUV.y))) * 0.18;
          float meshPattern = (meshDot * 0.65 + meshLines * 0.75) * (0.75 + 0.25 * n2);
          float meshLight = clamp((activeMask * 1.1 + activeEdge * 0.85) * u_intensity, 0.0, 1.0);

          float waveA = smoothstep(-0.65, 0.75, n1 + sin(uv.x * 2.8 + u_phase * 0.9) * 0.25);
          float waveB = smoothstep(-0.45, 0.85, n2 + cos(uv.x * 2.1 - u_phase * 0.75) * 0.22);

          // Studio Dark Aurora Palette
          vec3 darkBase      = vec3(0.028, 0.032, 0.044); // #07080b rich obsidian
          vec3 darkMidnight  = vec3(0.065, 0.080, 0.165); // #10142a deep sapphire
          vec3 darkSapphire  = vec3(0.120, 0.145, 0.320); // #1f2552 electric night
          vec3 darkRoyalGlow = vec3(0.245, 0.285, 0.590); // #3e4996 indigo aura
          vec3 darkViolet    = vec3(0.280, 0.220, 0.520); // #473885 cosmic violet

          vec3 darkAurora = mix(darkMidnight, darkSapphire, waveA);
          darkAurora = mix(darkAurora, darkRoyalGlow, waveB * 0.48);
          darkAurora = mix(darkAurora, darkViolet, u_prism * waveB * 0.52);

          float darkStrength = clamp(activeMask * u_intensity * 1.25, 0.0, 1.0);
          vec3 darkResult = mix(darkBase, darkAurora, darkStrength);
          darkResult += darkRoyalGlow * activeEdge * (0.42 + 0.16 * n2) * u_intensity;
          darkResult += vec3(0.62, 0.72, 1.0) * meshPattern * (0.016 + 0.125 * meshLight);

          // Studio Light Aurora Palette
          vec3 lightBase       = vec3(0.965, 0.970, 0.985);
          vec3 lightPeriwinkle = vec3(0.810, 0.845, 0.990);
          vec3 lightCobaltMist = vec3(0.690, 0.770, 0.990);
          vec3 lightOrchid     = vec3(0.790, 0.750, 0.990);

          vec3 lightAurora = mix(lightPeriwinkle, lightCobaltMist, waveA);
          lightAurora = mix(lightAurora, lightOrchid, (0.28 + u_prism * 0.42) * waveB);
          float lightStrength = clamp(activeMask * u_intensity * 1.20, 0.0, 1.0);
          vec3 lightResult = mix(lightBase, lightAurora, lightStrength);
          lightResult = mix(lightResult, lightCobaltMist * 0.94, activeEdge * (0.36 + 0.12 * n2) * u_intensity);
          lightResult += vec3(0.28, 0.35, 0.68) * meshPattern * (0.012 + 0.095 * meshLight);

          vec3 color = mix(darkResult, lightResult, u_theme);
          color += (ign(gl_FragCoord.xy) - 0.5) / 255.0 * 1.6;
          gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
      }
    `;

    function createShader(glCtx: WebGLRenderingContext, type: number, src: string) {
      const s = glCtx.createShader(type);
      if (!s) return null;
      glCtx.shaderSource(s, src);
      glCtx.compileShader(s);
      if (!glCtx.getShaderParameter(s, glCtx.COMPILE_STATUS)) {
        console.error(glCtx.getShaderInfoLog(s));
        return null;
      }
      return s;
    }

    const vs = createShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
    const fs = createShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const posLoc = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const resolutionLoc = gl.getUniformLocation(program, "u_resolution");
    const phaseLoc = gl.getUniformLocation(program, "u_phase");
    const mouseLoc = gl.getUniformLocation(program, "u_mouse");
    const themeLoc = gl.getUniformLocation(program, "u_theme");
    const elevationLoc = gl.getUniformLocation(program, "u_elevation");
    const intensityLoc = gl.getUniformLocation(program, "u_intensity");
    const topShiftLoc = gl.getUniformLocation(program, "u_topShift");
    const prismLoc = gl.getUniformLocation(program, "u_prism");
    const dprLoc = gl.getUniformLocation(program, "u_dpr");

    let currentDpr = 1;

    function resize() {
      if (!canvas || !gl) return;
      currentDpr = Math.min(window.devicePixelRatio || 1, MAX_SHADER_DPR);
      canvas.width = Math.max(1, Math.floor(window.innerWidth * currentDpr));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * currentDpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    resize();
    window.addEventListener("resize", resize);

    const targetMouse = { x: 0.5, y: 0.5 };
    const currentMouse = { x: 0.5, y: 0.5 };

    const handleMouseMove = (e: MouseEvent) => {
      targetMouse.x = e.clientX / window.innerWidth;
      targetMouse.y = 1.0 - e.clientY / window.innerHeight;
    };

    window.addEventListener("mousemove", handleMouseMove);

    let phase = 0.0;
    let lastDraw: number | undefined;
    let nextDraw = 0;
    let animId: number;

    const render = (now: number) => {
      animId = requestAnimationFrame(render);
      if (now < nextDraw) return;

      const dt = Math.min((now - (lastDraw ?? now)) * 0.001, 0.05);
      lastDraw = now;
      // Keep the frame cadence on both standard and high-refresh displays.
      nextDraw = now + FRAME_INTERVAL_MS - ((now - nextDraw) % FRAME_INTERVAL_MS);

      const pointerBlend = 1 - Math.pow(0.96, dt * 60);
      currentMouse.x += (targetMouse.x - currentMouse.x) * pointerBlend;
      currentMouse.y += (targetMouse.y - currentMouse.y) * pointerBlend;
      phase += dt * 0.22;

      const isLight = document.documentElement.classList.contains("light");

      if (gl && program) {
        gl.uniform2f(resolutionLoc, canvas.width, canvas.height);
        gl.uniform1f(phaseLoc, phase);
        gl.uniform2f(mouseLoc, currentMouse.x, currentMouse.y);
        gl.uniform1f(themeLoc, isLight ? 1.0 : 0.0);
        gl.uniform1f(elevationLoc, 2.15);
        gl.uniform1f(intensityLoc, 1.15);
        gl.uniform1f(topShiftLoc, 0.88); // top illuminated horizon bloom
        gl.uniform1f(prismLoc, 0.65);
        gl.uniform1f(dprLoc, currentDpr);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }

    };

    animId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouseMove);
      cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="fixed inset-0 w-full h-full pointer-events-none -z-20 transition-opacity duration-700"
        style={{ opacity: 0.92 }}
        aria-hidden="true"
      />
      {/* Top Ambient Spotlight for Hero Depth */}
      <div
        className="fixed top-0 left-1/2 -translate-x-1/2 -z-10 w-[900px] h-[480px] pointer-events-none opacity-40 blur-[130px] rounded-full bg-gradient-to-b from-indigo-500/30 via-indigo-600/15 to-transparent"
        aria-hidden="true"
      />
      {/* Grain texture */}
      <div className="grain fixed inset-0 pointer-events-none -z-10 opacity-30" aria-hidden="true" />
    </>
  );
}



/Users/dhairyadarji/.agents/skills/clerk-nextjs-patterns/SKILL.md