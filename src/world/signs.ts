/** Where each painted sign sits in the `signs` texture: x, y, width, height in pixels from the top left, then its real width in metres. */
export const SIGN_SHEET = 2048;
export const SIGNS = {
  orbit: [0, 0, 1024, 512, 5.6],
  moth: [1024, 0, 1024, 512, 5.2],
  sardine: [0, 512, 1024, 512, 6.4],
  soap: [1024, 512, 1024, 512, 6.4],
  wash: [0, 1024, 1024, 192, 4.2],
  bread: [1024, 1024, 1024, 192, 4.2],
  cafe: [0, 1216, 1024, 192, 4.2],
  keys: [1024, 1216, 1024, 192, 4.2],
  tejados: [0, 1408, 256, 384, 0.6],
  slipper: [256, 1408, 256, 384, 0.42],
  nobody: [512, 1408, 256, 384, 0.6],
  pigeons: [768, 1408, 256, 384, 0.44],
  dancing: [1024, 1408, 256, 384, 0.44],
  street: [1280, 1408, 512, 144, 0.95],
} as const satisfies Record<string, readonly [number, number, number, number, number]>;
export type SignId = keyof typeof SIGNS;
