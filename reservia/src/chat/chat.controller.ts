import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { ChatService } from './chat.service.js';
import { AskChatDto } from './dtos/ask-chat.dto.js';
import {
  ChatAnswerResponse,
  ChatStateResponse,
} from './responses/chat.response.js';
import { SkipAudit } from '../audit/skip-audit.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { Returns } from '../common/decorators/returns.decorator.js';
import { clientIp } from '../security/client-ip.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Returns(ChatStateResponse)
  @Public()
  @Get()
  getState() {
    return this.chatService.getState();
  }

  @Returns(ChatAnswerResponse)
  @Public()
  @SkipAudit()
  @HttpCode(HttpStatus.OK)
  @Post()
  async ask(
    @Body() body: AskChatDto,
    @CurrentUser() user: JwtPayload | undefined,
    @Req() req: Request,
  ): Promise<ChatAnswerResponse> {
    return await this.chatService.ask(
      body.messages,
      user ?? null,
      clientIp(req),
    );
  }
}
