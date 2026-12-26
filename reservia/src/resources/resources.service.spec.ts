import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Resources } from './entities/resources.entity.js';
import { LocationsService } from '../locations/locations.service.js';
import { PosterStorage } from './poster-storage.service.js';
import { ResourcesService } from './resources.service.js';

describe('ResourcesService', () => {
  let service: ResourcesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ResourcesService,
        { provide: getRepositoryToken(Resources), useValue: {} },
        { provide: LocationsService, useValue: {} },
        { provide: DataSource, useValue: {} },
        { provide: PosterStorage, useValue: {} },
      ],
    }).compile();

    service = module.get<ResourcesService>(ResourcesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
