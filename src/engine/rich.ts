import * as THREE from "three";

/*
 * Warm light against cool shade. Each map's own colours go further the way they already lean: shade that has the sky in it toward that sky, sunlight and lamplight deeper into their own hue.
 * How bright anything is never changes, only its colour, and light that's already strongly coloured is left mostly alone, so nobody gets harder or easier to pick out. Never on a person.
 */
/** the colour of the map's open sky, at a brightness of 1, and what sunlight is multiplied by */
export const air = { uSkyHue: { value: new THREE.Vector3(1, 1, 1) }, uSunRich: { value: new THREE.Vector3(1, 1, 1) } };
const lum = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
export const setSkyHue = (sky: readonly number[]) => { const l = lum(sky); air.uSkyHue.value.set(sky[0]! / l, sky[1]! / l, sky[2]! / l); };
/** The sun is one colour all over a map, so its share is worked out here and not at every dot. */
export const setSunRich = (sun: readonly number[], rich: number) => {
  const most = Math.max(...sun, 1e-4), h = sun.map((c) => Math.max(c / most, 1e-3)), deep = h.map((c) => c ** (1 + 0.7 * rich * Math.min(...h))), keep = lum(h) / lum(deep);
  air.uSunRich.value.set((deep[0]! / h[0]!) * keep, (deep[1]! / h[1]!) * keep, (deep[2]! / h[2]!) * keep);
};

/** For `lit`. It runs at every dot of the picture, so it's only sums, with no powers. */
export const RICH = {
  head: "uniform float uRich; uniform vec3 uSkyHue; uniform vec3 uSunRich;",
  sun: "\n#ifdef SPM_RICH\n directLight.color *= uSunRich;\n#endif\n",
  shade: /* glsl */ `
#ifdef SPM_RICH
        {
          float l = dot( irradiance, vec3( 0.2126, 0.7152, 0.0722 ) ), open = smoothstep( 0.1, 0.6, l / uOpenSky ) * smoothstep( 0.95, 1.5, irradiance.b / max( irradiance.r, 1e-4 ) ) * uRich;
          vec3 c = mix( irradiance, l * uSkyHue, 0.4 * open ); float most = max( max( c.r, max( c.g, c.b ) ), 1e-4 ), pale = min( c.r, min( c.g, c.b ) ) / most;
          vec3 deep = c * mix( vec3( 1.0 ), c / most, clamp( ( 0.5 * uRich + 0.4 * open ) * pale, 0.0, 1.0 ) ); irradiance = deep * l / max( dot( deep, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 );
        }
#endif
`,
};
