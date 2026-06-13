import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Req,
  UseGuards,
  BadRequestException,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { IntegrationsService } from "./integrations.service";
import { ConnectIntegrationDto, DisconnectIntegrationDto } from "./dto/integration.dto";
import { SupabaseAuthGuard, getAuthUser } from "../auth";
import type { AuthenticatedUser } from "../auth";
import { AuditService } from "../audit/audit.service";

@ApiTags("integrations")
@ApiBearerAuth()
@UseGuards(SupabaseAuthGuard)
@Controller("integrations")
export class IntegrationsController {
  constructor(
    private readonly integrationsService: IntegrationsService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  @ApiOperation({ summary: "List all platform integrations for a client" })
  async findAll(
    @Query("clientId") clientId: string,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    if (!clientId) {
      throw new BadRequestException("clientId is required as a query parameter");
    }
    const user = getAuthUser(req);
    return this.integrationsService.findAll(user.agencyId, clientId);
  }

  @Post("connect")
  @ApiOperation({ summary: "Connect or update platform credentials for a client" })
  async connect(
    @Body() dto: ConnectIntegrationDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    const user = getAuthUser(req);
    const result = await this.integrationsService.connect(
      user.agencyId,
      dto.clientId,
      dto.platform,
      dto.accessToken,
      dto.refreshToken,
      dto.expiresAt,
      dto.metadata,
    );

    this.audit.log({
      agencyId: user.agencyId,
      userId: user.id,
      action: "integration.connected",
      resourceType: "integration",
      resourceId: result.id,
      metadata: { platform: dto.platform, clientId: dto.clientId },
    });

    return result;
  }

  @Post("disconnect")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Disconnect platform credentials for a client" })
  async disconnect(
    @Body() dto: DisconnectIntegrationDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    const user = getAuthUser(req);
    await this.integrationsService.disconnect(user.agencyId, dto.clientId, dto.platform);

    this.audit.log({
      agencyId: user.agencyId,
      userId: user.id,
      action: "integration.disconnected",
      resourceType: "integration",
      metadata: { platform: dto.platform, clientId: dto.clientId },
    });
  }
}
