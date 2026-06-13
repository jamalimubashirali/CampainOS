import { IsString, IsOptional, IsObject } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class UpdateAgencyDto {
  @ApiProperty({ description: "The name of the agency", required: false })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({ description: "White-label configuration object", required: false })
  @IsObject()
  @IsOptional()
  whiteLabelConfig?: Record<string, unknown>;
}
