import type { Vec } from "@/lib/globe";

/** What a painter needs for one frame. Lengths are in device pixels. */
export type Frame = {
  turn: number[]; // nine numbers from rotation()
  cx: number;
  cy: number;
  r: number;
  /** extra brightness of each market's land */
  pick: Vec;
  /** landings that still ripple: place and progress from 0 to 1 */
  waves: { at: Vec; t: number }[];
};
export type DotPainter = (frame: Frame) => void;

const MAX_WAVES = 3;
/** Radius of the faintest dot. */
const dotRadius = (r: number) => Math.max(0.0038 * r, 1.25);

const VERTEX = `
attribute vec3 place;
attribute vec3 light;
uniform mat3 turn;
uniform vec4 globe; // cx, cy, r, dot radius
uniform vec2 size;
uniform vec3 pick;
uniform vec4 waves[${MAX_WAVES}]; // place, progress
varying float k;
varying float radius;
void main() {
  vec3 p = turn * place;
  k = 0.0; // the far side shows through as the faintest dots
  if (p.z > 0.0) {
    k = 0.13 + 0.4 * p.z + dot(light, pick);
    for (int i = 0; i < ${MAX_WAVES}; i++) {
      float away = acos(clamp(dot(place, waves[i].xyz), -1.0, 1.0));
      k += 0.75 * max(0.0, 1.0 - abs(away - 0.05 - 0.5 * waves[i].w) / 0.09) * (1.0 - waves[i].w);
    }
  }
  k = min(k, 1.0);
  radius = globe.w * (0.75 + 0.6 * k);
  gl_PointSize = 2.0 * radius + 2.0;
  gl_Position = vec4((globe.x + p.x * globe.z) / size.x * 2.0 - 1.0, 1.0 - (globe.y - p.y * globe.z) / size.y * 2.0, 0.0, 1.0);
}`;
const FRAGMENT = `
precision mediump float;
varying float k;
varying float radius;
void main() {
  float edge = clamp(radius + 0.5 - length(gl_PointCoord - 0.5) * (2.0 * radius + 2.0), 0.0, 1.0);
  float a = (0.1 + 0.9 * k) * edge;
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
    at = Object.fromEntries(["turn", "globe", "size", "pick", "waves"].map((name) => [name, gl.getUniformLocation(program, name)]));
    return true;
  };
  if (!setup()) return null;

  const paint: DotPainter = (frame) => {
    last = frame;
    if (gl.isContextLost()) return;
    const { turn: m, cx, cy, r, pick, waves } = frame;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    // WebGL reads matrices by columns
    gl.uniformMatrix3fv(at.turn, false, [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]);
    gl.uniform4f(at.globe, cx, cy, r, dotRadius(r));
    gl.uniform2f(at.size, canvas.width, canvas.height);
    gl.uniform3f(at.pick, ...pick);
    const idle = { at: [0, 1, 0] as Vec, t: 1 };
    gl.uniform4fv(at.waves, Array.from({ length: MAX_WAVES }, (_, i) => waves[i] ?? idle).flatMap((w) => [...w.at, w.t]));
    gl.drawArrays(gl.POINTS, 0, dots.length / 3);
  };
  // the system may take the graphics card away for a while, e.g. when a laptop sleeps
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", () => {
    if (setup() && last) paint(last);
  });
  return paint;
}

/** The same dots without WebGL. Too slow for motion, so the scene stands still with it. */
export function plainDots(canvas: HTMLCanvasElement, dots: Float32Array, light: Float32Array): DotPainter {
  const g = canvas.getContext("2d");
  if (!g) return () => {};
  return ({ turn: m, cx, cy, r, pick }) => {
    g.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < dots.length; i += 3) {
      const [x, y, z] = [dots[i], dots[i + 1], dots[i + 2]];
      const depth = m[6] * x + m[7] * y + m[8] * z;
      const k = depth > 0 ? Math.min(1, 0.13 + 0.4 * depth + light[i] * pick[0] + light[i + 1] * pick[1] + light[i + 2] * pick[2]) : 0;
      g.fillStyle = `rgb(${190 + 65 * k} ${201 + 54 * k} 255 / ${0.1 + 0.9 * k})`;
      g.beginPath();
      g.arc(cx + (m[0] * x + m[2] * z) * r, cy - (m[3] * x + m[4] * y + m[5] * z) * r, dotRadius(r) * (0.75 + 0.6 * k), 0, 7);
      g.fill();
    }
  };
}
