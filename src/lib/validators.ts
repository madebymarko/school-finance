import { z } from "zod";

// ── Auth ──
export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  role: z.enum(["SUPER_ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"]),
});

// ── Academic ──
export const academicYearSchema = z.object({
  name: z.string().min(1, "Name is required"),
  startDate: z.string().or(z.date()),
  endDate: z.string().or(z.date()),
  isCurrent: z.boolean().optional(),
});

export const termSchema = z.object({
  name: z.string().min(1, "Name is required"),
  startDate: z.string().or(z.date()),
  endDate: z.string().or(z.date()),
  academicYearId: z.string().min(1, "Academic year is required"),
  isCurrent: z.boolean().optional(),
});

export const gradeSchema = z.object({
  name: z.string().min(1, "Name is required"),
  level: z.number().int().positive("Level must be positive"),
});

// ── Students ──
export const studentSchema = z.object({
  admissionNo: z.string().min(1, "Admission number is required"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  dateOfBirth: z.string().or(z.date()).optional(),
  gradeId: z.string().min(1, "Grade is required"),
  parentIds: z.array(z.string()).optional(),
});

// ── Fee Structures ──
export const feeItemSchema = z.object({
  feeCategoryId: z.string().min(1, "Fee category is required"),
  amount: z.number().positive("Amount must be positive"),
  isOptional: z.boolean().optional(),
});

export const feeStructureSchema = z.object({
  name: z.string().min(1, "Name is required"),
  gradeId: z.string().min(1, "Grade is required"),
  academicYearId: z.string().min(1, "Academic year is required"),
  termId: z.string().min(1, "Term is required"),
  feeItems: z.array(feeItemSchema).min(1, "At least one fee item is required"),
});

// ── Invoices ──
export const generateInvoicesSchema = z.object({
  gradeId: z.string().min(1, "Grade is required"),
  academicYearId: z.string().min(1, "Academic year is required"),
  termId: z.string().min(1, "Term is required"),
  dueDate: z.string().or(z.date()),
});

// ── Payments ──
export const manualPaymentSchema = z.object({
  invoiceId: z.string().min(1, "Invoice is required"),
  studentId: z.string().min(1, "Student is required"),
  amount: z.number().positive("Amount must be positive"),
  paymentMethod: z.enum(["BANK_TRANSFER", "CASH", "MOBILE_MONEY", "CHEQUE", "OTHER"]),
  paymentDate: z.string().or(z.date()),
  notes: z.string().optional(),
});

export const verifyPaymentSchema = z.object({
  action: z.enum(["VERIFY", "REJECT"]),
  rejectionReason: z.string().optional(),
});

// ── Reminders ──
export const reminderTemplateSchema = z.object({
  name: z.string().min(1, "Name is required"),
  level: z.enum(["GENTLE", "FIRM", "FINAL"]),
  channel: z.enum(["WHATSAPP", "SMS", "IN_APP"]),
  subject: z.string().optional(),
  body: z.string().min(1, "Message body is required"),
});

export const sendRemindersSchema = z.object({
  level: z.enum(["GENTLE", "FIRM", "FINAL"]).optional(),
  invoiceIds: z.array(z.string()).optional(),
});

// ── Settings ──
export const schoolSettingsSchema = z.object({
  schoolName: z.string().min(1, "School name is required"),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  currency: z.string().min(1).optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type StudentInput = z.infer<typeof studentSchema>;
export type FeeStructureInput = z.infer<typeof feeStructureSchema>;
export type GenerateInvoicesInput = z.infer<typeof generateInvoicesSchema>;
export type ManualPaymentInput = z.infer<typeof manualPaymentSchema>;
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;
