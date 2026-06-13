import { IsString, IsNotEmpty, IsOptional, IsUUID, IsObject } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class ConnectIntegrationDto {
  @ApiProperty({ example: "123e4567-e89b-12d3-a456-426614174000" })
  @IsUUID()
  @IsNotEmpty()
  clientId!: string;

  @ApiProperty({ example: "HubSpot" })
  @IsString()
  @IsNotEmpty()
  platform!: string;

  @ApiProperty({ example: "pat-na1-xxxx-xxxx" })
  @IsString()
  @IsNotEmpty()
  accessToken!: string;

  @ApiPropertyOptional({ example: "refresh-token-xxxx" })
  @IsOptional()
  @IsString()
  refreshToken?: string;

  @ApiPropertyOptional({ example: "2026-06-13T23:59:59Z" })
  @IsOptional()
  @IsString()
  expiresAt?: string;

  @ApiPropertyOptional({ example: { scopes: ["crm.objects.contacts.read"] } })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class DisconnectIntegrationDto {
  @ApiProperty({ example: "123e4567-e89b-12d3-a456-426614174000" })
  @IsUUID()
  @IsNotEmpty()
  clientId!: string;

  @ApiProperty({ example: "HubSpot" })
  @IsString()
  @IsNotEmpty()
  platform!: string;
}
