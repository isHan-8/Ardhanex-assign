/**
 * Validates whether a string is a properly formatted email address.
 * @param email - The email string to validate
 * @returns `true` if the email is valid, `false` otherwise
 */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

/**
 * Formats a 10-digit Indian mobile number into +91 XXXXX XXXXX format.
 * Strips any existing country code prefix (+91 or 0) before formatting.
 * @param phone - Raw phone number string (10 digits, optionally prefixed with +91 or 0)
 * @returns Formatted phone string, or `null` if the input is not a valid Indian mobile number
 */
export function formatIndianPhone(phone: string): string | null {
  const digits = phone.trim().replace(/\D/g, '')

  const normalized =
    digits.startsWith('91') && digits.length === 12
      ? digits.slice(2)
      : digits.startsWith('0') && digits.length === 11
        ? digits.slice(1)
        : digits

  if (normalized.length !== 10 || !/^[6-9]/.test(normalized)) {
    return null
  }

  return `+91 ${normalized.slice(0, 5)} ${normalized.slice(5)}`
}

/**
 * Generates a cryptographically random 6-digit OTP as a zero-padded string.
 * Uses rejection sampling to avoid modulo bias from the Uint32 range.
 * @returns A 6-character string of digits, e.g. `'047382'`
 */
export function generateOTP(): string {
  const buf = new Uint32Array(1)
  let val: number
  // Reject values in the biased tail (4_000_000_000–4_294_967_295) — ~6.9% of draws
  do {
    crypto.getRandomValues(buf)
    val = buf[0]
  } while (val >= 4_000_000_000)
  return (val % 1_000_000).toString().padStart(6, '0')
}
