
import {
  describe,
  it,
  expect,
} from 'vitest'

import request from 'supertest'
import app from '../src/app'

describe('Health API contract', () => {
  it('returns the required health response', async () => {
    const response = await request(app)
      .get('/api/health')

    expect(response.status).toBe(200)

    expect(response.body).toEqual({
      status: 'ok',
    })
  })

  it('returns JSON content', async () => {
    const response = await request(app)
      .get('/api/health')

    expect(response.headers['content-type'])
      .toContain('application/json')
  })

  it('returns 404 for an unknown endpoint', async () => {
    const response = await request(app)
      .get('/api/unknown')

    expect(response.status).toBe(404)

    expect(response.body.error)
      .toBe('Route not found')
  })
})
