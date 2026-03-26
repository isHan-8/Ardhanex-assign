const META_API_VERSION = 'v22.0'
const META_API_BASE = 'https://graph.facebook.com'

/**
 * @typedef {object} TemplateLanguage
 * @property {string} code - BCP-47 language code, e.g. 'en_US'
 */

/**
 * @typedef {object} TemplateComponent
 * @property {'header'|'body'|'button'} type - Component section
 * @property {Array<TemplateParameter>} parameters - Dynamic values for the component
 */

/**
 * @typedef {object} TemplateParameter
 * @property {'text'|'image'|'document'|'video'|'currency'|'date_time'} type
 * @property {string} [text] - Required when type is 'text'
 * @property {{ link: string }} [image] - Required when type is 'image'
 */

/**
 * @typedef {object} SendTemplateOptions
 * @property {string} phoneNumberId - Your WhatsApp Business phone number ID
 * @property {string} accessToken - Meta API access token
 * @property {string} recipientPhone - Recipient's phone number in E.164 format, e.g. '+919876543210'
 * @property {string} templateName - Approved template name
 * @property {TemplateLanguage} language - Template language
 * @property {TemplateComponent[]} [components] - Dynamic component values (optional)
 */

/**
 * @typedef {object} SendTemplateResult
 * @property {string} messageId - WhatsApp message ID returned by the API
 * @property {string} status - Message status, typically 'accepted'
 */

/**
 * Sends a WhatsApp template message via the Meta Cloud API (v22.0).
 * Requires a pre-approved message template in your WhatsApp Business account.
 * @param {SendTemplateOptions} options
 * @returns {Promise<SendTemplateResult>}
 * @throws {Error} When the API returns a non-2xx status or a Meta error object
 */
async function sendWhatsAppTemplate(options) {
  const { phoneNumberId, accessToken, recipientPhone, templateName, language, components } = options

  const url = `${META_API_BASE}/${META_API_VERSION}/${phoneNumberId}/messages`

  const body = {
    messaging_product: 'whatsapp',
    to: recipientPhone,
    type: 'template',
    template: {
      name: templateName,
      language,
      ...(components?.length && { components }),
    },
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  const data = await response.json()

  // Meta returns 200 even for some errors — always check for the error object
  if (!response.ok || data.error) {
    const meta = data.error ?? {}
    throw new Error(
      `Meta API error ${meta.code ?? response.status}: ${meta.message ?? 'Unknown error'}`
    )
  }

  return {
    messageId: data.messages?.[0]?.id,
    status: data.messages?.[0]?.message_status ?? 'accepted',
  }
}

module.exports = { sendWhatsAppTemplate }
