# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [5.1.0] - 2026-12-09

### Changed

- **Mover:** Thin dynamic-body integrator. Intent components write `owner.velocity` / `owner.acceleration` (or call `impulse`) on `handle-logic`; Mover integrates on `handle-movement` and resolves `hit-solid`. Removed built-in `gravity` / `jump` / `speed` Motion spawners. Default `drag` / `friction` are `0` so re-asserted velocities are not dampened. Kinematic movers still set `x`/`y` directly and omit Mover.
- **LogicDirectionalMovement / LogicImpactLaunch / AIChaser:** Write velocity (or acceleration) directly — no `addMover` / Motion channels required.

### Added

- **LogicGravity / LogicJump:** Intent components for gravity and jump impulses (StateMap-based). Pair with Mover.
- **Mover.impulse:** Public method to add an instantaneous velocity change.
- **owner.acceleration** (`ax`/`ay`/`az`): Assigned by Mover for per-tick force accumulation (cleared after integrate).
- **Vector.subtract / subtractPoint:** Overloads matching `set`/`add` — Vector, `(x,y,z)`, array, or point-like `{x,y,z}`. `subtractVector` delegates to `subtract`.

### Fixed

- **LogicRotationalMovement:** Also sets `owner.rotation` (degrees) so RenderSprite spin matches orientation.
- **Mover:** `hit-solid` no longer mutates a `const` loop index.
- **LogicJump:** Uses `subtractVector` for variable-height jump clamp.
- **PIXIAnimation:** Skip missing frame sources; continue on missing assets; accept short / bare-frame animation lists.
- **AssetManager:** Fall back to per-asset loads when a Pixi batch load fails so one missing file does not stall the scene.
- **HandlerCollision:** Null-guard `againstGrid` for soft collision after an entity leaves the grid.
- **CollisionBasic:** Ignore `orientation-updated` without a matrix so spin notifications do not destroy shapes.
- **AudioSFX:** Ignore non-finite `set-volume` values.

## [5.0.3] - 2026-12-09

### Added

- **EntityController:** `controlMap` values may be phase objects (`pressed` / `released` / `held`) so discrete actions can map differently per Engagefully edge. Gameplay payloads include `action`, `phase`, and `pressed`. Held continuous actions re-sync on attach/unpause; destroy triggers `stop` so inactive entities drop leftover movement.

## [5.0.2] - 2026-12-09

### Fixed

- **HandlerInput:** Relay only `${action}:${phase}` events. Dropping the bare action broadcast stops inactive heroes’ `LogicJump` and nanny `AudioVO` maps from reacting to every player input.

## [5.0.1] - 2026-12-07

### Fixed

- **TiledLoader:** Do not copy entity-definition `width`/`height` onto Tiled point objects. Points stay position-only; the 4.4.12 lazy-AABB size fill applies only to zero-size non-point tile objects.

## [5.0.0] - 2026-12-07

### Breaking

- **ESM-only:** Removed the webpack UMD `lib/platypus.js` / `require` entry. Import from `@makefully/platypus` via a bundler or Node ESM.
- **Input:** Device capture moved to peer `@makefully/engagefully` (^1.1). New `HandlerInput` owns `Controller` + `ActionMap` and relays `:pressed` / `:released` / `:held`.
- **`HandlerController` removed:** Using `"type": "HandlerController"` throws a migration error pointing at `HandlerInput`.
- **`EntityController.controlMap`:** Keys are **logical action names** (not `KeyA` / `AButton`). Physical bindings belong on `HandlerInput.actionMap`.
- **Action phases:** Engagefully names only. Old ActionState `triggered` → `:pressed`; is-down `pressed` → `:held`. No parallel ActionState triad for mapped actions.
- **`ControllerInput`:** Presses Engagefully `VirtualDevice` Button ids (must be listed in `actionMap`), not `controller-input-down/up` on the game bus.

### Added

- `HandlerInput` component and `platypus.game.input` handle (`virtualDevice`, `rebind`, `setBindings`, …).
- Soft joystick → `VirtualDevice.setJoystick` so ActionMap stick/sector bindings match gamepad sticks.
- Dev-time migration warnings for physical `controlMap` keys, legacy `:down`/`:up`/`:triggered`, and ActionState-style payloads ([docs/migration-v5-input.md](docs/migration-v5-input.md)).
- Peer dependency `@makefully/engagefully`.

### Fixed

- Soft-joystick `handleJoy` TDZ (`owner` used before declaration).

## [4.4.16] - 2026-12-07

### Fixed

- **HandlerController:** Also release held keys on `contextmenu`. Right-click can stop key repeats and swallow `keyup` while the game stays focused and unpaused (e.g. page chrome / feedback launcher), leaving movement stuck until a later blur.

## [4.4.15] - 2026-12-07

### Fixed

- **HandlerController:** Release held keys more reliably when focus is lost without a `keyup` (iframe click-away, tab switch, mobile background). Track held codes in a `Set` (no keydown-repeat duplicates) and fire `blur-control` on `window.blur`, `pagehide`, and `visibilitychange` → `hidden`, not only on `blur`.

## [4.4.14] - 2026-12-07

### Fixed

- **HandlerCollision / jumpThrough:** Skip solids between a `LogicCarrier` and a rider already carried by a different carrier (`shouldSkipForeignCarrierHero`). Rising platforms no longer hitch against a hero standing on chalk (or another foreign ledge) while still pushing their own rider.

## [4.4.13] - 2026-12-07

### Changed

- **`@pixi/sound` peer:** Require `^6.1.0` (iOS resume-on-tap #349 / #278, loop pause/resume #352).
- **Music / pause:** SpringRoll pause again uses `sound.pauseAll()` / `resumeAll()` instead of a raw `AudioContext.suspend()`. With sound 6.1, `context.paused` is the supported pause path; suspending the context directly is resumed on the next tap and fights intentional pause.

## [4.4.12] - 2026-12-03

### Fixed

- **CollisionBasic:** `relocate-entity` accepts plain `{x,y[,z]}` (and arrays) in addition to Vectors, so AI hide/teleport payloads no longer crash via `setVector`.
- **TiledLoader:** Zero-size tile objects copy definition `width`/`height` onto the instance so lazy-load AABBs and early property readers see real bounds.

## [4.4.11] - 2026-12-03

### Fixed

- **CollisionFilter:** Negated states (`"!invincible"`) use `substring(1)` instead of `substring[1]`, so invincibility and other `!state` filters actually gate collision events.
- **RenderSprite:** Forwards `rotate` to `RenderContainer`, so `rotate: false` / `""` can mirror from `rotation` without also spinning the container (upside-down facing).
- **RenderContainer:** Treats boolean `rotate: false` as no container rotation; defers attach when `parent.worldContainer` is missing instead of throwing.
- **platypus.Entity / platypus.Game:** Expose constructors on the `platypus` global again for game code that constructs entities via `new platypus.Entity(...)`.

## [4.4.10] - 2026-12-01

### Fixed

- **LogicPacingPlatform:** Coerce Tiled string props (`angle`, `distance`, `period`, `startPos`) to numbers so `offset + startPos` cannot concatenate into `NaN` positions (missing moving platforms).

## [4.4.9] - 2026-12-01

### Fixed

- **TiledLoader:** Zero-size non-point tile objects no longer overwrite entity `width`/`height` (or registration half-extents). Completes the 4.4.7 sized guard so heroes and other Tiled-spawned entities keep their definition collision size.

## [4.4.8] - 2026-11-30

### Fixed

- **Game.loadScene progress:** `createProgressHandler` accepts a 0–1 ratio (or Pixi progress object) without relying on `Function.prototype.bind` argument preloading, so load-progress payloads stay defined.

## [4.4.7] - 2026-11-30

### Fixed

- **LogicImpactLaunch:** Allocate the launch vector up front; attach to `Mover` regardless of component order. Destroy is safe when Mover was never present.
- **ComponentSwitcher:** `getAssetList` reads `componentMap` (fixes undeclared `map`). Switch queue stores event names. `add` accepts component class references.
- **cloneDefinition:** Deep-clones plain data; passes functions/classes through instead of throwing via `structuredClone`.
- **AssetManager.getFileId:** Normalizes clip objects/arrays before path matching.
- **Game.loadScene:** Retains next-scene assets before unloading the previous scene so shared keys (e.g. looping `AudioMusic`) survive the handoff. Records `currentScene.id` for pre-4 callers.
- **Audio paths:** Shared `formatAudioPath` skips non-strings and paths that already include `/` or a known extension (`mp3|webm|weba|ogg|wav|m4a`).
- **TiledLoader:** Keep collision layers out of render merges; treat missing rotation as 0; begin zero-size tile object offset guard (completed in 4.4.9).
- **HandlerCamera:** Refresh the viewport when the world attaches; defer transform until the world exists.
- **StateMap.update:** Ignore a missing/null state argument.
- **CollisionBasic:** Non-finite circle registration falls back to centering on the entity.

## [4.4.6] - 2026-11-24

### Fixed

- **HandlerCollision / LogicPortable:** While a rider shares a `CollisionGroup` with a carrier, skip solid resolution on the free axis only — keep Y for floor/ceiling carry (`portableDirections` up/down), keep X for wall carry (left/right). Stops elevator/spider side hits from clamping walk velocity (run-in-place) without breaking future side-mounted carriers. `LogicPortable` now tracks `carryDirection` and keep-carry support checks use the matching face.

## [4.4.5] - 2026-11-17

### Fixed

- **Camera shake:** Shake offsets are re-clamped to world bounds on bounded levels so the viewport cannot leave the world and flash the stage clear color (e.g. Junior roar at the top of a level).
- **CollisionBasic `relocate-entity`:** Also sync `prevAABB` / `prevShapes` to the new pose. Jump-through filtering reads previous AABBs; a relocate that only updated current shapes left a stale previous top and false-skipped one-way platforms that teleported in the same step (e.g. ducking ledges).

## [4.4.4] - 2026-11-16

### Fixed

- **Music / pause:** SpringRoll pause now suspends/resumes the WebAudio `AudioContext` instead of calling `@pixi/sound` `pauseAll`/`resumeAll`. Rebuilding buffer sources on resume can shrink a looping track’s `loopStart`/`loopEnd` region (pixijs/sound#275), which sounded like music stuck on a one-second loop after tab blur/focus. HTML Audio legacy still uses `pauseAll`/`resumeAll`.

## [4.4.3] - 2026-11-10

### Fixed

- **Audio tags:** `readTags` wraps `ArrayBuffer` in a `Blob` before calling jsmediatags. The browser build registers Blob/XHR readers but not `ArrayBufferFileReader`, which caused `No suitable file reader found for [object ArrayBuffer]` after the 4.4.0 single-fetch audio path.

## [4.4.2] - 2026-11-10

### Changed

- **License:** Ship a standard `LICENSE` as BSD-3-Clause (© 2013 Public Broadcasting Service), replacing `licenses.txt` and correcting the previous MIT package field. Docs note Makefully Studios as current maintainer.

## [4.4.1] - 2026-11-04

### Fixed

- **Docs:** JSDoc types in `loadSoundAsset` / `timedCueTracks` / `audioTags` use Closure-compatible syntax so `npm run docs` parses cleanly.

## [4.4.0] - 2026-11-04

### Added

- **WebM VO:** `loadSoundAsset` accepts `.webm` / `.weba`; AudioVO/SFX/Music path helpers no longer force `.mp3` when an extension is present.
- **`timedCueTracks`:** Normalizes jsmediatags ID3 `SYLT` and WebM `WEBVTT` into shared caption/lipsync cue tracks (`@probityrules/jsmediatags` `^4.1.2`).

### Changed

- **Audio / ID3:** When `modules.jsmediatags` is provided, audio is fetched once as an `ArrayBuffer`, tags are read, then the buffer is passed to `@pixi/sound` as `source`. Captions and VO lyric events use the cached tags instead of `media.file` / a second URL fetch.
- **`@pixi/sound` peer:** Switched from the Makefully `feature/media-file` fork to published `@pixi/sound` `^6.0.2`.
- **Optional dep:** `@probityrules/jsmediatags` bumped to `^4.1.2` (WebM tag reader).

## [4.3.0] - 2026-11-04

### Added

- **TypeScript typings (additive):** Contribution-based `EntityOf` / `ComponentRegistry` under `types/`, shipped via package `"types"` / `exports.types`. Entities are typed as the merge of attached component contributions; games can augment `ComponentRegistry` for custom components.
- **`defineEntity`:** Runtime identity helper (plus typings) so `components[].type` literals can drive `EntityOf` inference.
- **`createComponentClass` metadata:** Each factory class exposes frozen `componentId` / `componentMeta` for tooling and contract tests (no behavior change).
- **Tests:** Smoke construction for every canonical component; warn-only contribution contract suite (`PLATYPUS_TYPES_STRICT=1` to fail); `npm run test:types` (tsd).

### Notes

- Contract key drift **warns** in this milestone; the next major will fail by default and may remove the wide `Entity` index signature.
- `RenderLottie` stays out of the components barrel (hard-imports optional `@qva/pixi-lottie`); import the file directly when needed. `Camera` remains an alias of `HandlerCamera` in the registry.
- `ComponentSwitcher` runtime add/remove is not statically precise; type the initial composition or a manual union of possible ids.

## [4.2.1] - 2026-11-03

### Fixed

- **HandlerCollision:** Entity `jumpThrough` one-way tests now use both bodies’ previous (start-of-step) AABBs, matching tile semantics. Rising jump-through platforms no longer false-skip riders whose feet were on the prior top face.
- **HandlerCollision:** Do not apply jump-through side filtering between entities that already share a `CollisionGroup` (carrier/rider). Group sync rewrites the rider’s previous AABB mid-step, which false-skipped one-ways at the apex/descent of moving platforms.
- **LogicPortable:** If a floor `hit-solid` is missed for a frame while still grouped with the carrier and standing on its top face, keep carrying. Fixes descending jump-through platforms (e.g. cauldrons) that previously toggled board/release every frame and dropped the rider at the bottom of travel.
- **LogicPortable:** `collide-off` forces an immediate carrier release when broadcast entity-wide.
- **LogicPortable:** Keep-carry also ends when rider and carrier no longer share a solid-collision path (typed `collide-off` / Alma `no-ledge` removes `hero-on-ledge` without an entity-wide `collide-off`).

### Removed

- **CollisionGroup:** Unused `jumpThrough` flag on the group object (never consulted; shape-level `jumpThrough` is the real control).

## [4.2.0] - 2026-10-29

### Added

- **RenderSpine / RenderAnimator:** Animation playback specs for mid-clip starts and speed. Map or play values may use `@startTime` and `*timeScale` (e.g. `"jump_trick@1.2"`, `"jump_short@0.5*2"`). `play-animation` also accepts `{ animation, loop, startTime, timeScale }`.
- Unit coverage for `parseAnimationPlayback` / `animationBaseName` (`test/unit/utils/animationPlayback.test.js`).

## [4.1.24] - 2026-10-22

### Fixed

- **Game.captureViewport:** Render the stage into a screen-sized `RenderTexture` and extract that only. Removes the full-stage extract fallback that exceeded GPU max texture/renderbuffer size on large levels (`texImage2D` / incomplete framebuffer errors).

## [4.1.23] - 2026-10-22

### Fixed

- **Game.captureViewport:** Match Paco's ScreenShooter crop — extract the screen-space origin `(0, 0, screenWidth, screenHeight)` with an opaque clear color (game `display.backgroundColor` when set). Avoids black shots from transparent clears / WebGL `toDataURL` fallbacks, and avoids pulling in off-screen world bounds on large levels. Falls back to full-extract + bounds crop if the framed path fails.

## [4.1.22] - 2026-10-22

### Added

- **Game.captureViewport:** Screenshot helper that captures the visible camera/canvas viewport (screen-sized extract frame), not the full stage/world bounds. Returns a data URL by default, or a canvas via `{ as: 'canvas' }`.

## [4.1.21] - 2026-10-16

### Fixed

- **HandlerController / Game:** On pause, release held keys via `blur-control`. While paused or while focus is in an editable field (`input` / `textarea` / `select` / `contenteditable`), keyboard capture no longer emits game input or calls `preventDefault`, so HTML overlays can receive typing. Also remove key listeners with matching capture flags on destroy.

## [4.1.20] - 2026-10-16

### Fixed

- **Component:** Guard `removeEventListener` / `removeEventListeners` when `listener.events` is missing, and detach `listener` before recycling it on destroy so re-entrant teardown cannot crash on `events.length`.

## [4.1.19] - 2026-10-15

### Fixed

- **AudioSFX:** State-based stop now uses the same `getFileId`-resolved sound id stored on playing clips, so looping state audio actually stops when the state clears. Also honor `forcePlayThrough` (was looking up a mistyped `forcePlaythrough`).

## [4.1.18] - 2026-08-18

### Changed

- Optional `jsmediatags` is now the npm package [`@probityrules/jsmediatags`](https://www.npmjs.com/package/@probityrules/jsmediatags) `^4.0.4` (`buffer` peer `^6.0.3`). Pass it into the game as `modules.jsmediatags`.

## [4.1.17] - 2026-08-18

### Fixed

- **AudioSFX:** Apply `pan`, `autoPan`, and `set-pan` to each playing instance via `@pixi/sound` play filters instead of mutating the shared sound asset.

## [4.1.16] - 2026-08-18

### Fixed

- **AudioSFX:** Create stereo pan with `@pixi/sound`'s `filters.StereoFilter` instead of the nonexistent `Sound.filters.StereoFilter`, so `pan` and `autoPan` no longer crash on playback.

## [4.1.15] - 2026-08-11

### Fixed

- **EntityContainer:** Prevent layer-unload crashes from recycling an undefined child-listener array when `child-entity-updated` rewires listeners on an already-destroyed container. Only allocate `containerListener` after a handler is actually added, skip rewiring while destroyed, and guard recycle of `events` / `handlers` (with legacy `messages` fallback).

## [4.1.14] - 2026-08-03

### Fixed

- **PIXIAnimation:** `stop()` / `play()` now pause and resume the active child `AnimatedSprite`, so `stop-animation` freezes on the current frame instead of only toggling the wrapper `playing` flag.
- **RenderSprite:** Passes the sprite's actual paused state to `update-animation` and skips `update` while paused.

### Changed

- **platypus.css:** Set `touch-action: none` on the platypus canvas; drop obsolete `-moz-`/`-ms-` `user-select` prefixes and keep `-webkit-user-select`.

## [4.1.13] - 2026-07-28

### Fixed

- **EntityContainer:** Guard against destroyed children (null `_listeners`) when wiring events such as `Enter:down`, mark the container destroyed before tearing down children, and clear `entities` / `_childEvents` on destroy so re-entrant input during scene/layer unload cannot crash.
- **Messenger.mixin:** Copy accessor descriptors (e.g. `destroyed`) instead of evaluating getters, so mixed-in classes report destroyed state correctly.

### Changed

- Peer dependency `@esotericsoftware/spine-pixi-v8` updated to `^4.3.13`.
- Removed `RenderSpine` physics-inheritance setup; that API is not present in spine-pixi-v8 4.3.13.

## [4.1.12] - 2026-07-13

### Changed

- **supports:** Obsolete browser capability flags are fixed for modern browsers (`touch: true`, `ie: false`, `edge: false`); legacy Edge/IE user-agent sniffing removed.
- **Messenger:** Assumes User Timing (`performance.mark` / `measure`) is available; no longer probes for support.
- **sayHello:** Always uses styled console output (`%c`), which is supported in modern browsers.

## [4.1.11] - 2026-06-25

### Added

- **PIXIAnimation:** `invalidateTextureSources` clears cached texture sources when an asset is unloaded.
- Unit tests for `PIXIAnimation` sprite sheet cache ids and texture source invalidation.

### Fixed

- **LevelBuilder:** Throws informative errors when `levelPieces` or `levelTemplate` are incomplete or invalid (missing levels, empty rows, non-rectangular templates, incomplete level definitions) instead of generic undefined property errors.
- **PIXIAnimation:** Resolves texture assets by full path or image basename; updates cached texture sources when the underlying asset changes; sprite sheet cache ids use content hashes instead of truncated JSON to avoid collisions.
- **AssetManager:** Invalidates `PIXIAnimation` texture sources when unloading assets.
- **Render / RenderSprite:** `getAssetList` registers image aliases via `getFileId` for webpack URL resolution.

## [4.1.10] - 2026-06-23

### Added

- `cloneDefinition` utility for deep-copying JSON-like Platypus definitions.
- `LevelBuilder#cloneLevel` public method.
- Unit tests for level composition isolation and TiledLoader entity template isolation.

### Fixed

- **LevelBuilder:** Composed levels are deep-cloned so merges, mirrors, and replay do not share or corrupt source data; `created-level` dispatches an isolated snapshot; skips re-composition when a pre-built level object is already supplied.
- **AssetManager:** Relinks assets already registered with Pixi between scene loads; `get()` falls back to `getFileId` for webpack URL lookups.
- **Render:** Warns when initializing with an image not in the asset cache.
- **TiledLoader:** Deep-copies entity templates from settings when creating layer entities; caches `level.assets` only for named level ids; passes tilesets when collecting assets from tile objectgroups.
- **VOPlayer:** `unloadSound` uses `getFileId` so asset reference counts match loaded aliases.

## [4.1.9] - 2026-06-22

### Added

- `RenderTiles` `force-render` event for synchronous cache refresh after bulk tile edits.
- `RenderTiles` helpers `refreshAllCaches`, `refreshPanningCache`, `refreshAllCacheGrid`, `alignCacheToCamera`, and `detachCacheCopy`.
- Unit tests for `RenderTiles` `populateTiles` incremental vs full refresh and `alignCacheToCamera`.

### Fixed

- `RenderTiles` `change-tile` now always flags a cache refresh; the previous bounds check skipped updates when `this.cache` did not cover the edited tile (notably on multi-texture full-map grids).
- `RenderTiles` `force-render` and in-place panning-cache refresh now repopulate the full visible window (`populate` with no `oldBounds`) instead of the camera-scroll incremental path, which skipped every tile when the camera had not moved.
- `RenderTiles` panning-cache refresh draws into the alternate render texture before swapping the display sprite, avoiding blank tiles from clearing the on-screen texture in Pixi v8.
- `RenderTiles` `force-render` re-renders all `cacheGrid` cells on multi-texture full-map layers instead of calling the single-texture path with no `cacheTexture`.
- `RenderTiles` `renderCache` removes the temporary copy sprite from `mapContainer` after scroll blits.

## [4.1.8] - 2026-06-16

### Changed

- Peer dependency `@esotericsoftware/spine-pixi-v8` updated to `^4.3.7`.

### Fixed

- `RenderSpine` updated for Spine 4.3 pose APIs (`setupPoseSlots`, `slot.pose.color`, `physicsRotate`).
- Spine physics no longer reacts to camera panning; automatic container physics inheritance is disabled because Platypus moves the world container, not individual entities.

## [4.1.7] - 2026-06-16

### Added

- Tiled layer parallax (`parallaxx`, `parallaxy`) and map parallax origin (`parallaxoriginx`, `parallaxoriginy`) support, forwarded from `TiledLoader` to `RenderTiles`.

### Changed

- `RenderTiles` layers with different parallax factors are no longer combined into a single render layer.

## [4.1.6] - 2026-06-10

### Changed

- `import` resolves to `src/index.js` (shipped in the npm tarball) so bundlers compile Platypus directly; `require` still uses `lib/platypus.js` (UMD).

### Fixed

- Webpack error `Can't resolve './'` when re-bundling `lib/platypus.mjs`: the prebuilt ESM artifact embedded webpack chunk-loader runtime that consumer bundlers cannot resolve. Removed the ESM webpack target in favor of publishing `src/`.

## [4.1.5] - 2026-06-10

### Added

- ESM build (`lib/platypus.mjs`) as the `import` entry in `package.json` exports; UMD (`lib/platypus.js`) remains the `require` entry.

### Fixed

- Pixi `collectRenderablesWithEffects` crash (`Cannot read properties of undefined (reading 'push')`) when consuming the npm package instead of `/src`: the prebuilt UMD hid Platypus's `pixi.js` sub-imports, so bundlers could omit mask/render pipes that masked sprites need. The ESM entry preserves those imports in the consumer's module graph.

## [4.1.4] - 2026-06-10

### Changed

- Release workflow publishes to npm via trusted publishing (OIDC) instead of `NPM_TOKEN`, avoiding `EOTP` failures when npm 2FA is enabled.

## [4.1.3] - 2026-06-10

### Added

- Release workflow publishes `@makefully/platypus` to npm when `package.json` version changes on `main`.

### Changed

- GitHub Actions workflows use Node.js 24 and action versions with a Node 24 runtime (`actions/checkout@v6`, `actions/setup-node@v6`, `softprops/action-gh-release@v3`, `peaceiris/actions-gh-pages@v4.1.0`).

## [4.1.2] - 2026-06-10

### Added

- `platypus.css` shipped in the npm tarball under `lib/` and exposed as `@makefully/platypus/platypus.css` (release build copies `src/platypus.css`).

### Changed

- README documents the supported CSS import path for npm consumers (replaces v3 `src/platypus.css` imports).

## [4.1.1] - 2026-06-04

### Added

- GitHub Actions [release workflow](.github/workflows/release.yml): when `package.json` version changes on `main`, builds `lib/*.js` and publishes a GitHub release from [CHANGELOG.md](CHANGELOG.md).
- `scripts/extract-changelog.mjs` for release note extraction.
- Vitest tests for `ControllerInput`.

### Changed

- Docs CI ([docs workflow](.github/workflows/docs.yml)) deploys with `GITHUB_TOKEN` instead of an SSH deploy key.
- `npm run docs` copies `assets/` into `docs/api/` so the README header image works on GitHub Pages.
- `ControllerInput` JSDoc corrected (was incorrectly documented as `CollectiblesManager`).

### Fixed

- `ControllerInput#unattachControls` now removes the bound pointer listeners registered at setup.

## [4.1.0] - 2026-06-03

### Added

- npm package published as [`@makefully/platypus`](https://www.npmjs.com/package/@makefully/platypus) (UMD build in `lib/` only; `prepack` runs the release build).
- Webpack 5 build pipeline (`webpack serve`, production and development modes).
- API documentation tooling: `npm run docs`, `npm run docs:publish`, and [docs/README.md](docs/README.md).
- Vitest unit tests for core types and components (including `RenderDebug`, `StateMap`, `AABB`, and others).
- TiledLoader compatibility assessment (`npm run assess:tiled`, [test/tiled/README.md](test/tiled/README.md)).
- `StateMap#toJSON` (boolean key/value object) and `StateMap#toString` (comma/`!` format compatible with `updateFromString`).
- `StateMap` constructor support for copying from another `StateMap`.

### Changed

- Package name scoped to `@makefully/platypus`; repository and homepage point at [Makefully-Studios/platypus](https://github.com/Makefully-Studios/platypus).
- `lib/` is a build artifact (gitignored); clone builds via `npm run build:release`.
- Upgraded from Webpack 4 to Webpack 5; removed Babel, `worker-loader`, and OpenSSL legacy provider workarounds.
- `TickerClient` uses native `new Worker(new URL(..., import.meta.url))` again.
- Internal imports no longer use `import 'platypus'` (relative modules / globals instead).
- `StateMap` coerces stored values to booleans.
- README and contributor docs updated for install, development, peers, and publishing.
- Legacy JSDoc type expressions updated for current JSDoc parsing.

### Fixed

- `RenderDebug` draws each `CollisionBasic` shape from its own `aABB` instead of the combined AABB dimensions.
- `CollisionGroup` collision grid not updated for non-moving entities with a collision group.
- `package.json` `engines` field corrected to `engines` (Node `>=20`).

## [4.0.3] - 2026-06-03

### Added

- Vitest test suite and coverage reporting.
- Tiled format spec catalog and coverage assessment scripts.

### Changed

- Removed legacy `Camera` component; use `HandlerCamera` / `EntityCamera` instead.

### Fixed

- `TimeEvent` scheduling edge case.
- Test and base-class coverage gaps addressed in core utilities.

## [4.0.1] - 2026-05-28

### Added

- Rotated one-way (`jumpThrough`) collision support on `CollisionShape` / `CollisionBasic`.

### Fixed

- Collision handling when entities have multiple `CollisionBasic` components (`CollisionGroup`).
- `HandlerCollision` grid updates for grouped, non-moving entities.

## Earlier versions

Tags and history for releases prior to 4.0.x (for example `v2.0.2`) are available in [GitHub releases](https://github.com/Makefully-Studios/platypus/releases) and `git tag`.
