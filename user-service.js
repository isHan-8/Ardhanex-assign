const { requireUser } = require('./db-helpers')

/**
 * Handles user profile management and account operations.
 */
class UserService {
  constructor(db) {
    this.db = db
  }

  /**
   * Retrieves a user's full profile by ID.
   * @param {string} userId - The ID of the user to fetch
   * @returns {Promise<object>} The user profile object
   */
  async getProfile(userId) {
    const currentUser = await requireUser(this.db, userId)
    return {
      id: currentUser.id,
      name: currentUser.name,
      email: currentUser.email,
      createdAt: currentUser.createdAt,
    }
  }

  /**
   * Updates editable fields on a user's profile.
   * @param {string} userId - The ID of the user to update
   * @param {{ name?: string, phone?: string }} updates - Fields to update
   * @returns {Promise<object>} The updated user profile
   */
  async updateProfile(userId, updates) {
    const currentUser = await requireUser(this.db, userId)
    const allowed = ['name', 'phone']
    for (const key of allowed) {
      if (updates[key] !== undefined) currentUser[key] = updates[key]
    }
    await this.db.users.save(currentUser)
    return currentUser
  }

  /**
   * Soft-deletes a user account by marking it inactive.
   * @param {string} userId - The ID of the user to deactivate
   * @returns {Promise<object>} The deactivated user record
   */
  async deactivateAccount(userId) {
    const currentUser = await requireUser(this.db, userId)
    currentUser.active = false
    currentUser.deactivatedAt = new Date().toISOString()
    await this.db.users.save(currentUser)
    return currentUser
  }
}

module.exports = UserService
