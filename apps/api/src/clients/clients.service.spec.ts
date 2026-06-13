import { Test, TestingModule } from "@nestjs/testing";
import { NotFoundException } from "@nestjs/common";
import { ClientsService } from "./clients.service";
import { SupabaseService } from "../supabase/supabase.service";

describe("ClientsService", () => {
  let service: ClientsService;
  let mockSupabase: any;

  const mockClientData = {
    id: "client-1",
    agency_id: "agency-1",
    name: "TestCorp",
    brand_config: {
      industry: "SaaS",
      website: "test.io",
      contactEmail: "hi@test.io",
    },
    onboarded_at: "2026-01-15T00:00:00Z",
  };

  let returnedData: any = mockClientData;
  let returnedError: any = null;
  let returnedCount: number = 0;
  let returnedListData: any[] = [mockClientData];

  beforeEach(async () => {
    returnedData = mockClientData;
    returnedError = null;
    returnedCount = 2;
    returnedListData = [mockClientData];

    mockSupabase = {
      from: jest.fn().mockImplementation(() => {
        const chain = {
          insert: jest.fn().mockReturnThis(),
          select: jest.fn().mockReturnThis(),
          eq: jest.fn().mockReturnThis(),
          order: jest.fn().mockReturnThis(),
          single: jest.fn().mockImplementation(() => Promise.resolve({ data: returnedData, error: returnedError })),
          maybeSingle: jest.fn().mockImplementation(() => Promise.resolve({ data: returnedData, error: returnedError })),
          update: jest.fn().mockReturnThis(),
          delete: jest.fn().mockReturnThis(),
          then: jest.fn().mockImplementation((resolve) => {
            resolve({ data: returnedListData, error: returnedError, count: returnedCount });
          }),
        };
        return chain;
      })
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClientsService,
        { provide: SupabaseService, useValue: { client: mockSupabase } },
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
      expect(client.status).toBe("active");
      expect(client.id).toBe("client-1");
    });

    it("throws error if database insert fails", async () => {
      returnedError = new Error("DB Error");
      returnedData = null;

      await expect(
        service.create({ name: "TestCorp" }, "agency-1"),
      ).rejects.toThrow("DB Error");
    });
  });

  describe("findAll", () => {
    it("returns clients for the given agency", async () => {
      const result = await service.findAll("agency-1");
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe("TestCorp");
      expect(result[0].campaigns).toBe(2);
    });
  });

  describe("findOne", () => {
    it("returns client by ID within the correct agency", async () => {
      const found = await service.findOne("client-1", "agency-1");
      expect(found.name).toBe("TestCorp");
    });

    it("throws NotFoundException for non-existent ID", async () => {
      returnedError = new Error("Not found");
      returnedData = null;

      await expect(
        service.findOne("nonexistent", "agency-1"),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
