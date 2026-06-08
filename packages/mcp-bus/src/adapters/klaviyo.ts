import type {
  PlatformAdapter,
  IntegrationPlatform,
  IntegrationCredentials,
  MCPToolResult,
} from "../index";
import { logger } from "@campaignos/shared";

export class KlaviyoAdapter implements PlatformAdapter {
  readonly platform: IntegrationPlatform = "klaviyo";

  getAvailableActions(): string[] {
    return ["createProfile", "sendCampaign", "listCampaigns"];
  }

  async execute(
    action: string,
    params: Record<string, unknown>,
    credentials: IntegrationCredentials,
  ): Promise<MCPToolResult> {
    const startTime = Date.now();
    logger.info({ platform: this.platform, action, params }, "Executing Klaviyo adapter action");

    if (!credentials.accessToken) {
      return {
        success: false,
        error: "Missing Klaviyo access token",
        errorType: "business",
        executionTimeMs: Date.now() - startTime,
      };
    }

    await new Promise((resolve) => setTimeout(resolve, 200));

    switch (action) {
      case "createProfile": {
        const { email, firstName, lastName, phone } = params;
        if (!email) {
          return {
            success: false,
            error: "Email is required to create a profile",
            errorType: "data",
            executionTimeMs: Date.now() - startTime,
          };
        }
        return {
          success: true,
          data: {
            id: `kl_profile_${crypto.randomUUID()}`,
            attributes: { email, first_name: firstName, last_name: lastName, phone_number: phone },
            createdAt: new Date().toISOString(),
          },
          executionTimeMs: Date.now() - startTime,
        };
      }
      case "sendCampaign": {
        const { campaignId } = params;
        if (!campaignId) {
          return {
            success: false,
            error: "Campaign ID is required to send campaign",
            errorType: "data",
            executionTimeMs: Date.now() - startTime,
          };
        }
        return {
          success: true,
          data: {
            jobId: `kl_job_${crypto.randomUUID()}`,
            campaignId,
            status: "queued",
            queuedAt: new Date().toISOString(),
          },
          executionTimeMs: Date.now() - startTime,
        };
      }
      case "listCampaigns": {
        return {
          success: true,
          data: [
            { id: "kl_camp_1", name: "Summer Sale Newsletter", status: "sent" },
            { id: "kl_camp_2", name: "Welcome Sequence Day 1", status: "draft" },
          ],
          executionTimeMs: Date.now() - startTime,
        };
      }
      default:
        return {
          success: false,
          error: `Action ${action} not supported on Klaviyo`,
          errorType: "business",
          executionTimeMs: Date.now() - startTime,
        };
    }
  }
}
