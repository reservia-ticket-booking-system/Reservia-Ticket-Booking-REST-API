import { Test, TestingModule } from '@nestjs/testing';
import { ResourcesController } from './resources.controller.js';
import { EventStatusService } from './event-status.service.js';
import { SeatFeed } from './seat-feed.service.js';
import { ResourcesService } from './resources.service.js';

describe('ResourcesController', () => {
  let controller: ResourcesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ResourcesController],
      providers: [
        { provide: ResourcesService, useValue: {} },
        { provide: SeatFeed, useValue: {} },
        { provide: EventStatusService, useValue: {} },
      ],
    }).compile();

    controller = module.get<ResourcesController>(ResourcesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
