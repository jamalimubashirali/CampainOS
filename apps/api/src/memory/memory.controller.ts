import { Controller, Get, Req, UseGuards } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { MemoryService } from "./memory.service";
import { SupabaseAuthGuard, getAuthUser } from "../auth";
import type { AuthenticatedUser } from "../auth";

@ApiTags("memory")
@ApiBearerAuth()
@UseGuards(SupabaseAuthGuard)
@Controller("memory")
export class MemoryController {
  constructor(private readonly memoryService: MemoryService) {}

  @Get("stats")
  @ApiOperation({ summary: "Get count statistics for memory layers" })
  async getStats(@Req() req: Request & { user: AuthenticatedUser }) {
    const user = getAuthUser(req);
    return this.memoryService.getStats(user.agencyId);
  }

  @Get("recent")
  @ApiOperation({ summary: "Get recent episodic memory logs" })
  async getRecent(@Req() req: Request & { user: AuthenticatedUser }) {
    const user = getAuthUser(req);
    return this.memoryService.getRecentLogs(user.agencyId);
  }
}
