# Ward-aligned light theme

The learning app uses the ward portal's IBM Plex Sans Thai typography (headings and
controls; the Looped cut for reading), paper-white canvas, hairline borders, square
corners without shadows, and one blue for actions. It is light by default; no additional
theme switch is needed.

## Interface tokens

Defined under `theme.extend.colors.ui` in `tailwind.config.ts`:

| Token | Value | Use |
| --- | --- | --- |
| canvas | #f7f8fa | Page background, matching the portal |
| surface | #ffffff | Cards, menus and form controls |
| muted | #eef1f6 | Secondary panels and hover surfaces |
| border | #dde1e8 | Separators and card boundaries |
| heading | #101114 | Headings and selected labels |
| text | #2a2d34 | Body text |
| subtle | #5a6170 | Supporting text |
| brand | #004cff | Primary actions, links and keyboard focus |
| brandHover | #0037ba | Primary action hover |

Use dark amber, rose, violet and emerald text on pale status backgrounds.
Do not reuse bright `med` text colors on white UI surfaces.

## Teaching visuals

The `med` palette and authored anatomical/data colors remain available for
medical visualizations. CT images, the arterial canvas and the microcirculation
diagram retain dark backgrounds so their image details and vessel colors remain
legible. The CT viewer has an explicit dark color scheme and light text; its
controls must not inherit the surrounding light theme. Artery labels use white
badges and dark text.

The CT viewer spans its panel width, with teaching indices below it, to avoid
nested desktop columns squeezing the image and its controls. The desktop sidebar
scrolls independently when the window is short.

Both fonts use the same Google Fonts provider as the portal, with system-font
fallbacks. Reduced-motion preferences and keyboard focus outlines are retained.
