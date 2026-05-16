import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Req,
  HttpCode,
  HttpStatus,
  UseGuards,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { ClientsService } from "./clients.service";
import { CreateClientDto, UpdateClientDto } from "./dto/client.dto";
import { AuditService } from "../audit/audit.service";
import { SupabaseAuthGuard, getAuthUser } from "../auth";
import type { AuthenticatedUser } from "../auth";

/**
 * Clients Controller — full CRUD for client management.
 * All routes require authentication. Queries scoped to agency.
 */
@ApiTags("clients")
@ApiBearerAuth()
@UseGuards(SupabaseAuthGuard)
@Controller("clients")
export class ClientsController {
  constructor(
    private readonly clientsService: ClientsService,
    private readonly audit: AuditService,
  ) {}

  @Post()
  @ApiOperation({ summary: "Create a new client" })
  async create(
    @Body() dto: CreateClientDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    const user = getAuthUser(req);
    const client = await this.clientsService.create(dto, user.agencyId);

    this.audit.log({
      agencyId: user.agencyId,
      userId: user.id,
      action: "client.created",
      resourceType: "client",
      resourceId: client.id,
      metadata: { name: dto.name, industry: dto.industry },
    });

    return client;
  }

  @Get()
  @ApiOperation({ summary: "List all clients for the current agency" })
  async findAll(@Req() req: Request & { user: AuthenticatedUser }) {
    const user = getAuthUser(req);
    return this.clientsService.findAll(user.agencyId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get a single client by ID" })
  async findOne(
    @Param("id") id: string,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    const user = getAuthUser(req);
    return this.clientsService.findOne(id, user.agencyId);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update a client" })
  async update(
    @Param("id") id: string,
    @Body() dto: UpdateClientDto,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    const user = getAuthUser(req);
    const client = await this.clientsService.update(id, dto, user.agencyId);

    this.audit.log({
      agencyId: user.agencyId,
      userId: user.id,
      action: "client.updated",
      resourceType: "client",
      resourceId: id,
      metadata: { changes: dto },
    });

    return client;
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a client" })
  async remove(
    @Param("id") id: string,
    @Req() req: Request & { user: AuthenticatedUser },
  ) {
    const user = getAuthUser(req);

    this.audit.log({
      agencyId: user.agencyId,
      userId: user.id,
      action: "client.deleted",
      resourceType: "client",
      resourceId: id,
    });

    await this.clientsService.remove(id, user.agencyId);
  }
}
