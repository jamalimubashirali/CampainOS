/**
 * Unit tests for CampaignsService — in-memory fallback mode.
 * Tests CRUD operations and tenant isolation without Supabase.
 */

import { NotFoundException } from "@nestjs/common";
import { CampaignsService } from "../campaigns/campaigns.service";

// Mock SupabaseService with null client (triggers in-memory mode)
const mockSupabaseService = { client: null };

describe("CampaignsService (in-memory)", () => {
  let service: CampaignsService;
  const agencyA = "agency-aaa-111";
  const agencyB = "agency-bbb-222";

  beforeEach(() => {
    service = new CampaignsService(mockSupabaseService as never);
  });

  describe("create", () => {
    it("creates a campaign with correct fields", async () => {
      const result = await service.create(
        {
          clientId: "client-1",
          goal: "Increase signups by 30%",
          channels: ["linkedin", "email"],
        },
        agencyA,
      );

      expect(result.id).toBeDefined();
      expect(result.clientId).toBe("client-1");
      expect(result.agencyId).toBe(agencyA);
      expect(result.status).toBe("draft");
      expect(result.brief).toEqual({
        goal: "Increase signups by 30%",
        audience: undefined,
        budget: undefined,
        channels: ["linkedin", "email"],
        timeline: undefined,
      });
    });

    it("generates unique IDs for each campaign", async () => {
      const a = await service.create({ clientId: "c1", goal: "Goal A" }, agencyA);
      const b = await service.create({ clientId: "c2", goal: "Goal B" }, agencyA);
      expect(a.id).not.toBe(b.id);
    });
  });

  describe("findAll", () => {
    it("returns only campaigns for the given agency", async () => {
      await service.create({ clientId: "c1", goal: "Goal A" }, agencyA);
      await service.create({ clientId: "c2", goal: "Goal B" }, agencyB);
      await service.create({ clientId: "c3", goal: "Goal C" }, agencyA);

      const agencyACampaigns = await service.findAll(agencyA);
      const agencyBCampaigns = await service.findAll(agencyB);

      expect(agencyACampaigns).toHaveLength(2);
      expect(agencyBCampaigns).toHaveLength(1);
      expect(agencyACampaigns.every((c) => c.agencyId === agencyA)).toBe(true);
      expect(agencyBCampaigns.every((c) => c.agencyId === agencyB)).toBe(true);
    });

    it("returns empty array for agency with no campaigns", async () => {
      const result = await service.findAll("agency-no-campaigns");
      expect(result).toEqual([]);
    });
  });

  describe("findOne", () => {
    it("returns campaign by ID within the correct agency", async () => {
      const created = await service.create(
        { clientId: "c1", goal: "Goal" },
        agencyA,
      );
      const found = await service.findOne(created.id, agencyA);
      expect(found.id).toBe(created.id);
      expect(found.agencyId).toBe(agencyA);
    });

    it("throws NotFoundException for non-existent ID", async () => {
      await expect(
        service.findOne("non-existent-id", agencyA),
      ).rejects.toThrow(NotFoundException);
    });

    it("throws NotFoundException when campaign belongs to different agency", async () => {
      const created = await service.create(
        { clientId: "c1", goal: "Goal" },
        agencyA,
      );
      // Try to access from a different agency — should be denied
      await expect(service.findOne(created.id, agencyB)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe("updateStatus", () => {
    it("updates campaign status", async () => {
      const created = await service.create(
        { clientId: "c1", goal: "Goal" },
        agencyA,
      );
      const updated = await service.updateStatus(created.id, "running");
      expect(updated.status).toBe("running");
    });

    it("throws for non-existent campaign", async () => {
      await expect(
        service.updateStatus("non-existent", "running"),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe("publish", () => {
    it("sets status to publishing", async () => {
      const created = await service.create(
        { clientId: "c1", goal: "Goal" },
        agencyA,
      );
      const result = await service.publish(created.id);
      expect(result.status).toBe("publishing");
    });
  });
});
