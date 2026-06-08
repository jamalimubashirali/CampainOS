import type {
  PlatformAdapter,
  IntegrationPlatform,
  IntegrationCredentials,
  MCPToolResult,
} from "../index";
import { logger } from "@campaignos/shared";

export class HubSpotAdapter implements PlatformAdapter {
  readonly platform: IntegrationPlatform = "hubspot";

  getAvailableActions(): string[] {
    return ["createContact", "createCompany", "createDeal", "createTicket", "listContacts"];
  }

  async execute(
    action: string,
    params: Record<string, unknown>,
    credentials: IntegrationCredentials,
  ): Promise<MCPToolResult> {
    const startTime = Date.now();
    logger.info({ platform: this.platform, action, params }, "Executing HubSpot adapter action");

    // Validate access token presence
    if (!credentials.accessToken) {
      return {
        success: false,
        error: "Missing HubSpot access token",
        errorType: "business",
        executionTimeMs: Date.now() - startTime,
      };
    }

    // Simulate network latency (e.g., 200ms)
    await new Promise((resolve) => setTimeout(resolve, 200));

    switch (action) {
      case "createContact": {
        const { email, firstName, lastName } = params;
        if (!email) {
          return {
            success: false,
            error: "Email is required to create a contact",
            errorType: "data",
            executionTimeMs: Date.now() - startTime,
          };
        }
        return {
          success: true,
          data: {
            id: `hs_contact_${crypto.randomUUID()}`,
            properties: { email, firstname: firstName, lastname: lastName },
            createdAt: new Date().toISOString(),
          },
          executionTimeMs: Date.now() - startTime,
        };
      }
      case "createCompany": {
        const { domain, name } = params;
        if (!name) {
          return {
            success: false,
            error: "Company name is required",
            errorType: "data",
            executionTimeMs: Date.now() - startTime,
          };
        }
        return {
          success: true,
          data: {
            id: `hs_company_${crypto.randomUUID()}`,
            properties: { name, domain },
            createdAt: new Date().toISOString(),
          },
          executionTimeMs: Date.now() - startTime,
        };
      }
      case "createDeal": {
        const { dealname, amount, stage } = params;
        if (!dealname) {
          return {
            success: false,
            error: "Deal name is required",
            errorType: "data",
            executionTimeMs: Date.now() - startTime,
          };
        }
        return {
          success: true,
          data: {
            id: `hs_deal_${crypto.randomUUID()}`,
            properties: { dealname, amount, dealstage: stage ?? "appointmentscheduled" },
            createdAt: new Date().toISOString(),
          },
          executionTimeMs: Date.now() - startTime,
        };
      }
      case "createTicket": {
        const { subject, content } = params;
        if (!subject) {
          return {
            success: false,
            error: "Ticket subject is required",
            errorType: "data",
            executionTimeMs: Date.now() - startTime,
          };
        }
        return {
          success: true,
          data: {
            id: `hs_ticket_${crypto.randomUUID()}`,
            properties: { subject, content },
            createdAt: new Date().toISOString(),
          },
          executionTimeMs: Date.now() - startTime,
        };
      }
      case "listContacts": {
        return {
          success: true,
          data: [
            { id: "hs_contact_1", properties: { email: "contact1@example.com", firstname: "Alice" } },
            { id: "hs_contact_2", properties: { email: "contact2@example.com", firstname: "Bob" } },
          ],
          executionTimeMs: Date.now() - startTime,
        };
      }
      default:
        return {
          success: false,
          error: `Action ${action} not supported on HubSpot`,
          errorType: "business",
          executionTimeMs: Date.now() - startTime,
        };
    }
  }
}
