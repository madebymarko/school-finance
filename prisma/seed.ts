import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { hash } from "bcryptjs";

const url = process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL;
const adapter = new PrismaPg({ connectionString: url });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding Lyton Primary School data...\n");

  // ────────────────────────────────────────
  // 1. SCHOOL SETTINGS
  // ────────────────────────────────────────
  console.log("📋 Creating school settings...");
  await prisma.schoolSettings.upsert({
    where: { id: "default" },
    update: {
      schoolName: "Lyton Primary School",
      address: "14 Lyton Road, Harare, Zimbabwe",
      phone: "+263 00 000 0000",
      email: "admin@lytonprimary.ac.zw",
      currency: "USD",
      invoicePrefix: "LPS-INV",
      receiptPrefix: "LPS-RCT",
      paymentPrefix: "LPS-PAY",
    },
    create: {
      id: "default",
      schoolName: "Lyton Primary School",
      address: "14 Lyton Road, Harare, Zimbabwe",
      phone: "+263 00 000 0000",
      email: "admin@lytonprimary.ac.zw",
      currency: "USD",
      invoicePrefix: "LPS-INV",
      receiptPrefix: "LPS-RCT",
      paymentPrefix: "LPS-PAY",
      nextInvoiceNo: 1,
      nextReceiptNo: 1,
      nextPaymentNo: 1,
    },
  });

  // ────────────────────────────────────────
  // 2. FEE CATEGORIES
  // ────────────────────────────────────────
  console.log("💰 Creating fee categories...");
  const tuition = await prisma.feeCategory.upsert({
    where: { name: "Tuition" },
    update: { description: "Tuition fees per term" },
    create: { name: "Tuition", description: "Tuition fees per term" },
  });
  const levy = await prisma.feeCategory.upsert({
    where: { name: "Levy" },
    update: { description: "Development levy, exams, stationery, ZIMSEC" },
    create: { name: "Levy", description: "Development levy, exams, stationery, ZIMSEC" },
  });
  const activities = await prisma.feeCategory.upsert({
    where: { name: "Activities" },
    update: { description: "Sports, clubs, field trips, extra-curricular" },
    create: { name: "Activities", description: "Sports, clubs, field trips, extra-curricular" },
  });

  // ────────────────────────────────────────
  // 3. ADMIN & STAFF USERS
  // ────────────────────────────────────────
  console.log("👤 Creating staff accounts...");
  const pw = await hash("admin123", 12);

  const superAdmin = await prisma.user.upsert({
    where: { email: "headmaster@lytonprimary.ac.zw" },
    update: {},
    create: {
      email: "headmaster@lytonprimary.ac.zw",
      name: "Mr Tendai Moyo",
      firstName: "Tendai",
      lastName: "Moyo",
      phone: "+263 00 000 0001",
      whatsappPhone: "+263 00 000 0002",
      passwordHash: pw,
      role: "SUPER_ADMIN",
    },
  });

  const schoolAdmin = await prisma.user.upsert({
    where: { email: "admin@lytonprimary.ac.zw" },
    update: {},
    create: {
      email: "admin@lytonprimary.ac.zw",
      name: "Mrs Rumbidzai Nyathi",
      firstName: "Rumbidzai",
      lastName: "Nyathi",
      phone: "+263 00 000 0003",
      whatsappPhone: "+263 00 000 0004",
      passwordHash: pw,
      role: "SCHOOL_ADMIN",
    },
  });

  const accountant = await prisma.user.upsert({
    where: { email: "accounts@lytonprimary.ac.zw" },
    update: {},
    create: {
      email: "accounts@lytonprimary.ac.zw",
      name: "Mr Farai Chikwanha",
      firstName: "Farai",
      lastName: "Chikwanha",
      phone: "+263 00 000 0005",
      whatsappPhone: "+263 00 000 0006",
      passwordHash: pw,
      role: "ACCOUNTANT",
    },
  });

  // ────────────────────────────────────────
  // 4. GRADES (ECD A, ECD B, Grade 1–7)
  // ────────────────────────────────────────
  console.log("🏫 Creating grades...");
  const gradeData = [
    { name: "ECD A", level: 0 },
    { name: "ECD B", level: 1 },
    { name: "Grade 1", level: 2 },
    { name: "Grade 2", level: 3 },
    { name: "Grade 3", level: 4 },
    { name: "Grade 4", level: 5 },
    { name: "Grade 5", level: 6 },
    { name: "Grade 6", level: 7 },
    { name: "Grade 7", level: 8 },
  ];

  const grades: Record<string, string> = {};
  for (const g of gradeData) {
    const grade = await prisma.grade.upsert({
      where: { name: g.name },
      update: { level: g.level },
      create: g,
    });
    grades[g.name] = grade.id;
  }

  // ────────────────────────────────────────
  // 5. ACADEMIC YEAR & TERMS
  // ────────────────────────────────────────
  console.log("📅 Creating academic year & terms...");
  const academicYear = await prisma.academicYear.upsert({
    where: { name: "2026" },
    update: {},
    create: {
      name: "2026",
      startDate: new Date("2026-01-14"),
      endDate: new Date("2026-12-04"),
      isCurrent: true,
    },
  });

  const termData = [
    { name: "Term 1", startDate: new Date("2026-01-14"), endDate: new Date("2026-04-09"), isCurrent: true },
    { name: "Term 2", startDate: new Date("2026-05-05"), endDate: new Date("2026-08-07"), isCurrent: false },
    { name: "Term 3", startDate: new Date("2026-09-08"), endDate: new Date("2026-12-04"), isCurrent: false },
  ];

  const terms: Record<string, string> = {};
  for (const t of termData) {
    const term = await prisma.term.upsert({
      where: { name_academicYearId: { name: t.name, academicYearId: academicYear.id } },
      update: { isCurrent: t.isCurrent },
      create: { ...t, academicYearId: academicYear.id },
    });
    terms[t.name] = term.id;
  }

  // ────────────────────────────────────────
  // 6. FEE STRUCTURES (per grade, Term 1)
  // ────────────────────────────────────────
  console.log("📊 Creating fee structures...");

  // Realistic Harare primary school fees (USD)
  const feeAmounts: Record<string, { tuition: number; levy: number; activities: number }> = {
    "ECD A":   { tuition: 120, levy: 35, activities: 15 },
    "ECD B":   { tuition: 120, levy: 35, activities: 15 },
    "Grade 1": { tuition: 150, levy: 45, activities: 20 },
    "Grade 2": { tuition: 150, levy: 45, activities: 20 },
    "Grade 3": { tuition: 160, levy: 50, activities: 25 },
    "Grade 4": { tuition: 160, levy: 50, activities: 25 },
    "Grade 5": { tuition: 175, levy: 55, activities: 30 },
    "Grade 6": { tuition: 175, levy: 55, activities: 30 },
    "Grade 7": { tuition: 200, levy: 65, activities: 35 },
  };

  const feeStructures: Record<string, string> = {};
  const feeItemsMap: Record<string, { id: string; amount: number; desc: string }[]> = {};

  for (const [gradeName, amounts] of Object.entries(feeAmounts)) {
    const total = amounts.tuition + amounts.levy + amounts.activities;
    const fs = await prisma.feeStructure.upsert({
      where: {
        gradeId_academicYearId_termId: {
          gradeId: grades[gradeName],
          academicYearId: academicYear.id,
          termId: terms["Term 1"],
        },
      },
      update: { totalAmount: total },
      create: {
        name: `${gradeName} - Term 1 2026`,
        gradeId: grades[gradeName],
        academicYearId: academicYear.id,
        termId: terms["Term 1"],
        totalAmount: total,
      },
    });
    feeStructures[gradeName] = fs.id;

    // Delete existing fee items to avoid duplicates on re-seed
    await prisma.feeItem.deleteMany({ where: { feeStructureId: fs.id } });

    const items = [
      { feeStructureId: fs.id, feeCategoryId: tuition.id, amount: amounts.tuition },
      { feeStructureId: fs.id, feeCategoryId: levy.id, amount: amounts.levy },
      { feeStructureId: fs.id, feeCategoryId: activities.id, amount: amounts.activities, isOptional: true },
    ];

    const createdItems: { id: string; amount: number; desc: string }[] = [];
    for (const item of items) {
      const fi = await prisma.feeItem.create({ data: item });
      const catName = item.feeCategoryId === tuition.id ? "Tuition" : item.feeCategoryId === levy.id ? "Levy" : "Activities";
      createdItems.push({ id: fi.id, amount: item.amount, desc: `${catName} - ${gradeName} Term 1` });
    }
    feeItemsMap[gradeName] = createdItems;
  }

  // ────────────────────────────────────────
  // 7. PARENTS (20 families)
  // ────────────────────────────────────────
  console.log("👨‍👩‍👧‍👦 Creating parent accounts...");
  const parentPw = await hash("parent123", 12);

  const parentData = [
    { email: "t.mukandi@example.com",       firstName: "Tatenda",    lastName: "Mukandi",    phone: "+263 00 000 0007", nationalId: "63-123456A78" },
    { email: "s.chirwa@example.com",        firstName: "Shamiso",    lastName: "Chirwa",     phone: "+263 00 000 0008", nationalId: "63-234567B89" },
    { email: "j.madziva@example.com",       firstName: "Joseph",     lastName: "Madziva",    phone: "+263 00 000 0009", nationalId: "63-345678C90" },
    { email: "r.mutasa@example.com",        firstName: "Ruvimbo",    lastName: "Mutasa",     phone: "+263 00 000 0010", nationalId: "63-456789D01" },
    { email: "k.chigumba@example.com",      firstName: "Kudakwashe", lastName: "Chigumba",   phone: "+263 00 000 0011", nationalId: "63-567890E12" },
    { email: "g.sibanda@example.com",       firstName: "Grace",      lastName: "Sibanda",    phone: "+263 00 000 0012", nationalId: "63-678901F23" },
    { email: "m.ncube@example.com",         firstName: "Mthokozisi", lastName: "Ncube",      phone: "+263 00 000 0013", nationalId: "63-789012G34" },
    { email: "c.makoni@example.com",        firstName: "Chiedza",    lastName: "Makoni",     phone: "+263 00 000 0014", nationalId: "63-890123H45" },
    { email: "p.zvidzai@example.com",       firstName: "Prosper",    lastName: "Zvidzai",    phone: "+263 00 000 0015", nationalId: "63-901234I56" },
    { email: "n.marange@example.com",       firstName: "Nyasha",     lastName: "Marange",    phone: "+263 00 000 0016", nationalId: "63-012345J67" },
    { email: "t.dube@example.com",          firstName: "Thandeka",   lastName: "Dube",       phone: "+263 00 000 0017", nationalId: "63-112345K78" },
    { email: "w.mugabe@example.com",        firstName: "Wellington", lastName: "Mugabe",     phone: "+263 00 000 0018", nationalId: "63-223456L89" },
    { email: "e.chinyanga@example.com",     firstName: "Esther",     lastName: "Chinyanga",  phone: "+263 00 000 0019", nationalId: "63-334567M90" },
    { email: "b.matiza@example.com",        firstName: "Blessing",   lastName: "Matiza",     phone: "+263 00 000 0020", nationalId: "63-445678N01" },
    { email: "l.chakaipa@example.com",      firstName: "Lovemore",   lastName: "Chakaipa",   phone: "+263 00 000 0021", nationalId: "63-556789O12" },
    { email: "m.gwanzura@example.com",      firstName: "Makanaka",   lastName: "Gwanzura",   phone: "+263 00 000 0022", nationalId: "63-667890P23" },
    { email: "s.mapuranga@example.com",     firstName: "Simbarashe", lastName: "Mapuranga",  phone: "+263 00 000 0023", nationalId: "63-778901Q34" },
    { email: "a.matendere@example.com",     firstName: "Anita",      lastName: "Matendere",  phone: "+263 00 000 0024", nationalId: "63-889012R45" },
    { email: "f.gumbo@example.com",         firstName: "Fungai",     lastName: "Gumbo",      phone: "+263 00 000 0025", nationalId: "63-990123S56" },
    { email: "d.chipunza@example.com",      firstName: "David",      lastName: "Chipunza",   phone: "+263 00 000 0026", nationalId: "63-001234T67" },
  ];

  const parentIds: string[] = [];
  for (const p of parentData) {
    const user = await prisma.user.upsert({
      where: { email: p.email },
      update: {},
      create: {
        email: p.email,
        name: `${p.firstName} ${p.lastName}`,
        firstName: p.firstName,
        lastName: p.lastName,
        phone: p.phone,
        whatsappPhone: p.phone,
        passwordHash: parentPw,
        role: "PARENT",
      },
    });

    const parent = await prisma.parent.upsert({
      where: { userId: user.id },
      update: { nationalId: p.nationalId },
      create: {
        userId: user.id,
        address: "Harare, Zimbabwe",
        nationalId: p.nationalId,
      },
    });
    parentIds.push(parent.id);
  }

  // ────────────────────────────────────────
  // 8. STUDENTS (35 students across grades)
  // ────────────────────────────────────────
  console.log("🎒 Creating students...");

  const studentData = [
    // ECD A (4 students)
    { admNo: "LPS-2026-001", first: "Tariro",     last: "Mukandi",    dob: "2020-03-15", grade: "ECD A",   parentIdx: 0 },
    { admNo: "LPS-2026-002", first: "Tinotenda",  last: "Chirwa",     dob: "2020-06-22", grade: "ECD A",   parentIdx: 1 },
    { admNo: "LPS-2026-003", first: "Anesu",      last: "Madziva",    dob: "2020-01-08", grade: "ECD A",   parentIdx: 2 },
    { admNo: "LPS-2026-004", first: "Rutendo",    last: "Mutasa",     dob: "2020-09-30", grade: "ECD A",   parentIdx: 3 },

    // ECD B (4 students)
    { admNo: "LPS-2026-005", first: "Tadiwanashe",last: "Chigumba",   dob: "2019-04-12", grade: "ECD B",   parentIdx: 4 },
    { admNo: "LPS-2026-006", first: "Yeukai",     last: "Sibanda",    dob: "2019-07-19", grade: "ECD B",   parentIdx: 5 },
    { admNo: "LPS-2026-007", first: "Nkosiyabo",  last: "Ncube",      dob: "2019-11-03", grade: "ECD B",   parentIdx: 6 },
    { admNo: "LPS-2026-008", first: "Maita",      last: "Makoni",     dob: "2019-02-25", grade: "ECD B",   parentIdx: 7 },

    // Grade 1 (4 students)
    { admNo: "LPS-2026-009", first: "Tinashe",    last: "Zvidzai",    dob: "2018-05-14", grade: "Grade 1", parentIdx: 8 },
    { admNo: "LPS-2026-010", first: "Rufaro",     last: "Marange",    dob: "2018-08-20", grade: "Grade 1", parentIdx: 9 },
    { admNo: "LPS-2026-011", first: "Sipho",      last: "Dube",       dob: "2018-12-01", grade: "Grade 1", parentIdx: 10 },
    { admNo: "LPS-2026-012", first: "Chenai",     last: "Mugabe",     dob: "2018-03-09", grade: "Grade 1", parentIdx: 11 },

    // Grade 2 (4 students)
    { admNo: "LPS-2026-013", first: "Tafadzwa",   last: "Chinyanga",  dob: "2017-06-18", grade: "Grade 2", parentIdx: 12 },
    { admNo: "LPS-2026-014", first: "Munyaradzi", last: "Matiza",     dob: "2017-01-27", grade: "Grade 2", parentIdx: 13 },
    { admNo: "LPS-2026-015", first: "Rudo",       last: "Chakaipa",   dob: "2017-09-05", grade: "Grade 2", parentIdx: 14 },
    { admNo: "LPS-2026-016", first: "Takudzwa",   last: "Gwanzura",   dob: "2017-04-13", grade: "Grade 2", parentIdx: 15 },

    // Grade 3 (4 students)
    { admNo: "LPS-2026-017", first: "Tendai",     last: "Mapuranga",  dob: "2016-07-22", grade: "Grade 3", parentIdx: 16 },
    { admNo: "LPS-2026-018", first: "Chipo",      last: "Matendere",  dob: "2016-10-11", grade: "Grade 3", parentIdx: 17 },
    { admNo: "LPS-2026-019", first: "Farai",      last: "Gumbo",      dob: "2016-02-28", grade: "Grade 3", parentIdx: 18 },
    { admNo: "LPS-2026-020", first: "Nyasha",     last: "Chipunza",   dob: "2016-05-16", grade: "Grade 3", parentIdx: 19 },

    // Grade 4 (4 students) – reuse parents (siblings)
    { admNo: "LPS-2026-021", first: "Kudzai",     last: "Mukandi",    dob: "2015-08-04", grade: "Grade 4", parentIdx: 0 },
    { admNo: "LPS-2026-022", first: "Batanai",    last: "Chirwa",     dob: "2015-11-19", grade: "Grade 4", parentIdx: 1 },
    { admNo: "LPS-2026-023", first: "Tadiwanashe",last: "Madziva",    dob: "2015-01-30", grade: "Grade 4", parentIdx: 2 },
    { admNo: "LPS-2026-024", first: "Panashe",    last: "Mutasa",     dob: "2015-06-07", grade: "Grade 4", parentIdx: 3 },

    // Grade 5 (4 students)
    { admNo: "LPS-2026-025", first: "Tapiwa",     last: "Chigumba",   dob: "2014-09-15", grade: "Grade 5", parentIdx: 4 },
    { admNo: "LPS-2026-026", first: "Nomsa",      last: "Sibanda",    dob: "2014-12-23", grade: "Grade 5", parentIdx: 5 },
    { admNo: "LPS-2026-027", first: "Sibusiso",   last: "Ncube",      dob: "2014-03-02", grade: "Grade 5", parentIdx: 6 },
    { admNo: "LPS-2026-028", first: "Ruvarashe",  last: "Makoni",     dob: "2014-07-10", grade: "Grade 5", parentIdx: 7 },

    // Grade 6 (3 students)
    { admNo: "LPS-2026-029", first: "Tanaka",     last: "Zvidzai",    dob: "2013-10-18", grade: "Grade 6", parentIdx: 8 },
    { admNo: "LPS-2026-030", first: "Ropafadzo",  last: "Marange",    dob: "2013-04-26", grade: "Grade 6", parentIdx: 9 },
    { admNo: "LPS-2026-031", first: "Nompilo",    last: "Dube",       dob: "2013-08-09", grade: "Grade 6", parentIdx: 10 },

    // Grade 7 (4 students)
    { admNo: "LPS-2026-032", first: "Blessing",   last: "Mugabe",     dob: "2012-11-17", grade: "Grade 7", parentIdx: 11 },
    { admNo: "LPS-2026-033", first: "Fungai",     last: "Chinyanga",  dob: "2012-02-05", grade: "Grade 7", parentIdx: 12 },
    { admNo: "LPS-2026-034", first: "Tatenda",    last: "Matiza",     dob: "2012-06-13", grade: "Grade 7", parentIdx: 13 },
    { admNo: "LPS-2026-035", first: "Rejoice",    last: "Chakaipa",   dob: "2012-09-21", grade: "Grade 7", parentIdx: 14 },
  ];

  const studentIds: { id: string; grade: string; admNo: string; name: string; parentIdx: number }[] = [];

  for (const s of studentData) {
    const student = await prisma.student.upsert({
      where: { admissionNo: s.admNo },
      update: { gradeId: grades[s.grade] },
      create: {
        admissionNo: s.admNo,
        firstName: s.first,
        lastName: s.last,
        dateOfBirth: new Date(s.dob),
        gradeId: grades[s.grade],
      },
    });

    // Link to parent
    const existing = await prisma.studentParent.findFirst({
      where: { studentId: student.id, parentId: parentIds[s.parentIdx] },
    });
    if (!existing) {
      await prisma.studentParent.create({
        data: {
          studentId: student.id,
          parentId: parentIds[s.parentIdx],
          isPrimary: true,
        },
      });
    }

    studentIds.push({
      id: student.id,
      grade: s.grade,
      admNo: s.admNo,
      name: `${s.first} ${s.last}`,
      parentIdx: s.parentIdx,
    });
  }

  // ────────────────────────────────────────
  // 9. INVOICES (Term 1 for all students)
  // ────────────────────────────────────────
  console.log("🧾 Generating invoices...");

  // Clean existing invoices to avoid duplicates
  await prisma.invoiceItem.deleteMany({});
  await prisma.reminderLog.deleteMany({});
  await prisma.receipt.deleteMany({});
  await prisma.payment.deleteMany({});
  await prisma.invoice.deleteMany({});

  let invoiceCounter = 1;
  const invoices: { id: string; studentId: string; grade: string; amount: number; studentName: string; parentIdx: number }[] = [];

  for (const s of studentIds) {
    const fees = feeAmounts[s.grade];
    const total = fees.tuition + fees.levy + fees.activities;
    const invNum = `LPS-INV-2026-${String(invoiceCounter).padStart(5, "0")}`;

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber: invNum,
        studentId: s.id,
        feeStructureId: feeStructures[s.grade],
        academicYearId: academicYear.id,
        termId: terms["Term 1"],
        subtotal: total,
        discount: 0,
        totalAmount: total,
        paidAmount: 0,
        balance: total,
        status: "SENT",
        dueDate: new Date("2026-02-14"), // 1 month after term start
        sentAt: new Date("2026-01-15"),
      },
    });

    // Create invoice items
    const items = feeItemsMap[s.grade];
    for (const item of items) {
      await prisma.invoiceItem.create({
        data: {
          invoiceId: invoice.id,
          feeItemId: item.id,
          description: item.desc,
          amount: item.amount,
        },
      });
    }

    invoices.push({
      id: invoice.id,
      studentId: s.id,
      grade: s.grade,
      amount: total,
      studentName: s.name,
      parentIdx: s.parentIdx,
    });
    invoiceCounter++;
  }

  // ────────────────────────────────────────
  // 10. PAYMENTS & RECEIPTS (mixed statuses)
  // ────────────────────────────────────────
  console.log("💳 Creating payments & receipts...");

  let paymentCounter = 1;
  let receiptCounter = 1;

  const paymentMethods = ["BANK_TRANSFER", "MOBILE_MONEY", "CASH", "BANK_TRANSFER", "MOBILE_MONEY"] as const;

  for (let i = 0; i < invoices.length; i++) {
    const inv = invoices[i];
    const scenario = i % 7; // 7 different payment scenarios

    if (scenario === 0) {
      // FULLY PAID — single verified payment
      const refNum = `LPS-PAY-2026-${String(paymentCounter).padStart(5, "0")}`;
      const payment = await prisma.payment.create({
        data: {
          referenceNumber: refNum,
          invoiceId: inv.id,
          studentId: inv.studentId,
          amount: inv.amount,
          paymentMethod: paymentMethods[i % paymentMethods.length],
          paymentDate: new Date(`2026-01-${20 + (i % 10)}`),
          status: "VERIFIED",
          verifiedById: accountant.id,
          verifiedAt: new Date(`2026-01-${21 + (i % 10)}`),
          notes: "Full payment received",
        },
      });
      paymentCounter++;

      // Create receipt
      const rctNum = `LPS-RCT-2026-${String(receiptCounter).padStart(5, "0")}`;
      await prisma.receipt.create({
        data: {
          receiptNumber: rctNum,
          paymentId: payment.id,
          amount: inv.amount,
          issuedAt: new Date(`2026-01-${21 + (i % 10)}`),
        },
      });
      receiptCounter++;

      // Update invoice
      await prisma.invoice.update({
        where: { id: inv.id },
        data: { paidAmount: inv.amount, balance: 0, status: "PAID" },
      });

    } else if (scenario === 1) {
      // PARTIAL PAYMENT — half paid, verified
      const halfAmount = Math.round(inv.amount / 2);
      const refNum = `LPS-PAY-2026-${String(paymentCounter).padStart(5, "0")}`;
      const payment = await prisma.payment.create({
        data: {
          referenceNumber: refNum,
          invoiceId: inv.id,
          studentId: inv.studentId,
          amount: halfAmount,
          paymentMethod: "BANK_TRANSFER",
          paymentDate: new Date("2026-02-03"),
          status: "VERIFIED",
          verifiedById: accountant.id,
          verifiedAt: new Date("2026-02-04"),
          notes: "Partial payment — parent promised balance by end of February",
        },
      });
      paymentCounter++;

      const rctNum = `LPS-RCT-2026-${String(receiptCounter).padStart(5, "0")}`;
      await prisma.receipt.create({
        data: {
          receiptNumber: rctNum,
          paymentId: payment.id,
          amount: halfAmount,
          issuedAt: new Date("2026-02-04"),
        },
      });
      receiptCounter++;

      await prisma.invoice.update({
        where: { id: inv.id },
        data: { paidAmount: halfAmount, balance: inv.amount - halfAmount, status: "PARTIAL" },
      });

    } else if (scenario === 2) {
      // PENDING OCR PAYMENT — bank slip uploaded, awaiting verification
      const refNum = `LPS-PAY-2026-${String(paymentCounter).padStart(5, "0")}`;
      await prisma.payment.create({
        data: {
          referenceNumber: refNum,
          invoiceId: inv.id,
          studentId: inv.studentId,
          amount: inv.amount,
          paymentMethod: "BANK_TRANSFER",
          paymentDate: new Date("2026-04-10"),
          status: "PENDING",
          bankSlipUrl: `/uploads/slips/${refNum}.jpg`,
          bankSlipOcrText: `CBZ BANK\nDATE: 10/04/2026\nAMOUNT: $${inv.amount}.00\nREF: ${refNum}\nPAYEE: LYTON PRIMARY SCHOOL\nACCOUNT: 12345678`,
          ocrExtractedAmount: inv.amount,
          ocrExtractedDate: new Date("2026-04-10"),
          ocrExtractedRef: refNum,
          ocrConfidence: 0.87,
          notes: "Bank slip uploaded via parent portal",
        },
      });
      paymentCounter++;

    } else if (scenario === 3) {
      // OVERDUE — no payment made, past due date
      await prisma.invoice.update({
        where: { id: inv.id },
        data: { status: "OVERDUE" },
      });

    } else if (scenario === 4) {
      // OVERDUE with partial + pending second payment
      const partialAmount = Math.round(inv.amount * 0.4);
      const refNum1 = `LPS-PAY-2026-${String(paymentCounter).padStart(5, "0")}`;
      const payment1 = await prisma.payment.create({
        data: {
          referenceNumber: refNum1,
          invoiceId: inv.id,
          studentId: inv.studentId,
          amount: partialAmount,
          paymentMethod: "MOBILE_MONEY",
          paymentDate: new Date("2026-02-10"),
          status: "VERIFIED",
          verifiedById: accountant.id,
          verifiedAt: new Date("2026-02-11"),
          notes: "EcoCash payment",
        },
      });
      paymentCounter++;

      const rctNum1 = `LPS-RCT-2026-${String(receiptCounter).padStart(5, "0")}`;
      await prisma.receipt.create({
        data: {
          receiptNumber: rctNum1,
          paymentId: payment1.id,
          amount: partialAmount,
          issuedAt: new Date("2026-02-11"),
        },
      });
      receiptCounter++;

      // Second payment pending
      const remaining = inv.amount - partialAmount;
      const refNum2 = `LPS-PAY-2026-${String(paymentCounter).padStart(5, "0")}`;
      await prisma.payment.create({
        data: {
          referenceNumber: refNum2,
          invoiceId: inv.id,
          studentId: inv.studentId,
          amount: remaining,
          paymentMethod: "BANK_TRANSFER",
          paymentDate: new Date("2026-04-08"),
          status: "PENDING",
          bankSlipUrl: `/uploads/slips/${refNum2}.jpg`,
          bankSlipOcrText: `STANBIC BANK\nDATE: 08/04/2026\nAMOUNT: $${remaining}.00\nREF: ${refNum2}\nLYTON PRIMARY`,
          ocrExtractedAmount: remaining,
          ocrExtractedDate: new Date("2026-04-08"),
          ocrExtractedRef: refNum2,
          ocrConfidence: 0.92,
        },
      });
      paymentCounter++;

      await prisma.invoice.update({
        where: { id: inv.id },
        data: { paidAmount: partialAmount, balance: remaining, status: "PARTIAL" },
      });

    } else if (scenario === 5) {
      // REJECTED PAYMENT — bad slip
      const refNum = `LPS-PAY-2026-${String(paymentCounter).padStart(5, "0")}`;
      await prisma.payment.create({
        data: {
          referenceNumber: refNum,
          invoiceId: inv.id,
          studentId: inv.studentId,
          amount: inv.amount,
          paymentMethod: "BANK_TRANSFER",
          paymentDate: new Date("2026-03-05"),
          status: "REJECTED",
          bankSlipUrl: `/uploads/slips/${refNum}.jpg`,
          bankSlipOcrText: "Unreadable scan — low resolution image",
          ocrConfidence: 0.23,
          verifiedById: accountant.id,
          verifiedAt: new Date("2026-03-06"),
          rejectionReason: "Bank slip is illegible. Please upload a clearer photo.",
        },
      });
      paymentCounter++;

      await prisma.invoice.update({
        where: { id: inv.id },
        data: { status: "OVERDUE" },
      });

    } else {
      // scenario === 6: SENT but not yet due (or just due) — no payment
      // Keep as SENT (default)
    }
  }

  // Update school settings counters
  await prisma.schoolSettings.update({
    where: { id: "default" },
    data: {
      nextInvoiceNo: invoiceCounter,
      nextReceiptNo: receiptCounter,
      nextPaymentNo: paymentCounter,
    },
  });

  // ────────────────────────────────────────
  // 11. REMINDER SCHEDULES & TEMPLATES
  // ────────────────────────────────────────
  console.log("📨 Setting up reminder system...");

  const reminderSchedules = [
    { level: "GENTLE" as const, daysAfterDue: 7 },
    { level: "FIRM" as const, daysAfterDue: 21 },
    { level: "FINAL" as const, daysAfterDue: 45 },
  ];
  for (const schedule of reminderSchedules) {
    await prisma.reminderSchedule.upsert({
      where: { level: schedule.level },
      update: { daysAfterDue: schedule.daysAfterDue },
      create: schedule,
    });
  }

  // Delete old templates to avoid duplicates
  await prisma.reminderTemplate.deleteMany({});

  await prisma.reminderTemplate.create({
    data: {
      name: "Gentle Reminder",
      level: "GENTLE",
      channel: "WHATSAPP",
      subject: "Friendly Fee Reminder — Lyton Primary",
      body: "Mhoro Parent/Guardian,\n\nThis is a gentle reminder that school fees of {{currency}}{{amount}} for {{studentName}} ({{grade}}) are due. Please arrange payment at your earliest convenience.\n\nThank you for your continued support.\n— Lyton Primary School\n📞 +263 00 000 0000",
    },
  });
  await prisma.reminderTemplate.create({
    data: {
      name: "Firm Reminder",
      level: "FIRM",
      channel: "WHATSAPP",
      subject: "Overdue Fees Notice — Lyton Primary",
      body: "Dear Parent/Guardian,\n\nPlease note that fees of {{currency}}{{amount}} for {{studentName}} ({{grade}}) are now {{daysOverdue}} days overdue.\n\nKindly arrange payment immediately to avoid disruption to your child's learning.\n\nContact our accounts office for payment plans.\n— Lyton Primary School\n📞 +263 00 000 0000",
    },
  });
  await prisma.reminderTemplate.create({
    data: {
      name: "Final Notice",
      level: "FINAL",
      channel: "WHATSAPP",
      subject: "URGENT: Final Fee Notice — Lyton Primary",
      body: "URGENT: Dear Parent/Guardian,\n\nThis is a final notice regarding outstanding fees of {{currency}}{{amount}} for {{studentName}} ({{grade}}), now {{daysOverdue}} days overdue.\n\nFailure to settle may result in your child being excluded from end-of-term examinations.\n\nPlease visit the school office or call us immediately.\n— Lyton Primary School\n📞 +263 00 000 0000",
    },
  });

  // ────────────────────────────────────────
  // 12. REMINDER LOGS (for overdue invoices)
  // ────────────────────────────────────────
  console.log("📝 Creating reminder history...");
  const overdueInvoices = await prisma.invoice.findMany({
    where: { status: "OVERDUE" },
    include: { student: { include: { parents: { include: { parent: { include: { user: true } } } } } } },
  });

  const gentleTemplate = await prisma.reminderTemplate.findFirst({ where: { level: "GENTLE" } });

  if (gentleTemplate) {
    for (const inv of overdueInvoices) {
      const parentUser = inv.student.parents[0]?.parent?.user;
      if (parentUser) {
        await prisma.reminderLog.create({
          data: {
            invoiceId: inv.id,
            templateId: gentleTemplate.id,
            channel: "WHATSAPP",
            level: "GENTLE",
            recipientPhone: parentUser.whatsappPhone || parentUser.phone,
            messageBody: `Mhoro ${parentUser.firstName}, this is a gentle reminder that school fees of $${inv.balance} for ${inv.student.firstName} ${inv.student.lastName} are due. — Lyton Primary School`,
            status: "DELIVERED",
            sentAt: new Date("2026-02-21"),
            deliveredAt: new Date("2026-02-21"),
          },
        });
      }
    }
  }

  // ────────────────────────────────────────
  // 13. AUDIT LOGS
  // ────────────────────────────────────────
  console.log("📋 Creating audit trail...");
  await prisma.auditLog.createMany({
    data: [
      { userId: superAdmin.id, action: "CREATE", entityType: "AcademicYear", entityId: academicYear.id, details: { name: "2026" }, createdAt: new Date("2026-01-10") },
      { userId: schoolAdmin.id, action: "CREATE", entityType: "FeeStructure", entityId: feeStructures["Grade 1"], details: { grade: "Grade 1", total: 215 }, createdAt: new Date("2026-01-12") },
      { userId: accountant.id, action: "GENERATE_INVOICE", entityType: "Invoice", entityId: invoices[0].id, details: { count: 35, term: "Term 1" }, createdAt: new Date("2026-01-15") },
      { userId: accountant.id, action: "VERIFY", entityType: "Payment", entityId: "batch", details: { verified: 10, rejected: 1 }, createdAt: new Date("2026-02-15") },
      { userId: accountant.id, action: "SEND_REMINDER", entityType: "ReminderLog", entityId: "batch", details: { level: "GENTLE", count: overdueInvoices.length }, createdAt: new Date("2026-02-21") },
    ],
  });

  // ────────────────────────────────────────
  // 14. NOTIFICATIONS
  // ────────────────────────────────────────
  console.log("🔔 Creating notifications...");
  await prisma.notification.createMany({
    data: [
      { userId: superAdmin.id, title: "Term 1 Invoices Generated", message: "35 invoices have been generated for Term 1 2026.", link: "/invoices", createdAt: new Date("2026-01-15") },
      { userId: accountant.id, title: "New Payment Uploaded", message: "A parent has uploaded a bank slip for verification.", link: "/payments", createdAt: new Date("2026-04-10") },
      { userId: accountant.id, title: "Overdue Invoices Alert", message: "8 invoices are now overdue. Consider sending reminders.", link: "/arrears", isRead: true, createdAt: new Date("2026-02-20") },
      { userId: schoolAdmin.id, title: "Collection Rate Update", message: "Current collection rate is at 62%. Term 1 target is 80%.", link: "/reports", createdAt: new Date("2026-03-15") },
    ],
  });

  // ────────────────────────────────────────
  // DONE
  // ────────────────────────────────────────
  console.log("\n✅ Lyton Primary School data seeded successfully!\n");
  console.log("📋 Summary:");
  console.log("   School: Lyton Primary School, Harare");
  console.log("   Grades: ECD A, ECD B, Grade 1–7 (9 grades)");
  console.log("   Students: 35");
  console.log("   Parents: 20 families");
  console.log("   Fee Structures: 9 (one per grade, Term 1)");
  console.log("   Invoices: 35 (all Term 1)");
  console.log("   Payments: various (paid, partial, pending, rejected, overdue)");
  console.log("\n🔑 Login Credentials (all passwords: admin123):");
  console.log("   Headmaster:  headmaster@lytonprimary.ac.zw");
  console.log("   Admin:       admin@lytonprimary.ac.zw");
  console.log("   Accountant:  accounts@lytonprimary.ac.zw");
  console.log("\n   Parents (password: parent123):");
  console.log("   Example:     t.mukandi@example.com");
  console.log("                s.chirwa@example.com");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
