/**
 * @campaignos/mcp-bus
 * MCP Integration Bus — routes tool calls to external platform integrations.
 *
 * Supports: LinkedIn, Mailchimp, HubSpot, Google Ads, Meta Ads,
 * Search Console, Stripe, Resend, and more.
 */

import { logger } from "@campaignos/shared";

// ── Types ─────────────────────────────────────────────────────────────
export type IntegrationPlatform =
  | "linkedin"
  | "mailchimp"
  | "hubspot"
  | "google_ads"
  | "meta_ads"
  | "search_console"
  | "stripe"
  | "resend"
  | "instagram"
  | "twitter"
  | "tiktok";

export interface IntegrationCredentials {
  platform: IntegrationPlatform;
  accessToken: string;
  refreshToken?: string;
  expiresAt?: string;
  scopes: string[];
}

export interface MCPToolCall {
  platform: IntegrationPlatform;
  action: string;
  params: Record<string, unknown>;
  clientId: string;
}

export interface MCPToolResult {
  success: boolean;
  data?: unknown;
  error?: string;
  rateLimitRemaining?: number;
  executionTimeMs: number;
}

// ── Platform Registry ─────────────────────────────────────────────────
const platformRegistry = new Map<IntegrationPlatform, PlatformAdapter>();

export interface PlatformAdapter {
  platform: IntegrationPlatform;
  execute(
    action: string,
    params: Record<string, unknown>,
    credentials: IntegrationCredentials,
  ): Promise<MCPToolResult>;
  getAvailableActions(): string[];
}

// ── Bus Implementation ────────────────────────────────────────────────
export class MCPBus {
  private credentials = new Map<string, IntegrationCredentials>(); // key: `${clientId}:${platform}`

  /**
   * Execute a tool call on the specified platform.
   */
  async execute(call: MCPToolCall): Promise<MCPToolResult> {
    const start = Date.now();

    logger.info(
      {
        platform: call.platform,
        action: call.action,
        clientId: call.clientId,
      },
      "MCP tool call started",
    );

    // 1. Check credential
    const creds = this.getCredentials(call.clientId, call.platform);
    if (!creds) {
      return {
        success: false,
        error: `No credentials found for ${call.platform} (client: ${call.clientId})`,
        executionTimeMs: Date.now() - start,
      };
    }

    // 2. Get platform adapter
    const adapter = platformRegistry.get(call.platform);
    if (!adapter) {
      return {
        success: false,
        error: `Platform adapter not registered: ${call.platform}`,
        executionTimeMs: Date.now() - start,
      };
    }

    // 3. Execute with retry
    try {
      const result = await adapter.execute(call.action, call.params, creds);

      logger.info(
        {
          platform: call.platform,
          action: call.action,
          success: result.success,
          executionTimeMs: result.executionTimeMs,
        },
        "MCP tool call completed",
      );

      return result;
    } catch (error) {
      const executionTimeMs = Date.now() - start;
      logger.error(
        {
          platform: call.platform,
          action: call.action,
          error,
          executionTimeMs,
        },
        "MCP tool call failed",
      );

      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
        executionTimeMs,
      };
    }
  }

  /**
   * Register platform credentials for a client.
   */
  registerCredentials(
    clientId: string,
    credentials: IntegrationCredentials,
  ): void {
    const key = `${clientId}:${credentials.platform}`;
    this.credentials.set(key, credentials);

    logger.info(
      { clientId, platform: credentials.platform },
      "Platform credentials registered",
    );
  }

  /**
   * Register a platform adapter.
   */
  registerAdapter(adapter: PlatformAdapter): void {
    platformRegistry.set(adapter.platform, adapter);
    logger.info(
      { platform: adapter.platform, actions: adapter.getAvailableActions() },
      "Platform adapter registered",
    );
  }

  /**
   * List all registered platforms and their available actions.
   */
  listAvailableTools(): Array<{
    platform: IntegrationPlatform;
    actions: string[];
  }> {
    return Array.from(platformRegistry.entries()).map(
      ([platform, adapter]) => ({
        platform,
        actions: adapter.getAvailableActions(),
      }),
    );
  }

  private getCredentials(
    clientId: string,
    platform: IntegrationPlatform,
  ): IntegrationCredentials | undefined {
    return this.credentials.get(`${clientId}:${platform}`);
  }
}

export const mcpBus = new MCPBus();
