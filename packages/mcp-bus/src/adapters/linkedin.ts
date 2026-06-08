import type {
  PlatformAdapter,
  IntegrationPlatform,
  IntegrationCredentials,
  MCPToolResult,
} from "../index";
import { logger } from "@campaignos/shared";

export class LinkedInAdapter implements PlatformAdapter {
  readonly platform: IntegrationPlatform = "linkedin";

  getAvailableActions(): string[] {
    return ["sharePost", "getProfile", "getCompanyInfo"];
  }

  async execute(
    action: string,
    params: Record<string, unknown>,
    credentials: IntegrationCredentials,
  ): Promise<MCPToolResult> {
    const startTime = Date.now();
    logger.info({ platform: this.platform, action, params }, "Executing LinkedIn adapter action");

    if (!credentials.accessToken) {
      return {
        success: false,
        error: "Missing LinkedIn access token",
        errorType: "business",
        executionTimeMs: Date.now() - startTime,
      };
    }

    await new Promise((resolve) => setTimeout(resolve, 200));

    switch (action) {
      case "sharePost": {
        const { text, title, originalUrl } = params;
        if (!text) {
          return {
            success: false,
            error: "Post text content is required",
            errorType: "data",
            executionTimeMs: Date.now() - startTime,
          };
        }
        return {
          success: true,
          data: {
            id: `urn:li:share:${crypto.randomUUID()}`,
            commentary: text,
            content: originalUrl ? { title, description: text, resolvedUrl: originalUrl } : undefined,
            publishedAt: new Date().toISOString(),
          },
          executionTimeMs: Date.now() - startTime,
        };
      }
      case "getProfile": {
        return {
          success: true,
          data: {
            id: "li_member_12345",
            localizedFirstName: "Marketing",
            localizedLastName: "Manager",
            vanityName: "marketing-manager-os",
          },
          executionTimeMs: Date.now() - startTime,
        };
      }
      case "getCompanyInfo": {
        const { urn } = params;
        return {
          success: true,
          data: {
            id: urn ?? "urn:li:organization:98765",
            localizedName: "CampaignOS Partner Agency",
            website: "https://example.com",
            logoUrl: "https://example.com/logo.png",
          },
          executionTimeMs: Date.now() - startTime,
        };
      }
      default:
        return {
          success: false,
          error: `Action ${action} not supported on LinkedIn`,
          errorType: "business",
          executionTimeMs: Date.now() - startTime,
        };
    }
  }
}
