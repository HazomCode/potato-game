# BLACKLINE · shooting audit

The portal entry remains `games/shooting/index.html`. Five procedural maps stay in the menu alongside the three GLB maps. No portal files, model binaries, licensing metadata or texture images changed.

## Assets and loading

**No broken asset paths or corrupt files were found.** The repository contains 15 source GLBs, 15 optimized GLBs encoded as text, no standalone glTF files and 54 standalone texture images. All 199 embedded images and 54 standalone images decoded. No external GLB image or buffer URIs needed repair.

| Files checked | Findings and changes |
| --- | --- |
| `models/optimized/{map-arsenal,map-cabin,map-hospital}.glb.b64` and the three root `zf3d_fps_map_*-v1.glb` files | The optimized maps have diffuse-only materials that inherit glTF's metallic default. Set nonmetallic surfaces, matte roughness and restrained environment reflections. Exclude unwrapped Default-Material helper sheets that overlap the real floors. Render the white-backed blood2, cabin_blood and xueji overlays with multiply blending and depth bias. Exclude these decals from hits and movement. |
| `models/{m4,ak,drum,tt,operator,smoke,frag}.glb` and their optimized copies | Keep one shared finish for M4, AK, drum, TT and operator. Release superseded atlas resources. Preserve separate grenade finishes. Provide visible fallback equipment during loading and on failure. |
| `black_squad_soldier_character-v1.glb` and optimized blacksquad | The static arms were deformed in quantized local coordinates. Bake the complete transform first, pose once, refit the soles to zero and the height to 1.86 m before enemy scaling. Share geometry and keep damage materials local. Anchor crouching at the feet. |
| `sci-fi_bullpup_rifle-v1.glb`, `heckler__koch_psg1-v1.glb`, `pistol_concept-v1.glb`, `cod4_tactical_knife-reimagined_game_ready-v1.glb` and optimized bullpup, psg1, pistol and knife | Face the enemy bullpup silencer forward. Correct bullpup and pistol sight and muzzle offsets, PSG1 muzzle and hand spacing. Keep the knife's authored transform. Render first-person equipment with independent depth while preserving the camera-to-muzzle obstruction test. |
| `textures/runtime/`, `textures/atlases/{shared,frag,smoke}/`, `textures/materials/`, `textures/example/previews/` | Checked three 1536 × 1024 sheets, nine atlas maps, 36 material maps and six previews. Use sRGB for color and linear sRGB for normal and packed data. Preserve GLB UV transforms, including the hospital atlas, in Canvas. Keep the procedural material bank on download failure. |

The runtime still requests relative URLs. All FPS imports now resolve the bundled Three.js module and model loader consistently. The loader validates headers, limits fetch time where supported, releases completed requests and reports model IDs on errors. Unavailable maps deploy a bounded procedural practice layout. Equipment, material banks and cached primitive geometry persist across maps. Sector-specific geometry, materials, image bitmaps, light groups, projectiles, navigation, radar edges, effects, spawn state and colliders are released or reset.

## Geometry, collision and UVs

| Map | Main floor in source units | Uniform scale | Inner perimeter in metres | Specific changes |
| --- | ---: | ---: | --- | --- |
| Arsenal | 0.17 | 0.69 | x ±35, z ±61 | Centered the long warehouse. Removed 144 helper triangles, retained both indoor atlases and adjusted the warm sun and haze. |
| Cabin Ridge | −1.91 | 0.88 | x ±42, z ±41 | Aligned the grated floor and retained the Debris atlas. Removed 103 helper triangles. Selected a connected interior patrol area and added timber boundaries. |
| Town Hospital | 0 | 0.86 | x ±54, z ±47 | Removed 19 oversized helper triangles. Applied the authored offset and 2.1 × 2.4 atlas scale in Canvas. Added cool fill lights and concrete boundaries. |

For all three maps, decode quantized attributes before scaling. Snap sub-18 mm floor discrepancies to zero, reject degenerate and repeated index triangles and lower the safety floor 25 mm below the authored floor. Preserve prop UVs and project new finishes onto selected architectural faces. Scale added box UVs by each face's physical dimensions and wrap barrel sides twice. Group indexed geometry by material, region and orientation for culling. Open walls and new two-sided architectural surfaces receive double-sided shading.

A 2 m spatial index finds nearby faces. The movement sweep clips actual triangles against the actor's other two axes. Floor and ceiling queries use the same faces. The earlier 1.6 m cell-centre approximation is gone. Shots and line of sight test the rendered meshes. Perimeter boxes meet at the corners without overlapping lengths. The four 0.6 m thick, 8 m high walls and each crate and lid derive their collision dimensions from the same values as their geometry. Barrels use a 0.7 m wide bounding box for movement and the cylinder for shots.

Each layout has six alternating cover positions, five supplies and five barrels on clear ground. Navigation filters disconnected patrol points and cover, and spawn scoring checks clear sightlines. Radar lines come from wall intersections at 1 m. Lighting uses map-specific fog, sunlight, hemisphere fill and quality-limited interior lights.

## Sector artwork

- `js/sector-art.js` contains the paint, trim and bilingual signs. It projects new finishes onto architectural faces in Arsenal, Cabin Ridge and Town Hospital while preserving their collision meshes. Signs sample the wall behind the panel and ceiling fixtures use face heights.
- `js/streets.js` dresses the roads and gates in Dustline, Sector 9, Frostbite and Harbor. `js/settlement.js` applies the matching facade treatment. `js/shade.js` builds a ground mask from cover and wall sections. `drawSector` in `js/assets.js` renders the eight menu illustrations.

## Movement and gameplay

- `js/settlement.js` builds hollow ground floors and Old Town's 164 m square layout. The four roof staircases lead to terraces. Tall facades above the ground floor remain scenery. The imported layouts keep their original meshes and openings.
- `js/navigation.js` builds a graph of floor samples at multiple heights. Both sides share step, clearance and line-of-sight checks. An open doorway must be wide and tall enough for a standing character.
- `js/patrol.js` samples connected routes independently for each side and favors different directions for nearby teammates. Sight requires an opponent in the view cone and within range, with clear sight through the scene and no intervening smoke. A failed sight check ends combat. Shooting rechecks sight and muzzle clearance.
- `js/squad.js` controls two computer teammates. Each starts with 85 HP. Injuries and deaths persist through waves until a new deployment. The HUD shows both teammates even when they leave the player’s field of view. Their kills advance the wave and are tracked separately from player kills. Select Solo to disable them.
- `data/config.json` holds health, limits, weapon definitions and scope powers. Use right click or E to aim, then Z, the wheel or the on-screen magnification button for PSG1. Tab or the radar opens the map.
- [Audio replacement instructions](audio/weapons/README.md) cover the clip manifest and procedural fallback. The ten included WAV clips are original synthesized effects.

## Verification

From this directory, run the checks with Node 24. Only the headless rendering tests need the development package `@napi-rs/canvas` (tested with 0.1.100). GitHub Pages requires no package installation or build.

```sh
node tests/paths.mjs
node tests/audio.mjs
node tests/motion.mjs
node tests/patrol.mjs
node tests/shooting.mjs
MISSING=1 node tests/shooting.mjs
```

The patrol checks cover separation, target acquisition, occlusion, friendly damage, death and wave transitions. The motion checks verify gates, finishes, signs and traversable stairs. The tests render all eight maps through Canvas, revisit Arsenal, check model color spaces, exercise a thin wall and doorway, cast rays from both sides of sampled GLB walls and check 64 crate, lid and perimeter rays per GLB map. They simulate 960 movement ticks per deployment, check enemy and player overlap and verify teardown. Forced 404s deliberately log warnings.

**Manual verification** remains for browser WebGL 2 lighting, shadow quality, close-wall aiming, pointer lock and frame time on integrated graphics. No asset replacement is required.
