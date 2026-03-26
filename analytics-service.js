const { requireUser } = require('./db-helpers')
const { TxnStatus } = require('./constants')

/**
 * Tracks user events and generates activity reports.
 */
class AnalyticsService {
  constructor(db) {
    this.db = db
  }

  /**
   * Records a named event performed by a user.
   * @param {string} userId - The ID of the user who triggered the event
   * @param {string} event - Event name (e.g. 'order.placed', 'login')
   * @param {object} [meta={}] - Optional key/value metadata for the event
   * @returns {Promise<void>}
   */
  async trackEvent(userId, event, meta = {}) {
    const currentUser = await requireUser(this.db, userId)
    await this.db.events.save({
      userId: currentUser.id,
      event,
      meta,
      recordedAt: new Date().toISOString(),
    })
  }

  /**
   * Returns aggregate stats for a user: total orders, total spend, and last active date.
   * @param {string} userId - The ID of the user
   * @returns {Promise<{ totalOrders: number, totalSpend: number, lastActiveAt: string }>}
   */
  async getUserStats(userId) {
    const currentUser = await requireUser(this.db, userId)
    const [orders, transactions, lastEvent] = await Promise.all([
      this.db.orders.findByUserId(currentUser.id),
      this.db.transactions.findByUserId(currentUser.id),
      this.db.events.findLatestByUserId(currentUser.id),
    ])
    return {
      totalOrders: orders.length,
      totalSpend: transactions.reduce(
        (sum, t) => (t.status === TxnStatus.SUCCESS ? sum + t.amount : sum),
        0
      ),
      lastActiveAt: lastEvent?.recordedAt ?? null,
    }
  }

  /**
   * Generates a summary report of all events for a user within a date range.
   * @param {string} userId - The ID of the user
   * @param {string} from - ISO date string for the start of the range
   * @param {string} to - ISO date string for the end of the range
   * @returns {Promise<Record<string, number>>} Map of event name to occurrence count
   */
  async generateReport(userId, from, to) {
    const currentUser = await requireUser(this.db, userId)
    const events = await this.db.events.findByUserIdInRange(currentUser.id, from, to)
    return events.reduce((report, e) => {
      report[e.event] = (report[e.event] ?? 0) + 1
      return report
    }, {})
  }
}

module.exports = AnalyticsService
