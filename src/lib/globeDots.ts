import type { Vec } from "@/lib/globe";

/** What a painter needs for one frame. Lengths are in device pixels. */
export type Frame = {
  turn: number[]; // nine numbers from rotation()
  cx: number;
  cy: number;
  r: number;
  /** radius of a dot */
  dot: number;
  /** how many dots to draw, from the first one */
  count: number;
  /** how far each market's land is lit, 0 to 1 */
  lit: Vec;
  /** landings that still ripple: place and progress from 0 to 1 */
  waves: { at: Vec; t: number }[];
};
export type DotPainter = (frame: Frame) => void;

const MAX_WAVES = 3;

const VERTEX = `
attribute vec3 place;
attribute vec3 light;
uniform mat3 turn;
uniform vec4 globe; // cx, cy, r, dot radius
uniform vec2 size;
uniform vec3 lit;
uniform vec4 waves[${MAX_WAVES}]; // place, progress
varying vec3 seen;
varying float k;
varying float radius;
void main() {
  seen = turn * place;
  k = dot(light, lit);
  for (int i = 0; i < ${MAX_WAVES}; i++) {
    float away = acos(clamp(dot(place, waves[i].xyz), -1.0, 1.0));
    k += max(0.0, 1.0 - abs(away - 0.05 - 0.5 * waves[i].w) / 0.05) * (1.0 - waves[i].w);
  }
  k = min(k, 1.0);
  radius = globe.w * (1.0 + 0.35 * k);
  gl_PointSize = 2.0 * radius + 2.0;
  vec2 at = globe.xy + vec2(seen.x, -seen.y) * globe.z;
  gl_Position = vec4(at.x / size.x * 2.0 - 1.0, 1.0 - at.y / size.y * 2.0, seen.z > 0.0 ? 0.0 : 2.0, 1.0); // 2.0: the far side is not drawn
}`;
// A dot lies on the ground, so towards the rim of the globe it is seen from the side: an ellipse, then a hair.
const FRAGMENT = `
precision highp float;
varying vec3 seen;
varying float k;
varying float radius;
void main() {
  float tilt = max(seen.z, 0.02); // 1.0: seen from above
  float rim = length(seen.xy);
  vec2 outward = rim > 0.001 ? seen.xy / rim : vec2(1.0, 0.0);
  vec2 d = (gl_PointCoord - 0.5) * (2.0 * radius + 2.0) * vec2(1.0, -1.0);
  vec2 q = vec2(dot(d, outward) / tilt, dot(d, vec2(-outward.y, outward.x)));
  float l = length(q);
  float slope = l > 0.001 ? length(vec2(q.x / tilt, q.y)) / l : 1.0 / tilt;
  float thick = 2.0 * radius * tilt; // in pixels: a hair thinner than a pixel covers only a part of it
  float cover = clamp((radius - l) / slope + 0.5, 0.0, 1.0) * min(1.0, 2.0 * thick / (thick + 1.0));
  float a = mix(0.85, 1.0, k) * cover * smoothstep(0.0, 0.22, seen.z);
  gl_FragColor = vec4(mix(vec3(0.745, 0.788, 1.0), vec3(1.0), k) * a, a);
}`;

/** Thousands of dots in one GPU call. Null where the browser gives no WebGL. */
export function webglDots(canvas: HTMLCanvasElement, dots: Float32Array, light: Float32Array): DotPainter | null {
  const gl = canvas.getContext("webgl", { antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  let at: Record<string, WebGLUniformLocation | null> = {};
  let last: Frame | null = null;

  const setup = () => {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    for (const [name, data] of [["place", dots], ["light", light]] as const) {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const slot = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot, 3, gl.FLOAT, false, 0, 0);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    at = Object.fromEntries(["turn", "globe", "size", "lit", "waves"].map((name) => [name, gl.getUniformLocation(program, name)]));
    return true;
  };
  if (!setup()) return null;

  const paint: DotPainter = (frame) => {
    last = frame;
    if (gl.isContextLost()) return;
    const { turn: m, cx, cy, r, dot, count, lit, waves } = frame;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    // WebGL reads matrices by columns
    gl.uniformMatrix3fv(at.turn, false, [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]);
    gl.uniform4f(at.globe, cx, cy, r, dot);
    gl.uniform2f(at.size, canvas.width, canvas.height);
    gl.uniform3f(at.lit, ...lit);
    const idle = { at: [0, 1, 0] as Vec, t: 1 };
    gl.uniform4fv(at.waves, Array.from({ length: MAX_WAVES }, (_, i) => waves[i] ?? idle).flatMap((w) => [...w.at, w.t]));
    gl.drawArrays(gl.POINTS, 0, count);
  };
  // the system may take the graphics card away for a while, e.g. when a laptop sleeps
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", () => {
    if (setup() && last) paint(last);
  });
  return paint;
}

/** The same dots without WebGL, as small squares. Too slow for motion, so the scene stands still with it. */
export function plainDots(canvas: HTMLCanvasElement, dots: Float32Array, light: Float32Array): DotPainter {
  const g = canvas.getContext("2d");
  if (!g) return () => {};
  return ({ turn: m, cx, cy, r, dot, count, lit }) => {
    g.clearRect(0, 0, canvas.width, canvas.height);
    for (const on of [false, true]) {
      g.fillStyle = on ? "#fff" : "rgb(190 201 255 / 0.85)";
      const side = dot * (on ? 2.4 : 1.8);
      for (let i = 0; i < count * 3; i += 3) {
        if (light[i] * lit[0] + light[i + 1] * lit[1] + light[i + 2] * lit[2] > 0.5 !== on) continue;
        const [x, y, z] = [dots[i], dots[i + 1], dots[i + 2]];
        if (m[6] * x + m[7] * y + m[8] * z < 0.12) continue;
        g.fillRect(cx + (m[0] * x + m[2] * z) * r - side / 2, cy - (m[3] * x + m[4] * y + m[5] * z) * r - side / 2, side, side);
      }
    }
  };
}
