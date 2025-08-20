const rateLimit = require('express-rate-limit');

class FirewallService {
  constructor() {
    this.blockedIPs = new Set();
    this.suspiciousIPs = new Map();
    this.rateLimiters = new Map();
    this.cleanupInterval = setInterval(() => this.cleanup(), 10 * 60 * 1000); // 10 minutos
  }

  // Configura rate limiting por endpoint
  createRateLimit(options = {}) {
    const {
      windowMs = 15 * 60 * 1000, // 15 minutos
      max = 100, // máximo de requests
      message = 'Muitas tentativas. Tente novamente mais tarde.',
      keyGenerator = (req) => req.ip,
      skipSuccessfulRequests = false,
      skipFailedRequests = false
    } = options;

    return rateLimit({
      windowMs,
      max,
      message: {
        message,
        type: 'RATE_LIMIT_EXCEEDED'
      },
      keyGenerator,
      skipSuccessfulRequests,
      skipFailedRequests,
      standardHeaders: true,
      legacyHeaders: false,
    });
  }

  // Rate limits específicos para diferentes endpoints
  getRateLimiters() {
    return {
      // Login - mais restritivo
      login: this.createRateLimit({
        windowMs: 15 * 60 * 1000,
        max: 5,
        message: 'Muitas tentativas de login. Tente novamente em 15 minutos.',
        skipSuccessfulRequests: true
      }),

      // Registro - moderado
      register: this.createRateLimit({
        windowMs: 60 * 60 * 1000, // 1 hora
        max: 3,
        message: 'Muitas tentativas de registro. Tente novamente em 1 hora.'
      }),

      // Compra de rifas - moderado
      purchase: this.createRateLimit({
        windowMs: 5 * 60 * 1000, // 5 minutos
        max: 10,
        message: 'Muitas tentativas de compra. Aguarde 5 minutos.'
      }),

      // API geral - permissivo
      general: this.createRateLimit({
        windowMs: 15 * 60 * 1000,
        max: 1000,
        message: 'Muitas requisições. Tente novamente mais tarde.'
      }),

      // Upload de arquivos - restritivo
      upload: this.createRateLimit({
        windowMs: 60 * 60 * 1000, // 1 hora
        max: 50,
        message: 'Muitos uploads. Tente novamente em 1 hora.'
      })
    };
  }

  // Adiciona IP à lista de bloqueados
  blockIP(ip, reason = 'Comportamento suspeito', duration = 24 * 60 * 60 * 1000) {
    const blockInfo = {
      reason,
      blockedAt: Date.now(),
      expiresAt: Date.now() + duration
    };
    
    this.blockedIPs.add(ip);
    
    console.warn(`IP bloqueado: ${ip} - ${reason}`, blockInfo);
    
    // Remove do bloqueio após duração especificada
    setTimeout(() => {
      this.unblockIP(ip);
    }, duration);
  }

  // Remove IP da lista de bloqueados
  unblockIP(ip) {
    this.blockedIPs.delete(ip);
    console.info(`IP desbloqueado: ${ip}`);
  }

  // Verifica se IP está bloqueado
  isBlocked(ip) {
    return this.blockedIPs.has(ip);
  }

  // Marca IP como suspeito
  markSuspicious(ip, reason, score = 1) {
    const existing = this.suspiciousIPs.get(ip) || { score: 0, reasons: [], firstSeen: Date.now() };
    
    existing.score += score;
    existing.reasons.push({
      reason,
      timestamp: Date.now()
    });
    existing.lastSeen = Date.now();
    
    this.suspiciousIPs.set(ip, existing);
    
    // Bloqueia automaticamente se score for muito alto
    if (existing.score >= 10) {
      this.blockIP(ip, `Score de suspeita alto: ${existing.score}`, 2 * 60 * 60 * 1000); // 2 horas
    }
  }

  // Middleware principal do firewall
  middleware() {
    return (req, res, next) => {
      const ip = this.getClientIP(req);
      
      // Verifica se IP está bloqueado
      if (this.isBlocked(ip)) {
        return res.status(403).json({
          message: 'Acesso negado',
          code: 'IP_BLOCKED'
        });
      }

      // Análise de comportamento suspeito
      const suspicion = this.analyzeRequest(req);
      if (suspicion.suspicious) {
        this.markSuspicious(ip, suspicion.reason, suspicion.score);
        
        // Para comportamentos muito suspeitos, nega imediatamente
        if (suspicion.score >= 5) {
          return res.status(403).json({
            message: 'Comportamento suspeito detectado',
            code: 'SUSPICIOUS_BEHAVIOR'
          });
        }
      }

      // Adiciona informações de segurança ao request
      req.security = {
        clientIP: ip,
        suspicionLevel: this.getSuspicionLevel(ip),
        isNewIP: !this.suspiciousIPs.has(ip)
      };

      next();
    };
  }

  // Obtém IP real do cliente
  getClientIP(req) {
    return req.ip || 
           req.connection.remoteAddress || 
           req.socket.remoteAddress ||
           (req.connection.socket ? req.connection.socket.remoteAddress : null) ||
           '0.0.0.0';
  }

  // Analisa request para comportamentos suspeitos
  analyzeRequest(req) {
    const suspicions = [];
    let totalScore = 0;

    // 1. User-Agent suspeito
    const userAgent = req.get('User-Agent');
    if (!userAgent) {
      suspicions.push('Missing User-Agent');
      totalScore += 2;
    } else {
      const suspiciousPatterns = [
        /bot|crawler|spider|scraper/i,
        /curl|wget|python|java/i,
        /^.{0,10}$/  // muito curto
      ];
      
      if (suspiciousPatterns.some(pattern => pattern.test(userAgent))) {
        suspicions.push('Suspicious User-Agent');
        totalScore += 1;
      }
    }

    // 2. Muitos parâmetros na URL
    if (Object.keys(req.query).length > 20) {
      suspicions.push('Too many URL parameters');
      totalScore += 1;
    }

    // 3. Headers suspeitos
    const suspiciousHeaders = ['x-requested-with', 'x-forwarded-for'];
    suspiciousHeaders.forEach(header => {
      if (req.get(header)) {
        totalScore += 0.5;
      }
    });

    // 4. Payload muito grande
    const contentLength = parseInt(req.get('content-length') || '0');
    if (contentLength > 10 * 1024 * 1024) { // 10MB
      suspicions.push('Large payload');
      totalScore += 2;
    }

    // 5. Paths suspeitos
    const suspiciousPaths = [
      /\/admin/, /\/wp-/, /\/\.env/, /\/config/, 
      /\/api\/v[0-9]+/, /\/graphql/, /\/debug/
    ];
    
    if (suspiciousPaths.some(pattern => pattern.test(req.path))) {
      suspicions.push('Suspicious path');
      totalScore += 1;
    }

    // 6. Métodos HTTP incomuns
    if (['TRACE', 'CONNECT', 'OPTIONS'].includes(req.method)) {
      suspicions.push('Uncommon HTTP method');
      totalScore += 1;
    }

    // 7. Charset suspeito
    const contentType = req.get('content-type');
    if (contentType && /charset=(?!utf-8)/i.test(contentType)) {
      suspicions.push('Non-UTF8 charset');
      totalScore += 0.5;
    }

    return {
      suspicious: totalScore > 0,
      score: totalScore,
      reason: suspicions.join(', '),
      details: suspicions
    };
  }

  // Obtém nível de suspeita de um IP
  getSuspicionLevel(ip) {
    const data = this.suspiciousIPs.get(ip);
    if (!data) return 'NONE';
    
    if (data.score >= 8) return 'HIGH';
    if (data.score >= 5) return 'MEDIUM';
    if (data.score >= 2) return 'LOW';
    return 'MINIMAL';
  }

  // Middleware para endpoints específicos
  protectEndpoint(level = 'MEDIUM') {
    return (req, res, next) => {
      const ip = this.getClientIP(req);
      const suspicionLevel = this.getSuspicionLevel(ip);
      
      const levelValues = { 'LOW': 1, 'MEDIUM': 2, 'HIGH': 3 };
      const suspicionValues = { 'NONE': 0, 'MINIMAL': 1, 'LOW': 2, 'MEDIUM': 3, 'HIGH': 4 };
      
      if (suspicionValues[suspicionLevel] >= levelValues[level]) {
        return res.status(403).json({
          message: 'Acesso negado - nível de suspeita muito alto',
          code: 'SUSPICION_LEVEL_TOO_HIGH'
        });
      }
      
      next();
    };
  }

  // Limpa dados antigos
  cleanup() {
    const now = Date.now();
    const maxAge = 24 * 60 * 60 * 1000; // 24 horas
    
    // Limpa IPs suspeitos antigos
    for (const [ip, data] of this.suspiciousIPs.entries()) {
      if (now - data.lastSeen > maxAge) {
        this.suspiciousIPs.delete(ip);
      }
    }
  }

  // Middleware para detectar ataques DDoS simples
  ddosProtection(options = {}) {
    const {
      requestsPerSecond = 50,
      burstSize = 100,
      windowSize = 60000 // 1 minuto
    } = options;

    const requestCounts = new Map();

    return (req, res, next) => {
      const ip = this.getClientIP(req);
      const now = Date.now();
      
      if (!requestCounts.has(ip)) {
        requestCounts.set(ip, []);
      }
      
      const requests = requestCounts.get(ip);
      
      // Remove requests antigas
      while (requests.length > 0 && now - requests[0] > windowSize) {
        requests.shift();
      }
      
      requests.push(now);
      
      // Verifica limites
      const recentRequests = requests.filter(time => now - time < 1000).length;
      
      if (recentRequests > requestsPerSecond || requests.length > burstSize) {
        this.markSuspicious(ip, 'DDoS pattern detected', 5);
        this.blockIP(ip, 'DDoS attack', 30 * 60 * 1000); // 30 minutos
        
        return res.status(429).json({
          message: 'Muitas requisições detectadas',
          code: 'DDOS_DETECTED'
        });
      }
      
      requestCounts.set(ip, requests);
      next();
    };
  }

  // Relatório de segurança
  getSecurityReport() {
    return {
      blockedIPs: Array.from(this.blockedIPs),
      suspiciousIPs: Object.fromEntries(this.suspiciousIPs),
      totalBlocked: this.blockedIPs.size,
      totalSuspicious: this.suspiciousIPs.size,
      generatedAt: new Date().toISOString()
    };
  }

  // Destroy service
  destroy() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    this.blockedIPs.clear();
    this.suspiciousIPs.clear();
    this.rateLimiters.clear();
  }
}

// Singleton instance
const firewallService = new FirewallService();

module.exports = {
  firewallService
};