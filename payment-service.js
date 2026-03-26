const { v4: uuidv4 } = require('uuid')
const { requireUser } = require('./db-helpers')
const { TxnStatus } = require('./constants')

/**
 * Processes payments, refunds, and transaction history for users.
 */
class PaymentService {
  constructor(db, paymentGateway) {
    this.db = db
    this.gateway = paymentGateway
  }

  /**
   * Charges a user for a given order amount.
   * @param {string} userId - The ID of the user being charged
   * @param {string} orderId - The order this payment is for
   * @param {number} amount - Amount in paise (smallest INR unit)
   * @returns {Promise<object>} The transaction record
   */
  async charge(userId, orderId, amount) {
    const currentUser = await requireUser(this.db, userId)
    const result = await this.gateway.charge({
      customerId: currentUser.id,
      email: currentUser.email,
      amount,
      currency: 'INR',
      metadata: { orderId },
    })
    const txn = {
      id: uuidv4(),
      userId: currentUser.id,
      orderId,
      amount,
      status: result.status,
      gatewayRef: result.id,
      createdAt: new Date().toISOString(),
    }
    await this.db.transactions.save(txn)
    return txn
  }

  /**
   * Issues a refund for a completed transaction.
   * @param {string} userId - The ID of the user requesting the refund
   * @param {string} transactionId - The ID of the transaction to refund
   * @returns {Promise<object>} The updated transaction record
   */
  async refund(userId, transactionId) {
    const currentUser = await requireUser(this.db, userId)
    const txn = await this.db.transactions.findById(transactionId)
    if (!txn || txn.userId !== currentUser.id) throw new Error('Transaction not found')
    if (txn.status !== TxnStatus.SUCCESS) throw new Error('Only successful transactions can be refunded')
    await this.gateway.refund(txn.gatewayRef)
    txn.status = TxnStatus.REFUNDED
    txn.refundedAt = new Date().toISOString()
    await this.db.transactions.save(txn)
    return txn
  }
}

module.exports = PaymentService
