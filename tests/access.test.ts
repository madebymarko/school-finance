import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { canCreateRole, isAuthorizedCron, slipExtension } from "@/lib/access";

const cronRequest = (authorization?: string) =>
  new Request("http://localhost/api/cron/x", { headers: authorization ? { authorization } : {} });

afterEach(() => vi.unstubAllEnvs());

describe("cron secret", () => {
  test("accepts only the exact bearer token", () => {
    vi.stubEnv("CRON_SECRET", "s3cret");
    expect(isAuthorizedCron(cronRequest("Bearer s3cret"))).toBe(true);
    expect(isAuthorizedCron(cronRequest("Bearer wrong!"))).toBe(false);
    expect(isAuthorizedCron(cronRequest())).toBe(false);
  });
  test("refuses everything when the secret is not configured", () => {
    vi.stubEnv("CRON_SECRET", "");
    expect(isAuthorizedCron(cronRequest("Bearer "))).toBe(false);
  });
});

test("who can create which staff account", () => {
  expect(canCreateRole("SUPER_ADMIN", "SUPER_ADMIN")).toBe(true);
  expect(canCreateRole("SCHOOL_ADMIN", "ACCOUNTANT")).toBe(true);
  expect(canCreateRole("SCHOOL_ADMIN", "SUPER_ADMIN")).toBe(false);
  expect(canCreateRole("ACCOUNTANT", "ACCOUNTANT")).toBe(false);
  expect(canCreateRole("PARENT", "ACCOUNTANT")).toBe(false);
  expect(canCreateRole(undefined, "SUPER_ADMIN")).toBe(false);
});

test("only images are accepted as slips", () => {
  expect(slipExtension("image/png")).toBe("png");
  expect(slipExtension("text/html")).toBeNull();
  expect(slipExtension("image/svg+xml")).toBeNull();
});

describe("route handlers", () => {
  const auth = vi.fn();
  const prisma = {
    user: { findUnique: vi.fn(), create: vi.fn() },
    parent: { findUnique: vi.fn() },
    invoice: { findUnique: vi.fn(), updateMany: vi.fn() },
  };

  beforeEach(() => {
    vi.resetAllMocks();
    vi.doMock("@/lib/auth", () => ({ auth }));
    vi.doMock("@/lib/prisma", () => ({ prisma }));
  });

  const register = async (role: string) => {
    const { POST } = await import("@/app/api/auth/register/route");
    const body = { email: "x@example.com", password: "longenough", firstName: "A", lastName: "B", role };
    return POST(new Request("http://localhost", { method: "POST", body: JSON.stringify(body) }));
  };

  test("signed-out visitors cannot register staff", async () => {
    auth.mockResolvedValue(null);
    expect((await register("SUPER_ADMIN")).status).toBe(401);
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  test("a parent cannot register staff, an admin can", async () => {
    auth.mockResolvedValue({ user: { id: "p", role: "PARENT" } });
    expect((await register("ACCOUNTANT")).status).toBe(403);
    auth.mockResolvedValue({ user: { id: "a", role: "SUPER_ADMIN" } });
    expect((await register("ACCOUNTANT")).status).toBe(201);
    expect(prisma.user.create).toHaveBeenCalledOnce();
  });

  test("a parent can open their own child's invoice only", async () => {
    const { GET } = await import("@/app/api/invoices/[id]/route");
    const get = () => GET(new Request("http://localhost"), { params: Promise.resolve({ id: "inv" }) });
    auth.mockResolvedValue({ user: { id: "p", role: "PARENT" } });
    prisma.parent.findUnique.mockResolvedValue({ students: [{ studentId: "mine" }] });
    prisma.invoice.findUnique.mockResolvedValue({ id: "inv", studentId: "someone-else" });
    expect((await get()).status).toBe(404);
    prisma.invoice.findUnique.mockResolvedValue({ id: "inv", studentId: "mine" });
    expect((await get()).status).toBe(200);
  });

  test("the overdue-invoice job needs the secret", async () => {
    vi.stubEnv("CRON_SECRET", "s3cret");
    const { GET } = await import("@/app/api/cron/arrears-check/route");
    expect((await GET(cronRequest())).status).toBe(401);
    expect(prisma.invoice.updateMany).not.toHaveBeenCalled();
  });
});
