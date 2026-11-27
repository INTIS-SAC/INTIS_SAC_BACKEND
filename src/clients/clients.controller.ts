import {
  Controller, Get, Post, Body, Param, Patch, Delete,
  UseGuards, ParseIntPipe,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ClientsService } from './clients.service';
import { CreateClientDto } from './dto/create-client.dto';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('clients')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class ClientsController {
  constructor(private clientsService: ClientsService) {}

  @Get()
  @Roles('admin', 'tech')
  findAll() { return this.clientsService.findAll(); }

  @Get(':id')
  @Roles('admin', 'tech')
  findOne(@Param('id', ParseIntPipe) id: number) { return this.clientsService.findOne(id); }

  @Post()
  @Roles('admin')
  create(@Body() dto: CreateClientDto) { return this.clientsService.create(dto); }

  @Patch(':id')
  @Roles('admin')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: Partial<CreateClientDto>) {
    return this.clientsService.update(id, dto);
  }

  @Delete(':id')
  @Roles('admin')
  remove(@Param('id', ParseIntPipe) id: number) { return this.clientsService.remove(id); }
}