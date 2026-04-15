import { PrismaClient } from "../src/generated/prisma";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Create school settings
  await prisma.schoolSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      schoolName: "Greenfield Academy",
      address: "123 Education Lane",
      phone: "+1234567890",
      email: "admin@greenfieldacademy.com",
      currency: "USD",
    },
  });

  // Create fee categories (fixed set)
  const feeCategories = ["Tuition", "Levy", "Activities"];
  for (const name of feeCategories) {
    await prisma.feeCategory.upsert({
      where: { name },
      update: {},
      create: { name, description: `${name} fees` },
    });
  }

  // Create super admin user
  const adminPassword = await hash("admin123", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@school.com" },
    update: {},
    create: {
      email: "admin@school.com",
      name: "Super Admin",
      firstName: "Super",
      lastName: "Admin",
      passwordHash: adminPassword,
      role: "SUPER_ADMIN",
    },
  });

  // Create accountant user
  const accountantPassword = await hash("accountant123", 12);
  await prisma.user.upsert({
    where: { email: "accountant@school.com" },
    update: {},
    create: {
      email: "accountant@school.com",
      name: "Jane Accountant",
      firstName: "Jane",
      lastName: "Accountant",
      passwordHash: accountantPassword,
      role: "ACCOUNTANT",
    },
  });

  // Create grades
  const grades = [
    { name: "Grade 1", level: 1 },
    { name: "Grade 2", level: 2 },
    { name: "Grade 3", level: 3 },
    { name: "Grade 4", level: 4 },
    { name: "Grade 5", level: 5 },
    { name: "Grade 6", level: 6 },
    { name: "Grade 7", level: 7 },
  ];

  for (const grade of grades) {
    await prisma.grade.upsert({
      where: { name: grade.name },
      update: {},
      create: grade,
    });
  }

  // Create academic year
  const academicYear = await prisma.academicYear.upsert({
    where: { name: "2026" },
    update: {},
    create: {
      name: "2026",
      startDate: new Date("2026-01-15"),
      endDate: new Date("2026-12-05"),
      isCurrent: true,
    },
  });

  // Create terms
  const terms = [
    { name: "Term 1", startDate: new Date("2026-01-15"), endDate: new Date("2026-04-10") },
    { name: "Term 2", startDate: new Date("2026-05-05"), endDate: new Date("2026-08-15") },
    { name: "Term 3", startDate: new Date("2026-09-01"), endDate: new Date("2026-12-05") },
  ];

  for (const term of terms) {
    await prisma.term.upsert({
      where: { name_academicYearId: { name: term.name, academicYearId: academicYear.id } },
      update: {},
      create: {
        ...term,
        academicYearId: academicYear.id,
        isCurrent: term.name === "Term 1",
      },
    });
  }

  // Create reminder schedules
  const reminderSchedules = [
    { level: "GENTLE" as const, daysAfterDue: 7 },
    { level: "FIRM" as const, daysAfterDue: 21 },
    { level: "FINAL" as const, daysAfterDue: 45 },
  ];

  for (const schedule of reminderSchedules) {
    await prisma.reminderSchedule.upsert({
      where: { level: schedule.level },
      update: {},
      create: schedule,
    });
  }

  // Create default reminder templates
  const templates = [
    {
      name: "Gentle Reminder",
      level: "GENTLE" as const,
      channel: "WHATSAPP" as const,
      subject: "Friendly Fee Reminder",
      body: "Dear Parent, this is a gentle reminder that fees of {{currency}}{{amount}} for {{studentName}} ({{grade}}) are due. Please make payment at your earliest convenience. Thank you! - {{schoolName}}",
    },
    {
      name: "Firm Reminder",
      level: "FIRM" as const,
      channel: "WHATSAPP" as const,
      subject: "Fee Payment Required",
      body: "Dear Parent, please note that fees of {{currency}}{{amount}} for {{studentName}} ({{grade}}) are now {{daysOverdue}} days overdue. Kindly arrange payment immediately to avoid further action. - {{schoolName}}",
    },
    {
      name: "Final Notice",
      level: "FINAL" as const,
      channel: "WHATSAPP" as const,
      subject: "Final Fee Notice",
      body: "URGENT: Dear Parent, this is a final notice regarding outstanding fees of {{currency}}{{amount}} for {{studentName}} ({{grade}}), now {{daysOverdue}} days overdue. Failure to pay may result in service restrictions. Please contact the school office immediately. - {{schoolName}}",
    },
  ];

  for (const template of templates) {
    await prisma.reminderTemplate.create({ data: template });
  }

  console.log("✅ Seeding complete!");
  console.log("   Admin login: admin@school.com / admin123");
  console.log("   Accountant login: accountant@school.com / accountant123");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
