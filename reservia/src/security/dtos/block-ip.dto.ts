import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsIP,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class BlockIpDto {
  @ApiProperty({ example: '203.0.113.7' })
  @IsIP()
  ip: string;

  @ApiPropertyOptional({
    example: 60,
    description: 'Block length in minutes. Leave out to block until removed.',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(525600)
  minutes?: number;

  @ApiPropertyOptional({ example: 'Scraping event pages' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  reason?: string;
}
