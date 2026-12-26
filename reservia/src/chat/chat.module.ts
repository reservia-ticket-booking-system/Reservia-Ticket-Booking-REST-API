import { Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module.js';
import { ResourcesModule } from '../resources/resources.module.js';
import { ChatController } from './chat.controller.js';
import { ChatLimit } from './chat-limit.service.js';
import { ChatModel } from './chat-model.service.js';
import { ChatService } from './chat.service.js';

@Module({
  imports: [ResourcesModule, BookingsModule],
  controllers: [ChatController],
  providers: [ChatService, ChatModel, ChatLimit],
})
export class ChatModule {}
