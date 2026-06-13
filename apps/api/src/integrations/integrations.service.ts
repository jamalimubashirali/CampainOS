import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { SupabaseService } from "../supabase/supabase.service";
import { encrypt } from "@campaignos/db";

export interface IntegrationRecord {
  id: string;
  clientId: string;
  platform: string;
  scopes: string[];
  expiresAt: string | null;
  metadata: Record<string, any>;
  createdAt: string;
  connected: boolean;
}

@Injectable()
export class IntegrationsService {
  private readonly logger = new Logger(IntegrationsService.name);

  constructor(private readonly supabase: SupabaseService) {}

  private get db() {
    const client = this.supabase.client;
    if (!client) {
      throw new Error("Supabase database client is not initialized");
    }
    return client;
  }

  /**
   * Verifies that the client exists and belongs to the specified agency.
   * Throws NotFoundException if not.
   */
  async verifyClientOwnership(clientId: string, agencyId: string): Promise<void> {
    const { data, error } = await (this.db as any)
      .from("clients")
      .select("id")
      .eq("id", clientId)
      .eq("agency_id", agencyId)
      .single();

    if (error || !data) {
      this.logger.warn(`Access check failed: client ${clientId} not found for agency ${agencyId}`);
      throw new NotFoundException("Client not found or access denied");
    }
  }

  /**
   * Retrieves all platform integrations for a client.
   * Verifies client ownership first.
   */
  async findAll(agencyId: string, clientId: string): Promise<IntegrationRecord[]> {
    await this.verifyClientOwnership(clientId, agencyId);

    const { data, error } = await (this.db as any)
      .from("integrations")
      .select("*")
      .eq("client_id", clientId);

    if (error) {
      this.logger.error(`Failed to fetch integrations for client ${clientId}: ${error.message}`);
      throw error;
    }

    return (data || []).map((row: any) => ({
      id: row.id,
      clientId: row.client_id,
      platform: row.platform,
      scopes: row.scopes || [],
      expiresAt: row.expires_at,
      metadata: row.metadata || {},
      createdAt: row.created_at,
      connected: true,
    }));
  }

  /**
   * Connects or updates a platform integration for a client.
   * Encrypts the access and refresh tokens.
   */
  async connect(
    agencyId: string,
    clientId: string,
    platform: string,
    accessToken: string,
    refreshToken?: string,
    expiresAt?: string,
    metadata?: Record<string, any>,
  ): Promise<IntegrationRecord> {
    await this.verifyClientOwnership(clientId, agencyId);

    // Encrypt sensitive tokens
    const accessTokenEncrypted = encrypt(accessToken);
    const refreshTokenEncrypted = refreshToken ? encrypt(refreshToken) : null;

    const payload = {
      client_id: clientId,
      platform,
      access_token_encrypted: accessTokenEncrypted,
      refresh_token_encrypted: refreshTokenEncrypted,
      scopes: metadata?.scopes || [],
      expires_at: expiresAt || null,
      metadata: metadata || {},
    };

    const { data, error } = await (this.db as any)
      .from("integrations")
      .upsert(payload, { onConflict: "client_id,platform" })
      .select()
      .single();

    if (error) {
      this.logger.error(`Failed to connect integration for client ${clientId} platform ${platform}: ${error.message}`);
      throw error;
    }

    this.logger.log(`Successfully connected ${platform} integration for client ${clientId}`);

    return {
      id: data.id,
      clientId: data.client_id,
      platform: data.platform,
      scopes: data.scopes || [],
      expiresAt: data.expires_at,
      metadata: data.metadata || {},
      createdAt: data.created_at,
      connected: true,
    };
  }

  /**
   * Disconnects/deletes a platform integration.
   */
  async disconnect(agencyId: string, clientId: string, platform: string): Promise<void> {
    await this.verifyClientOwnership(clientId, agencyId);

    const { error } = await (this.db as any)
      .from("integrations")
      .delete()
      .eq("client_id", clientId)
      .eq("platform", platform);

    if (error) {
      this.logger.error(`Failed to delete integration for client ${clientId} platform ${platform}: ${error.message}`);
      throw error;
    }

    this.logger.log(`Successfully disconnected ${platform} integration for client ${clientId}`);
  }
}
