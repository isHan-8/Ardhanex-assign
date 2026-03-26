const express = require('express')
const { v4: uuidv4 } = require('uuid')
const { isValidEmail } = require('./validators')

const app = express()
app.use(express.json())

app.post('/api/contacts', (req, res) => {
  const { name, email, phone } = req.body
  const errors = []

  if (!name || typeof name !== 'string' || name.trim() === '') {
    errors.push({ field: 'name', message: 'name is required' })
  }

  if (!email || typeof email !== 'string' || email.trim() === '') {
    errors.push({ field: 'email', message: 'email is required' })
  } else if (!isValidEmail(email)) {
    errors.push({ field: 'email', message: 'email must be a valid email address' })
  }

  if (errors.length > 0) {
    return res.status(400).json({ success: false, error: errors })
  }

  const contact = {
    id: uuidv4(),
    name: name.trim(),
    email: email.trim(),
    ...(phone !== undefined && { phone }),
  }

  res.status(201).json({ success: true, data: contact })
})

if (require.main === module) {
  app.listen(3000, () => console.log('Server running on port 3000'))
}

module.exports = app
