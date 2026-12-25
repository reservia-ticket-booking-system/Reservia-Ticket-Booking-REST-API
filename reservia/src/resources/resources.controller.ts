import {Body,Controller,Delete,Get,Ip,Param,ParseIntPipe,Patch,Post,Put,Query,Sse,UploadedFile,UseGuards,UseInterceptors,} from '@nestjs/common';
import type { MessageEvent } from '@nestjs/common';
import type { Observable } from 'rxjs';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiExtraModels,
  ApiOkResponse,
  getSchemaPath,
} from '@nestjs/swagger';
import { LiveSeatsGuard } from './live-seats.guard.js';
import { SeatFeed } from './seat-feed.service.js';
import { ResourcesService } from './resources.service.js';
import { EventStatusService } from './event-status.service.js';
import { EventReasonDto } from './dtos/event-reason.dto.js';
import { PostponeResourceDto } from './dtos/postpone-resource.dto.js';
import { CreateResourceDto } from './dtos/create-resource.dto.js';
import { ReplaceResourceDto } from './dtos/replace-resource.dto.js';
import { UpdateResourceDto } from './dtos/update-resource.dto.js';
import { OwnResourceQueryDto } from './dtos/own-resource-query.dto.js';
import { ResourceQueryDto } from './dtos/resource-query.dto.js';
import { Resources } from './entities/resources.entity.js';
import { Public } from '../common/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import { SkipAudit } from '../audit/skip-audit.decorator.js';
import { AuditInfo } from '../audit/audit-context.decorator.js';
import type { AuditContext } from '../audit/audit-context.decorator.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';
import {
  Returns,
  ReturnsMessage,
  ReturnsPage,
} from '../common/decorators/returns.decorator.js';
import {
  OwnResourceRow,
  ResourceDetails,
  ResourceRow,
} from './responses/resource.response.js';
import {
  LiveSeatsMessage,
  SeatMapResponse,
} from './responses/seat-map.response.js';

@Controller('resources')
export class ResourcesController {
  constructor(
    private readonly resourcesService: ResourcesService,
    private readonly seatFeed: SeatFeed,
    private readonly eventStatus: EventStatusService,
  ) {}

  @Returns(ResourceDetails)
  @Post()
  @Roles(Role.Admin, Role.Organizer)
  async createResource(@Body() resource: CreateResourceDto,@CurrentUser() user: JwtPayload): Promise<Resources> {
    return await this.resourcesService.createResource(resource, user);
  }

  @ReturnsPage(ResourceRow)
  @Public()
  @Get()
  async getOpenResources(@Query() query: ResourceQueryDto) {
    return await this.resourcesService.getOpenResources(query);
  }

  @ReturnsPage(OwnResourceRow)
  @Get('my')
  @Roles(Role.Admin, Role.Organizer)
  async getMyResources(@Query() query: OwnResourceQueryDto,@CurrentUser() user: JwtPayload,) {
    return await this.resourcesService.getAllResources(query, user.id);
  }

  @ReturnsPage(OwnResourceRow)
  @Get('all')
  @Roles(Role.Admin)
  async getAllResources(@Query() query: OwnResourceQueryDto) {
    return await this.resourcesService.getAllResources(query);
  }

  @Returns(ResourceDetails)
  @Public()
  @Get(':id')
  async getResourceById(@Param('id', ParseIntPipe) id: number,): Promise<Resources> {
    return await this.resourcesService.getResourceDetails(id);
  }
  @Returns(SeatMapResponse)
    @Public()
  @Get(':id/seat-map')
  async getSeatMap(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload | null,
  ) {
    return await this.resourcesService.getSeatMap(id, user);
  }

  @ApiExtraModels(LiveSeatsMessage)
  @ApiOkResponse({
    content: {
      'text/event-stream': {
        schema: { $ref: getSchemaPath(LiveSeatsMessage) },
      },
    },
  })
  @Public()
  @Sse(':id/seat-map/live')
  @UseGuards(LiveSeatsGuard)
  watchSeats(
    @Param('id', ParseIntPipe) id: number,
    @Ip() address: string,
  ): Observable<MessageEvent> {
    return this.seatFeed.watch(id, address);
  }

  @ReturnsMessage()
  @Put(':id')
  @Roles(Role.Admin, Role.Organizer)
  async updateResourceFully(@Param('id', ParseIntPipe) id: number,@Body() resource: ReplaceResourceDto,
  @CurrentUser() user: JwtPayload): Promise<string> {
    return await this.resourcesService.replaceResource(id, resource, user);
  }

  @ReturnsMessage()
  @Patch(':id')
  @Roles(Role.Admin, Role.Organizer)
  async updateResourcePartially(@Param('id', ParseIntPipe) id: number,@Body() resource: UpdateResourceDto,
    @CurrentUser() user: JwtPayload): Promise<string> {
    return await this.resourcesService.updateResource(id, resource, user);
  }

  @ReturnsMessage()
  @Patch(':id/postpone')
  @Roles(Role.Admin, Role.Organizer)
  @SkipAudit()
  async postponeResource(
    @Param('id', ParseIntPipe) id: number,
    @Body() details: PostponeResourceDto,
    @CurrentUser() user: JwtPayload,
    @AuditInfo() context: AuditContext,
  ): Promise<string> {
    return await this.eventStatus.postpone(id, details, user, context);
  }

  @ReturnsMessage()
  @Patch(':id/cancel')
  @Roles(Role.Admin, Role.Organizer)
  @SkipAudit()
  async cancelResource(
    @Param('id', ParseIntPipe) id: number,
    @Body() { reason }: EventReasonDto,
    @CurrentUser() user: JwtPayload,
    @AuditInfo() context: AuditContext,
  ): Promise<string> {
    return await this.eventStatus.cancel(id, reason, user, context);
  }

  @ReturnsMessage()
  @Patch(':id/cancel-request')
  @Roles(Role.Organizer)
  @SkipAudit()
  async requestCancel(
    @Param('id', ParseIntPipe) id: number,
    @Body() { reason }: EventReasonDto,
    @CurrentUser() user: JwtPayload,
    @AuditInfo() context: AuditContext,
  ): Promise<string> {
    return await this.eventStatus.requestCancel(id, reason, user, context);
  }

  @ReturnsMessage()
  @Patch(':id/cancel-request/reject')
  @Roles(Role.Admin)
  @SkipAudit()
  async rejectCancelRequest(
    @Param('id', ParseIntPipe) id: number,
    @Body() { reason }: EventReasonDto,
    @CurrentUser() user: JwtPayload,
    @AuditInfo() context: AuditContext,
  ): Promise<string> {
    return await this.eventStatus.rejectRequest(id, reason, user, context);
  }

  @ReturnsMessage()
  @Delete(':id/cancel-request')
  @Roles(Role.Organizer)
  @SkipAudit()
  async withdrawCancelRequest(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
    @AuditInfo() context: AuditContext,
  ): Promise<string> {
    return await this.eventStatus.withdrawRequest(id, user, context);
  }

  @Returns(ResourceDetails)
  @Put(':id/poster')
  @Roles(Role.Admin, Role.Organizer)
  @UseInterceptors(
    FileInterceptor('poster', {
      limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { poster: { type: 'string', format: 'binary' } },
    },
  })
  async setPoster(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() poster: { buffer: Buffer } | undefined,
    @CurrentUser() user: JwtPayload,
  ): Promise<Resources> {
    return await this.resourcesService.setPoster(id, poster?.buffer, user);
  }

  @ReturnsMessage()
  @Delete(':id/poster')
  @Roles(Role.Admin, Role.Organizer)
  async deletePoster(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: JwtPayload,
  ): Promise<string> {
    return await this.resourcesService.deletePoster(id, user);
  }

  @ReturnsMessage()
  @Delete(':id')
  @Roles(Role.Admin, Role.Organizer)
  async deleteResource(@Param('id', ParseIntPipe) id: number,@CurrentUser() user: JwtPayload): Promise<string> {
    return await this.resourcesService.deleteResource(id, user);
  }
}
