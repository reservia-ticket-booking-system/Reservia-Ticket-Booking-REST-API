import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
} from '@nestjs/common';
import { IpBlockService, type IpBlock } from './ip-block.service.js';
import { BlockIpDto } from './dtos/block-ip.dto.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';
import {
  Returns,
  ReturnsList,
} from '../common/decorators/returns.decorator.js';
import { IpBlockResponse, UnblockedIp } from './responses/ip-block.response.js';

@Controller('security')
@Roles(Role.Admin)
export class SecurityController {
  constructor(private readonly ipBlocks: IpBlockService) {}

  @ReturnsList(IpBlockResponse)
  @Get('ip-blocks')
  async listBlocks(): Promise<IpBlock[]> {
    return await this.ipBlocks.list();
  }

  @Returns(IpBlockResponse)
  @Post('ip-blocks')
  async blockIp(
    @Body() body: BlockIpDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<IpBlock> {
    return await this.ipBlocks.block(
      body.ip,
      body.reason ?? 'Blocked by admin',
      user.id,
      body.minutes,
    );
  }

  @Returns(UnblockedIp)
  @Delete('ip-blocks/:ip')
  async unblockIp(@Param('ip') ip: string): Promise<{ ip: string }> {
    const removed = await this.ipBlocks.unblock(ip);
    if (!removed) {
      throw new NotFoundException('This IP address is not blocked');
    }
    return { ip };
  }
}
