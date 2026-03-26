/**
 * Validates whether a string is a properly formatted email address.
 * @param {string} email - The email string to validate
 * @returns {boolean} `true` if the email is valid, `false` otherwise
 */
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

module.exports = { isValidEmail }
