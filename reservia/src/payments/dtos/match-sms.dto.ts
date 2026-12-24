import { IsString, MaxLength, MinLength } from 'class-validator';

export class MatchSmsDto {
  @IsString()
  @MinLength(10)
  @MaxLength(20_000)
  messages: string;
}
