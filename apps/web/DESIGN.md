---
name: Arbor
description: A shared family tree laid out as a collector sticker album that every relative helps complete.
colors:
  paper: "oklch(0.968 0.006 235)"
  paper-2: "oklch(0.938 0.010 235)"
  paper-deep: "oklch(0.905 0.012 235)"
  ink: "oklch(0.24 0.035 262)"
  ink-soft: "oklch(0.42 0.030 262)"
  line: "oklch(0.32 0.035 262)"
  ghost: "oklch(0.60 0.025 250)"
  ghost-soft: "oklch(0.84 0.014 245)"
  sticker: "oklch(0.995 0.002 95)"
  sticker-edge: "oklch(0.88 0.008 245)"
  shadow-ink: "oklch(0.22 0.04 262)"
  matte: "oklch(0.55 0.005 260)"
  focus: "oklch(0.48 0.17 262)"
  warn: "oklch(0.47 0.11 65)"
  warn-bg: "oklch(0.95 0.05 85)"
  action: "oklch(0.24 0.035 262)"
  on-action: "oklch(0.985 0.004 235)"
  cover: "oklch(0.53 0.19 32)"
  mark: "oklch(0.53 0.19 32)"
  on-cover: "oklch(0.99 0.004 80)"
  g1: "oklch(0.80 0.14 82)"
  on-g1: "oklch(0.26 0.05 70)"
  g1-ink: "oklch(0.47 0.10 70)"
  g2: "oklch(0.53 0.19 32)"
  on-g2: "oklch(0.99 0.004 80)"
  g2-ink: "oklch(0.49 0.18 32)"
  g3: "oklch(0.49 0.10 165)"
  on-g3: "oklch(0.99 0.004 80)"
  g3-ink: "oklch(0.44 0.09 165)"
  g4: "oklch(0.47 0.15 262)"
  on-g4: "oklch(0.99 0.004 80)"
  g4-ink: "oklch(0.45 0.15 262)"
  g5: "oklch(0.47 0.16 350)"
  on-g5: "oklch(0.99 0.004 80)"
  g5-ink: "oklch(0.45 0.16 350)"
typography:
  display:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(2.875rem, 0.875rem + 5vw, 5rem)"
    fontWeight: 800
    lineHeight: 0.92
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(1.75rem, 1.0441rem + 1.7647vw, 2.5rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.01em"
  title:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.04em"
  label:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.05em"
  numeral:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.02em"
    fontFeature: "tnum, lnum"
  body:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.5
  body-small:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.35
  name:
    fontFamily: "Atkinson Hyperlegible, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.1
rounded:
  art: "4px"
  sticker: "7px"
  control: "8px"
  frame: "10px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  2xl: "32px"
  3xl: "48px"
  section: "88px"
components:
  button-primary:
    backgroundColor: "{colors.action}"
    textColor: "{colors.on-action}"
    typography: "{typography.name}"
    rounded: "{rounded.control}"
    padding: "0 22px"
    height: "52px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.name}"
    rounded: "{rounded.control}"
    padding: "0 22px"
    height: "52px"
  button-cover:
    backgroundColor: "{colors.on-cover}"
    textColor: "{colors.cover}"
    rounded: "{rounded.control}"
    padding: "0 28px"
    height: "60px"
  icon-button:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    size: "44px"
  field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.frame}"
    padding: "0 12px"
    height: "56px"
  sticker:
    backgroundColor: "{colors.sticker}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sticker}"
    padding: "5px"
    width: "112px"
    height: "186px"
  ghost-slot:
    backgroundColor: "{colors.paper-2}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.sticker}"
    padding: "8px"
  generation-band-head:
    textColor: "{colors.on-g3}"
    backgroundColor: "{colors.g3}"
    typography: "{typography.title}"
    padding: "7px 22px 7px 10px"
  relation-pill:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "3px 9px"
  verify-tag:
    backgroundColor: "{colors.warn-bg}"
    textColor: "{colors.warn}"
    rounded: "3px"
    padding: "2px 4px"
---

# Design System: Arbor

## Overview

**Creative North Star: "The Family Sticker Album"**

Genealogy is collecting. The family is a French collector sticker album that every relative helps complete: each generation is a spread under its own coloured band, each person is a glossy sticker pressed into a slot printed on matte paper, and a missing ancestor is a printed outline, waiting, never a hole. Slots carry no number: the album's order is its generations, and a number would rank relatives against each other. The whole system is built from the materials of that object: cool matte paper, varnished stickers that stand proud of the page, bold clipped section bands, condensed numbers, and a vermilion cover.

The audience is a retiree on an old phone, and relatives who visit a few times a year. Density is low and targets are large: nothing interactive is smaller than 44px, the main action is 52px tall (60px on the cover), reading text is 18px, and phone views never go under 16px. Everything that carries meaning (death, relation kind, uncertainty, absence) is carried by shape and words as well as colour, because the printed sheet is often black and white and the eyes reading it are not always young.

The world is playful in its materials and sober in its behaviour: one motion, flat paper everywhere except the stickers themselves.

**Key Characteristics:**

- Matte cool paper with glossy stickers as the only raised objects.
- Eight inks (ochre, vermilion, green, blue, magenta, brown, orange, violet), and whatever colour a family picks for someone, used as identity, never as decoration or status.
- A slot for everyone recorded, even with nothing known of them: a dashed outline with an invitation.
- Two voices: condensed uppercase Barlow for structure and numbers, Atkinson Hyperlegible for anything read.
- Relation kinds told by line style plus a word, never by colour.
- One signature motion: a sticker pressing into its slot.

## Colors

A cool, blue-grey matte paper and navy ink carry every screen; eight saturated inks and a vermilion cover supply all the colour, each with its own readable "on" and "ink" partners.

### Primary

- **Album Vermilion** (`cover`, same value as `g2`): the album cover. The landing page surface, the tree mark next to the family name in app bars and the first-visit screen. It is the brand; outside the cover it appears only as the mark or as the generation-2 ink.
- **Navy Ink** (`action`): primary buttons in light theme. In dark theme `action` switches to Generation Ochre (`oklch(0.82 0.14 82)`) with navy text, so the main action always reads as the brightest solid on the page.

### Secondary: the inks

Each ink `gN` has three tokens: `gN` (the band and sticker art fill), `on-gN` (text on that fill), `gN-ink` (the hue darkened to pass as text on paper: band titles on phone, counts). Five paint the generation bands; all eight paint the stickers, one colour per branch of the family. Components receive them through the scoped `--gc`, `--on-gc`, `--gc-ink` properties set by a `.gN` class.

- **Generation Ochre** (`g1`): the oldest generation; also the text-selection colour and the "on" state of switches.
- **Generation Vermilion** (`g2`).
- **Generation Pine** (`g3`): also the current-tab fill in the tree navigation and the phone spread bar.
- **Generation Ultramarine** (`g4`).
- **Generation Magenta** (`g5`): the youngest; the welcome screen tint.
  A sixth or later generation cycles back to `g1`.
- **Branch Brown** (`g6`), **Branch Orange** (`g7`), **Branch Violet** (`g8`): stickers only; a ninth branch cycles back to `g1`.

### Tertiary

- **Check Amber** (`warn` on `warn-bg`): the "date à vérifier" tag stuck on a sticker corner. The only status colour in the system.

### Neutral

- **Matte Paper** (`paper`): the page. Never pure white.
- **Shaded Paper** (`paper-2`): hover fills, ghost-slot fill, scrollbar track.
- **Spine Paper** (`paper-deep`): the deepest recess (browser chrome, dark-mode wells).
- **Sticker White** (`sticker`): the sticker stock; the only near-white surface.
- **Sticker Edge** (`sticker-edge`): the 1px die-cut edge around every sticker.
- **Navy Ink** (`ink`) and **Faded Ink** (`ink-soft`): text and secondary text.
- **Line Ink** (`line`): relation lines and pill borders in the tree.
- **Printed Outline** (`ghost`) and **Faint Outline** (`ghost-soft`): dashed ghost slots, control borders, dividers and the printed slot frames.
- **Matte Grey** (`matte`): mixed 58% into an ink to dull a deceased person's sticker art.
- **Shadow Ink** (`shadow-ink`): the base of every shadow, always applied through `color-mix` at a stated strength.
- **Focus Blue** (`focus`): the 3px focus outline, which closes in on the control it lands on, and the guides of a card moved by hand; ochre in dark theme.

Dark theme (`prefers-color-scheme: dark` unless `data-theme="light"`, or `data-theme="dark"`): the paper becomes deep navy (`oklch(0.205 0.028 262)`), stickers become a raised navy (`oklch(0.300 0.030 262)`), inks lighten to around L 0.73 with dark navy text on them. The printed sheet (`.paper-light`) forces the light palette with pure-white paper whatever the screen theme.

### Named Rules

**The Branch Ink Rule.** On a sticker an ink means "this branch": people who share the same forebears, with whoever married in, wear one colour until someone chooses another at the head of the person's sheet: any colour at all. A chosen colour goes down to partners and descendants, except those who have their own. On a band an ink means "this generation" (ink at 9% into paper, top border at 55%). Never use an ink for status, emphasis or decoration.

**The Matte Means Gone Rule.** A deceased person's sticker loses its varnish and its halftone, its art is dulled toward `matte`, a thin ink rule sits over the caption, and the dates carry a "†". Death is never told by colour alone and never by removing the person from view.

**The Line Speaks Rule.** Relation kinds are told by stroke, not hue: plain 2px for birth, heavy 3.2px for marriage, heavy dashed 7/5 for a free union, two slashes for a divorce or a separation, a hollow double line for adoption, dotted for a step-child, faint short dashes in `ghost` for an unknown link. Every line kind appears with its French word in the legend, and union lines carry a word pill on the canvas, sat on the line between the partners.

## Typography

**Display Font:** Barlow Condensed (with Arial Narrow, sans-serif), weights 600 to 800.
**Body Font:** Atkinson Hyperlegible (with system-ui, sans-serif), 400 and 700.

**Character:** the condensed uppercase is the printed furniture of a sticker album: band titles, dates and labels, packed tight and loud. Atkinson Hyperlegible is the voice that talks to the reader, chosen for low-vision legibility; it carries sentences, buttons and given names.

### Hierarchy

- **Display** (800, clamp(2.875rem, 0.875rem + 5vw, 5rem), 0.92, uppercase): the cover headline only. The A3 print title uses the same voice at 104px.
- **Headline** (800, clamp(1.75rem, 1.0441rem + 1.7647vw, 2.5rem), 1, uppercase): band ribbons, a person's name at the top of their sheet (40px, 0.95), welcome and first-visit titles (40px).
- **Title** (800, 18 to 22px, 1, uppercase, 0.04em): generation band heads, group headings in the person sheet, the app bar family name (24px, 28px on desktop).
- **Label** (600 to 700, 16px, 1.2, uppercase, 0.04 to 0.08em): navigation tabs, fact labels, surnames on stickers, the "Compléter" action, phone frame captions.
- **Numeral** (700, 15 to 18px, tabular lining figures): dates, generation ranges, counts. Every number in the album uses tabular figures.
- **Body** (400, 18px, 1.5): running text, max 66 to 72ch. Lead text on the cover 21px/1.45.
- **Body small** (400, 16px, 1.35): secondary lines under names, notes, hints. The phone floor.
- **Name** (700, 16 to 24px, 1.1, Atkinson): given names on stickers and in relation rows; also button labels (18px/1.15).

### Named Rules

**The Two Voices Rule.** Anything read as a sentence, a button label or a given name is Atkinson Hyperlegible; anything that is a heading, a number, a date or a printed label is Barlow Condensed uppercase. Surnames are labels (uppercase, tracked); given names are names.

**The 16px Floor Rule.** On phone views nothing is smaller than 16px, including surnames, dates, the verify tag and the ghost-slot text. Smaller sizes (12 to 15px) exist only inside the zoomable desktop tree canvas and the print sheet, where stickers are scaled as a whole.

## Layout

The page is a 1320px max-width column with 24px gutters (16px under 640px); sections are spaced by 88px (64px on phone). Breakpoints are 1100px (two-column layouts stack, the cover spread stops tilting) and 640px (single column everywhere, compact header).

A family opens on its tree, on every screen: a canvas to pan, pinch and zoom, centred on the focus person at the stickers' own size; on a computer, “Toute la famille” and “Par générations” opened with no sheet show instead the whole tree fitted between the rails and the zoom column, never larger than the stickers' own size. However large the family, the tree zooms out until it shows whole: its stickers shrink to 6px tall at the farthest, still a mark in their generation's ink. It is drawn in rows, one per generation, oldest at the top, as on any family tree: stickers on the paper, the SVG relation lines and word pills underneath, nothing marking the rows. Touching a person opens their sheet, where every change is made: on a computer a side sheet laid over the canvas's right, the tree not moving an inch beneath it; on a phone a bottom sheet rising half way, the tree in sight above it and centred on them, every relative still drawn, swiped up to read the rest or down to close. One line stands over the canvas, the app bar: whatever does not fit it is in its menu. A slim row comes under it only when the tree has something to say: people hidden on this device, a lit kinship, people not placed yet, the demo's notice. The wheel zooms by a tenth per notch under the pointer, gliding from one notch to the next.

“Disposition” in the same menu says how the whole family is laid out: “Rangée”, the automatic rows, or “Libre”, where people stand wherever the family put them. The free layout is one for the whole family, and the tree opens on it, and prints it, once anyone has been moved. A press, of a mouse or a finger, rests on a card for a moment before the card comes along, so that panning the tree never moves someone by accident; the keyboard moves the focused card with Shift and the arrows. The card in hand rises on the picked-up shadow, its lines follow it live, it is pulled, from 10px away and in about a tenth of a second, over the middle of its children, under the middle of its parents or half way between two brothers and sisters, else into line with a row or column it nearly touches, or it sticks to the edge of a card it nearly meets, and nobody out of its way moves. A thin guide in `focus` says why it stopped there: dashed along the line it fell on, solid with a double tick on each of two equal distances, solid along a shared edge. Guides fade in and out under the stickers, never over a name, and keep their weight whatever the zoom. A child whose line would cross three other families' lines to reach their brothers and sisters has their parents drawn again over them, dashed like anyone drawn twice, where there is room; that copy follows the child and is not moved itself. A child standing within 32px of right under their parents' line hangs from it by one straight line, which meets their card a little off its middle: a small kink reads as a mistake. Partners stuck together, side by side or one above the other, say their union by touching: its words show only where they cover no name, and stay on the sheet. Ctrl+Z takes back the visitor's last change of the visit, whatever it was, and Ctrl+Y or Ctrl+Shift+Z brings it again; on a computer both stand among the canvas's tools, and an ink pill says what came of it for four seconds. Escape closes the side sheet. Alone, “/” goes to the search, “N” opens “Ajouter”, “+” and “-” zoom and “0” shows the whole tree; each button's tooltip ends with its key in brackets, and a field, a menu or a dialog keeps its own typing. On a computer the bar of tools is carried by its grip to any of the canvas's four edges, standing along the sides and lying along the top and the bottom: it turns in the hand as an edge pulls it, then glides against it in 260ms, each tool sliding to its new place. A press on the grip, or Enter, sends it to the next edge. The device remembers where it stands; the whole tree is fitted beside it, and the generations' names start clear of it. “Déplacer”, four arrows among the canvas's tools, opens a menu that says how to and offers three things; no line about it ever comes under the app bar. A phone's row of tools shows it in place of “Choisir qui afficher”, which stays in the menu. “Déplacer plusieurs personnes” ticks people one by one, or all those a frame drawn with the mouse touches (Shift draws it, and Shift or Ctrl ticks, without asking first); a small panel beside the tools, over them on a phone, counts them and holds the way out; holding one of them then moves them all, until “Terminé” or Escape. “Équilibrer” evens the tree out half way to the tidy one: people nearly level fall into line, partners stand a union's words apart, parents come over the middle of their children, and everyone keeps their side, their order and whoever they are stuck to; the whole tree glides there in 420ms, its lines along with it, and nothing is ever balanced unasked. “Tout ranger” gives everyone their automatic place back. Whoever the card in the hand covers, or comes within 16px of, slides aside along the row, 160ms, and pushes the next one in turn; people stuck edge to edge on purpose stay stuck. Changing the layout keeps the zoom and the person looked at where they were on screen, unless the whole tree was in sight, which is then fitted again.

Generations are a secondary reading, never the default. On a computer, "Par générations", a fourth choice of "Afficher" beside "Autour d’une personne", "Toute la famille" (the default) and "En liste", lays a full-width tinted band under each row, with a rail on the left (band head, year range, count). On a phone, "Page par page" shows one spread at a time around a focus person: parents strip above, the focus person large in the middle (160 by 200px) between their unions, children strip below, with a spread bar in Generation Pine for moving between spreads.

A slot is as tall as its width (the square art) plus its caption (`--slot-caption`): 112 by 186px by default, 104 by 173 on the cover spread, 132 by 224 in phone rows, 124 by 202 in the sheet hero.

Spacing is loose rather than a strict scale: 4, 8, 12, 16, 24, 32, 48 and 88px are the recurring steps, with 10, 14, 18 and 22 used inside components. Touch targets are 44px minimum, list rows 64 to 76px.

## Elevation & Depth

Hybrid: paper is flat and divided by 1px `ghost-soft` rules and tinted bands; only stickers, the primary button and floating panels are lifted. Every shadow is built from the `shadow-ink` token through `color-mix`, layered as a tight contact shadow plus a soft negative-spread drop, so depth reads as "a thing lying on paper", not as hovering cards.

### Shadow Vocabulary

Each shadow is a token holding the whole `box-shadow`, named by role in `_tokens.sass`:

- **Sticker** (`--shadow-sticker`: the die-cut edge, a contact shadow at 30% and a drop at 55%): every living person's sticker, together with a varnish gloss overlay (`linear-gradient(118deg, oklch(1 0 0 / 0.42) 0%, oklch(1 0 0 / 0.08) 22%, transparent 38%, transparent 78%, oklch(1 0 0 / 0.14) 100%)`).
- **Matte sticker** (`--shadow-sticker-matte`: the edge and a 26% contact shadow): deceased people; no gloss.
- **Far sticker** (`--shadow-sticker-edge`, the edge alone): distant relatives in the tree, flattened back into the page; their lines drop to 42% opacity.
- **Primary button** (`--shadow-button`, `--shadow-button-hovered`, `--shadow-button-pressed`; lifts 1px on hover, presses 1px down on active).
- **Floating panels**: `--shadow-popover` (a list under a field, a menu, a photo beside its sticker), `--shadow-dialog`.
- **Side sheet** (`--shadow-sheet`: `-24px 0 40px -30px var(--shadow-ink)`): the desktop person sheet sliding over the canvas.
- **Bottom sheet** (`--shadow-bottom-sheet`: the side sheet's shadow turned upward): the phone person sheet, 20px top corners and a grab handle, over a 14% veil.

### Named Rules

**The Stickers Stand Proud Rule.** Only stickers carry a gloss and a drop shadow. Bands, cards, lists, fields and panels are paper: flat, separated by rules and tints. If a new surface wants a shadow, it should either be a sticker or a floating panel.

## Shapes

Small, printed corners. Sticker art is 4px, the sticker itself 7px, the printed slot frame around it 10px (it peeks out 4px around the sticker in `ghost-soft`). Buttons and icon buttons are 8px, fields, union boxes and zoom controls 10px. Pills (relation words, the "Compléter" action, switches) are fully round.

Two silhouettes are the world's own. The **band**: section ribbons, generation band heads and spread heads are solid generation-ink blocks with the right edge cut on a slant (`clip-path: polygon(0 0, 100% 0, calc(100% - 22px) 100%, 0 100%)`, 12 to 22px cut depending on size). The **album cover**: a vermilion block with a binding on its left edge, shaped `6px 14px 14px 6px`.

Dashed 2px outlines in `ghost` always mean "empty, to fill": ghost slots, the photo drop slot, sheet add rows.

## Components

### Tree mark

Arbor's mark is an hourglass tree drawn in one 3-unit round stroke on a 32-unit grid: a trunk, a crown that branches upward (the descendants) and roots that spread downward (the ancestors), the genealogist's hourglass chart. It is one colour (`currentColor`): vermilion on paper (`mark`, lifted to a lighter vermilion in dark theme so a 3-unit stroke still reads on the dark bar), `on-cover` on the cover, black in print. The same paths serve the favicon, the iOS home-screen icon, the share card and the app bars (`TreeMark`); it stays legible at 16px because every stroke lands on a 2-unit pixel at that size.

### Buttons

Solid, tall, plain-spoken.

- **Shape:** gently rounded (8px), 52px tall, 22px side padding, Atkinson 700 18px, optional 24px leading icon.
- **Primary:** `action` fill with `on-action` text; one per view. On the cover, inverted: `on-cover` fill with vermilion text, 60px tall, 20px label.
- **Hover / Focus:** primary lifts 1px with a deeper drop; active presses 1px down. All transitions 160ms on the ease-out curve. Focus is the global 3px `focus` outline, offset 3px; it closes in on each control from a faded 14px loop over 200ms, so the eye follows it from one control to the next.
- **Ghost:** transparent with a 2px `currentColor` border; hover fills 8% of `currentColor`.
- **Link button:** underlined 700 text with an icon, 44px tall, for secondary paths ("J'ai déjà un arbre dans un logiciel").
- **Icon button:** 44px square, transparent, `paper-2` on hover.

### Sticker (signature)

The person. A `sticker`-white card (7px, 5px padding) inside a printed slot. The art is a square across the card's top (a face reads whole in it): the person's ink with a fine 5px halftone dot and a 1px inner rule in `on-gc`, holding a Barlow 800 monogram. A person's photo (in colour, or greyscale if the device chose it) covers it. Below, centred: given name (Atkinson 700), surname (Barlow 600 uppercase, tracked 0.08em, `ink-soft`), dates (Barlow 600 tabular, "†" before a death date). Variants: **deceased** (matte, see Colors), **open** (the bookmark ribbon, below), **far** (flattened). The person the tree is centred on carries no mark of their own: readers took one for a status nobody could explain. A **verify tag** (amber, Barlow 700 uppercase, rotated 4deg, alert icon) is stuck on the top-right corner when a date is inconsistent.

**Without the photos**, as every device starts, a sticker has no art at all, initials included: a 5px top edge in the person's ink over the names and the dates, 86px tall instead of 186px, the rows closer to match. A 14px camera in its corner marks who has a photo, shown beside the sticker (a 196px print with the name) while the pointer or the keyboard rests on it; a touch opens the sheet, which holds it. A mini sticker becomes a 6 by 40px stroke of the same ink, and a sheet's head keeps its sticker only for a photo. The bar's "Photos" switch brings the art and the photos back on every sticker, remembered on the device; the cards slide to their new places. On paper too: a tree printed without the photos, or with none to show, takes these low stickers, their names larger to be read from a wall, and no printed sticker ever carries initials.

### Bookmark ribbon

Marks the person whose sheet is open, on the canvas and on the sheet itself, the two ends of one bookmark. A 22 by 46px strip of `ink` tucked behind the sticker, its forked end standing 30px above the slot near its right edge, clear of the parents' line that lands in the middle; the slot's printed frame turns `ink`. On a mini sticker it shrinks to 14 by 26px. It covers nothing and moves nothing: the tree stays still when a sheet opens.

### Colour of a sticker

"Couleur", a ghost button with a swatch beside "Envoyer à compléter" at the head of the sheet: it dresses the tree, so it is no field of the person's form. It opens a 22rem popover: a shade square over a hue strip, 44px swatches of the colours the family wears already, what the colour reaches, then "Automatique" (back to the branch's) and "Terminé". The whole branch wears the colour while it is picked; closing the popover records it once, and Ctrl+Z takes it back. A picked colour shows as it is on the light paper and in print; on the dark paper its lightness never goes under 0.6, and the monogram on it is navy or white, whichever reads.

### Send a sheet

"Envoyer à compléter", a ghost button under the person's name in the sheet, for anyone who may change the tree. It opens a dialog: first "Ce que la personne recevra", the message as it lands in a chat (a `paper-2` bubble with the editable words and a link card carrying the ribboned mini sticker), then "Comment l’envoyer": the device's share sheet as the primary 72px way, "Copier le message et le lien", and "Montrer un QR code", which swaps the dialog's content for the code at 256px. The link is made by the app, the family key in its fragment, because the address bar no longer carries it.

### Ghost slot

Someone recorded with nothing known (no name, no date, no photo), like the parent two siblings share before anyone knows them: 2px dashed `ghost` outline, `paper-2` wash, "INCONNU" in Barlow 800, the hint "parent inconnu", and a round "+ Compléter" pill in `action`. The whole slot is the button, reached with the arrow keys like the stickers; hover darkens the outline to `ink`. It opens their sheet. A parent nobody recorded has no slot: a child with one known parent hangs from that parent alone, on screen and on paper, and the missing one is added from the child’s sheet.

### Add someone

One screen adds anyone, read as a sentence: "Prénoms", "Nom de famille", then "C’EST" over five whole tiles (L’enfant, Le parent, Le conjoint, Le frère ou la sœur, and, full width, Sans lien pour l’instant), then "DE" and the person, with "Changer". The sentence words are Barlow titles; the tiles are Atkinson 700 in 52px boxes, the chosen one filled with `action`. Below a rule, only what a tree needs at once: the year of birth, "Femme ou homme", and for a child or a parent the kind of link, preset to birth; a child of someone with a partner gets "Avec" (the partners' given names, then "Personne"). Typing a given name offers, under "DÉJÀ DANS L’ARBRE", up to three people already there with "Choisir": picked, the screen ties them instead of creating anyone. The button names what it does ("Ajouter Henri", "Relier Pierre Morel"). It opens from the tree's "Ajouter", next to the person in the middle, and from a sheet's empty slots; nothing on the canvas changes mode.

### Sheet add rows

Every group of a person's sheet (parents, brothers and sisters, unions, children) ends, for anyone who may change the tree, with a row the size of a relation row: a mini sticker's outline in 2px `ghost` dashes on `paper-2` holding a "+", and "Ajouter un enfant" in Atkinson 700 `ink-soft`. An empty group shows the row alone, so a sheet always shows what is missing.

### Unplaced tray

People tied to no one wait in a dashed tray under the tree's head ("PAS ENCORE PLACÉS"), as relation rows in one scrolling line; touching one opens their sheet, where they are tied to the family. The tray leaves once nobody waits.

### Generation band

Secondary: shown only on a computer's "Par générations" view, or on the phone's "Page par page" spreads. A full-width strip tinted with the generation ink at 9% into paper, a 2px top border at 55%. Its head is the slanted band block ("GÉNÉRATION 3") with the year range and a count in `gc-ink` below it.

### Relation lines and pills

SVG strokes in `line`, round caps (see The Line Speaks Rule). Union lines carry a pill: paper fill, 1.5px `line` border, Barlow 600 14px with the kind and year ("mariés 1957"); a dashed pill border for a free union. Between partners side by side the pill sits on the union line, in the middle of the gap, each word over its year; the gap is the widest pill plus 12px of line on each side, so a pill never hangs below the row where it could read as a child's line, and the children's line leaves from under it. An ended union says only how it ended, over the years it lasted ("divorcés 1956–1968"): a divorced couple is never called married; the two slashes stay on the line itself. A bracket joining partners further apart carries its pill on its top, on one line per moment.

### Inputs / Fields

- **Style:** 2px `ink` border, 10px radius, 56px tall, paper fill, 18px Atkinson text, leading search icon; placeholder in `ink-soft`. Picking someone in the tree's search keeps everyone drawn, closes in on them at the stickers' own size at least, clear of the sheet, and opens their sheet.
- **Suggestions:** a surname offers the ones the tree already holds as it is typed and still takes a new one; choosing someone lists everyone as soon as the field opens.
- **Date:** one frame, "JJ / MM / AAAA", typed or picked in the calendar its trailing button opens (month and year in two lists, 44px days, the chosen one in `ink`). The year alone is a date, so any part may stay empty.
- **Focus:** the 3px `focus` outline, offset 2px, on the whole field.

### Switch

52 by 30px track in `ghost-soft` with a `ghost` border and an `ink` knob; checked fills Generation Ochre and slides the knob 22px over 200ms.

### Navigation

- **Tree app bar:** one line, 57px tall, on every family page, on paper of its own and stuck to the top: "Mes arbres" (a house, back to the list of trees), the tree mark in vermilion, the family name in Barlow 800 uppercase, the search field, then 44px quiet buttons: the view (an eye, the current view's name and a chevron, over a menu of ticked views and "Choisir qui afficher"), "Photos" (filled with Generation Pine while on), "Imprimer", "Menu", and "Ajouter" in `action`. The menu holds everything else in labelled rows: share, what changed, the bin, settings, who the visitor is ("Vous êtes …", with "Changer" under it) and the legal notice. Short of 77rem the view button says "Afficher"; short of 66rem the buttons keep their icons alone, "Ajouter" its word; short of 48rem the tree mark stands for the name. Family pages have no footer.
- **Phone tree:** below 30rem of width, the bar keeps the house, the family name and the menu, the search on a line of its own under them; the menu opens with the views, "Choisir qui afficher" and "Montrer les photos", and holds printing. One bottom toolbar carries the canvas's tools in one row ("Ajouter", choose, zoom in, zoom out, recentre, see the whole tree), 44px targets on paper under the `ghost-soft` rule, padded by the bottom safe area; an open person sheet rises over it. "Page par page" and "En liste" have no canvas, hence no toolbar: the spread keeps its Pine bar at the top.
- **Phone held sideways:** below 30rem of height, the bar is the computer's, its buttons as icons, and the canvas's tools lie in one row over its top. What the canvas shows keeps clear of that row: a person centred sits in the largest part it leaves, under the stickers' own size when that part is shorter than a sticker, and "Voir tout l’arbre" fits the whole tree beside the row or under it.
- **Segmented group:** a choice among a few in a form (1.5px `ghost` border, 10px radius, 4px inset); tabs in Barlow 700 uppercase `ink-soft`, the current one filled with Generation Pine.
- **Phone spread bar:** Generation Pine bar with previous / next icon buttons and the generation title in Barlow 800.

### Relation row

A 68px row in the person sheet: a mini sticker (48 by 60), the name in Atkinson 700 18px, the relation in `ink-soft` 16px, a 40px line sample showing the relation kind, a chevron. Unions group their rows in a 10px rounded `ghost-soft` box headed by the union line and its dates.

### Motion

One motion: when a person is added, their sticker presses into its slot (starts lifted 16px, tilted -3.5deg, scaled 1.07 with a deep shadow; overshoots to 0.985; settles), 560ms on `cubic-bezier(0.16, 1, 0.3, 1)`. It is switched off under `prefers-reduced-motion`. Everything else is a 160 to 200ms state transition, the focus ring's arrival included.

Between the tree and a sheet, the sticker travels (`PersonTravel`, one `person-${id}` name on every place a person stands). On a computer the sticker touched lifts off the tree and lands in the sheet's head, 350ms on `--ease-out`, while the sheet slides in from the right underneath it; another person touched trades places, the old sticker going back into the tree as the new one comes out; closing folds the sheet out to the right and the sticker back into its slot. On a phone the bottom sheet rises over the tree, which glides up to keep the person in sight, and sinks again as it closes. Closing is a step back in the history, which React renders with no view transition and which cuts a running one short, so the sheet folds away in a transition of its own first and the address follows once it has (`family-tree-page.tsx`). From an open sheet, another person's takes its place in the history, so closing always lands on the tree. The appearance setting opens the new scheme as a circle from the choice pressed. Past 60 people the stickers no longer travel from one view of the tree to another, which took the browser seconds.

### Waits

A wait shows the skeleton of the screen to come, one file beside each page (`foo-page-skeleton.tsx` + `.sass`): its regions at their real sizes, the labels the app already knows written for real, everything the server owes drawn as a bone with a slow sheen (`@adrienlcp/styles/skeleton`, still under reduced motion), and a press drawn as a disabled button. Under 250ms nothing new shows: the screen being left stays up and the link or button that started the wait dims to 0.7 (`data-pending`). Past it the skeleton fades in, `WaitingStatus` says the wait to a screen reader, and the loaded page cross-fades into the same boxes through a `<ViewTransition>`; a page reached through a skeleton shows its own in-page skeletons (change log, keeper settings, print fonts) at once, so the two read as one wait. A skeleton draws only blocks its screen will have: a page the same for everyone (the legal notice, the cover, the print options it opens on) is drawn whole, and where the data on its way decides the shape (the bin's people, the people to pick on "Who are you?", the tree's drawing, one person's history) the wait is said in words, muted, where that content will stand, and those words leave first as the page arrives. A photo frame is a bone until its picture arrives, and the picture fades in.

A change drawn by the device itself (another view, another layout, a sheet over a large tree) keeps the tree up and says "L’arbre se dessine…" on an ink pill over its top, with a ring turning on its own layer, once the change has taken long enough to wonder.

## Do's and Don'ts

### Do:

- **Do** give every recorded person a slot, even one nothing is known of: a dashed `ghost` outline with "Inconnu" and a "Compléter" action.
- **Don't** draw a slot for a parent nobody recorded: a family with one parent is a whole family.
- **Do** colour a person only by their branch or the colour the family chose for them (`inkPaint`, `.g1` to `.g8` or `.picked-ink`), through `--gc`, `--on-gc`, `--gc-ink`.
- **Do** mark the deceased with all four signs: matte sticker, dulled art, ink rule over the caption, "†" in the dates.
- **Do** tell relation kinds by stroke style and a French word, and keep the legend on every printed sheet.
- **Do** use tabular lining figures for every number and date.
- **Do** keep targets at 44px minimum, primary actions at 52px, and phone text at 16px minimum.
- **Do** render the print sheet on the forced light palette, and check it in greyscale: every meaning must survive black and white.

### Don't:

- **Don't** number the slots or the people: an order among relatives reads as a ranking.
- **Don't** print a person's generation number ("génération 3") anywhere but the generation views: on a sheet, a list or the printed tree it reads as a rank too.
- **Don't** use an ink for status, warnings or emphasis; amber `warn` is the only status colour.
- **Don't** put a gloss or drop shadow on anything that is not a sticker, the primary button or a floating panel.
- **Don't** tell a relation kind, a death or an absence by colour alone.
- **Don't** set sentences, buttons or given names in Barlow Condensed, or headings and numbers in Atkinson.
- **Don't** add motion beyond the sticker press, the sticker travelling between the tree and its sheet, short state transitions, the theme's circle, the ring of a tree being drawn and the skeleton's sheen and cross-fade.
- **Don't** use pure white for the page; pure white is reserved for the printed sheet and the sticker stock.
