import {
  Controller, Get, Post, Body, Param, Patch, Delete,
  UseGuards, ParseIntPipe, Req,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ResourcesService } from './resources.service';
import { CreateResourceDto } from './dto/create-resource.dto';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { AuditService } from '../audit/audit.service';

@Controller('resources')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class ResourcesController {
  constructor(
    private resourcesService: ResourcesService,
    private audit: AuditService,
  ) {}

  @Get()
  @Roles('Administrador', 'Técnico')
  findAll() { return this.resourcesService.findAll(); }

  @Get(':id')
  @Roles('Administrador', 'Técnico')
  findOne(@Param('id', ParseIntPipe) id: number) { return this.resourcesService.findOne(id); }

  @Post()
  @Roles('Administrador', 'Técnico')
  async create(@Body() dto: CreateResourceDto, @Req() req: any) {
    const r = await this.resourcesService.create(dto);
    await this.audit.log(req.user.userId, `Técnico registró nuevo recurso: ${r.name}`, 'info');
    return r;
  }

  @Patch(':id')
  @Roles('Administrador', 'Técnico')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: Partial<CreateResourceDto>) {
    return this.resourcesService.update(id, dto);
  }

  @Delete(':id')
  @Roles('Administrador')
  remove(@Param('id', ParseIntPipe) id: number) { return this.resourcesService.remove(id); }
}