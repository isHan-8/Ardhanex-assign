const request = require('supertest')
const app = require('./index')

describe('POST /api/contacts', () => {
  test('valid input with phone returns 201 and contact object', async () => {
    const res = await request(app)
      .post('/api/contacts')
      .send({ name: 'Alice', email: 'alice@example.com', phone: '555-1234' })

    expect(res.status).toBe(201)
    expect(res.body.success).toBe(true)
    expect(res.body.data).toMatchObject({
      name: 'Alice',
      email: 'alice@example.com',
      phone: '555-1234',
    })
    expect(res.body.data.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    )
  })

  test('valid input without phone returns 201 and no phone field', async () => {
    const res = await request(app)
      .post('/api/contacts')
      .send({ name: 'Bob', email: 'bob@example.com' })

    expect(res.status).toBe(201)
    expect(res.body.success).toBe(true)
    expect(res.body.data).toMatchObject({ name: 'Bob', email: 'bob@example.com' })
    expect(res.body.data).not.toHaveProperty('phone')
    expect(res.body.data.id).toBeDefined()
  })

  test('missing name returns 400 with error for name field', async () => {
    const res = await request(app)
      .post('/api/contacts')
      .send({ email: 'carol@example.com' })

    expect(res.status).toBe(400)
    expect(res.body.success).toBe(false)
    expect(res.body.error).toContainEqual({ field: 'name', message: 'name is required' })
  })

  test('missing email returns 400 with error for email field', async () => {
    const res = await request(app)
      .post('/api/contacts')
      .send({ name: 'Dave' })

    expect(res.status).toBe(400)
    expect(res.body.success).toBe(false)
    expect(res.body.error).toContainEqual({ field: 'email', message: 'email is required' })
  })

  test('invalid email returns 400 with validation error', async () => {
    const res = await request(app)
      .post('/api/contacts')
      .send({ name: 'Eve', email: 'not-an-email' })

    expect(res.status).toBe(400)
    expect(res.body.success).toBe(false)
    expect(res.body.error).toContainEqual({
      field: 'email',
      message: 'email must be a valid email address',
    })
  })

  test('missing name and email both reported in errors', async () => {
    const res = await request(app).post('/api/contacts').send({})

    expect(res.status).toBe(400)
    expect(res.body.success).toBe(false)
    expect(res.body.error).toHaveLength(2)
  })
})
