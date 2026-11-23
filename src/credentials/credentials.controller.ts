import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Req,
  ParseIntPipe,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { CredentialsService } from './credentials.service';
import { CreateCredentialDto } from './dto/create-credential.dto';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('credentials')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class CredentialsController {
  constructor(private credService: CredentialsService) {}

  @Get()
  @Roles('Administrador', 'Técnico')
  findAll() {
    return this.credService.findAll();
  }

  @Post(':id/reveal')
  @Roles('Administrador', 'Técnico')
  reveal(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.credService.reveal(id, req.user.userId);
  }

  @Post()
  @Roles('Administrador', 'Técnico')
  create(@Body() dto: CreateCredentialDto) {
    return this.credService.create(dto);
  }
}