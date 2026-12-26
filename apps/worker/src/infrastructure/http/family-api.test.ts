import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { issuedKeySchema } from '@arbor/protocol/access'
import type { Author } from '@arbor/protocol/change-log'
import { DEMO_FAMILY_ID, DEMO_FAMILY_KEY } from '@arbor/protocol/demo-family'
import {
  familyResponseSchema,
  familySettingsSchema
} from '@arbor/protocol/family'
import type { Operation } from '@arbor/protocol/operation'
import type { Person } from '@arbor/protocol/person'
import {
  API_ROUTES,
  apiErrorResponseSchema,
  changeLogPageSchema,
  erasedPersonSchema,
  keyListSchema,
  pathFor,
  storageUsageSchema
} from '@arbor/protocol/routes'

import { MAX_FAILED_KEY_CHECKS } from '@/domain/access/key-check-limit'
import { DEMO_WRITES_PER_NIGHT } from '@/domain/demo/demo-write-limit'

import {
  createTestApi,
  familyPath,
  TEST_ADMIN_KEY,
  TEST_JPEG
} from './api-test-harness'

const api = createTestApi()

/** Every one of the night's edits is a real round trip: seconds of work, longer when the other test projects share the machine. */
const A_NIGHT_OF_DEMO_EDITS_TIMEOUT_MS = 30_000

const AUTHOR: Author = { kind: 'named', name: 'Mamie Jeanne' }

const personNamed = (id: string, fields: Partial<Person> = {}): Person => ({
  birth: null,
  birthSurname: null,
  death: null,
  givenNames: 'Jeanne',
  id,
  ink: null,
  livingOverride: null,
  notes: '',
  place: null,
  portraitPhotoId: null,
  sex: 'female',
  surname: 'Morel',
  ...fields
})

const errorCodeOf = async (response: { json: () => Promise<unknown> }) =>
  apiErrorResponseSchema.parse(await response.json()).code

const familyWithOneEdit = async () => {
  const family = await api.createFamily()
  const record = (operations: Operation[], baseRevision: number) =>
    api.call(familyPath(family.familyId, 'operations'), {
      body: { author: AUTHOR, baseRevision, operations },
      key: family.familyKey,
      method: 'POST'
    })
  return { family, record }
}

beforeAll(api.start)
afterAll(api.stop)

describe('[front door] the worker', () => {
  it('[front door] answers the health check', async () => {
    const response = await api.call('/api/health')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ status: 'ok' })
  })

  it('[front door] refuses an unknown API route with a coded error', async () => {
    const response = await api.call('/api/nothing')

    expect(response.status).toBe(404)
    expect(await errorCodeOf(response)).toBe('not_found')
  })

  it('[front door] refuses a body that is not JSON as invalid input', async () => {
    const response = await api.call('/api/families', {
      body: '{ not json',
      method: 'POST'
    })

    expect(response.status).toBe(400)
    expect(await errorCodeOf(response)).toBe('invalid_input')
  })
})

describe('[access] keys', () => {
  it('[access] creates a family whose keeper sees it, empty, at revision 0', async () => {
    const family = await api.createFamily('Famille Bertin')

    const response = await api.call(familyPath(family.familyId), {
      key: family.keeperKey
    })

    expect(response.status).toBe(200)
    expect(familyResponseSchema.parse(await response.json())).toMatchObject({
      family: { persons: [] },
      revision: 0,
      role: 'keeper',
      settings: { hidesLivingFromReaders: true, name: 'Famille Bertin' }
    })
  })

  it('[access] refuses a request without a key, and a family that does not exist', async () => {
    const family = await api.createFamily()

    expect((await api.call(familyPath(family.familyId))).status).toBe(401)
    expect(
      (
        await api.call(familyPath('aaaaaaaaaaaaaaaa'), {
          key: family.keeperKey
        })
      ).status
    ).toBe(404)
  })

  it('[access] keeps a contributor key off the keeper routes', async () => {
    const family = await api.createFamily()

    const response = await api.call(familyPath(family.familyId, 'keys'), {
      key: family.familyKey
    })

    expect(response.status).toBe(403)
    expect(await errorCodeOf(response)).toBe('forbidden')
  })

  it('[access] keeps a reader key from editing', async () => {
    const { family } = await familyWithOneEdit()
    const issued = await api.call(familyPath(family.familyId, 'keys'), {
      body: { role: 'reader' },
      key: family.keeperKey,
      method: 'POST'
    })
    const reader = issuedKeySchema.parse(await issued.json())

    const response = await api.call(familyPath(family.familyId, 'operations'), {
      body: {
        author: AUTHOR,
        baseRevision: 0,
        operations: [{ person: personNamed('jeanne'), type: 'person.create' }]
      },
      key: reader.key,
      method: 'POST'
    })

    expect(response.status).toBe(403)
  })

  it('[access] stops the old family link the moment the keeper replaces it', async () => {
    const family = await api.createFamily()

    const replaced = await api.call(familyPath(family.familyId, 'familyKey'), {
      key: family.keeperKey,
      method: 'POST'
    })
    const newKey = issuedKeySchema.parse(await replaced.json())

    const withOldKey = await api.call(familyPath(family.familyId), {
      key: family.familyKey
    })
    const withNewKey = await api.call(familyPath(family.familyId), {
      key: newKey.key
    })
    expect(withOldKey.status).toBe(401)
    expect(await errorCodeOf(withOldKey)).toBe('unauthorized')
    expect(withNewKey.status).toBe(200)
  })

  it('[access] never lets a key of one family into another', async () => {
    const first = await api.createFamily('Famille Morel')
    const second = await api.createFamily('Famille Bertin')

    const response = await api.call(familyPath(second.familyId), {
      key: first.keeperKey
    })

    expect(response.status).toBe(401)
  })

  it('[access] refuses to revoke the last keeper key', async () => {
    const family = await api.createFamily()
    const listed = await api.call(familyPath(family.familyId, 'keys'), {
      key: family.keeperKey
    })
    const { keys } = keyListSchema.parse(await listed.json())
    const keeperKeyId = keys.find((key) => key.role === 'keeper')?.id ?? ''

    const response = await api.call(
      pathFor(API_ROUTES.key, {
        familyId: family.familyId,
        keyId: keeperKeyId
      }),
      { key: family.keeperKey, method: 'DELETE' }
    )

    expect(response.status).toBe(409)
    expect(await errorCodeOf(response)).toBe('last_keeper_key')
  })

  it('[access] stops checking keys after too many wrong ones', async () => {
    const family = await api.createFamily()
    const path = familyPath(family.familyId)

    for (let attempt = 0; attempt < MAX_FAILED_KEY_CHECKS; attempt++) {
      await api.call(path, { key: '00000000000000000000000000' })
    }
    const lockedOut = await api.call(path, { key: family.keeperKey })

    expect(lockedOut.status).toBe(429)
    expect(await errorCodeOf(lockedOut)).toBe('too_many_attempts')
  })
})

describe('[log] edits', () => {
  it('[log] records a batch as one entry and serves it back', async () => {
    const { family, record } = await familyWithOneEdit()

    const recorded = await record(
      [
        { person: personNamed('jeanne'), type: 'person.create' },
        {
          person: personNamed('rene', { givenNames: 'René' }),
          type: 'person.create'
        }
      ],
      0
    )
    const log = await api.call(familyPath(family.familyId, 'operations'), {
      key: family.familyKey
    })

    expect(recorded.status).toBe(201)
    expect(await recorded.json()).toEqual({ revision: 1 })
    const page = changeLogPageSchema.parse(await log.json())
    expect(page.nextAfter).toBeNull()
    expect(page.entries).toHaveLength(1)
    expect(page.entries[0]).toMatchObject({
      author: AUTHOR,
      operation: { type: 'group' },
      revision: 1
    })
  })

  it('[log] rejects a stale edit of a person binned since, as a conflict to reload', async () => {
    const { record } = await familyWithOneEdit()
    await record([{ person: personNamed('jeanne'), type: 'person.create' }], 0)
    await record([{ personId: 'jeanne', type: 'person.bin' }], 1)

    const staleEdit: Operation = {
      after: { notes: 'Née à Quimper' },
      before: { notes: '' },
      personId: 'jeanne',
      type: 'person.update'
    }
    const stale = await record([staleEdit], 1)
    const current = await record([staleEdit], 2)

    expect(stale.status).toBe(409)
    expect(await errorCodeOf(stale)).toBe('revision_conflict')
    expect(current.status).toBe(422)
    expect(await errorCodeOf(current)).toBe('person_binned')
  })

  it('[log] lets a stale edit of another field win, keeping what it replaced', async () => {
    const { family, record } = await familyWithOneEdit()
    await record([{ person: personNamed('jeanne'), type: 'person.create' }], 0)
    await record(
      [
        {
          after: { notes: 'Couturière' },
          before: { notes: '' },
          personId: 'jeanne',
          type: 'person.update'
        }
      ],
      1
    )

    const stale = await record(
      [
        {
          after: { notes: 'Institutrice' },
          before: { notes: '' },
          personId: 'jeanne',
          type: 'person.update'
        }
      ],
      1
    )
    const log = changeLogPageSchema.parse(
      await (
        await api.call(familyPath(family.familyId, 'operations'), {
          key: family.familyKey
        })
      ).json()
    )

    expect(stale.status).toBe(201)
    expect(log.entries.at(-1)?.operation).toMatchObject({
      after: { notes: 'Institutrice' },
      before: { notes: 'Couturière' }
    })
  })
})

const familyWithHistory = async () => {
  const { family, record } = await familyWithOneEdit()
  await record([{ person: personNamed('jeanne'), type: 'person.create' }], 0)
  const rename = (givenNames: string, baseRevision: number) =>
    record(
      [
        {
          after: { givenNames },
          before: { givenNames: '' },
          personId: 'jeanne',
          type: 'person.update'
        }
      ],
      baseRevision
    )
  const takeBack = (revisions: number[], key = family.familyKey) =>
    api.call(familyPath(family.familyId, 'undo'), {
      body: { author: AUTHOR, revisions },
      key,
      method: 'POST'
    })
  const restore = (
    revision: number,
    baseRevision: number,
    key = family.keeperKey
  ) =>
    api.call(familyPath(family.familyId, 'restore'), {
      body: { author: AUTHOR, baseRevision, revision },
      key,
      method: 'POST'
    })
  const jeanne = async () => {
    const response = await api.call(familyPath(family.familyId), {
      key: family.keeperKey
    })
    const { family: snapshot } = familyResponseSchema.parse(
      await response.json()
    )
    return snapshot.persons.find((person) => person.id === 'jeanne')
  }
  const lastEntry = async () => {
    const response = await api.call(familyPath(family.familyId, 'operations'), {
      key: family.familyKey
    })
    return changeLogPageSchema.parse(await response.json()).entries.at(-1)
  }
  return { family, jeanne, lastEntry, rename, restore, takeBack }
}

describe('[history] undo and restore', () => {
  it('[history] takes an entry back as a new one that says so, once', async () => {
    const { jeanne, lastEntry, rename, takeBack } = await familyWithHistory()
    await rename('Jeannette', 1)

    const undone = await takeBack([2])
    const again = await takeBack([2])

    expect(undone.status).toBe(201)
    expect((await jeanne())?.givenNames).toBe('Jeanne')
    expect(await lastEntry()).toMatchObject({
      cause: { kind: 'undo', revisions: [2] },
      revision: 3
    })
    expect(again.status).toBe(409)
    expect(await errorCodeOf(again)).toBe('already_undone')
  })

  it('[history] refuses an entry a later one builds on, until both go together', async () => {
    const { jeanne, rename, takeBack } = await familyWithHistory()
    await rename('Jeannette', 1)
    await rename('Jeanine', 2)

    const alone = await takeBack([2])
    const together = await takeBack([3, 2])

    expect(alone.status).toBe(409)
    expect(await errorCodeOf(alone)).toBe('later_changes_depend')
    expect(together.status).toBe(201)
    expect((await jeanne())?.givenNames).toBe('Jeanne')
  })

  it('[history] lets the keeper alone restore a past moment, from the latest revision', async () => {
    const { family, jeanne, lastEntry, rename, restore } =
      await familyWithHistory()
    await rename('Jeannette', 1)
    await rename('Vandale', 2)

    const byContributor = await restore(1, 3, family.familyKey)
    const stale = await restore(1, 2)
    const restored = await restore(1, 3)

    expect(byContributor.status).toBe(403)
    expect(stale.status).toBe(409)
    expect(await errorCodeOf(stale)).toBe('revision_conflict')
    expect(restored.status).toBe(201)
    expect((await jeanne())?.givenNames).toBe('Jeanne')
    expect(await lastEntry()).toMatchObject({
      cause: { kind: 'restore', revision: 1 },
      revision: 4
    })
  })

  it('[history] keeps the keeper’s restore from being taken back by anyone else', async () => {
    const { family, jeanne, rename, restore, takeBack } =
      await familyWithHistory()
    await rename('Vandale', 1)
    await restore(1, 2)

    const byContributor = await takeBack([3])
    const byKeeper = await takeBack([3], family.keeperKey)

    expect(byContributor.status).toBe(403)
    expect(byKeeper.status).toBe(201)
    expect((await jeanne())?.givenNames).toBe('Vandale')
  })
})

describe('[privacy] the read-only link', () => {
  it('[privacy] hides a living person’s exact birth date, notes and photos', async () => {
    const { family, record } = await familyWithOneEdit()
    await record(
      [
        {
          person: personNamed('lucie', {
            birth: {
              date: {
                point: { day: 3, month: 5, precision: 'day', year: 1990 },
                qualifier: 'exact'
              },
              place: 'Nantes'
            },
            notes: 'Allergique aux arachides'
          }),
          type: 'person.create'
        },
        {
          photo: {
            caption: '',
            date: null,
            framing: null,
            id: 'lucie-photo',
            personId: 'lucie'
          },
          type: 'photo.create'
        }
      ],
      0
    )
    const issued = await api.call(familyPath(family.familyId, 'keys'), {
      body: { role: 'reader' },
      key: family.keeperKey,
      method: 'POST'
    })
    const reader = issuedKeySchema.parse(await issued.json())

    const response = await api.call(familyPath(family.familyId), {
      key: reader.key
    })
    const seen = familyResponseSchema.parse(await response.json())

    expect(seen.family.persons[0]).toMatchObject({
      birth: {
        date: { point: { precision: 'year', year: 1990 } },
        place: 'Nantes'
      },
      notes: ''
    })
    expect(seen.family.photos).toEqual([])
  })
})

describe('[photos] images', () => {
  const JPEG = TEST_JPEG

  const photoForm = (bytes: Uint8Array) => {
    const form = new FormData()
    form.set('full', new File([bytes], 'full.jpg'))
    form.set('thumbnail', new File([bytes], 'thumbnail.jpg'))
    return form
  }

  const familyWithPhoto = async () => {
    const setup = await familyWithOneEdit()
    await setup.record(
      [
        {
          photo: {
            caption: 'Mariage',
            date: null,
            framing: null,
            id: 'wedding',
            personId: null
          },
          type: 'photo.create'
        }
      ],
      0
    )
    const photoPath = pathFor(API_ROUTES.photo, {
      familyId: setup.family.familyId,
      photoId: 'wedding'
    })
    return { ...setup, photoPath }
  }

  it('[photos] stores both sizes once and serves them privately', async () => {
    const { family, photoPath } = await familyWithPhoto()

    const uploaded = await api.call(photoPath, {
      body: photoForm(JPEG),
      key: family.familyKey,
      method: 'POST'
    })
    const again = await api.call(photoPath, {
      body: photoForm(JPEG),
      key: family.familyKey,
      method: 'POST'
    })
    const served = await api.call(`${photoPath}/thumbnail`, {
      key: family.familyKey
    })

    expect(uploaded.status).toBe(201)
    expect(again.status).toBe(409)
    expect(served.headers.get('Content-Type')).toBe('image/jpeg')
    expect(served.headers.get('Cache-Control')).toContain('private')
    expect(new Uint8Array(await served.arrayBuffer())).toEqual(JPEG)
  })

  it('[photos] refuses a file that is not an image, whatever its name says', async () => {
    const { family, photoPath } = await familyWithPhoto()

    const response = await api.call(photoPath, {
      body: photoForm(new TextEncoder().encode('<script>alert(1)</script>')),
      key: family.familyKey,
      method: 'POST'
    })

    expect(response.status).toBe(415)
  })
})

describe('[settings] the keeper settings', () => {
  it('[settings] lets the keeper change one setting, and the reader link follows it', async () => {
    const { family, record } = await familyWithOneEdit()
    await record(
      [
        {
          person: personNamed('lucie', { notes: 'Allergique aux arachides' }),
          type: 'person.create'
        }
      ],
      0
    )
    const issued = await api.call(familyPath(family.familyId, 'keys'), {
      body: { role: 'reader' },
      key: family.keeperKey,
      method: 'POST'
    })
    const reader = issuedKeySchema.parse(await issued.json())

    const response = await api.call(familyPath(family.familyId, 'settings'), {
      body: { hidesLivingFromReaders: false },
      key: family.keeperKey,
      method: 'PATCH'
    })
    const seen = await api.call(familyPath(family.familyId), {
      key: reader.key
    })

    expect(familySettingsSchema.parse(await response.json())).toEqual({
      hidesLivingFromReaders: false,
      name: 'Famille Morel',
      startingPersonIds: []
    })
    const readerView = familyResponseSchema.parse(await seen.json())
    expect(readerView.settings.hidesLivingFromReaders).toBe(false)
    expect(readerView.family.persons[0]?.notes).toBe('Allergique aux arachides')
  })

  it('[settings] keeps the starting couple when only the name changes', async () => {
    const family = await api.createFamily()
    const change = (body: object) =>
      api.call(familyPath(family.familyId, 'settings'), {
        body,
        key: family.keeperKey,
        method: 'PATCH'
      })

    await change({ startingPersonIds: ['paul', 'anne'] })
    const response = await change({ name: 'Famille Durand' })

    expect(familySettingsSchema.parse(await response.json())).toMatchObject({
      name: 'Famille Durand',
      startingPersonIds: ['paul', 'anne']
    })
  })

  it('[settings] keeps a contributor key from changing the settings', async () => {
    const family = await api.createFamily()

    const response = await api.call(familyPath(family.familyId, 'settings'), {
      body: { name: 'Famille Durand' },
      key: family.familyKey,
      method: 'PATCH'
    })

    expect(response.status).toBe(403)
    expect(await errorCodeOf(response)).toBe('forbidden')
  })

  it('[settings] refuses a change that sets nothing, or sets a blank name', async () => {
    const family = await api.createFamily()
    const patch = (body: object) =>
      api.call(familyPath(family.familyId, 'settings'), {
        body,
        key: family.keeperKey,
        method: 'PATCH'
      })

    const empty = await patch({})
    const blankName = await patch({ name: '   ' })

    expect(await errorCodeOf(empty)).toBe('invalid_input')
    expect(await errorCodeOf(blankName)).toBe('invalid_input')
  })

  it('[settings] tells the keeper how much of the family storage is used', async () => {
    const family = await api.createFamily()

    const response = await api.call(familyPath(family.familyId, 'usage'), {
      key: family.keeperKey
    })
    const usage = storageUsageSchema.parse(await response.json())

    expect(usage.usedBytes).toBeGreaterThan(0)
    expect(usage.limitBytes).toBeGreaterThan(usage.usedBytes)
  })

  it('[settings] keeps a contributor key from reading the storage usage', async () => {
    const family = await api.createFamily()

    const response = await api.call(familyPath(family.familyId, 'usage'), {
      key: family.familyKey
    })

    expect(response.status).toBe(403)
    expect(await errorCodeOf(response)).toBe('forbidden')
  })
})

describe('[deletion] deleting the family', () => {
  const deleteFamily = (
    family: { familyId: string; keeperKey: string },
    confirmedName: string,
    key = family.keeperKey
  ) =>
    api.call(familyPath(family.familyId), {
      body: { confirmedName },
      key,
      method: 'DELETE'
    })

  it('[deletion] erases the people, the photos, the log and every key once the keeper types the name', async () => {
    const { family, record } = await familyWithOneEdit()
    await record(
      [
        { person: personNamed('lucie'), type: 'person.create' },
        {
          photo: {
            caption: 'Lucie',
            date: null,
            framing: null,
            id: 'lucie-photo',
            personId: 'lucie'
          },
          type: 'photo.create'
        }
      ],
      0
    )
    const photoPath = pathFor(API_ROUTES.photo, {
      familyId: family.familyId,
      photoId: 'lucie-photo'
    })
    const form = new FormData()
    form.set('full', new File([TEST_JPEG], 'full.jpg'))
    form.set('thumbnail', new File([TEST_JPEG], 'thumbnail.jpg'))
    await api.call(photoPath, {
      body: form,
      key: family.familyKey,
      method: 'POST'
    })

    const deleted = await deleteFamily(family, '  famille MOREL ')
    const byKeeper = await api.call(familyPath(family.familyId), {
      key: family.keeperKey
    })
    const byFamily = await api.call(familyPath(family.familyId), {
      key: family.familyKey
    })
    const photo = await api.call(`${photoPath}/full`, { key: family.familyKey })
    const log = await api.call(familyPath(family.familyId, 'operations'), {
      key: family.keeperKey
    })

    expect(deleted.status).toBe(200)
    expect(await deleted.json()).toEqual({ familyId: family.familyId })
    for (const gone of [byKeeper, byFamily, photo, log]) {
      expect(gone.status).toBe(404)
      expect(await errorCodeOf(gone)).toBe('not_found')
    }
  })

  it('[deletion] keeps everything when the typed name is not the family’s', async () => {
    const family = await api.createFamily()

    const refused = await deleteFamily(family, 'Famille Durand')
    const still = await api.call(familyPath(family.familyId), {
      key: family.keeperKey
    })

    expect(await errorCodeOf(refused)).toBe('name_mismatch')
    expect(still.status).toBe(200)
  })

  it('[deletion] keeps a contributor key from deleting the family', async () => {
    const family = await api.createFamily()

    const refused = await deleteFamily(
      family,
      'Famille Morel',
      family.familyKey
    )

    expect(refused.status).toBe(403)
    expect(await errorCodeOf(refused)).toBe('forbidden')
  })
})

describe('[erasure] erasing one person', () => {
  const lucieWithPhoto = async () => {
    const { family, record } = await familyWithOneEdit()
    await record(
      [
        {
          person: personNamed('lucie', { givenNames: 'Lucie' }),
          type: 'person.create'
        },
        { person: personNamed('jeanne'), type: 'person.create' },
        {
          photo: {
            caption: '',
            date: null,
            framing: null,
            id: 'lucie-photo',
            personId: 'lucie'
          },
          type: 'photo.create'
        }
      ],
      0
    )
    const photoPath = pathFor(API_ROUTES.photo, {
      familyId: family.familyId,
      photoId: 'lucie-photo'
    })
    const form = new FormData()
    form.set('full', new File([TEST_JPEG], 'full.jpg'))
    form.set('thumbnail', new File([TEST_JPEG], 'thumbnail.jpg'))
    await api.call(photoPath, {
      body: form,
      key: family.familyKey,
      method: 'POST'
    })
    const personPath = pathFor(API_ROUTES.person, {
      familyId: family.familyId,
      personId: 'lucie'
    })
    return { family, personPath, photoPath }
  }

  it('[erasure] takes the person, their photo file and their log entries out with the admin key', async () => {
    const { family, personPath, photoPath } = await lucieWithPhoto()

    const erased = await api.call(personPath, {
      key: TEST_ADMIN_KEY,
      method: 'DELETE'
    })
    const tree = await api.call(familyPath(family.familyId), {
      key: family.keeperKey
    })
    const log = await api.call(familyPath(family.familyId, 'operations'), {
      key: family.keeperKey
    })
    const photo = await api.call(`${photoPath}/full`, {
      key: family.keeperKey
    })

    expect(erasedPersonSchema.parse(await erased.json())).toEqual({
      removedEntries: 0,
      removedPhotos: 1
    })
    expect(
      familyResponseSchema
        .parse(await tree.json())
        .family.persons.map((person) => person.id)
    ).toEqual(['jeanne'])
    expect(
      JSON.stringify(changeLogPageSchema.parse(await log.json()))
    ).not.toContain('lucie')
    expect(photo.status).toBe(404)
  })

  it('[erasure] refuses a family key, a keeper key and no key at all', async () => {
    const { family, personPath } = await lucieWithPhoto()

    const refusals = await Promise.all(
      [family.familyKey, family.keeperKey, undefined].map((key) =>
        api.call(personPath, { key, method: 'DELETE' })
      )
    )
    const tree = await api.call(familyPath(family.familyId), {
      key: family.keeperKey
    })

    for (const refused of refusals) {
      expect(refused.status).toBe(401)
      expect(await errorCodeOf(refused)).toBe('unauthorized')
    }
    expect(
      familyResponseSchema.parse(await tree.json()).family.persons
    ).toHaveLength(2)
  })

  it('[erasure] answers 404 for a person the family never had', async () => {
    const family = await api.createFamily()

    const response = await api.call(
      pathFor(API_ROUTES.person, {
        familyId: family.familyId,
        personId: 'nobody'
      }),
      { key: TEST_ADMIN_KEY, method: 'DELETE' }
    )

    expect(response.status).toBe(404)
    expect(await errorCodeOf(response)).toBe('not_found')
  })
})

describe('[demo] the public demo', () => {
  it('[demo] opens the fixture family with the public key, its photos behind it', async () => {
    const response = await api.call(familyPath(DEMO_FAMILY_ID), {
      key: DEMO_FAMILY_KEY
    })
    const portrait = await api.call(
      pathFor(API_ROUTES.photoFile, {
        familyId: DEMO_FAMILY_ID,
        photoId: 'auguste-portrait',
        variant: 'thumbnail'
      }),
      { key: DEMO_FAMILY_KEY }
    )

    expect(response.status).toBe(200)
    const opened = familyResponseSchema.parse(await response.json())
    expect(opened).toMatchObject({
      role: 'contributor',
      settings: { name: 'Famille Morel' }
    })
    expect(opened.family.persons.length).toBeGreaterThan(20)
    expect(portrait.status).toBe(200)
  })

  it('[demo] lets a visitor edit it, and keeps the keeper routes shut', async () => {
    const { revision } = familyResponseSchema.parse(
      await (
        await api.call(familyPath(DEMO_FAMILY_ID), { key: DEMO_FAMILY_KEY })
      ).json()
    )

    const edited = await api.call(familyPath(DEMO_FAMILY_ID, 'operations'), {
      body: {
        author: AUTHOR,
        baseRevision: revision,
        operations: [{ person: personNamed('visitor'), type: 'person.create' }]
      },
      key: DEMO_FAMILY_KEY,
      method: 'POST'
    })
    const keys = await api.call(familyPath(DEMO_FAMILY_ID, 'keys'), {
      key: DEMO_FAMILY_KEY
    })

    expect(edited.status).toBe(201)
    expect(keys.status).toBe(403)
  })

  it(
    '[demo] stops taking edits once what is left of its night is spent, and still opens',
    async () => {
      const operationsPath = familyPath(DEMO_FAMILY_ID, 'operations')
      const edit = () =>
        api.call(operationsPath, {
          body: {},
          key: DEMO_FAMILY_KEY,
          method: 'POST'
        })

      let refused = await edit()
      for (
        let write = 1;
        refused.status === 400 && write <= DEMO_WRITES_PER_NIGHT;
        write += 1
      ) {
        refused = await edit()
      }
      const opened = await api.call(familyPath(DEMO_FAMILY_ID), {
        key: DEMO_FAMILY_KEY
      })

      expect(refused.status).toBe(429)
      expect(await errorCodeOf(refused)).toBe('demo_write_limit')
      expect(opened.status).toBe(200)
    },
    A_NIGHT_OF_DEMO_EDITS_TIMEOUT_MS
  )
})
