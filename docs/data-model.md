# Data model

The model is made of people, unions and filiations. Schemas live in
`packages/protocol` (zod); the rules over them (validation, kinship, layout
input) in `packages/core`.

## Entities

**Person** — `id`, given names, surname, birth surname, sex (`female`,
`male`, `unknown`), birth and death (each an _occurrence_: a fuzzy date and a
place, both optional; a death with neither says "died, details unknown"),
`livingOverride`, notes, portrait photo id, their _ink_ (the colour chosen for
their sticker, one of the album's eight or any hex colour, `null` to follow whoever they hang from, else their branch:
`familyInks` works it out), and their _place_: where their card
stands once the family arranges its tree by hand (`null` until then, and for a
person stored before places existed). The first move records everyone's place
along with it, so from then on nobody moves unless someone moves them; whoever
is added later stands by their closest relative until the next move records
them too. Places are shared: the whole family sees and prints the same
arrangement. Living is derived (no death and
born less than 110 years ago, or no birth date at all) unless overridden.

**Union** — two partners (the second may be unknown), `kind` (`marriage`,
`pacs`, `partnership`, `unknown`), start occurrence, end (`separation` or
`divorce` with its occurrence, or none — a death ends it implicitly). Partners
are fixed for the union's life. A person has any number of unions, ordered by
start date.

**Filiation** — a child, a parent, and a `kind`: `birth`, `adoption`, `step`,
`foster`, `unknown`. A child links to a union through two filiations to its
partners; a single parent is one filiation. Half-siblings fall out of this
(one shared parent), never stored.

**Life event** — what else happened to a person: baptism, burial, or other
with a label; an occurrence. Birth and death sit on the person, marriage and
divorce on the union.

**Fuzzy date** — a calendar point (`{ precision: 'year' | 'month' | 'day',
year, month?, day? }`) with a qualifier `exact | about | before | after`, or
`between` two points. Sorting and age computation use the earliest plausible
day (the day before a "before", the day after an "after"); display says the
qualifier ("vers 1880"). A warning fires only when no reading of two dates can
make them plausible, an "about" stretching two years either side.

**Photo** — id, owner person (optional), caption, date, its framing on a
sticker (`null` is centred; a photo stored before framing existed reads as
`null`), the full image and a thumbnail (see storage in
`docs/architecture.md`). The framing is the photo's, so a portrait given up
and taken back keeps it.

## The change log is the source of truth

Every write is an **operation** — `<entity>.create | update | remove` for
unions, filiations, life events and photos, `person.create | update | bin |
restore | remove`, and `group` for several applied all-or-nothing — appended to
the family's log with `revision`, author (the person picked in "Who are you?",
a typed name, or `anonymous` when the visitor never said) and timestamp. An update carries the before and after values
of the fields it changes; a removal carries the whole entity. Inverting one
swaps them, so any operation followed by its inverse leaves the family as it
was (tested over the demo family).

Deleting a person **bins** them: every link is kept, the person is hidden, and
restoring brings them back whole. `person.remove` exists only to undo a
creation while nothing links to the person yet.

- The current state is a projection of the log, kept materialised in tables
  for reads; replaying the log rebuilds it exactly (tested).
- Undo = a new operation that applies the inverse; nothing is rewritten.
- Restore to a moment = inverse operations back to that revision, as one
  grouped operation, itself undoable.
- The client never posts an inverse: it names the entries to take back
  (`POST …/undo`) or the revision to restore (`POST …/restore`, keeper only,
  refused as a conflict if the family moved since the preview), and the server
  builds the operation from its own log (`packages/core/src/history`). The new
  entry carries a `cause` naming what it takes back; an edit's is `null`. An
  undo or a restore that is itself taken back takes nothing back any more.
- An entry cannot be taken back alone while a later, still-acting entry builds
  on it: one writes the same field of the same entity, one creates, removes,
  bins or restores it, or the later one links to an entity it created
  (`laterDependents`, transitive). The client offers to take them back
  together. Only a keeper may take back a restore.
- Concurrency: a write carries the revision it was based on; per-field last
  write wins, and the history shows both values. Structural conflicts (a person
  deleted while someone edits them) are rejected with a typed error and the
  client refetches.
- The server records what it holds, not what the client says: before applying
  an edit it rewrites the edit's `before` and a removal's entity from its own
  state (`recordOperation` in `packages/core`). A batch posted together is one
  log entry (a `group` when it has several parts), so one undo takes back the
  whole gesture.
- A refused edit made against the latest revision answers the refusal (422,
  the client's to fix); one made against an older revision answers
  `revision_conflict` (409): the family moved, reload and retry.
- **Erasure is the one exception to "nothing is rewritten"**, for a relative
  who asked the publisher to be taken out (`/legal`).
  `DELETE /api/families/:familyId/persons/:personId`, with the Worker secret
  `ADMIN_KEY` as the bearer token, rewrites the log as if the person had never
  been entered:
  - every operation on them, and on their unions, filiations, events and
    photos, goes, groups included, and so does an entry left with nothing;
  - what they signed is signed by a person no longer in the tree;
  - their photos' files are deleted;
  - revisions keep their numbers, and the next one never reuses an erased
    number.

  The state is then rebuilt from the new log, so replay still matches. Their
  name typed as free text in someone else's notes stays: a keeper fixes that.
  A client open at that moment keeps the old tree until it reloads.

## Rules core must enforce

- No one is their own ancestor (cycle check on every filiation write).
- At most two `birth` parents per child.
- Brothers and sisters are tied through parents. A person with none in the
  tree takes their sibling's; when neither has any, both become children of
  one person recorded with nothing known, drawn as an unknown slot to fill.
- A union's partners are two distinct people.
- No new link (union, filiation, event, photo) points at a person in the bin.
- A photo used as someone's portrait cannot be removed.
- Dates: a child born before a parent's birth, or a death before a birth, is
  allowed but flagged (old records are wrong; the tool warns, never blocks).

## Kinship

Given two people, find the closest common ancestors through `birth` and
`adoption` filiations, and name the relation in French and English: generation
distance on each side → parent, grand-parent, oncle/tante, cousin germain,
cousin issu de germain, petit-cousin… Pure function in `packages/core/kinship`
(`kinshipBetween`, then `describeKinship` per language), table-tested on the
fixture family.

- **Partner before blood.** Two people in a union are named as partners first,
  even when they also share an ancestor.
- **Half** ("demi-") is read the way the person sheet reads it: the two people
  do not share the same set of kin parents.
- **In-law** ("par alliance", "beau-", "belle-") allows exactly one union
  crossing on the path; two crossings name no relation.
- **Step and foster** filiations are crossings too: going through one shifts the
  relation by a generation instead of counting as blood.
- **Uneven cousins.** French has no compact word, so the sentence goes through
  the link person ("le cousin germain de votre père"); English says "once
  removed", "twice removed".
- Gendered from the person's sex, neutral when it is unknown.
- The screen reads `?from=&to=` on the tree to light the path between the two.
