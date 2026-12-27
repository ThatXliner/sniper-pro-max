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
export const GREY = new Set(["shipPaint", "greyRock", "thatch", "siding", "carpet", "tarmac", "bark"]);
