import { IsString, IsOptional, IsNumber, IsArray } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class CreateCampaignDto {
  @ApiProperty({ description: "Client ID for the campaign" })
  @IsString()
  clientId!: string;

  @ApiProperty({ description: "Free-text campaign goal" })
  @IsString()
  goal!: string;

  @ApiProperty({ description: "Target audience description", required: false })
  @IsString()
  @IsOptional()
  audience?: string;

  @ApiProperty({ description: "Budget in USD", required: false })
  @IsNumber()
  @IsOptional()
  budget?: number;

  @ApiProperty({
    description: "Marketing channels",
    example: ["linkedin", "email", "instagram"],
    required: false,
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  channels?: string[];

  @ApiProperty({
    description: "Campaign timeline description",
    required: false,
  })
  @IsString()
  @IsOptional()
  timeline?: string;
}
