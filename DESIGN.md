# Durham teacher application design

## Direction

An editorial, academic feel rather than a generic admin form. Deep royal navy, warm gold
accents, and a soft canvas give the school an established, trustworthy tone. Fraunces (serif)
carries the hero and section titles; DM Sans keeps the interface compact and readable. Both
fonts are self-hosted in `assets/fonts`.

## Layout

The page uses a 1152px maximum content width. At `lg` (1024px+) the form sits beside a
262px sticky rail containing progress, the eight-step history, and a privacy/help card.
Below `lg`, the rail becomes a compact progress card above the form, and the action bar
becomes fixed above the device safe area. The action bar is in the card flow on desktop.

Form fields stack on phones and use two columns from `sm` (640px). Inputs are 46px tall with
14–15px text, 12px radii, and a soft focus ring. Choice controls and declaration statements
are card-like targets so radio and checkbox states are obvious.

## Components

- **Hero:** navy gradient with a masked grid, monogram, safeguarding badge, and three
  practical chips (sections, time, privacy).
- **Stepper:** completed steps show a check, the current step is highlighted, and future
  steps stay locked until reached. On mobile, progress is condensed to a bar and percentage.
- **Form card:** numbered section badge, display-serif heading, section rules with gold
  markers, and generous vertical rhythm.
- **Inputs:** `.input`, `.choice`, `.declaration`, `.field-error` live in `src/input.css` as
  Tailwind component classes. Invalid states add a red ring and an icon-led message.
- **Repeatable cards:** tinted sub-panels with clear add/remove actions.
- **Success state:** seal-like check, gradient hairline, three clear routes (download,
  print, edit), and an explicit next step.
- **Print:** A4, 40/60 label-value rows, no app chrome, headings kept with their rows.
  Declaration statements print full width with the agreed answer appended.

## Behaviour

Validation is custom rather than native so each section can validate in place. A first pass
validates the current step; final submission rechecks every step and moves to the first
invalid one. Conditional containers are hidden and their controls disabled so drafts and JSON
never include irrelevant answers. Drafts are explicit and local-only; the interface says so
in the sidebar and status line.

## Breakpoints

| Width | Layout |
| --- | --- |
| `< 420px` | Compact action labels, 1-column fields |
| `420–639px` | Full action labels, 1-column fields |
| `640–1023px` | 2-column fields, fixed action bar |
| `1024px+` | Sticky progress rail, in-card action bar |

Reduced-motion preferences remove panel animation and smooth scrolling. Focus-visible rings
are consistent across links, buttons, radio cards, and declaration cards.
