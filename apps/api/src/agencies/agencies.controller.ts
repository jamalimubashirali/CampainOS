import {
  Controller,
  Get,
  Patch,
  Body,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { AgenciesService } from "./agencies.service";
import { UpdateAgencyDto } from "./dto/agency.dto";
import { AuditService } from "../audit/audit.service";
import { SupabaseAuthGuard, getAuthUser } from "../auth";
import type { AuthenticatedUser } from "../auth";

@ApiTags("agencies")
@ApiBearerAuth()
@UseGuards(SupabaseAuthGuard)
@Controller("agencies")
export class AgenciesController {
  constructor(
    private readonly agenciesService: AgenciesService,
    private readonly audit: AuditService,
  ) {}

  @Get("me")
  @ApiOperation({ summary: "Get current agency details" })
  async findMe(@Req() req: Request & { user: AuthenticatedUser }) {
    const user = getAuthUser(req);
    return this.agenciesService.findOne(user.agencyId);
  }

  @Patch("me")
  @ApiOperation({ summary: "Update current agency details" })
  async updateMe(
    @Body() dto: UpdateAgencyDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    const user = getAuthUser(req);
    const agency = await this.agenciesService.update(user.agencyId, dto);

    this.audit.log({
      agencyId: user.agencyId,
      userId: user.id,
      action: "settings.updated",
      resourceType: "settings",
      resourceId: user.agencyId,
      metadata: { changes: dto },
    });

    return agency;
  }
}
