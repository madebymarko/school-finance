import Tesseract from "tesseract.js";

export interface OcrResult {
  rawText: string;
  extractedAmount: number | null;
  extractedDate: Date | null;
  extractedRef: string | null;
  confidence: number;
}

/**
 * Process a bank payment slip image using Tesseract.js OCR.
 * Extracts amount, date, and reference number from the recognized text.
 */
export async function processSlipOCR(imagePath: string): Promise<OcrResult> {
  const result = await Tesseract.recognize(imagePath, "eng");

  const rawText = result.data.text;
  const confidence = result.data.confidence;

  return {
    rawText,
    extractedAmount: extractAmount(rawText),
    extractedDate: extractDate(rawText),
    extractedRef: extractReference(rawText),
    confidence,
  };
}

/**
 * Extract monetary amount from OCR text.
 * Looks for patterns like: 1,500.00  |  $1500  |  USD 1,500.00  |  Amount: 1500.00
 */
function extractAmount(text: string): number | null {
  // Pattern: optional currency symbol/code, then digits with optional commas and decimal
  const patterns = [
    /(?:amount|total|paid|sum)[:\s]*[\$]?\s*([\d,]+\.?\d*)/i,
    /[\$]\s*([\d,]+\.\d{2})/,
    /(?:USD|ZAR|KES|GBP|EUR)\s*([\d,]+\.?\d*)/i,
    /([\d,]+\.\d{2})/, // fallback: any number with 2 decimal places
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const cleaned = match[1].replace(/,/g, "");
      const amount = parseFloat(cleaned);
      if (amount > 0 && amount < 10_000_000) {
        return amount;
      }
    }
  }

  return null;
}

/**
 * Extract date from OCR text.
 * Looks for patterns like: 15/04/2026  |  2026-04-15  |  Apr 15, 2026
 */
function extractDate(text: string): Date | null {
  const patterns = [
    /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/, // DD/MM/YYYY or MM/DD/YYYY
    /(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/, // YYYY-MM-DD
    /(\w{3,9})\s+(\d{1,2}),?\s+(\d{4})/i,    // Month DD, YYYY
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      try {
        const dateStr = match[0];
        const date = new Date(dateStr);
        if (!isNaN(date.getTime())) {
          return date;
        }
      } catch {
        continue;
      }
    }
  }

  return null;
}

/**
 * Extract reference/transaction number from OCR text.
 * Looks for patterns like: Ref: ABC123  |  Transaction: 12345  |  Ref No. ABC-123
 */
function extractReference(text: string): string | null {
  const patterns = [
    /(?:ref|reference|txn|transaction|trans)[:\s.#]*\s*([A-Z0-9\-]{4,20})/i,
    /(?:receipt|slip)[:\s.#]*\s*([A-Z0-9\-]{4,20})/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      return match[1].trim();
    }
  }

  return null;
}
