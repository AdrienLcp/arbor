import { exports } from 'cloudflare:workers'

import type { AccessKey, FamilyId } from '@arbor/protocol/access'
import {
  API_ROUTES,
  AUTHORIZATION_SCHEME,
  type CreatedFamily,
  createdFamilySchema,
  pathFor
} from '@arbor/protocol/routes'

const WORKER_ORIGIN = 'https://arbor.adrienlcp.com'

/** The `ADMIN_KEY` secret the test Worker runs with, set in `vitest.workerd.config.ts`. */
export const TEST_ADMIN_KEY = 'test-admin-key'

/** The smallest bytes a JPEG sniff accepts. */
export const TEST_JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10])

type Call = {
  body?: BodyInit | object
  key?: AccessKey | typeof TEST_ADMIN_KEY
  method?: 'DELETE' | 'GET' | 'PATCH' | 'POST'
}

const isJsonBody = (body: Call['body']): body is object =>
  body !== undefined &&
  !(body instanceof FormData) &&
  !(body instanceof Uint8Array) &&
  typeof body === 'object'

/** The Worker as `cloudflare.config.ts` declares it: the front door and every family's Durable Object, one object per family. */
export const createTestApi = () => {
  const call = async (
    path: string,
    { body, key, method = 'GET' }: Call = {}
  ) => {
    const encoded = new Request('http://localhost', {
      body: isJsonBody(body) ? JSON.stringify(body) : body,
      headers: isJsonBody(body) ? { 'Content-Type': 'application/json' } : {},
      method
    })
    const headers = Object.fromEntries(encoded.headers)
    if (key !== undefined) {
      headers.Authorization = `${AUTHORIZATION_SCHEME} ${key}`
    }
    return exports.default.fetch(new URL(path, WORKER_ORIGIN), {
      body: body === undefined ? undefined : await encoded.arrayBuffer(),
      headers,
      method
    })
  }

  const createFamily = async (
    name = 'Famille Morel'
  ): Promise<CreatedFamily> => {
    const response = await call(API_ROUTES.families, {
      body: { name },
      method: 'POST'
    })
    return createdFamilySchema.parse(await response.json())
  }

  return { call, createFamily }
}

/** The address of one of a family's routes. */
export const familyPath = (
  familyId: FamilyId,
  route:
    | 'family'
    | 'familyKey'
    | 'keys'
    | 'operations'
    | 'restore'
    | 'settings'
    | 'undo'
    | 'usage' = 'family'
) => pathFor(API_ROUTES[route], { familyId })
