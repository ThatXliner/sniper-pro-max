import type { Impact } from "./surfaces";

export interface PropDef {
  /** GLB node names to keep; everything when omitted */
  nodes?: string[];
  scale?: number;
  /** collider box in model space: half-width, height, half-depth, or null for walk-through dressing */
  box: [number, number, number] | null;
  albedo: [number, number, number];
  impact: Impact;
}

export const PROPS = {
  Barrel_01: { box: [0.27, 0.87, 0.27], albedo: [0.4, 0.04, 0.03], impact: "metal" },
  barrel_03: { box: [0.31, 0.93, 0.31], albedo: [0.2, 0.12, 0.07], impact: "wood" },
  wooden_crate_01: { box: [0.38, 0.33, 0.2], albedo: [0.2, 0.09, 0.04], impact: "wood" },
  wooden_crate_02: { box: [0.26, 0.45, 0.56], albedo: [0.2, 0.1, 0.05], impact: "wood" },
  potted_plant_02: { nodes: ["potted_plant_02_pot", "potted_plant_02_leaves"], box: [0.22, 0.36, 0.22], albedo: [0.15, 0.18, 0.06], impact: "wood" },
  covered_car: { box: [0.85, 1.25, 2.1], albedo: [0.05, 0.06, 0.05], impact: "cloth" },
  exterior_aircon_unit: { nodes: ["exterior_aircon_unit_rusted"], box: null, albedo: [0.4, 0.38, 0.34], impact: "metal" },
  concrete_road_barrier: { box: [0.74, 0.82, 0.24], albedo: [0.4, 0.37, 0.3], impact: "stone" },
  metal_office_desk: { box: [0.98, 0.78, 0.45], albedo: [0.12, 0.12, 0.13], impact: "metal" },
  steel_frame_shelves_01: { scale: 0.1, box: [0.55, 2.1, 0.25], albedo: [0.2, 0.14, 0.09], impact: "wood" },
  CoffeeCart_01: { nodes: ["CoffeeCart_01_cart", "CoffeeCart_01_mugs"], box: [0.66, 1.05, 0.4], albedo: [0.4, 0.4, 0.42], impact: "metal" },
  Lantern_01: { box: null, albedo: [0.1, 0.07, 0.04], impact: "metal" },
  lantern_chandelier_01: { box: null, albedo: [0.1, 0.07, 0.04], impact: "metal" },
  wicker_basket_01: { scale: 1.5, box: null, albedo: [0.12, 0.08, 0.04], impact: "wood" },
  brass_vase_03: { scale: 1.8, box: null, albedo: [0.5, 0.35, 0.12], impact: "metal" },
  jug_01: { scale: 1.4, box: null, albedo: [0.4, 0.3, 0.2], impact: "tile" },
  antique_ceramic_vase_01: { box: null, albedo: [0.3, 0.3, 0.35], impact: "tile" },
  security_camera_01: { box: null, albedo: [0.5, 0.5, 0.5], impact: "metal" },
  cardboard_box_01: { box: [0.19, 0.33, 0.23], albedo: [0.35, 0.22, 0.12], impact: "wood" },
  utility_box_02: { box: [0.45, 1.1, 0.2], albedo: [0.3, 0.33, 0.3], impact: "metal" },
  plastic_monobloc_chair_01: { box: null, albedo: [0.6, 0.6, 0.6], impact: "wood" },
  wooden_table_02: { box: [0.56, 0.8, 0.34], albedo: [0.2, 0.1, 0.05], impact: "wood" },
  boombox: { box: null, albedo: [0.1, 0.1, 0.1], impact: "metal" },
  rubber_duck_toy: { box: null, albedo: [0.8, 0.6, 0.05], impact: "cloth" },
  tool_cart: { box: [0.6, 0.94, 0.36], albedo: [0.3, 0.05, 0.04], impact: "metal" },
  painted_wooden_bench: { box: [0.57, 0.45, 0.22], albedo: [0.3, 0.3, 0.28], impact: "wood" },
  planter_pot_clay: { scale: 1.6, box: null, albedo: [0.4, 0.2, 0.1], impact: "tile" },
  classic_laptop: { box: null, albedo: [0.1, 0.1, 0.1], impact: "metal" },
  street_rat: { scale: 3, box: null, albedo: [0.05, 0.05, 0.05], impact: "cloth" },
  // quarry
  marble_bust_01: { box: null, albedo: [0.6, 0.58, 0.52], impact: "stone" },
  horse_statue_01: { box: [0.05, 0.2, 0.04], albedo: [0.65, 0.65, 0.63], impact: "stone" },
  portable_generator: { box: [0.41, 0.58, 0.28], albedo: [0.35, 0.25, 0.04], impact: "metal" },
  hanging_industrial_lamp: { box: null, albedo: [0.3, 0.32, 0.25], impact: "metal" },
  hand_truck: { box: null, albedo: [0.3, 0.05, 0.04], impact: "metal" },
  old_tyre: { box: null, albedo: [0.03, 0.03, 0.03], impact: "cloth" },
  portable_welding_cart: { box: [0.3, 1.5, 0.28], albedo: [0.1, 0.2, 0.08], impact: "metal" },
  // Blue Hour
  trashbag: { scale: 1.35, box: null, albedo: [0.02, 0.02, 0.02], impact: "cloth" },
  metal_trash_can: { nodes: ["metal_trash_can_rust", "metal_trash_can_rust_handle_left", "metal_trash_can_rust_handle_right", "metal_trash_can_rust_lid"], box: null, albedo: [0.2, 0.18, 0.16], impact: "metal" },
  small_lpg_tank: { box: [0.19, 0.6, 0.19], albedo: [0.3, 0.05, 0.04], impact: "metal" },
  plastic_crate_02: { box: null, albedo: [0.5, 0.3, 0.03], impact: "wood" },
  outdoor_table_chair_set_01: { box: null, albedo: [0.3, 0.18, 0.08], impact: "wood" },
  electric_stove: { box: [0.25, 0.86, 0.3], albedo: [0.5, 0.5, 0.48], impact: "metal" },
  watering_can_metal_01: { box: null, albedo: [0.3, 0.3, 0.3], impact: "metal" },
  garden_gnome: { box: null, albedo: [0.4, 0.3, 0.2], impact: "tile" },
  concrete_cat_statue: { scale: 1.3, box: null, albedo: [0.3, 0.28, 0.22], impact: "stone" },
  painted_wooden_cabinet: { box: [0.58, 1.16, 0.28], albedo: [0.4, 0.38, 0.32], impact: "wood" },
  sofa_02: { box: [0.88, 0.66, 0.4], albedo: [0.05, 0.05, 0.05], impact: "cloth" },
  wooden_ladder: { box: null, albedo: [0.2, 0.12, 0.06], impact: "wood" },
  football: { nodes: ["football_inflated"], box: null, albedo: [0.4, 0.36, 0.3], impact: "cloth" },
  // freighter
  lifebuoy: { box: null, albedo: [0.5, 0.08, 0.05], impact: "cloth" },
  life_jacket: { box: null, albedo: [0.6, 0.2, 0.06], impact: "cloth" },
  korean_fire_extinguisher_01: { box: null, albedo: [0.4, 0.04, 0.03], impact: "metal" },
  metal_tool_chest: { box: [0.34, 0.36, 0.18], albedo: [0.35, 0.04, 0.03], impact: "metal" },
  WetFloorSign_01: { box: null, albedo: [0.6, 0.5, 0.05], impact: "wood" },
  // Empty Quarter
  old_military_crate: { box: [0.9, 0.3, 0.48], albedo: [0.08, 0.09, 0.05], impact: "wood" },
  metal_jerrycan: { box: null, albedo: [0.1, 0.1, 0.06], impact: "metal" },
  quiver_tree_01: { box: [0.16, 1.5, 0.16], albedo: [0.25, 0.2, 0.12], impact: "wood" },
  wild_rooibos_bush: { box: null, albedo: [0.12, 0.12, 0.05], impact: "wood" },
  // the outdoors
  tree_stump_01: { box: [0.42, 0.36, 0.42], albedo: [0.15, 0.1, 0.05], impact: "wood" },
  wooden_picnic_table: { box: [0.46, 0.75, 1.5], albedo: [0.22, 0.13, 0.07], impact: "wood" },
  stone_fire_pit: { box: [0.7, 0.18, 0.7], albedo: [0.25, 0.23, 0.2], impact: "stone" },
  planter_box_01: { box: [0.46, 0.42, 0.21], albedo: [0.2, 0.12, 0.07], impact: "wood" },
  wine_barrel_01: { box: [0.33, 0.87, 0.33], albedo: [0.2, 0.11, 0.05], impact: "wood" },
  gothic_statue: { box: [0.4, 1.5, 0.45], albedo: [0.3, 0.29, 0.26], impact: "stone" },
  ocean_buoy: { box: null, albedo: [0.45, 0.1, 0.04], impact: "metal" },
} satisfies Record<string, PropDef>;

type Whole = keyof typeof PROPS;
/** `party/` is a lighter copy of the same thing, from `tools/lighten.ts`. */
export type PropId = Whole | `party/${Whole}`;
export const propOf = (id: PropId): PropDef => PROPS[id.replace("party/", "") as Whole];
