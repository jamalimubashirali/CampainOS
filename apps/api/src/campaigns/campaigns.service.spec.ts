import { Test, TestingModule } from "@nestjs/testing";
import { NotFoundException } from "@nestjs/common";
import { CampaignsService } from "./campaigns.service";
import { SupabaseService } from "../supabase/supabase.service";

describe("CampaignsService", () => {
  let service: CampaignsService;
  let mockSupabase: any;

  const agencyA = "agency-aaa-111";
  const agencyB = "agency-bbb-222";

  const mockCampaignRow = {
    id: "campaign-1",
    client_id: "client-1",
    status: "draft",
    brief: {
      goal: "Increase signups by 30%",
      channels: ["linkedin", "email"],
    },
    created_at: "2026-06-20T17:28:00.000Z",
    clients: {
      agency_id: agencyA,
    },
  };

  let returnedClientData: any;
  let returnedClientError: any;
  let returnedCampaignData: any;
  let returnedCampaignError: any;
  let returnedCampaignListData: any[];
  let returnedAssetListData: any[];

  beforeEach(async () => {
    returnedClientData = { id: "client-1", agency_id: agencyA };
    returnedClientError = null;
    returnedCampaignData = { ...mockCampaignRow };
    returnedCampaignError = null;
    returnedCampaignListData = [{ ...mockCampaignRow }];
    returnedAssetListData = [];

    mockSupabase = {
      from: jest.fn().mockImplementation((table: string) => {
        const chain: any = {
          select: jest.fn().mockReturnThis(),
          insert: jest.fn().mockReturnThis(),
          update: jest.fn().mockReturnThis(),
          delete: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          order: jest.fn().mockReturnThis(),
          single: jest.fn().mockImplementation(() => {
            if (table === "clients") {
              return Promise.resolve({ data: returnedClientData, error: returnedClientError });
            } else if (table === "campaigns") {
              return Promise.resolve({ data: returnedCampaignData, error: returnedCampaignError });
            }
            return Promise.resolve({ data: null, error: new Error("Unknown table") });
          }),
          then: jest.fn().mockImplementation((resolve) => {
            if (table === "campaigns") {
              resolve({ data: returnedCampaignListData, error: returnedCampaignError });
            } else if (table === "assets") {
              resolve({ data: returnedAssetListData, error: null });
            } else {
              resolve({ data: [], error: null });
            }
          }),
        };
        return chain;
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CampaignsService,
        { provide: SupabaseService, useValue: { client: mockSupabase } },
      ],
    }).compile();

    service = module.get<CampaignsService>(CampaignsService);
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

      expect(result.id).toBe("campaign-1");
      expect(result.clientId).toBe("client-1");
      expect(result.agencyId).toBe(agencyA);
      expect(result.status).toBe("draft");
      expect(result.brief).toEqual({
        goal: "Increase signups by 30%",
        channels: ["linkedin", "email"],
      });
    });

    it("throws NotFoundException if client does not belong to agency", async () => {
      returnedClientData = null;
      returnedClientError = new Error("Not found");

      await expect(
        service.create(
          { clientId: "client-1", goal: "Increase signups by 30%", channels: ["linkedin"] },
          agencyA,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it("throws error if database insert fails", async () => {
      returnedCampaignError = new Error("DB Error");
      returnedCampaignData = null;

      await expect(
        service.create(
          { clientId: "client-1", goal: "Increase signups by 30%", channels: ["linkedin"] },
          agencyA,
        ),
      ).rejects.toThrow("DB Error");
    });
  });

  describe("findAll", () => {
    it("returns campaigns for the given agency", async () => {
      const result = await service.findAll(agencyA);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe("campaign-1");
      expect(result[0].agencyId).toBe(agencyA);
    });

    it("throws error if database select fails", async () => {
      returnedCampaignError = new Error("DB Error");
      returnedCampaignListData = [];

      await expect(service.findAll(agencyA)).rejects.toThrow("DB Error");
    });
  });

  describe("findOne", () => {
    it("returns campaign by ID within the correct agency", async () => {
      returnedAssetListData = [{ id: "asset-1", url: "http://test" }];
      const found = await service.findOne("campaign-1", agencyA);
      expect(found.id).toBe("campaign-1");
      expect(found.agencyId).toBe(agencyA);
      expect(found.assets).toBeDefined();
      expect(found.assets![0].id).toBe("asset-1");
    });

    it("throws NotFoundException when campaign belongs to different agency or does not exist", async () => {
      returnedCampaignData = null;
      returnedCampaignError = new Error("Not found");

      await expect(service.findOne("campaign-1", agencyB)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe("updateStatus", () => {
    it("updates campaign status", async () => {
      returnedCampaignData.status = "running";
      const updated = await service.updateStatus("campaign-1", "running");
      expect(updated.status).toBe("running");
    });

    it("throws NotFoundException for non-existent campaign", async () => {
      returnedCampaignData = null;
      returnedCampaignError = new Error("Not found");

      await expect(
        service.updateStatus("non-existent", "running"),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe("publish", () => {
    it("sets status to publishing", async () => {
      returnedCampaignData.status = "publishing";
      const result = await service.publish("campaign-1");
      expect(result.status).toBe("publishing");
    });
  });
});
