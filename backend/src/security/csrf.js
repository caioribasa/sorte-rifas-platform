const crypto = require('crypto');

class CSRFService {
  constructor() {
    this.tokens = new Map(); // Em produção, usar Redis
    this.cleanupInterval = setInterval(() => this.cleanup(), 15 * 60 * 1000); // 15 minutos
  }

  // Gera um token CSRF único
  generateToken(sessionId) {
    const token = crypto.randomBytes(32).toString('hex');
    const expires = Date.now() + (30 * 60 * 1000); // 30 minutos
    
    this.tokens.set(token, {
      sessionId,
      expires,
      used: false
    });

    return token;
  }

  // Verifica se o token CSRF é válido
  verifyToken(token, sessionId) {
    const tokenData = this.tokens.get(token);
    
    if (!tokenData) {
      return {
        valid: false,
        error: 'Token CSRF inválido'
      };
    }

    // Verifica se expirou
    if (Date.now() > tokenData.expires) {
      this.tokens.delete(token);
      return {
        valid: false,
        error: 'Token CSRF expirado'
      };
    }

    // Verifica se pertence à sessão
    if (tokenData.sessionId !== sessionId) {
      return {
        valid: false,
        error: 'Token CSRF não pertence à sessão'
      };
    }

    // Verifica se já foi usado (one-time use)
    if (tokenData.used) {
      this.tokens.delete(token);
      return {
        valid: false,
        error: 'Token CSRF já foi utilizado'
      };
    }

    // Marca como usado
    tokenData.used = true;
    this.tokens.set(token, tokenData);

    return {
      valid: true
    };
  }

  // Remove um token específico
  invalidateToken(token) {
    this.tokens.delete(token);
  }

  // Remove todos os tokens de uma sessão
  invalidateSession(sessionId) {
    for (const [token, data] of this.tokens.entries()) {
      if (data.sessionId === sessionId) {
        this.tokens.delete(token);
      }
    }
  }

  // Remove tokens expirados
  cleanup() {
    const now = Date.now();
    for (const [token, data] of this.tokens.entries()) {
      if (now > data.expires) {
        this.tokens.delete(token);
      }
    }
  }

  // Middleware para verificar CSRF em requests que modificam dados
  middleware(options = {}) {
    const {
      methods = ['POST', 'PUT', 'DELETE', 'PATCH'],
      excludePaths = [],
      headerName = 'X-CSRF-Token',
      bodyField = '_csrf'
    } = options;

    return (req, res, next) => {
      // Pula verificação para métodos seguros
      if (!methods.includes(req.method)) {
        return next();
      }

      // Pula verificação para caminhos excluídos
      if (excludePaths.some(path => req.path.startsWith(path))) {
        return next();
      }

      // Obter token do header ou body
      const token = req.get(headerName) || req.body[bodyField];
      
      if (!token) {
        return res.status(403).json({
          message: 'Token CSRF obrigatório',
          code: 'CSRF_TOKEN_MISSING'
        });
      }

      // Obter identificador da sessão (pode ser session ID, user ID, etc.)
      const sessionId = req.session?.id || req.user?.id || req.ip;
      
      const verification = this.verifyToken(token, sessionId);
      
      if (!verification.valid) {
        return res.status(403).json({
          message: verification.error,
          code: 'CSRF_TOKEN_INVALID'
        });
      }

      next();
    };
  }

  // Middleware para fornecer token CSRF
  provideToken(req, res, next) {
    const sessionId = req.session?.id || req.user?.id || req.ip;
    const token = this.generateToken(sessionId);
    
    // Adiciona token ao response
    res.locals.csrfToken = token;
    res.set('X-CSRF-Token', token);
    
    next();
  }

  // Endpoint para obter token CSRF via API
  getTokenEndpoint() {
    return (req, res) => {
      const sessionId = req.session?.id || req.user?.id || req.ip;
      const token = this.generateToken(sessionId);
      
      res.json({
        csrfToken: token,
        expires: 30 * 60 * 1000 // 30 minutos em ms
      });
    };
  }

  // Verifica se o request pode ser uma tentativa de CSRF
  detectCSRFAttack(req) {
    const suspiciousIndicators = [];

    // 1. Verificar Origin vs Host
    const origin = req.get('Origin');
    const host = req.get('Host');
    const referer = req.get('Referer') || req.get('Referrer');

    if (origin && host) {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        suspiciousIndicators.push('ORIGIN_MISMATCH');
      }
    }

    // 2. Verificar Referer suspeito
    if (referer) {
      try {
        const refererHost = new URL(referer).host;
        if (refererHost !== host) {
          suspiciousIndicators.push('REFERER_MISMATCH');
        }
      } catch (e) {
        suspiciousIndicators.push('INVALID_REFERER');
      }
    } else if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
      suspiciousIndicators.push('MISSING_REFERER');
    }

    // 3. Verificar Content-Type suspeito
    const contentType = req.get('Content-Type');
    if (req.method === 'POST' && (!contentType || contentType === 'text/plain')) {
      suspiciousIndicators.push('SUSPICIOUS_CONTENT_TYPE');
    }

    // 4. Verificar User-Agent
    const userAgent = req.get('User-Agent');
    if (!userAgent || userAgent.length < 10) {
      suspiciousIndicators.push('SUSPICIOUS_USER_AGENT');
    }

    return {
      suspicious: suspiciousIndicators.length > 0,
      indicators: suspiciousIndicators,
      riskLevel: this.calculateRiskLevel(suspiciousIndicators)
    };
  }

  // Calcula nível de risco baseado nos indicadores
  calculateRiskLevel(indicators) {
    const weights = {
      'ORIGIN_MISMATCH': 0.4,
      'REFERER_MISMATCH': 0.3,
      'INVALID_REFERER': 0.2,
      'MISSING_REFERER': 0.1,
      'SUSPICIOUS_CONTENT_TYPE': 0.2,
      'SUSPICIOUS_USER_AGENT': 0.1
    };

    const score = indicators.reduce((total, indicator) => {
      return total + (weights[indicator] || 0);
    }, 0);

    if (score >= 0.7) return 'HIGH';
    if (score >= 0.4) return 'MEDIUM';
    if (score >= 0.1) return 'LOW';
    return 'NONE';
  }

  // Middleware para detectar ataques CSRF
  detectionMiddleware() {
    return (req, res, next) => {
      const detection = this.detectCSRFAttack(req);
      
      req.csrfDetection = detection;
      
      // Log requests suspeitos
      if (detection.suspicious && detection.riskLevel !== 'LOW') {
        console.warn(`Possível ataque CSRF detectado:`, {
          ip: req.ip,
          path: req.path,
          method: req.method,
          indicators: detection.indicators,
          riskLevel: detection.riskLevel,
          userAgent: req.get('User-Agent'),
          origin: req.get('Origin'),
          referer: req.get('Referer')
        });
      }
      
      next();
    };
  }

  // Destroy service
  destroy() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    this.tokens.clear();
  }
}

// Singleton instance
const csrfService = new CSRFService();

module.exports = {
  csrfService
};