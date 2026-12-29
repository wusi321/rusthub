# RustRadar UI Design System

Data-tool aesthetic: restrained, dense where data lives, one focal point per
region. Rust Orange (`#f74c00`) is an accent only — primary actions, key
numbers, current state. No blue/purple gradients, no glow.

Tokens live in `frontend/src/index.css` (`@theme` + type classes). This
document is the contract; new UI should reuse tokens, not invent values.

## Radius ladder (size-mapped)

| Token | Value | Used for |
| --- | --- | --- |
| `--radius-xs` (`rounded-xs`) | 4px | chips, badges, tags |
| `--radius-sm` (`rounded-sm`) | 6px | segmented-control inner buttons, medal chips, small logo tile |
| `--radius-md` (`rounded-md`) | 8px | buttons, inputs, selects, nav links, icon buttons, logo tile |
| `--radius-lg` (`rounded-lg`) | 12px | cards, list containers, panels, segmented-control outer |
| `--radius-xl` (`rounded-xl`) | 16px | large panels, podium cards, CTA sections |

Rules:

- Different component sizes get different radii; same kind, same radius.
- Inner radius = outer radius − inset. Example: language switcher outer
  `md` 8px with 2px padding → inner buttons `sm` 6px; tab bar outer `lg`
  12px with 4px padding → inner tabs `md` 8px.
- Pills (`rounded-full`) are reserved for true circles/endpoints: avatars,
  status dots, progress-bar ends, numbered step circles. Buttons and tags
  are never pills.

## Spacing scale

Only **4 / 8 / 12 / 16 / 24 / 32 / 48px** (Tailwind `1/2/3/4/6/8/12`).

- Within a group < between groups (e.g. card internals 8–16px, sections
  48px apart, section heading 16px above its content).
- Text never touches card edges: card padding 16px (24px for large panels).
- No decorative whitespace: hero/section padding tops out at 48px.
- Documented exceptions: input icon offsets (`pl-9`/`pl-11`, alignment),
  badge vertical padding (`py-0.5`), status dot size, avatar sizes.

## Alignment & layout

- Titles, body, icons and buttons share a left baseline per region.
- Icons: 16px inline (`h-4`), 20px standalone/heading (`h-5`), stroke
  width 2 (Lucide default; 1.5 only for large empty-state glyph). Icon–text
  gap is 8px in buttons, 4px inside badges.
- Hierarchy by indentation: Explore subcategory filter is indented under
  category with a left rule.
- Not everything is an equal card: home stats and project-detail stats are
  divider data bands with one focal number; Trending uses cards, Recently
  Added uses list rows, categories use a compact index; rankings podium
  sits above a ranked list.

## Type hierarchy

Classes in `index.css`: `.type-page-title`, `.type-section-title`,
`.type-card-title`, `.type-body`, `.type-aux`, `.type-caption`,
`.type-number`.

- One visual focal point per region; bold is spent on titles and key
  numbers only (`font-semibold` for card titles/numbers, `font-bold` for
  page titles/logo/podium rank).
- Auxiliary text is muted but AA-readable: `zinc-500` on light,
  `zinc-400` on dark (never `zinc-400` on light for text).
- Numbers are `font-mono tabular-nums`, right-aligned in tables/rows or
  left-aligned in stat bands — consistently per surface.
- Title letter-spacing is tight (`tracking-tight`); body line-height 1.5+.

## Colour & decoration

- No gradients/glow by default. The hero radar is a faint monochrome SVG
  sweep with a radial fade mask — texture, not decoration.
- Icons do not get coloured tile backgrounds; plain Rust Orange or zinc.
- Single-layer borders; inner regions split with dividers, not nested
  cards. Explore filters sit in an unboxed column on desktop.
- Two soft shadows only: `--shadow-card`, `--shadow-raised` (neutral,
  low-opacity). Hover lift is 2px.
- State is never colour-only: status badges carry a dot + text, medals
  carry rank number + trophy/medal icon, notices carry an icon + text.

## Identity

- The home page is a data dashboard (left-aligned hero, stat band, mixed
  card/list/index rhythm), not a generic SaaS landing template.
- Real content only: every number comes from `data/published/*.json`;
  growth surfaces show "accumulating" until history exists.
- Brand, font stack and interaction style are shared across pages and
  both languages; motion is transform/opacity only and fully disabled
  under `prefers-reduced-motion`.

## The 25 rules, mapped

1. Size-mapped radius ladder (table above).
2. Inner = outer − inset (segmented controls).
3. No pill buttons/tags; pills only for circles/endpoints.
4. Same component kind, same radius everywhere.
5. Spacing restricted to 4/8/12/16/24/32/48.
6. Group-internal spacing < group-external (16 vs 48).
7. Card padding ≥16px; text never flush to edges.
8. Section padding capped at 48px; no filler whitespace.
9. Shared baselines for titles/body/icons/buttons.
10. Icon sizes 16/20, one stroke width, fixed icon–text gaps.
11. Indentation shows hierarchy (subcategory filter).
12. Mixed layouts: data bands, cards, list rows, index, podium.
13. One focal point per region (focal stat, podium #1, page title).
14. Bold reserved for titles/key numbers.
15. Auxiliary text muted but AA (`zinc-500`/`zinc-400` on dark).
16. Core numbers large, tabular, consistently aligned.
17. No blue/purple gradients or glow; radar is monochrome texture.
18. No coloured icon tiles.
19. No card-in-card; dividers instead of repeated borders.
20. Two soft neutral shadows.
21. State = icon/dot/number + text, never colour alone.
22. Dashboard-style home, not a landing-page template.
23. Style follows purpose: dense data tool, radar motif.
24. Real data only; honest accumulating/empty states.
25. One brand, font stack and interaction language, EN/ZH alike.
