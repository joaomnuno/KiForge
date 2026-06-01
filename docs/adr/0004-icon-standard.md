# ADR 0004 — Icon standard: React Icons Feather set behind local wrappers

- **Status**: Accepted
- **Date**: 2026-06-01
- **Builds on**: [ADR 0001 — UI primitives: Radix UI + existing tokens](0001-ui-primitives.md)

## Context

KiForge previously kept small hand-authored SVG icons in `src/components/ui/icons.tsx`.
That worked for a small prototype, but the icon set had two problems:

1. The metaphors were uneven. Some icons were universal (`+`, search), while others were bespoke enough to read less clearly in navigation and toolbar controls.
2. Every new icon required another hand-authored SVG path, making consistency a manual burden.

The app needs a recognizable, stroke-based icon language that fits the existing dark desktop-tool UI without introducing a broader component framework.

## Decision

Adopt **React Icons** as the approved icon source and use the **Feather** pack (`react-icons/fi`) as the default KiForge icon style.

All app code imports semantic icon aliases from `src/components/ui/icons.tsx`.

Application code must not import from `react-icons/*` directly. The wrapper owns:

- icon pack selection
- default sizing
- `aria-hidden` defaults for decorative icons
- semantic names such as `GearIcon`, `LibraryIcon`, `CpuIcon`, and `KebabIcon`

The default icon size is `18px`, with small inline icons allowed to set `width` / `height` at call sites. Icons inherit `currentColor`; color remains controlled by CSS tokens and component states.

## Standard Mappings

| KiForge alias         | React Icons source | Intended use                         |
| --------------------- | ------------------ | ------------------------------------ |
| `FolderIcon`          | `FiFolder`         | Projects / folders                   |
| `GridIcon`            | `FiGrid`           | Templates / grid views               |
| `LibraryIcon`         | `FiBookOpen`       | Catalog and library navigation       |
| `GearIcon`            | `FiSettings`       | Settings controls                    |
| `SearchIcon`          | `FiSearch`         | Search inputs                        |
| `ChipIcon`, `CpuIcon` | `FiCpu`            | Controllers, MCUs, hardware identity |
| `MemoryIcon`          | `FiHardDrive`      | Memory / storage parts               |
| `SensorIcon`          | `FiActivity`       | Sensors and measurement parts        |
| `PowerIcon`           | `FiZap`            | Power-related parts                  |
| `RadioIcon`           | `FiRadio`          | Wireless / communications parts      |
| `DebugIcon`           | `FiTool`           | Debug tooling                        |
| `KebabIcon`           | `FiMoreVertical`   | Overflow menus                       |
| `PlusIcon`            | `FiPlus`           | Add/create actions                   |

## Accessibility Rules

- Icon-only buttons must provide an `aria-label` on the button.
- Icons inside labelled controls are decorative by default (`aria-hidden=true`).
- Do not use color alone to communicate state. Pair state with text, structure, or an accessible label.
- Do not use emoji for UI icons.

## Alternatives considered

| Option                                                   | Why not                                                                                                                       |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Continue hand-authored SVGs                              | Keeps dependency count lower, but icon quality and metaphor consistency depend on every contributor drawing compatible paths. |
| Use multiple React Icons packs freely                    | Convenient short term, but creates mixed visual weight and undermines a coherent product language.                            |
| Adopt a full icon package with direct imports everywhere | Works technically, but scatters implementation details and makes future pack changes app-wide.                                |
| Use a UI framework icon set                              | Too coupled to a broader visual system. KiForge already has CSS tokens and does not need another UI framework.                |

## Consequences

- `react-icons` is a runtime dependency.
- `src/components/ui/icons.tsx` becomes the single icon boundary.
- New icons should be added as semantic wrapper exports only when a real UI need exists.
- If Feather lacks a necessary domain-specific icon, either choose the closest universal metaphor or document a one-off custom SVG in this ADR before adding it.
