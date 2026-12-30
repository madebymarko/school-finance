import { expect, test, vi } from "vitest";

const recognize = vi.hoisted(() => vi.fn());
vi.mock("tesseract.js", () => ({ default: { recognize } }));

import { processSlipOCR } from "@/lib/ocr";

const scan = (text: string) => {
  recognize.mockResolvedValue({ data: { text, confidence: 88 } });
  return processSlipOCR("slip.png");
};

test("reads the amount, date and reference from a typical slip", async () => {
  const slip = await scan("CBZ BANK\nDate: 15/04/2026\nReference: LPS00123\nAmount: $1,250.00");
  expect(slip.extractedAmount).toBe(1250);
  expect(slip.extractedDate?.getFullYear()).toBe(2026);
  expect(slip.extractedDate?.getMonth()).toBe(3);
  expect(slip.extractedDate?.getDate()).toBe(15);
  expect(slip.extractedRef).toContain("LPS00123");
  expect(slip.confidence).toBe(88);
});

test("returns nulls instead of guessing when the text is unreadable", async () => {
  const slip = await scan("~~ ??");
  expect(slip.extractedAmount).toBeNull();
  expect(slip.extractedDate).toBeNull();
});

test("reads slash dates day first and rejects impossible ones", async () => {
  const slip = await scan("Date 05/04/2026");
  expect([slip.extractedDate?.getDate(), slip.extractedDate?.getMonth()]).toEqual([5, 3]);
  expect((await scan("Date 31/02/2026")).extractedDate).toBeNull();
});

test.each([
  ["Reference: ABC-1234", "ABC-1234"],
  ["Ref No. TX99887", "TX99887"],
  ["Transaction: 1234567", "1234567"],
])("reads the reference in %s", async (text, expected) => {
  expect((await scan(text)).extractedRef).toBe(expected);
});
