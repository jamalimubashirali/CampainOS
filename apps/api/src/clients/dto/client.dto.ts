import { IsString, IsOptional, IsEmail, MaxLength } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateClientDto {
  @ApiProperty({ example: "TechCorp Inc." })
  @IsString()
  @MaxLength(200)
  name!: string;

  @ApiPropertyOptional({ example: "SaaS" })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  industry?: string;

  @ApiPropertyOptional({ example: "techcorp.io" })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  website?: string;

  @ApiPropertyOptional({ example: "hello@techcorp.io" })
  @IsOptional()
  @IsEmail()
  contactEmail?: string;
}

export class UpdateClientDto {
  @ApiPropertyOptional({ example: "TechCorp Solutions" })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;

  @ApiPropertyOptional({ example: "Enterprise SaaS" })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  industry?: string;

  @ApiPropertyOptional({ example: "techcorp.com" })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  website?: string;

  @ApiPropertyOptional({ example: "team@techcorp.com" })
  @IsOptional()
  @IsEmail()
  contactEmail?: string;
}
