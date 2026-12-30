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
  // Local bank slips write the day first: 05/04/2026 is 5 April.
  const dayFirst = text.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/);
  if (dayFirst) return validDate(+dayFirst[3], +dayFirst[2], +dayFirst[1]);

  const iso = text.match(/\b(\d{4})[/-](\d{1,2})[/-](\d{1,2})\b/);
  if (iso) return validDate(+iso[1], +iso[2], +iso[3]);

  const named = text.match(/([a-z]{3,9})\s+(\d{1,2}),?\s+(\d{4})/i); // Month DD, YYYY
  if (named) {
    const date = new Date(named[0]);
    if (!isNaN(date.getTime())) return date;
  }
  return null;
}

/** Rejects impossible dates such as 31/02 or month 13, which are OCR misreads. */
function validDate(year: number, month: number, day: number): Date | null {
  const date = new Date(year, month - 1, day);
  return date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

/**
 * Extract reference/transaction number from OCR text.
 * Looks for patterns like: Ref: ABC123  |  Transaction: 12345  |  Ref No. ABC-123
 */
function extractReference(text: string): string | null {
  const patterns = [
    /(?:reference|ref|transaction|trans|txn)\b(?:\s*(?:no|number)\b)?[:\s.#]*\s*([A-Z0-9\-]{4,20})/i,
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
