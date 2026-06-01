# ADR 0003 — Hierarchical schematic generation: one page per component, connect by label

- **Status**: Accepted (architecture); implementation staged (see §Implementation slices)
- **Date**: 2026-06-01
- **Builds on**: [ADR 0002 — Vendoring KiCad symbols](0002-symbol-vendoring.md), the existing exporter in [src/features/export/build-kicad-bundle.ts](../../src/features/export/build-kicad-bundle.ts) and the KiCad S-expression layer in [src/lib/kicad/](../../src/lib/kicad/).

## Context

The current exporter emits a **single flat sheet** containing every symbol (controller + all components) and connects pins with `hierarchical_label` nodes placed at pin coordinates. Three things are wrong with that output, confirmed by reading the generator and a manual KiCad open:

1. **The project does not bind to the schematic.** [builder.ts](../../src/lib/kicad/builder.ts) emits an empty `(symbol_instances)` (a legacy KiCad-6 global block), `symbolNode` emits **no per-symbol `(instances …)`** block, and there is no `(sheet_instances (path "/" (page "1")))`. `.kicad_pro` writes `"schematic": {}`. KiCad opens the sheet but assigns no reference designators and does not treat the schematic as project-owned.
2. **Components do not connect.** `hierarchical_label` only forms a net when bound to a **sheet pin on a parent sheet**. On a flat root sheet those labels are dangling, so no nets are formed — the pins look connected but are not.
3. **Everything is on one page.** A real board crowds a single sheet; the user wants to read the design one device at a time.

The intended architecture (decided with the user, 2026-06-01): **each component gets its own schematic page, every connected pin carries a label, and support parts (decoupling, pull-ups) live on the same page as the component they serve** (the support-part placement is deferred — see §Deferred).

## Decision

Generate a **hierarchical, multi-sheet** KiCad project and connect nets **by label name**, not by wires.

### Sheet topology

- A **root sheet** (`<id>.kicad_sch`) contains one `(sheet …)` symbol per page, each pointing at a child `.kicad_sch` via `Sheetname` / `Sheetfile` properties, plus the root `(sheet_instances …)`.
- The **controller gets its own hub page** (`<id>-controller.kicad_sch`): the MCU symbol with a label on every pin that participates in a connection.
- **Each component gets its own page** (`<id>-<refdes>-<slug>.kicad_sch`): the component symbol with a label on each connected pin.
- The root never carries device symbols — only the sheet symbols that compose the hierarchy. KiCad's hierarchy navigator then shows a clean tree (controller + one node per device).

### Connectivity: global labels

Inter-page nets connect via **`global_label`** placed on each connected pin. A `global_label` joins every pin sharing its text **across the entire hierarchy**, regardless of sheet — which is exactly the hub topology (controller pin ↔ device pin, same net name → same net). This avoids the sheet-pin / hierarchical-label plumbing (which would require wiring sheet pins on the root between every pair of sheets) while still giving page-per-component structure.

- `global_label` is a **new node** the [src/lib/kicad/](../../src/lib/kicad/) layer must emit (today it only has `hierarchical_label`). It is added with a symmetric reader/builder + round-trip test, mirroring the existing `schematic.ts` pattern.
- Net names reuse the existing [project-to-kicad-labels.ts](../../src/features/export/project-to-kicad-labels.ts) `netName()` scheme (e.g. `SPI1_SCK`, `UART_TXD`, `USB_DP`). The per-pin placement math (`addPosition`, mil-grid alignment) is reused; only the node type changes from hierarchical to global, and the placement target moves to the device's own page.

### Project linkage (the "not linking" fix)

Emitted for **every** generated project, independent of topology:

- `(sheet_instances (path "/" (page "1")))` on the root, and `(page "N")` entries for child sheets via their root sheet symbol's instance path.
- A per-symbol `(instances (project "<projectName>" (path "/<root-uuid>[/<sheet-uuid>]" (reference "<refdes>") (unit 1))))` block on each placed symbol, replacing the empty `(symbol_instances)`.
- Reference designators assigned deterministically: `U1` = controller, then `U2…` for components in project order (refdes persisted on the component record so re-export is stable).
- `.kicad_pro` carries the real project name and the sheet list so the project owns the hierarchy.

## Deferred

Tracked here so they are not silently dropped, but **out of scope for the first working slice**:

- **Support parts on the component page** — decoupling caps, I2C pull-ups, series resistors, crystal load caps, etc., placed on the same page as the device they serve. Needs catalog metadata (recommended support parts per device) that does not exist yet.
- **Power/ground distribution** — power-flag / power-symbol generation and a power page.
- **Wire generation** — labels are the connection mechanism; explicit `(wire …)` routing stays out (consistent with the prior roadmap stance).
- **Sheet auto-layout** — first cut places symbols + labels at deterministic coordinates; prettier per-sheet layout is later.

## Consequences

- The exporter goes from one file to **N+2 files** (root + controller + one per component). `buildKicadBundle`'s return map already supports arbitrary filenames; the Tauri writer already writes each map entry atomically next to `project.json`.
- A `global_label` primitive is added to the KiCad layer (small, tested).
- KiCad opens the project with bound references, page numbers, and real nets — the three current defects are closed.
- Larger generator surface; covered by unit tests per file plus a fixture round-trip, matching the existing `src/features/export/*.test.ts` and `src/lib/kicad/*.test.ts` style.

## Alternatives considered

- **Fix the single flat sheet in place** (instances + swap hierarchical→global labels). Smallest change and would make export _work_, but does not deliver the page-per-component goal. Viable as an interim if the multi-sheet work needs to land in stages.
- **Flat multi-page, no root hierarchy.** One page per component connected only by global-label name, no root sheet symbols. Simpler to generate but gives no project tree in KiCad's hierarchy navigator and no single entry sheet.
- **Hierarchical labels + sheet pins (true hierarchy plumbing).** The "correct" hierarchical-design idiom, but for a hub topology it requires generating sheet pins on the root and wiring them between sheets — materially more nodes and layout for no connectivity benefit over global labels.

## Implementation slices

In order; each a single focused PR:

1. `feat/kicad-global-label` — add the `global_label` node (reader + builder + stringify round-trip test) to `src/lib/kicad/`.
2. `feat/kicad-instances-and-sheet-instances` — emit per-symbol `(instances …)` + root `(sheet_instances …)`; assign + persist reference designators; populate `.kicad_pro`. Makes the **current single-sheet** export bind correctly (interim win, item 1 alternative).
3. `feat/kicad-controller-hub-page` — split the controller onto its own child sheet with global labels on used pins; emit the root sheet + one `(sheet …)` symbol.
4. `feat/kicad-component-pages` — one child sheet per component with the component symbol + global labels; root gains a `(sheet …)` per device.
5. `feat/kicad-export-smoke` — KiCad 9 open test of a multi-device project: references bound, pages present, nets formed (ratsnest/ERC clean for the modelled nets).

Catalog/schema changes (support parts) are **not** part of these slices and will get their own ADR when tackled, per the catalog schema rule.
