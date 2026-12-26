import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { mkdir, unlink, writeFile } from 'fs/promises';
import { join, resolve } from 'path';
import sharp from 'sharp';
import { ErrorCode } from '../common/enums/error-code.enum.js';

const MAX_SIDE = 1600;
const MAX_PIXELS = 40_000_000;
const URL_PATTERN = /^\/uploads\/posters\/([0-9a-f-]{36}\.webp)$/;

@Injectable()
export class PosterStorage {
  private readonly logger = new Logger('PosterStorage');
  private readonly folder: string;

  constructor(config: ConfigService) {
    this.folder = join(
      resolve(config.get<string>('UPLOAD_DIR', 'uploads')),
      'posters',
    );
  }

  async save(image: Buffer): Promise<string> {
    if (!this.isAllowed(image)) {
      throw new BadRequestException('The poster must be a JPG, PNG or WebP', {
        errorCode: ErrorCode.PosterNotReadable,
      });
    }
    let poster: Buffer;
    try {
      poster = await sharp(image, { limitInputPixels: MAX_PIXELS })
        .rotate()
        .resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 80 })
        .timeout({ seconds: 10 })
        .toBuffer();
    } catch {
      throw new BadRequestException('This image cannot be read or is too big', {
        errorCode: ErrorCode.PosterNotReadable,
      });
    }
    const name = `${randomUUID()}.webp`;
    await mkdir(this.folder, { recursive: true });
    await writeFile(join(this.folder, name), poster, { flag: 'wx' });
    return `/uploads/posters/${name}`;
  }

  async remove(url: string | null): Promise<void> {
    const name = URL_PATTERN.exec(url ?? '')?.[1];
    if (!name) {
      return;
    }
    try {
      await unlink(join(this.folder, name));
    } catch (error) {
      if ((error as { code?: string }).code !== 'ENOENT') {
        this.logger.warn(
          `Could not remove ${name}: ${(error as Error).message}`,
        );
      }
    }
  }

  private isAllowed(image: Buffer): boolean {
    const start = image.subarray(0, 12).toString('latin1');
    return (
      start.startsWith('\xff\xd8\xff') ||
      start.startsWith('\x89PNG\r\n\x1a\n') ||
      (start.startsWith('RIFF') && start.endsWith('WEBP'))
    );
  }
}
