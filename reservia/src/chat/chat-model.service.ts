import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ErrorCode } from '../common/enums/error-code.enum.js';

export type ModelMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

type ModelAnswer = {
  choices?: { message?: { content?: string | null } }[];
};

const MOST_WORD_PARTS = 2000;
const WAIT_MS = 20_000;

@Injectable()
export class ChatModel {
  private readonly logger = new Logger('ChatModel');
  private readonly key: string;
  private readonly url: string;
  private readonly model: string;

  constructor(config: ConfigService) {
    this.key = config.get<string>('CHAT_API_KEY', '');
    this.url = config.getOrThrow<string>('CHAT_API_URL').replace(/\/+$/, '');
    this.model = config.getOrThrow<string>('CHAT_MODEL');
  }

  get isOn(): boolean {
    return this.key !== '';
  }

  async answer(messages: ModelMessage[]): Promise<string> {
    const text = await this.ask(messages).catch((error: unknown) => {
      this.logger.warn(`No answer: ${(error as Error).message}`);
      return '';
    });
    if (!text) {
      throw new ServiceUnavailableException(
        'The assistant is busy, please try again in a minute',
        { errorCode: ErrorCode.ChatBusy },
      );
    }
    return text;
  }

  private async ask(messages: ModelMessage[]): Promise<string> {
    const response = await fetch(`${this.url}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model,
        messages: messages,
        max_tokens: MOST_WORD_PARTS,
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(WAIT_MS),
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`the provider said ${response.status}`);
    }
    const body = (await response.json()) as ModelAnswer;
    const text = body.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new Error('the provider sent no text');
    }
    return text;
  }
}
