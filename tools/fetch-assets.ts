/** Downloads CC0 surfaces, props and skies from Poly Haven and packs them for the web. Idempotent: finished files are skipped. */
import { existsSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { $ } from "bun";
import sharp from "sharp";
import { marble } from "./marble";
import { RAISED } from "../src/world/surfaces";
import { withHeight } from "./height";
import { duskSky } from "./dusk-sky";
import { signs } from "./signs";
import { books } from "./books";
import { drinks } from "./drinks";
import { party } from "./party";
import { letters } from "./party/letters";
import { murals, wear } from "./wear";
import { leaves } from "./leaves";

const RAW = "assets-src/polyhaven";
const HEADERS = { "User-Agent": "game-asset-fetch/1.0" };

/** surface name -> Poly Haven texture id */
export const SURFACES: Record<string, string> = {
  plaster: "patterned_clay_plaster", plasterB: "clay_plaster", ochre: "yellow_plaster", blue: "blue_plaster_wall",
  sandstone: "white_sandstone_bricks_03", blocks: "large_sandstone_blocks_01", cobble: "cobblestone_floor_08",
  gravel: "sandy_gravel_02", wood: "weathered_planks", woodLight: "wood_planks", shutter: "painted_metal_shutter",
  corrugated: "corrugated_iron_02", roof: "clay_roof_tiles_02", floorTile: "interior_tiles", concrete: "concrete_wall_007",
  slab: "hangar_concrete_floor", whiteTile: "long_white_tiles", panel: "blue_metal_plate", tread: "metal_plate",
  rubber: "rubber_tiles", granite: "granite_tile", profile: "box_profile_metal_sheet", cloth: "denim_fabric",
  // quarry
  marbleRaw: "marble_rock_02", rubble: "gravel_floor_02",
  // Blue Hour
  oldBrick: "red_bricks_04", tanBrick: "factory_brick", tarRoof: "tarred_gravel", asphalt: "asphalt_02", parquet: "herringbone_parquet",
  terracotta: "terracotta_floor_tiles", rosePlaster: "red_plaster_weathered", flakedPlaster: "damaged_plaster", zinc: "worn_corrugated_iron",
  // freighter
  shipPaint: "green_metal_rust", plating: "metal_plate_02", stained: "rusty_metal_02",
  // Empty Quarter
  sand: "aerial_beach_01", grit: "gravelly_sand", cracked: "mud_cracked_dry_riverbed_002", cliff: "cliff_side", mud: "sandstone_cracks",
  // the outdoors
  snow: "snow_02", grass: "leafy_grass", meadow: "grass_ground", leafLitter: "forest_leaves_03", needles: "forest_leaves_04", mossRock: "mossy_rock", greyRock: "rock_face_03", thatch: "thatch_roof_angled",
  slate: "grey_roof_tiles_02", rust: "rusty_metal_04", siding: "weathered_plank_siding", rubbleWall: "castle_wall_slates", castle: "rough_block_wall", carpet: "dirty_carpet", tarmac: "asphalt_01", jungle: "mud_forest", soil: "forest_ground_06", bark: "bark_brown_02",
};
/** Stored in grey, so one scan of worn paint can take any colour. */
const GREY = new Set(["shipPaint", "greyRock", "thatch", "siding", "carpet", "tarmac", "bark"]);

/** prop id -> [triangle budget ratio, texture size] */
const MODELS: Record<string, [number, number]> = {
  bolt_action_rifle_7_62: [1, 2048], service_pistol: [1, 1024], Lantern_01: [0.4, 512], wicker_basket_01: [0.25, 512],
  Barrel_01: [0.6, 512], wooden_crate_01: [0.6, 512], wooden_crate_02: [0.6, 512], potted_plant_02: [0.5, 1024], covered_car: [0.35, 1024],
  exterior_aircon_unit: [0.5, 512], concrete_road_barrier: [0.4, 1024], metal_office_desk: [0.6, 512], steel_frame_shelves_01: [1, 512],
  CoffeeCart_01: [0.35, 1024], street_rat: [0.4, 512], brass_vase_03: [0.4, 512], jug_01: [0.4, 512], antique_ceramic_vase_01: [0.4, 512],
  lantern_chandelier_01: [0.4, 512], security_camera_01: [0.5, 512], cardboard_box_01: [0.6, 512], utility_box_02: [0.5, 512],
  plastic_monobloc_chair_01: [0.4, 512], wooden_table_02: [0.6, 512], boombox: [0.5, 512], rubber_duck_toy: [0.4, 512],
  barrel_03: [0.6, 512], tool_cart: [0.4, 512], painted_wooden_bench: [0.6, 512], modular_airduct_rectangular_01: [0.6, 512],
  planter_pot_clay: [0.5, 512], classic_laptop: [0.5, 512],
  // quarry
  marble_bust_01: [0.4, 1024], horse_statue_01: [0.6, 1024], portable_generator: [0.35, 512], hanging_industrial_lamp: [0.4, 512],
  hand_truck: [0.4, 512], old_tyre: [0.4, 512], portable_welding_cart: [0.4, 512],
  // Blue Hour
  trashbag: [0.4, 512], metal_trash_can: [0.4, 512], small_lpg_tank: [0.5, 512], plastic_crate_02: [0.4, 512],
  outdoor_table_chair_set_01: [0.5, 512], electric_stove: [0.5, 512], watering_can_metal_01: [0.4, 512], garden_gnome: [0.3, 512],
  concrete_cat_statue: [0.4, 512], painted_wooden_cabinet: [0.5, 512], sofa_02: [0.4, 512], wooden_ladder: [0.6, 512], football: [0.4, 256],
  // freighter
  lifebuoy: [0.4, 512], life_jacket: [0.35, 512], korean_fire_extinguisher_01: [0.4, 512], metal_tool_chest: [0.4, 512],
  WetFloorSign_01: [0.6, 512],
  // Empty Quarter
  old_military_crate: [0.5, 512], metal_jerrycan: [0.5, 512], wild_rooibos_bush: [0.3, 512], quiver_tree_01: [0.2, 1024],
  // the outdoors
  tree_stump_01: [0.08, 512], wooden_picnic_table: [0.5, 512], stone_fire_pit: [0.3, 512], planter_box_01: [0.4, 512], wine_barrel_01: [0.4, 512], gothic_statue: [0.25, 512], ocean_buoy: [0.4, 512],
};
const SKIES = ["kloofendal_38d_partly_cloudy_puresky", "qwantani_moonrise_puresky", "kloofendal_48d_partly_cloudy_puresky", "kloofendal_overcast_puresky", "syferfontein_18d_clear_puresky", "evening_road_01_puresky", "kloppenheim_05_puresky", "overcast_soil_puresky", "kloofendal_misty_morning_puresky"];

async function get(url: string, dest: string) {
  if (existsSync(dest)) return;
  mkdirSync(dirname(dest), { recursive: true });
  const r = await fetch(url, { headers: HEADERS });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  writeFileSync(dest, new Uint8Array(await r.arrayBuffer()));
}
const files = async (id: string) => {
  const p = join(RAW, id, "files.json");
  await get(`https://api.polyhaven.com/files/${id}`, p);
  return JSON.parse(readFileSync(p, "utf8"));
};
const pick = (f: any, keys: string[]) => keys.map((k) => f[k]).find(Boolean);

async function surface(name: string, id: string) {
  const f = await files(id);
  const maps = { diff: pick(f, ["Diffuse", "diffuse", "diff", "col_1", "Color"]), nor: pick(f, ["nor_gl"]), arm: pick(f, ["arm"]) };
  for (const [k, m] of Object.entries(maps)) {
    if (!m) { console.warn(`  ${name}: no ${k}`); continue; }
    const raw = join(RAW, id, `${k}.jpg`);
    await get(m["1k"].jpg.url, raw);
    const out = `public/tex/${name}_${k}.webp`;
    if (!existsSync(out)) await sharp(raw).resize(1024, 1024).modulate({ saturation: k === "diff" && GREY.has(name) ? 0 : 1 }).webp({ quality: k === "nor" ? 86 : 78 }).toFile(out);
  }
  // both pictures are made out of the raw ones each time, or a road would lift twice
  if (RAISED.has(name)) {
    const tall = join(RAW, id, "height.png"); await get(f.Displacement["1k"].png.url, tall);
    const { arm, nor } = await withHeight(name, join(RAW, id, "arm.jpg"), join(RAW, id, "nor.jpg"), tall); await arm.toFile(`public/tex/${name}_arm.webp`); await nor?.toFile(`public/tex/${name}_nor.webp`);
  }
  const { channels } = await sharp(join(RAW, id, "diff.jpg")).stats();
  let lin = channels.slice(0, 3).map((c) => +((c.mean / 255) ** 2.2).toFixed(4));
  if (GREY.has(name)) lin = lin.map(() => +(0.2126 * lin[0]! + 0.7152 * lin[1]! + 0.0722 * lin[2]!).toFixed(4));
  return [name, lin] as const;
}

async function model(id: string, [ratio, size]: [number, number]) {
  const out = `public/models/${id}.glb`;
  if (existsSync(out)) return;
  const f = await files(id);
  const g = f.gltf?.["1k"]?.gltf;
  if (!g) { console.warn(`  no gltf: ${id}`); return; }
  const dir = join(RAW, id, "gltf");
  await get(g.url, join(dir, "m.gltf"));
  for (const [rel, inc] of Object.entries<any>(g.include)) await get(inc.url, join(dir, rel));
  // props never move, so a shape key is only a way to break instancing
  const still = JSON.parse(readFileSync(join(dir, "m.gltf"), "utf8")); for (const m of still.meshes) { delete m.weights; for (const p of m.primitives) delete p.targets; }
  const src = join(dir, "still.gltf"); writeFileSync(src, JSON.stringify(still));
  await $`./node_modules/.bin/gltf-transform optimize ${src} ${out} --compress meshopt --texture-compress webp --texture-size ${size} --simplify ${ratio < 1} --simplify-ratio ${ratio} --simplify-error 0.004 --join false --flatten false --instance false --palette false`.quiet();
}

mkdirSync("public/tex", { recursive: true });
mkdirSync("public/models", { recursive: true });
const albedo = Object.fromEntries(await Promise.all(Object.entries(SURFACES).map(([n, id]) => surface(n, id))));
albedo.marble = await marble();
albedo.signs = await signs(); // Blue Hour
albedo.leaves = await leaves();
albedo.wear = await wear(); // out of the old brick above
albedo.murals = await murals();
albedo.books = await books();
albedo.drinks = await drinks();
albedo.party = await party(); // out of the books and signs above
albedo.partyink = await letters(); // out of the murals above
writeFileSync("src/world/albedo.json", JSON.stringify(albedo, null, 1));
console.log("surfaces done");
for (const [id, o] of Object.entries(MODELS)) {
  try { await model(id, o); } catch (e: any) { console.warn(`  ${id}: ${e.message} ${e.stderr ?? ""}`); rmSync(`public/models/${id}.glb`, { force: true }); }
}
console.log("models done");
for (const s of SKIES) await get((await files(s)).hdri["2k"].hdr.url, `public/tex/${s}.hdr`);
const dusk = join(RAW, "belfast_sunset_puresky", "2k.hdr"); // Blue Hour
await get((await files("belfast_sunset_puresky")).hdri["2k"].hdr.url, dusk); duskSky(dusk, "public/tex/blue_hour.hdr");
await $`du -sh public/tex public/models`;
