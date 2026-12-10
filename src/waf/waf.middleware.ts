import {
  Injectable,
  NestMiddleware,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { WafService } from './waf.service';

@Injectable()
export class WafMiddleware implements NestMiddleware {
  private readonly logger = new Logger(WafMiddleware.name);

  constructor(private readonly wafService: WafService) {}

  async use(req: Request, res: Response, next: NextFunction) {
    const ip =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      'unknown';
    const route = req.originalUrl || req.url;
    const method = req.method;

    // 1) Escanear query params
    const queryCheck = this.wafService.inspectObject(req.query, 'query');
    if (queryCheck.blocked) {
      await this.wafService.logBlock(null, ip, route, method, queryCheck);
      throw new ForbiddenException(
        `Solicitud bloqueada por WAF (${queryCheck.threat}). Intento registrado.`,
      );
    }

    // 2) Escanear route params
    const paramsCheck = this.wafService.inspectObject(req.params, 'params');
    if (paramsCheck.blocked) {
      await this.wafService.logBlock(null, ip, route, method, paramsCheck);
      throw new ForbiddenException(
        `Solicitud bloqueada por WAF (${paramsCheck.threat}). Intento registrado.`,
      );
    }

    // 3) Escanear body (solo si es JSON o form)
    if (req.body && typeof req.body === 'object') {
      const bodyCheck = this.wafService.inspectObject(req.body, 'body');
      if (bodyCheck.blocked) {
        await this.wafService.logBlock(null, ip, route, method, bodyCheck);
        throw new ForbiddenException(
          `Solicitud bloqueada por WAF (${bodyCheck.threat}). Intento registrado.`,
        );
      }
    }

    // 4) Escanear headers sospechosos (User-Agent típico de scanners)
    const ua = (req.headers['user-agent'] || '').toString();
    const uaCheck = this.wafService.inspect(ua);
    if (uaCheck.blocked) {
      await this.wafService.logBlock(null, ip, route, method, uaCheck);
      throw new ForbiddenException(
        `User-Agent bloqueado por WAF.`,
      );
    }

    next();
  }
}