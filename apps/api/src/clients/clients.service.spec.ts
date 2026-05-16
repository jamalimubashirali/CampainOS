import { Test, TestingModule } from "@nestjs/testing";
import { NotFoundException } from "@nestjs/common";
import { ClientsService } from "./clients.service";
import { SupabaseService } from "../supabase/supabase.service";

describe("ClientsService (in-memory)", () => {
  let service: ClientsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClientsService,
        { provide: SupabaseService, useValue: { client: null } },
      ],
    }).compile();

    service = module.get<ClientsService>(ClientsService);
  });

  describe("create", () => {
    it("creates a client with correct fields", async () => {
      const client = await service.create(
        { name: "TestCorp", industry: "SaaS", website: "test.io", contactEmail: "hi@test.io" },
        "agency-1",
      );
      expect(client.name).toBe("TestCorp");
      expect(client.agencyId).toBe("agency-1");
      expect(client.industry).toBe("SaaS");
      expect(client.website).toBe("test.io");
      expect(client.contactEmail).toBe("hi@test.io");
      expect(client.campaigns).toBe(0);
      expect(client.status).toBe("active");
      expect(client.id).toBeDefined();
    });

    it("generates unique IDs", async () => {
      const a = await service.create({ name: "A" }, "agency-1");
      const b = await service.create({ name: "B" }, "agency-1");
      expect(a.id).not.toBe(b.id);
    });
  });

  describe("findAll", () => {
    it("returns only clients for the given agency", async () => {
      await service.create({ name: "A" }, "agency-1");
      await service.create({ name: "B" }, "agency-2");
      await service.create({ name: "C" }, "agency-1");

      const result = await service.findAll("agency-1");
      expect(result).toHaveLength(2);
      expect(result.every((c) => c.agencyId === "agency-1")).toBe(true);
    });

    it("returns empty array for agency with no clients", async () => {
      const result = await service.findAll("nonexistent");
      expect(result).toEqual([]);
    });
  });

  describe("findOne", () => {
    it("returns client by ID within the correct agency", async () => {
      const created = await service.create({ name: "X" }, "agency-1");
      const found = await service.findOne(created.id, "agency-1");
      expect(found.name).toBe("X");
    });

    it("throws NotFoundException for non-existent ID", async () => {
      await expect(
        service.findOne("nonexistent", "agency-1"),
      ).rejects.toThrow(NotFoundException);
    });

    it("throws NotFoundException when client belongs to different agency", async () => {
      const created = await service.create({ name: "X" }, "agency-1");
      await expect(
        service.findOne(created.id, "agency-2"),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe("update", () => {
    it("updates client name", async () => {
      const created = await service.create({ name: "OldName" }, "agency-1");
      const updated = await service.update(created.id, { name: "NewName" }, "agency-1");
      expect(updated.name).toBe("NewName");
    });

    it("updates optional fields", async () => {
      const created = await service.create({ name: "X" }, "agency-1");
      const updated = await service.update(
        created.id,
        { industry: "FinTech", website: "new.io" },
        "agency-1",
      );
      expect(updated.industry).toBe("FinTech");
      expect(updated.website).toBe("new.io");
    });

    it("throws for non-existent client", async () => {
      await expect(
        service.update("nonexistent", { name: "X" }, "agency-1"),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe("remove", () => {
    it("removes a client", async () => {
      const created = await service.create({ name: "ToDelete" }, "agency-1");
      await service.remove(created.id, "agency-1");
      await expect(
        service.findOne(created.id, "agency-1"),
      ).rejects.toThrow(NotFoundException);
    });

    it("throws for non-existent client", async () => {
      await expect(
        service.remove("nonexistent", "agency-1"),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
