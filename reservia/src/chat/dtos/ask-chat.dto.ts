import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Trim } from '../../common/decorators/trim.decorator.js';
import { ChatAuthor } from '../../common/enums/chat-author.enum.js';

export class ChatMessageDto {
  @IsEnum(ChatAuthor, { message: 'author must be user or assistant' })
  author: ChatAuthor;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  text: string;
}

export class AskChatDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => ChatMessageDto)
  messages: ChatMessageDto[];
}
