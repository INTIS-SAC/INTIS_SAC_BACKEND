import { Injectable, Logger } from '@nestjs/common';
import { AuditService } from '../audit/audit.service';

export type WafThreatType =
  | 'SQL_INJECTION'
  | 'XSS'
  | 'PATH_TRAVERSAL'
  | 'COMMAND_INJECTION'
  | 'LDAP_INJECTION';

export interface WafBlockResult {
  blocked: boolean;
  threat?: WafThreatType;
  matchedPattern?: string;
  payload?: string;
}

@Injectable()
export class WafService {
  private readonly logger = new Logger(WafService.name);

  /**
   * Patrones de ataque comunes (OWASP Top 10 → A03 Injection)
   */
  private readonly patterns: { type: WafThreatType; regex: RegExp; name: string }[] = [
    // ───── SQL Injection ─────
    {
      type: 'SQL_INJECTION',
      name: 'UNION SELECT',
      regex: /(\bunion\b[\s\S]{0,10}\bselect\b)/i,
    },
    {
      type: 'SQL_INJECTION',
      name: 'OR 1=1',
      regex: /(\bor\b\s+['"]?\d+['"]?\s*=\s*['"]?\d+['"]?)/i,
    },
    {
      type: 'SQL_INJECTION',
      name: 'SQL comment / stacked queries',
      regex: /(--|#|\/\*|\*\/|;[\s]*shutdown|;[\s]*drop|;[\s]*delete|;[\s]*update|;[\s]*insert)/i,
    },
    {
      type: 'SQL_INJECTION',
      name: 'SQL keywords',
      regex: /\b(drop\s+table|truncate\s+table|exec\s*\(|xp_cmdshell|information_schema)\b/i,
    },
    {
      type: 'SQL_INJECTION',
      name: 'sleep / benchmark (time-based)',
      regex: /\b(sleep|benchmark|pg_sleep)\s*\(/i,
    },

    // ───── XSS ─────
    {
      type: 'XSS',
      name: '<script> tag',
      regex: /<\s*script[^>]*>/i,
    },
    {
      type: 'XSS',
      name: 'javascript: URI',
      regex: /javascript\s*:/i,
    },
    {
      type: 'XSS',
      name: 'on* event handler',
      regex: /\bon\w+\s*=\s*['"][^'"]*['"]/i,
    },
    {
      type: 'XSS',
      name: '<iframe> / <object> / <embed>',
      regex: /<\s*(iframe|object|embed|svg)[^>]*>/i,
    },
    {
      type: 'XSS',
      name: 'document.cookie / eval',
      regex: /(document\.cookie|document\.location|eval\s*\(|alert\s*\()/i,
    },

    // ───── Path Traversal ─────
    {
      type: 'PATH_TRAVERSAL',
      name: '../ o ..\\',
      regex: /(\.\.[\/\\])/,
    },
    {
      type: 'PATH_TRAVERSAL',
      name: '/etc/passwd, /windows/system32',
      regex: /(\/etc\/passwd|\/etc\/shadow|windows[\/\\]system32)/i,
    },

    // ───── Command Injection ─────
    {
      type: 'COMMAND_INJECTION',
      name: 'Shell operators + comandos',
      regex: /(;|\||&&|\$\(|`)\s*(ls|cat|whoami|wget|curl|nc|bash|sh|powershell|cmd)\b/i,
    },
    {
      type: 'COMMAND_INJECTION',
      name: 'Backtick execution',
      regex: /`[^`]*`/,
    },

    // ───── LDAP Injection (bonus) ─────
    {
      type: 'LDAP_INJECTION',
      name: 'LDAP special chars',
      regex: /(\(\s*\|.*=.*\)|\(\s*&.*=.*\))/,
    },
  ];

  constructor(private readonly auditService: AuditService) {}

  /**
   * Analiza cualquier string contra todos los patrones.
   * Devuelve el primer match (threat detectada).
   */
  inspect(value: string): WafBlockResult {
    if (!value || typeof value !== 'string') {
      return { blocked: false };
    }

    // Decodificar URL para evitar bypass con %27, %3C, etc.
    let decoded = value;
    try {
      decoded = decodeURIComponent(value);
    } catch {
      // Si no se puede decodificar, seguimos con el original
    }

    for (const p of this.patterns) {
      if (p.regex.test(decoded)) {
        return {
          blocked: true,
          threat: p.type,
          matchedPattern: p.name,
          payload: value,
        };
      }
    }

    return { blocked: false };
  }

  /**
   * Inspecciona recursivamente TODOS los strings de un objeto
   * (body, query, params).
   */
  inspectObject(obj: any, source: string): WafBlockResult {
    if (!obj) return { blocked: false };

    const walk = (value: any): WafBlockResult => {
      if (value === null || value === undefined) return { blocked: false };

      if (typeof value === 'string') {
        return this.inspect(value);
      }

      if (Array.isArray(value)) {
        for (const item of value) {
          const r = walk(item);
          if (r.blocked) return r;
        }
        return { blocked: false };
      }

      if (typeof value === 'object') {
        for (const key of Object.keys(value)) {
          // Inspecciona también la clave
          const keyCheck = this.inspect(key);
          if (keyCheck.blocked) return keyCheck;

          const r = walk(value[key]);
          if (r.blocked) return r;
        }
        return { blocked: false };
      }

      return { blocked: false };
    };

    const result = walk(obj);
    if (result.blocked) {
      this.logger.warn(
        `🚨 WAF bloqueó ${result.threat} en ${source}: "${result.matchedPattern}" payload="${result.payload}"`,
      );
    }
    return result;
  }

  /**
   * Registra el bloqueo en audit_logs (severity=critical).
   */
  async logBlock(
    userId: number | null,
    ip: string,
    route: string,
    method: string,
    result: WafBlockResult,
  ): Promise<void> {
    await this.auditService.log(
      userId,
      `WAF BLOQUEÓ ${result.threat} en ${method} ${route} desde IP ${ip}. Patrón: "${result.matchedPattern}". Payload: "${result.payload}"`,
      'critical',
    );
  }
}