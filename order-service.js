const { v4: uuidv4 } = require('uuid')
const { requireUser } = require('./db-helpers')
const { OrderStatus } = require('./constants')

/**
 * Manages the lifecycle of customer orders.
 */
class OrderService {
  constructor(db) {
    this.db = db
  }

  /**
   * Places a new order for a user.
   * @param {string} userId - The ID of the purchasing user
   * @param {Array<{ productId: string, qty: number }>} items - Items to order
   * @returns {Promise<object>} The created order
   */
  async placeOrder(userId, items) {
    const currentUser = await requireUser(this.db, userId)
    if (!currentUser.active) throw new Error('User account is not eligible to place orders')
    const order = {
      id: uuidv4(),
      userId: currentUser.id,
      items,
      status: OrderStatus.PENDING,
      createdAt: new Date().toISOString(),
    }
    await this.db.orders.save(order)
    return order
  }

  /**
   * Returns the order history for a user, newest first.
   * @param {string} userId - The ID of the user
   * @returns {Promise<object[]>} Array of past orders
   */
  async getOrderHistory(userId) {
    const [currentUser, orders] = await Promise.all([
      this.db.users.findById(userId),
      this.db.orders.findByUserId(userId),
    ])
    if (!currentUser) throw new Error('User not found')
    // ISO 8601 strings sort lexicographically — no Date construction needed
    return orders.sort((a, b) => (b.createdAt > a.createdAt ? 1 : b.createdAt < a.createdAt ? -1 : 0))
  }

  /**
   * Cancels a pending order if it belongs to the given user.
   * @param {string} userId - The ID of the user requesting cancellation
   * @param {string} orderId - The ID of the order to cancel
   * @returns {Promise<object>} The updated order
   */
  async cancelOrder(userId, orderId) {
    const currentUser = await requireUser(this.db, userId)
    const order = await this.db.orders.findById(orderId)
    if (!order || order.userId !== currentUser.id) throw new Error('Order not found')
    if (order.status !== OrderStatus.PENDING) throw new Error('Only pending orders can be cancelled')
    order.status = OrderStatus.CANCELLED
    order.cancelledAt = new Date().toISOString()
    await this.db.orders.save(order)
    return order
  }
}

module.exports = OrderService
