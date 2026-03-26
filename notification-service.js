const { requireUser } = require('./db-helpers')

/**
 * Sends notifications to users and manages their notification preferences.
 */
class NotificationService {
  constructor(db, mailer, smsProvider) {
    this.db = db
    this.mailer = mailer
    this.sms = smsProvider
  }

  /**
   * Sends a transactional email to a user.
   * @param {string} userId - The ID of the recipient user
   * @param {string} subject - Email subject line
   * @param {string} body - Plain-text email body
   * @returns {Promise<void>}
   */
  async sendEmail(userId, subject, body) {
    const [currentUser, prefs] = await Promise.all([
      this.db.users.findById(userId),
      this.db.notificationPrefs.findByUserId(userId),
    ])
    if (!currentUser) throw new Error('User not found')
    if (prefs?.emailOptOut) return
    await this.mailer.send({ to: currentUser.email, subject, body })
  }

  /**
   * Sends an SMS message to a user's registered phone number.
   * @param {string} userId - The ID of the recipient user
   * @param {string} message - The SMS message content
   * @returns {Promise<void>}
   */
  async sendSMS(userId, message) {
    const [currentUser, prefs] = await Promise.all([
      this.db.users.findById(userId),
      this.db.notificationPrefs.findByUserId(userId),
    ])
    if (!currentUser) throw new Error('User not found')
    if (!currentUser.phone) throw new Error('User has no registered phone number')
    if (prefs?.smsOptOut) return
    await this.sms.send({ to: currentUser.phone, message })
  }

  /**
   * Updates a user's notification opt-in/out preferences.
   * @param {string} userId - The ID of the user
   * @param {{ emailOptOut?: boolean, smsOptOut?: boolean }} prefs - Preferences to update
   * @returns {Promise<object>} The saved preferences object
   */
  async updatePreferences(userId, prefs) {
    const currentUser = await requireUser(this.db, userId)
    const existing = (await this.db.notificationPrefs.findByUserId(currentUser.id)) ?? { userId: currentUser.id }
    const updated = { ...existing, ...prefs }
    await this.db.notificationPrefs.save(updated)
    return updated
  }
}

module.exports = NotificationService
