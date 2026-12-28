import * as THREE from "three";

/*
 * Turning directions without a matrix. Metal takes about 25 ms to build the first matrix type in a shader and 10 more for each other one, whatever is done with it, and every lit surface has a shader of its own.
 * These are the same sums, column by column.
 */
/** the turn of the eye the picture is seen from, and how far the sky is turned, by columns */
export const view = { uView: { value: [1, 0, 0, 0, 1, 0, 0, 0, 1] } }, sky = { uSkyTurn: { value: [1, 0, 0, 0, 1, 0, 0, 0, 1] } };
const three = new THREE.Matrix3(), four = new THREE.Matrix4();
/** Call it before a picture is drawn. */
export function setView(cam: THREE.Camera) { cam.updateMatrixWorld(); three.setFromMatrix4(cam.matrixWorldInverse).toArray(view.uView.value); }
export function setSkyTurn(by: THREE.Euler) { three.setFromMatrix4(four.makeRotationFromEuler(by)).transpose().toArray(sky.uSkyTurn.value); }

export const TURN_GLSL = /* glsl */ `
uniform vec3 uView[3]; uniform vec3 uSkyTurn[3];
vec3 spmToEye( vec3 d ) { return uView[0] * d.x + uView[1] * d.y + uView[2] * d.z; }
vec3 spmToWorld( vec3 d ) { return vec3( dot( d, uView[0] ), dot( d, uView[1] ), dot( d, uView[2] ) ); }
vec3 spmSkyward( vec3 d ) { return uSkyTurn[0] * d.x + uSkyTurn[1] * d.y + uSkyTurn[2] * d.z; }
/* by an angle whose cosine and sine are cs */
vec2 spmSpin( vec2 cs, vec2 v ) { return vec2( cs.x * v.x - cs.y * v.y, cs.y * v.x + cs.x * v.y ); }
#define transformNormalByInverseViewMatrix( d, m ) normalize( spmToWorld( d ) )
#define transformDirectionByInverseViewMatrix( d, m ) normalize( spmToWorld( d ) )`;

const C = THREE.ShaderChunk, change = (name: "normalmap_pars_fragment" | "normal_fragment_begin" | "normal_fragment_maps", was: string, now: string) => { if (!C[name].includes(was)) throw new Error(`three's ${name} has changed`); C[name] = C[name].replaceAll(was, now); };
change("normalmap_pars_fragment", "mat3 getTangentFrame(", "vec3[3] getTangentFrame("); change("normalmap_pars_fragment", "return mat3( T * scale, B * scale, N );", "return vec3[3]( T * scale, B * scale, N );");
change("normal_fragment_begin", "mat3 tbn = getTangentFrame(", "vec3 tbn[3] = getTangentFrame("); change("normal_fragment_maps", "tbn * mapN", "tbn[0] * mapN.x + tbn[1] * mapN.y + tbn[2] * mapN.z");
