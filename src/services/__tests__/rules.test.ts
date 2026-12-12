import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "@/test/supabaseMock";

const mock = createSupabaseMock();
vi.mock("@/backend/client", () => ({ supabase: mock.supabase }));

const { taskService } = await import("../taskService");
const { sprintService } = await import("../sprintService");
const { RuleError } = await import("../db");
const { TASK_RULES } = await import("@/types");

beforeEach(() => {
  mock.calls.length = 0;
  mock.state.result = { data: null, error: null, count: null };
});

describe("görev kuralları (ağa gitmeden)", () => {
  it("boş başlık reddedilir", async () => {
    await expect(taskService.updateTask("p", "t", { title: "   " })).rejects.toThrow(new RuleError("Görev başlığı boş olamaz."));
    expect(mock.calls).toHaveLength(0);
  });

  it("uzun başlık, açıklama ve alan reddedilir", async () => {
    await expect(taskService.updateTask("p", "t", { title: "a".repeat(TASK_RULES.titleMax + 1) })).rejects.toBeInstanceOf(RuleError);
    await expect(taskService.updateTask("p", "t", { description: "a".repeat(TASK_RULES.descriptionMax + 1) })).rejects.toBeInstanceOf(RuleError);
    await expect(taskService.updateTask("p", "t", { area: "a".repeat(TASK_RULES.areaMax + 1) })).rejects.toBeInstanceOf(RuleError);
  });

  it("boş güncelleme hiç istek atmaz", async () => {
    await taskService.updateTask("p", "t", {});
    expect(mock.calls).toHaveLength(0);
  });

  it("satır güncellenmezse (yetki / yok) Türkçe hata verir", async () => {
    mock.state.result = { error: null, count: 0 };
    await expect(taskService.updateTask("p", "t", { status: "Tamamlandı" })).rejects.toThrow("Görev bulunamadı ya da düzenleme yetkiniz yok.");
  });

  it("görevi kendine alma yalnızca atanan kişiyi gönderir", async () => {
    mock.state.result = { error: null, count: 1 };
    await taskService.claimTask("p", "t", "u1");
    expect(mock.calls.find((c) => c.method === "update")?.args[0]).toEqual({ assignee_id: "u1" });
  });
});

describe("sprint kuralları", () => {
  it("boş ad reddedilir", async () => {
    await expect(sprintService.create("p", { name: " ", goal: "", start_date: null, end_date: null })).rejects.toThrow("Sprint adı boş olamaz.");
  });

  it("bitiş başlangıçtan önce olamaz", async () => {
    await expect(
      sprintService.create("p", { name: "Cila", goal: "", start_date: "2026-12-18", end_date: "2026-12-12" })
    ).rejects.toThrow("Bitiş tarihi başlangıçtan önce olamaz.");
    expect(mock.calls).toHaveLength(0);
  });
});
