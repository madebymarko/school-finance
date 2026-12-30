import twilio from "twilio";

// Created on first use: Twilio throws if the credentials are missing, and the
// rest of the app must work without them.
function twilioClient() {
  return twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
}

const WHATSAPP_FROM = process.env.TWILIO_WHATSAPP_FROM || "whatsapp:+14155238886";

export interface WhatsAppMessage {
  to: string; // phone number with country code, e.g., "+1234567890"
  body: string;
}

export interface WhatsAppResult {
  success: boolean;
  sid?: string;
  error?: string;
}

/**
 * Send a WhatsApp message via Twilio.
 */
export async function sendWhatsAppMessage(
  message: WhatsAppMessage
): Promise<WhatsAppResult> {
  try {
    const result = await twilioClient().messages.create({
      body: message.body,
      from: WHATSAPP_FROM,
      to: `whatsapp:${message.to}`,
    });

    return {
      success: true,
      sid: result.sid,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("WhatsApp send failed:", errorMessage);
    return {
      success: false,
      error: errorMessage,
    };
  }
}

/**
 * Interpolate template placeholders with actual values.
 * Supports: {{studentName}}, {{amount}}, {{currency}}, {{dueDate}},
 *           {{schoolName}}, {{grade}}, {{daysOverdue}}, {{invoiceNumber}}
 */
export function interpolateTemplate(
  template: string,
  data: Record<string, string | number>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return data[key]?.toString() ?? match;
  });
}

/**
 * Send a batch of WhatsApp reminders.
 * Returns results for each message sent.
 */
export async function sendBatchReminders(
  messages: WhatsAppMessage[]
): Promise<WhatsAppResult[]> {
  const results: WhatsAppResult[] = [];

  for (const message of messages) {
    // Add a small delay between messages to avoid rate limiting
    const result = await sendWhatsAppMessage(message);
    results.push(result);

    if (messages.length > 1) {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }

  return results;
}
