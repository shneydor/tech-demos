import * as THREE from "three";

/** Compass angle of the sun, measured from +z towards +x. */
const SUN_AZIMUTH = -0.95;
const SUN_ELEVATION = 0.5;
/** Horizontal angle the painting covers. The rest of the circle mirrors its edges. */
const COVER = (220 * Math.PI) / 180;
/** The painted sun sits at u = 0.6. */
const CENTER = SUN_AZIMUTH + (0.6 - 0.5) * COVER;

export const SUN_DIRECTION = new THREE.Vector3(
  Math.sin(SUN_AZIMUTH) * Math.cos(SUN_ELEVATION),
  Math.sin(SUN_ELEVATION),
  Math.cos(SUN_AZIMUTH) * Math.cos(SUN_ELEVATION),
);

export function createSky(texture: THREE.Texture): THREE.Mesh {
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    uniforms: { map: { value: texture }, center: { value: CENTER }, cover: { value: COVER } },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform float center;
      uniform float cover;
      varying vec3 vDir;
      const float PI = 3.14159265;
      vec3 paint(float u, float v) { return texture2D(map, vec2(clamp(u, 0.002, 0.998), v)).rgb; }
      void main() {
        vec3 d = normalize(vDir);
        float a = mod(atan(d.x, d.z) - center + PI, 2.0 * PI) - PI;
        float u = 0.5 - a / cover;
        float v = clamp((asin(d.y) + 0.05) / 1.45, 0.004, 0.996);
        float right = u > 1.0 ? 2.0 - u : u;
        float left = u < 0.0 ? -u : u;
        vec3 color = paint(u < 0.0 ? left : right, v);
        // Behind the camera the two mirrored edges meet, so fade between them.
        float back = smoothstep(PI - 0.6, PI, abs(a));
        float turn = 2.0 * PI / cover;
        float other = u < 0.0 ? 2.0 - (u + turn) : -(u - turn);
        color = mix(color, paint(other, v), back * 0.5);
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 24), material);
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  return sky;
}
