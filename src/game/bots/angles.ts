import * as THREE from "three";

import { VIEW } from "../config";
/** The short way round to an angle. */
export const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Metres inside which a sprint going by is heard far likelier than further off, at any level that listens at all. */
export const STOMP = 6;
/** What the default view shows on a wide screen, as half-angles across and up and down, and how much farther round the corner of an eye something moving still gets noticed. */
export const ACROSS = Math.atan((Math.tan(THREE.MathUtils.degToRad(VIEW / 2)) * 16) / 9),
  UPDOWN = THREE.MathUtils.degToRad(VIEW / 2),
  CORNER = THREE.MathUtils.degToRad(20);
/** Radians round where it's looking inside which somebody stands out more the nearer the middle they are, as anybody sees what's under their crosshair sooner. */
export const FOVEA = THREE.MathUtils.degToRad(15);
/** Metres inside which somebody it hadn't seen coming can make one below the sweats panic and run. */
export const UPON = 10;
