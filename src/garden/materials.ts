import * as THREE from "three";
import { shared } from "./light";
import { getNoiseTexture, getPlanTexture, PLAN_SPAN } from "./textures";

/* ---------------------------------------------- foliage, furniture, stone */

const LIVING_VERTEX_HEAD = /* glsl */ `
attribute vec4 aSurface;
attribute vec4 aGrow;
uniform float uTime;
uniform float uWind;
uniform float uGrow;
varying vec4 vSurface;
`;

const LIVING_BEGIN = /* glsl */ `
vec3 transformed = position;
vSurface = aSurface;
#ifdef USE_INSTANCING
  mat4 placed = modelMatrix * instanceMatrix;
#else
  mat4 placed = modelMatrix;
#endif
vec3 rootAt = placed[3].xyz;
#ifdef GROWING
  // Each leaf and fruit unfurls from its own twig while the trunk climbs.
  float o = clamp((uGrow - aGrow.w) / 0.2, 0.0, 1.0);
  float q = o - 1.0;
  float open = aGrow.w > 0.0 ? 1.0 + 2.4 * q * q * q + 1.4 * q * q : 1.0; // settles with a small spring
  transformed = mix(aGrow.xyz, transformed, max(open, 0.0));
  float climb = 1.0 - pow(1.0 - clamp(uGrow / 0.72, 0.0, 1.0), 2.4);
  transformed *= vec3(mix(0.02, 1.0, climb), mix(0.0, 1.0, climb), mix(0.02, 1.0, climb));
#endif
#ifndef DEPTH_ONLY
  // Leaves right in front of the lens fold away instead of blocking the view.
  if (aGrow.w > 0.0) {
    float near = distance((placed * vec4(transformed, 1.0)).xyz, cameraPosition);
    transformed = mix(aGrow.xyz, transformed, smoothstep(1.3, 3.4, near));
  }
#endif
{
  float gust = 0.6 + 0.4 * sin(uTime * 0.31 + rootAt.x * 0.07 - rootAt.z * 0.05);
  float phase = uTime * 1.15 + rootAt.x * 0.4 + rootAt.z * 0.3;
  transformed.x += sin(phase) * aSurface.x * 0.07 * gust * uWind;
  transformed.z += cos(phase * 0.83) * aSurface.x * 0.05 * gust * uWind;
  float f = uTime * 4.2 + dot(position, vec3(3.1, 2.3, 4.7));
  transformed.y += sin(f) * aSurface.y * 0.028 * gust * uWind;
}
`;

type LivingOptions = { growing?: { value: number }; side?: THREE.Side };

/** The material of everything sculpted: matte bark and stone to glowing leaves and glossy fruit. */
export function createLivingMaterial({ growing, side = THREE.FrontSide }: LivingOptions = {}) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side });
  if (growing) material.defines = { ...material.defines, GROWING: "" };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, { uGrow: growing ?? { value: 1 } });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${LIVING_VERTEX_HEAD}`)
      .replace("#include <begin_vertex>", LIVING_BEGIN);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec4 vSurface;")
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(0.96, 0.34, vSurface.w);")
      // Leaves are lit by their canopy normal on both faces, so don't flip it.
      .replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;\n")
      .replace(
        "#include <lights_fragment_end>",
        /* glsl */ `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        {
          vec3 toSun = directionalLights[0].direction;
          float through = max(0.0, dot(-geometryViewDir, toSun));
          float behind = 0.22 + 0.78 * max(0.0, dot(-geometryNormal, toSun) * 0.5 + 0.5);
          vec3 glow = diffuseColor.rgb * diffuseColor.rgb * vec3(1.5, 1.45, 0.55) + diffuseColor.rgb * 0.18;
          reflectedLight.directDiffuse += glow * directionalLights[0].color * vSurface.z * behind * (0.1 + 0.55 * through * through);
        }
        #endif`,
      );
  };
  material.customProgramCacheKey = () => `living-${growing ? "growing" : "still"}`;
  return material;
}

export function createGrowingDepthMaterial(growing: { value: number }) {
  const material = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  material.defines = { ...material.defines, GROWING: "", DEPTH_ONLY: "" };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, { uGrow: growing });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${LIVING_VERTEX_HEAD}`)
      .replace("#include <begin_vertex>", LIVING_BEGIN);
  };
  return material;
}

/* ----------------------------------------------------------------- ground */

export const GROUND_GLSL = /* glsl */ `
uniform sampler2D uPlan;
uniform sampler2D uNoise;
vec4 planAt(vec2 xz) { return texture2D(uPlan, xz / ${PLAN_SPAN.toFixed(1)} + 0.5); }
vec3 lawnColor(vec2 xz, float shade) {
  vec3 broad = texture2D(uNoise, xz * 0.017).rgb;
  vec3 fine = texture2D(uNoise, xz * 0.075).rgb;
  vec3 c = mix(vec3(0.115, 0.205, 0.040), vec3(0.235, 0.330, 0.068), smoothstep(0.25, 0.75, broad.r));
  c = mix(c, vec3(0.430, 0.440, 0.110), smoothstep(0.52, 0.9, broad.g * 0.6 + fine.g * 0.5) * 0.6);
  c *= 0.86 + 0.28 * fine.b;
  return c * mix(1.0, 0.66, shade);
}
`;

const groundUniforms = () => ({ uPlan: { value: getPlanTexture() }, uNoise: { value: getNoiseTexture() } });

export function createGroundMaterial() {
  const material = new THREE.MeshLambertMaterial();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, groundUniforms());
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vGround;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.0)).xz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec2 vGround;\n${GROUND_GLSL}`)
      .replace(
        "#include <color_fragment>",
        /* glsl */ `
        vec2 xz = vGround;
        vec4 plan = planAt(xz);
        vec3 grit = texture2D(uNoise, xz * 0.62).rgb;
        vec3 patchy = texture2D(uNoise, xz * 0.11).rgb;
        vec3 broad = texture2D(uNoise, xz * 0.013).rgb;
        float path = plan.r * 8.0 - 2.0 + (patchy.r - 0.5) * 0.55 + (grit.g - 0.5) * 0.22;
        float pond = plan.g * 8.0 - 2.0 + (patchy.g - 0.5) * 0.3;
        float lush = clamp(plan.b + (patchy.b - 0.5) * 0.5 * step(0.01, plan.b) * step(plan.b, 0.99), 0.0, 1.0);

        vec3 sand = mix(vec3(0.560, 0.395, 0.215), vec3(0.745, 0.570, 0.345), broad.b * 0.6 + patchy.g * 0.5);
        sand *= 0.9 + 0.2 * grit.r;
        // Sparse desert scrub fades the lawn into the dunes
        sand = mix(sand, vec3(0.330, 0.325, 0.130), smoothstep(0.55, 0.8, patchy.r * 0.6 + broad.g * 0.5) * 0.45);
        vec3 lawn = lawnColor(xz, plan.a) * (0.78 + 0.3 * grit.b);
        vec3 c = mix(sand, lawn, lush);

        vec3 soil = vec3(0.235, 0.150, 0.080) * (0.8 + 0.4 * grit.r);
        c = mix(c, soil, smoothstep(0.86, 0.985, plan.a + (grit.g - 0.5) * 0.12) * 0.75);

        vec3 track = mix(vec3(0.640, 0.485, 0.300), vec3(0.800, 0.640, 0.425), patchy.b) * (0.86 + 0.28 * grit.r);
        float onPath = 1.0 - smoothstep(-0.12, 0.1, path);
        float verge = (1.0 - smoothstep(0.0, 0.5, path)) * (1.0 - onPath);
        c = mix(c, c * 0.62 + soil * 0.2, verge * 0.75);
        c = mix(c, track, onPath);

        vec3 bed = mix(vec3(0.470, 0.360, 0.220), vec3(0.120, 0.170, 0.100), smoothstep(0.1, -1.2, pond));
        c = mix(c, bed, 1.0 - smoothstep(0.05, 0.4, pond));
        diffuseColor.rgb = c;`,
      );
  };
  return material;
}

/* ------------------------------------------------------------------ grass */

export function createGrassMaterial() {
  const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, groundUniforms());
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
        attribute vec4 iPlace;   // x y z turn
        attribute vec2 iShape;   // height, tint
        uniform float uTime;
        uniform float uWind;
        varying vec3 vBlade;
        varying float vTip;
        ${GROUND_GLSL}`,
      )
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = normalize(vec3(sin(iPlace.w) * 0.25, 1.0, cos(iPlace.w) * 0.25));")
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `
        float c = cos(iPlace.w), s = sin(iPlace.w);
        vec4 plan = planAt(iPlace.xz);
        float tall = iShape.x * mix(1.0, 0.55, plan.a) * smoothstep(0.0, 0.5, plan.b);
        vec3 transformed = vec3(position.x * c - position.z * s, position.y * tall, position.x * s + position.z * c);
        float bend = position.y * position.y;
        float wave = texture2D(uNoise, iPlace.xz * 0.022 + uTime * vec2(0.018, 0.011)).r - 0.42;
        transformed.x += bend * tall * (wave * 1.3 + 0.1 * sin(uTime * 2.4 + iPlace.x * 1.7 + iPlace.z)) * uWind;
        transformed.z += bend * tall * wave * 0.8 * uWind;
        transformed += iPlace.xyz;
        vTip = position.y;
        vBlade = lawnColor(iPlace.xz, plan.a) * iShape.y;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vBlade;\nvarying float vTip;")
      .replace("#include <color_fragment>", "diffuseColor.rgb = vBlade * mix(0.62, 1.5, vTip) + vec3(0.07, 0.065, 0.0) * vTip * vTip;")
      .replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;\n");
  };
  return material;
}

/* ------------------------------------------------------------------ water */

export function createWaterMaterial(options: { deep: string; shallow: string; pond?: boolean; flow?: [number, number] }) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: true,
    fog: false,
    uniforms: {
      ...shared,
      uPlan: { value: getPlanTexture() },
      uNoise: { value: getNoiseTexture() },
      uDeep: { value: new THREE.Color(options.deep) },
      uShallow: { value: new THREE.Color(options.shallow) },
      uFlow: { value: new THREE.Vector2(...(options.flow ?? [0.02, 0.013])) },
    },
    defines: options.pond ? { POND: "" } : {},
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld;
      uniform float uTime;
      uniform vec3 uSun, uDeep, uShallow;
      uniform vec2 uFlow;
      uniform sampler2D uPlan, uNoise;
      void main() {
        vec2 p = vWorld.xz;
        vec2 a = texture2D(uNoise, p * 0.16 + uTime * uFlow).rg;
        vec2 b = texture2D(uNoise, p * 0.33 - uTime * uFlow.yx * 1.3).ba;
        vec3 n = normalize(vec3((a.x + b.x - 1.0) * 0.32, 1.0, (a.y + b.y - 1.0) * 0.32));
        vec3 v = normalize(cameraPosition - vWorld);
        float fresnel = 0.05 + 0.95 * pow(1.0 - max(0.0, dot(n, v)), 3.5);
        vec3 r = reflect(-v, n);
        vec3 sky = mix(vec3(0.86, 0.72, 0.46), vec3(0.42, 0.56, 0.52), smoothstep(0.02, 0.75, r.y));
        // Suggest the grove leaning over the water
        float grove = smoothstep(0.42, 0.2, r.y + (a.x - 0.5) * 0.35);
        sky = mix(sky, vec3(0.13, 0.19, 0.07), grove * 0.62);
        float depth = 1.0;
        float foam = 0.0;
        #ifdef POND
          float shore = texture2D(uPlan, p / ${PLAN_SPAN.toFixed(1)} + 0.5).g * 8.0 - 2.0;
          depth = smoothstep(0.15, -1.5, shore);
          float lap = shore + (a.x - 0.5) * 0.5 + sin(uTime * 0.7 + a.y * 6.0) * 0.05;
          foam = smoothstep(-0.32, -0.12, lap) * 0.35;
        #endif
        vec3 c = mix(uShallow, uDeep, depth);
        c = mix(c, sky, fresnel * 0.85);
        float glint = pow(max(0.0, dot(r, uSun)), 220.0) * 2.6 + pow(max(0.0, dot(r, uSun)), 24.0) * 0.16;
        c += vec3(1.0, 0.86, 0.6) * glint + foam * vec3(0.8, 0.76, 0.62);
        gl_FragColor = vec4(c, mix(0.62, 0.95, max(depth, fresnel)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** Falling sheets and jets of the fountain. */
export function createCascadeMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { ...shared, uNoise: { value: getNoiseTexture() } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;
      uniform sampler2D uNoise;
      void main() {
        float s = texture2D(uNoise, vec2(vUv.x * 5.0, vUv.y * 0.22 + uTime * 0.55)).r;
        float t = texture2D(uNoise, vec2(vUv.x * 9.0 + 0.3, vUv.y * 0.35 + uTime * 0.8)).g;
        float a = smoothstep(0.42, 0.75, s * 0.6 + t * 0.5);
        gl_FragColor = vec4(mix(vec3(0.74, 0.82, 0.78), vec3(1.0, 0.97, 0.88), a), 0.1 + a * 0.62);
        #include <colorspace_fragment>
      }`,
  });
}

/* -------------------------------------------------------------------- sky */

/** Hazy golden hour over layered ridges, in the spirit of Uhud seen from the palm groves. */
export function createSkyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    toneMapped: false,
    uniforms: { ...shared, uNoise: { value: getNoiseTexture() } },
    vertexShader: "varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }",
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      uniform vec3 uSun;
      uniform float uTime;
      uniform sampler2D uNoise;
      float ridge(float a, float f, float seed) {
        // Sampling around a circle keeps the range seamless
        vec2 c = vec2(cos(a), sin(a)) * f + seed;
        return texture2D(uNoise, c, 0.0).r * 0.62 + texture2D(uNoise, c * 3.1, 0.0).g * 0.27 + texture2D(uNoise, c * 9.0, 0.0).b * 0.11;
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 haze = vec3(0.945, 0.842, 0.640);
        vec3 c = mix(haze, vec3(0.935, 0.868, 0.715), smoothstep(0.0, 0.10, h));
        c = mix(c, vec3(0.735, 0.800, 0.735), smoothstep(0.07, 0.26, h));
        c = mix(c, vec3(0.470, 0.640, 0.650), smoothstep(0.20, 0.62, h));
        c = mix(c, vec3(0.330, 0.510, 0.555), smoothstep(0.55, 1.0, h));
        float s = max(0.0, dot(d, uSun));
        c = mix(c, vec3(1.0, 0.865, 0.590), min(1.0, pow(s, 5.0) * 0.42 + pow(s, 40.0) * 0.4));
        c += vec3(1.0, 0.85, 0.55) * pow(s, 900.0);

        if (h > 0.01) {
          // Long summer cumulus: lit on the sunward edge, warm grey beneath
          vec2 uv = vec2(atan(d.x, -d.z) * 0.42, pow(h, 0.72) * 1.55) + uTime * vec2(0.0005, 0.0);
          float big = texture2D(uNoise, uv * vec2(0.55, 0.9)).r;
          float puff = texture2D(uNoise, uv * vec2(1.7, 2.6) + 0.31).g;
          float wisp = texture2D(uNoise, uv * vec2(5.0, 7.0)).b;
          float body = big * 0.62 + puff * 0.28 + wisp * 0.10;
          float cover = smoothstep(0.50, 0.63, body) * smoothstep(0.035, 0.12, h) * (1.0 - smoothstep(0.55, 0.9, h));
          vec2 up = uv + vec2(-0.012, 0.034);
          float above = texture2D(uNoise, up * vec2(0.55, 0.9)).r * 0.62 + texture2D(uNoise, up * vec2(1.7, 2.6) + 0.31).g * 0.28 + wisp * 0.10;
          float lit = clamp(0.5 + (body - above) * 5.5, 0.0, 1.0);
          vec3 cloud = mix(vec3(0.835, 0.775, 0.680), vec3(1.0, 0.968, 0.880), lit);
          c = mix(c, cloud, cover * 0.88);
        }

        float a = atan(d.z, d.x);
        float far  = 0.040 + 0.120 * ridge(a, 0.34, 0.13);
        float mid  = 0.020 + 0.095 * ridge(a, 0.52, 0.57);
        float near = 0.004 + 0.062 * ridge(a, 0.80, 0.31);
        c = mix(c, mix(vec3(0.745, 0.695, 0.590), haze, smoothstep(far, 0.0, h) * 0.65), smoothstep(0.0012, -0.0012, h - far));
        c = mix(c, mix(vec3(0.650, 0.590, 0.470), haze, smoothstep(mid, 0.0, h) * 0.65), smoothstep(0.0012, -0.0012, h - mid));
        c = mix(c, mix(vec3(0.585, 0.560, 0.400), haze, smoothstep(near, 0.0, h) * 0.7), smoothstep(0.0012, -0.0012, h - near));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
}
