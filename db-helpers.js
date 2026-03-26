/**
 * Fetches a user by ID and throws if not found.
 * @param {object} db - The database instance
 * @param {string} userId - The user ID to look up
 * @returns {Promise<object>} The user record
 */
async function requireUser(db, userId) {
  const usr = await db.users.findById(userId)
  if (!usr) throw new Error('User not found')
  return usr
}

module.exports = { requireUser }
