# برومبت الإصلاح البصري — «نور الشعب» (يلغي شكل لوحة المكعبات)

**إزاي تستخدمه:** الصقه في نفس مشروع AI Studio اللي بنى لعبة King-of-Light. البرومبت بيأمر Gemini إنه يستبدل طبقة العرض بس — أرض صحراوية مستمرة وكاميرا أيزومترية 3D زي سترونج هولد كريسودر — وكل منطق اللعبة والأرقام والحفظ زي ما هي بالحرف.

---

```
VISUAL OVERHAUL — Noor Al-Shaab. This prompt replaces the ENTIRE presentation layer of the existing game. Read it fully before coding.

WHAT MUST NOT CHANGE:
- All game logic, state shape, numbers, formulas, economy, objectives, levels, save format and the localStorage key "noor-alshaab-save-v1" stay EXACTLY as they are. Existing saves must keep loading.
- The logical 12x12 cell data stays as the internal data model (it is how placement, adjacency and ownership work). It becomes INVISIBLE. It is data, never a visual.
- The Arabic RTL HUD (top bar, ticker, build dock, inspector, modals, toasts) stays as DOM UI with the same parchment/teal/gold spec.

WHAT IS BEING REPLACED AND WHY:
The current flat top-down board of visible square tiles looks like a chessboard. That look is REJECTED. The game must look like a living desert land viewed from a classic RTS isometric camera, like Stronghold Crusader: continuous sandy terrain, buildings standing on the land with real depth and shadows, water that looks like water. Stronghold Crusader itself is isometric 2D — the feeling comes from camera angle, depth, and shadows. We achieve it with real 3D (Three.js) at a fixed RTS angle.

====================================================================
1. HARD VISUAL RULES — NEVER VIOLATE
====================================================================
1. NEVER draw grid lines, cell borders, tile outlines, or square plot frames anywhere. Not on the terrain, not on hover, not in placement mode. The player must never see a "board".
2. NEVER use a flat top-down (90-degree) camera. The camera is isometric RTS: azimuth 45 degrees, elevation about 32 degrees above the horizon, fixed angle (the player pans and zooms but does NOT rotate in this stage).
3. NEVER render terrain as blocks, cubes, voxels, or raised square platforms. The land is ONE continuous smooth desert surface.
4. NEVER show the whole world as empty slots waiting to be filled. Land the player does not own is wilderness desert that fades into distance fog and darkness at the edges — it reads as "uncharted desert", not as an empty board.
5. NEVER use external 3D model files or image assets. Every building and prop is built in code from Three.js geometry and canvas-generated textures.
6. Keep the DOM HUD outside the 3D canvas. The canvas is only the world.

====================================================================
2. RENDERER AND CAMERA
====================================================================
- Use Three.js (add via the project's normal dependency route). One full-size canvas in the center map area, replacing the old DOM grid completely. Delete the old tile-grid rendering code.
- Camera: OrthographicCamera (true isometric, no perspective distortion) positioned for azimuth 45°, elevation ~32°. Zoom via mouse wheel / pinch, clamped (min: see ~6 cells across; max: see the whole island). Pan via drag with right mouse or left-drag on empty land when no build tool is active, plus arrow keys / WASD and edge... keep it simple: drag + wheel + pinch.
- DEFAULT FRAMING ON LOAD: the camera frames the PLAYER'S OWNED TERRITORY (its bounding box + a margin of surrounding wilderness). The player opens the game looking at HIS land, not at a full empty map. When he buys land, the framing does not auto-jump; he pans freely.
- Lighting: one warm DirectionalLight (sun, slightly golden #FFE3B3) casting soft shadows (shadow map 2048, tight frustum on the island), plus HemisphereLight (sky #BFE3EA / ground #D9B264) for ambient warmth. Sky: large gradient background (pale warm horizon to soft blue) via scene background canvas texture or a big dome — no plain solid color.
- Fog: THREE.Fog matching the horizon color, starting just beyond the island so distant wilderness melts away.

====================================================================
3. THE LAND — CONTINUOUS DESERT, NOT A BOARD
====================================================================
- Terrain: one PlaneGeometry (island size = 12x12 cells, 1 cell = 10 world units) with gentle vertex undulation OUTSIDE buildable flatness: keep the play area mostly flat (buildings must sit naturally) with soft dune rises toward the island edges. Displace vertices with smooth noise, amplitude small in the center, larger near borders.
- Sand material: canvas-generated texture (1024px): warm sand base #E7C77E with noise speckles, faint dune shading strokes, occasional darker patches. Repeat subtly; add a second detail overlay if cheap. No visible seams, no grid.
- Scattered wilderness props (non-interactive, seeded random, only on neutral land and island edges): rocks (grey dodecahedrons, random scale/rotation), dry bushes (small brown-green cones/spheres), a few palm trees near where seas get built later (skip logic: palms may appear on any neutral cell sparsely), bones/ruins optional — keep prop count under ~120 objects, merged or instanced where easy.
- OWNERSHIP VISUALIZATION (critical): owned land is shown by a soft warm tint blended into the terrain (vertex colors or a transparent overlay mesh following the terrain, gold-tinted at 12% opacity) AND a single smooth glowing boundary ribbon that follows the OUTER CONTOUR of the owned territory (build it from the owned cells' outer edges, rendered as a slightly raised gold line/tube on the ground, soft glow). Individual cells inside the territory show NO borders at all.
- Neutral land: same desert, slightly cooler/darker tint, no boundary, fading into fog at distance.

====================================================================
4. BUILDINGS — LOW-POLY 3D, BUILT FROM CODE
====================================================================
Every theme is a small low-poly 3D structure sitting ON the terrain at its cell position (for half themes: two structures share the cell's ground area side by side, each on its half). All cast/receive shadows. Style: warm storybook miniature — slightly chunky proportions, saturated warm colors, terracotta roofs. Each building gets a gentle "rise" build animation (scale y 0->1 with a small bounce, 350ms) and a dust puff (a few sprite particles) when placed.

- HOUSE: box walls #F3E2C7 + prism roof (use a rotated box or ExtrudeGeometry triangle) in terracotta #C96F4A + tiny door plane. 
- WELL: short cylinder #9AA3A7 + two posts + mini prism roof + rope line.
- SEA (the important one): placing a Sea does NOT put a blue square. It carves a pond/lake: depress the terrain vertices inside the sea cells (smooth falloff at the shoreline so banks slope), and place a water surface mesh at a fixed water level covering the sea cells' area with rounded shoreline shape (build the water shape from the sea cells' union outline, inflated slightly, with smooth corners — e.g., a Shape with quadratic curves through edge midpoints). Water material: MeshPhysicalMaterial or MeshStandardMaterial, color #2E86AB, transparent 0.9, roughness 0.15, metalness 0, plus a slowly moving canvas normal-ish/opacity wave texture offset for shimmer; add a foam shoreline: a slightly larger, flat white translucent outline mesh under the water edge at 25% opacity. Adjacent sea cells MUST merge into one water body with one shoreline (union outline), never separate squares.
- FARM: a soil plot: slightly raised flat box (0.3 units) in rich brown #8A5A33 following the cell area with ROUNDED corners and soft edge (use a rounded-rect ShapeGeometry), on top: crop rows — instanced small green cones/crosses in rows (#4E944F / #6FB457), growing scale with cycle progress (crops visibly grow from sprout to full each cycle, then reset at harvest — this replaces the flat progress bar for farms).
- FOREST: soil patch like Farm (darker), plus 5-8 trees: cylinder trunk + 2 stacked cones #3E7C4F.
- PASTURE: light green #8BC34A rounded plot + fence: small posts around the edge + 2-3 simple sheep/cow blobs (white/brown rounded boxes with head box) that wander slowly inside the plot (tiny random walk within the cell — decorative only).
- SHOP: box + striped awning (canvas texture stripes #C96F4A / #F3E2C7) as a slanted plane + small sign post.
- CYCLE PROGRESS: keep it diegetic where possible: Farm crops grow; Sea has a subtle rising sparkle; other producers show a slim gold progress ring lying flat on the ground around the building (a ring geometry that fills by arc) — never a floating HTML bar over the 3D world. The inspector panel still shows the numeric progress bar.
- UNSTAFFED buildings: desaturate materials (traverse and lerp color toward grey) + the DOM inspector explains; in-world, show a small floating amber icon sprite (canvas-drawn "!" in a circle) bobbing above the building. No emoji (canvas-drawn symbol is fine).

====================================================================
5. INTERACTION WITH THE 3D WORLD
====================================================================
- Raycast pointer to terrain/cells: convert the hit point back to the logical cell (the grid math stays, invisibly).
- Hover with a build tool active: show a soft translucent footprint decal on the ground (rounded shape of the footprint area, white/gold at 30% opacity, gently pulsing) — a smooth organic highlight, NOT a square outline. Invalid placement: tint it red softly.
- Click behavior, selection, inspector, demolish, buy-cube: same game flows as before. Selecting a building shows a soft gold ring on the ground around it (flat ring mesh), not a box outline.
- Toasts, objectives, Away Report, Bourse: unchanged DOM overlays. Production never pauses.

====================================================================
6. PERFORMANCE AND SAFETY CAPS
====================================================================
- Cap renderer pixel ratio at 2. Reuse geometries/materials; use InstancedMesh for trees, crops, rocks where straightforward.
- Shadows: only the directional light, only buildings/props cast, terrain receives.
- Target: smooth 60fps on a mid-range phone browser with the full island built.
- If Three.js fails to load, fall back to showing the DOM HUD with a message — never a blank page.

====================================================================
7. ACCEPTANCE CHECKLIST — VERIFY BEFORE FINISHING
====================================================================
[ ] On load, I see a continuous sandy island under an isometric RTS camera, framed on my territory. There is NO visible grid, tile border, or chessboard pattern anywhere.
[ ] Unowned land looks like wilderness desert with rocks/bushes fading into fog — not like empty board slots.
[ ] My territory is readable by its warm tint and one smooth glowing outer boundary only.
[ ] Houses, wells, shops stand as 3D miniatures with roofs, shadows, and a rise animation when built.
[ ] A Sea is a real water body: sloped banks, animated shimmering surface, foam shoreline; two adjacent Seas merge into one lake with one shoreline.
[ ] Farm crops visibly grow during the cycle and reset at harvest.
[ ] Building placement shows a soft organic footprint highlight; selection shows a ground ring; no square outlines ever.
[ ] Pan and zoom work (drag + wheel/pinch); the camera angle never changes to top-down.
[ ] All game numbers, saves, objectives, bourse, offline simulation behave exactly as before this overhaul; an old save loads correctly.
[ ] Runs smoothly on mobile; HUD remains Arabic RTL parchment style, unchanged.

Replace the rendering layer now. Do not ask for confirmation; implement the full overhaul in one pass.
```

---

## ملاحظات بيرو (مش جزء من البرومبت)

- المنطق والشبكة لسه موجودين **تحت الأرض** كبيانات (الملكية والتجاور والحفظ) — اللي اتلغى هو إن عينك تشوفهم. الأرض بقت سطحاً واحداً، وملكيتك بتتعرف من تظليل دافئ وحدّ خارجي واحد مضيء حوالين أرضك كلها.
- الكاميرا أول ما تفتح بتتظبط على **أرضك انت** — مش هتبص على فراغ تاني؛ اللي بره أرضك برّية وضباب لحد ما تشتريه.
- البحر بقى بحيرة حقيقية بشاطئ منحدر ومية بتلمع، وبحرين جنب بعض بيندمجوا في مية واحدة — وزرع المزرعة بيكبر قدام عينك مع دورة الإنتاج بدل شريط تقدم.
