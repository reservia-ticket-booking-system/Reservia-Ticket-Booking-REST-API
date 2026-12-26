import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { SeatHolds } from './entities/seat-holds.entity.js';
import { HoldsService } from './holds.service.js';

describe('HoldsService', () => {
  let service: HoldsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HoldsService,
        { provide: getRepositoryToken(SeatHolds), useValue: {} },
        { provide: DataSource, useValue: {} },
        { provide: ConfigService, useValue: {} },
      ],
    }).compile();

    service = module.get<HoldsService>(HoldsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
