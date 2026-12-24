import {Body,Controller,Delete,Get,Param,ParseIntPipe,Patch,Post,Put,Query,} from '@nestjs/common';
import { LocationsService } from './locations.service.js';
import { CreateLocationDto } from './dtos/create-location.dto.js';
import { UpdateLocationDto } from './dtos/update-location.dto.js';
import { LocationQueryDto } from './dtos/location-query.dto.js';
import { Locations } from './entities/locations.entity.js';
import { Public } from '../common/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Role } from '../common/enums/role.enum.js';
import type { JwtPayload } from '../auth/jwt.strategy.js';
import {
  Returns,
  ReturnsMessage,
  ReturnsPage,
} from '../common/decorators/returns.decorator.js';
import { LocationResponse } from './responses/location.response.js';

@Controller('locations')
export class LocationsController {
  constructor(private readonly locationsService: LocationsService) {}

  @Returns(LocationResponse)
  @Post()
  @Roles(Role.Admin, Role.Organizer)
  async createLocation(@Body() location: CreateLocationDto,@CurrentUser() user: JwtPayload,): Promise<Locations> {
    return await this.locationsService.createLocation(location, user);
  }

  @ReturnsPage(LocationResponse)
  @Public()
  @Get()
  async getAllLocations(@Query() query: LocationQueryDto) {
    return await this.locationsService.getAllLocations(query);
  }

  @ReturnsPage(LocationResponse)
  @Get('my')
  @Roles(Role.Admin, Role.Organizer)
  async getMyLocations(@Query() query: LocationQueryDto,@CurrentUser() user: JwtPayload,) {
    return await this.locationsService.getAllLocations(query, user.id);
  }

  @Returns(LocationResponse)
  @Public()
  @Get(':id')
  async getLocationById(@Param('id', ParseIntPipe) id: number,): Promise<Locations> {
    return await this.locationsService.getLocationById(id);
  }

  @ReturnsMessage()
  @Put(':id')
  @Roles(Role.Admin, Role.Organizer)
  async updateLocationFully(@Param('id', ParseIntPipe) id: number,@Body() location: CreateLocationDto,@CurrentUser() user: JwtPayload,): Promise<string> {
    return await this.locationsService.replaceLocation(id, location, user);
  }

  @ReturnsMessage()
  @Patch(':id')
  @Roles(Role.Admin, Role.Organizer)
  async updateLocationPartially(@Param('id', ParseIntPipe) id: number,@Body() location: UpdateLocationDto,@CurrentUser() user: JwtPayload,): Promise<string> {
    return await this.locationsService.updateLocation(id, location, user);
  }

  @ReturnsMessage()
  @Delete(':id')
  @Roles(Role.Admin, Role.Organizer)
  async deleteLocation(@Param('id', ParseIntPipe) id: number,@CurrentUser() user: JwtPayload,): Promise<string> {
    return await this.locationsService.deleteLocation(id, user);
  }
}