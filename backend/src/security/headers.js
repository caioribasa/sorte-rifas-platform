class SecurityHeaders {
  constructor() {
    this.config = {
      // Content Security Policy
      csp: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdnjs.cloudflare.com'],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          mediaSrc: ["'self'"],
          frameSrc: ["'none'"],
          frameAncestors: ["'none'"],
          formAction: ["'self'"],
          baseUri: ["'self'"],
          upgradeInsecureRequests: true
        }
      },

      // HTTP Strict Transport Security
      hsts: {
        maxAge: 31536000, // 1 ano
        includeSubDomains: true,
        preload: true
      },

      // X-Frame-Options
      frameOptions: 'DENY',

      // X-Content-Type-Options
      noSniff: true,

      // Referrer Policy
      referrerPolicy: 'strict-origin-when-cross-origin',

      // Permissions Policy (anteriormente Feature-Policy)
      permissionsPolicy: {
        camera: [],
        microphone: [],
        geolocation: [],
        payment: [],
        usb: [],
        magnetometer: [],
        accelerometer: [],
        gyroscope: []
      },

      // Cross-Origin Policies
      crossOrigin: {
        opener: 'same-origin',
        embedder: 'require-corp',
        resource: 'cross-origin'
      }
    };
  }

  // Gera header CSP
  generateCSPHeader() {
    const { directives } = this.config.csp;
    const policies = [];

    Object.entries(directives).forEach(([directive, sources]) => {
      if (directive === 'upgradeInsecureRequests') {
        if (sources) policies.push('upgrade-insecure-requests');
        return;
      }

      const directiveName = directive.replace(/([A-Z])/g, '-$1').toLowerCase();
      
      if (Array.isArray(sources) && sources.length > 0) {
        policies.push(`${directiveName} ${sources.join(' ')}`);
      }
    });

    return policies.join('; ');
  }

  // Gera header HSTS
  generateHSTSHeader() {
    const { maxAge, includeSubDomains, preload } = this.config.hsts;
    let header = `max-age=${maxAge}`;
    
    if (includeSubDomains) header += '; includeSubDomains';
    if (preload) header += '; preload';
    
    return header;
  }

  // Gera header Permissions Policy
  generatePermissionsPolicyHeader() {
    const policies = [];
    
    Object.entries(this.config.permissionsPolicy).forEach(([feature, allowlist]) => {
      if (allowlist.length === 0) {
        policies.push(`${feature}=()`);
      } else {
        const origins = allowlist.map(origin => `"${origin}"`).join(' ');
        policies.push(`${feature}=(${origins})`);
      }
    });

    return policies.join(', ');
  }

  // Middleware principal para definir headers de segurança
  middleware() {
    return (req, res, next) => {
      // Content Security Policy
      res.setHeader('Content-Security-Policy', this.generateCSPHeader());

      // HTTP Strict Transport Security (apenas em HTTPS)
      if (req.secure || req.get('X-Forwarded-Proto') === 'https') {
        res.setHeader('Strict-Transport-Security', this.generateHSTSHeader());
      }

      // X-Frame-Options
      res.setHeader('X-Frame-Options', this.config.frameOptions);

      // X-Content-Type-Options
      if (this.config.noSniff) {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      }

      // X-XSS-Protection (deprecated mas ainda usado por alguns navegadores)
      res.setHeader('X-XSS-Protection', '1; mode=block');

      // Referrer Policy
      res.setHeader('Referrer-Policy', this.config.referrerPolicy);

      // Permissions Policy
      res.setHeader('Permissions-Policy', this.generatePermissionsPolicyHeader());

      // Cross-Origin Policies
      res.setHeader('Cross-Origin-Opener-Policy', this.config.crossOrigin.opener);
      res.setHeader('Cross-Origin-Embedder-Policy', this.config.crossOrigin.embedder);
      res.setHeader('Cross-Origin-Resource-Policy', this.config.crossOrigin.resource);

      // X-DNS-Prefetch-Control
      res.setHeader('X-DNS-Prefetch-Control', 'off');

      // X-Download-Options (IE)
      res.setHeader('X-Download-Options', 'noopen');

      // X-Permitted-Cross-Domain-Policies
      res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');

      // Remove headers que revelam informações do servidor
      res.removeHeader('X-Powered-By');
      res.removeHeader('Server');

      next();
    };
  }

  // Middleware específico para API endpoints
  apiMiddleware() {
    return (req, res, next) => {
      // Headers específicos para APIs
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      
      // CORS seguro
      const allowedOrigins = process.env.ALLOWED_ORIGINS ? 
        process.env.ALLOWED_ORIGINS.split(',') : 
        ['http://localhost:3000', 'http://localhost:3002'];
      
      const origin = req.get('Origin');
      if (allowedOrigins.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
      }
      
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 
        'Origin, X-Requested-With, Content-Type, Accept, Authorization, X-CSRF-Token');
      
      // Preflight OPTIONS
      if (req.method === 'OPTIONS') {
        res.setHeader('Access-Control-Max-Age', '86400');
        return res.status(204).end();
      }

      next();
    };
  }

  // Middleware para upload de arquivos
  uploadMiddleware() {
    return (req, res, next) => {
      // Headers específicos para uploads
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Disposition', 'attachment');
      
      // CSP mais restritivo para uploads
      res.setHeader('Content-Security-Policy', 
        "default-src 'none'; frame-ancestors 'none'; object-src 'none';");

      next();
    };
  }

  // Análise de headers de segurança em requests
  analyzeRequestHeaders(req) {
    const analysis = {
      suspicious: false,
      issues: [],
      score: 0
    };

    // Verifica User-Agent
    const userAgent = req.get('User-Agent');
    if (!userAgent) {
      analysis.issues.push('Missing User-Agent header');
      analysis.score += 2;
      analysis.suspicious = true;
    } else {
      // Verifica por User-Agents conhecidamente maliciosos
      const maliciousPatterns = [
        /sqlmap/i, /nikto/i, /nessus/i, /openvas/i,
        /burpsuite/i, /zap/i, /metasploit/i
      ];
      
      if (maliciousPatterns.some(pattern => pattern.test(userAgent))) {
        analysis.issues.push('Malicious User-Agent detected');
        analysis.score += 5;
        analysis.suspicious = true;
      }
    }

    // Verifica Accept header
    const accept = req.get('Accept');
    if (!accept || accept === '*/*') {
      analysis.issues.push('Suspicious Accept header');
      analysis.score += 1;
    }

    // Verifica por headers de ferramentas de scanning
    const scanningHeaders = [
      'X-Forwarded-For', 'X-Real-IP', 'X-Originating-IP',
      'X-Remote-IP', 'X-Forwarded-Host'
    ];

    scanningHeaders.forEach(header => {
      if (req.get(header)) {
        analysis.issues.push(`Proxy header detected: ${header}`);
        analysis.score += 0.5;
      }
    });

    // Verifica Content-Length malicioso
    const contentLength = req.get('Content-Length');
    if (contentLength && parseInt(contentLength) > 50 * 1024 * 1024) { // 50MB
      analysis.issues.push('Unusually large Content-Length');
      analysis.score += 2;
      analysis.suspicious = true;
    }

    // Verifica por tentativas de bypass
    const bypassHeaders = [
      'X-HTTP-Method-Override',
      'X-HTTP-Method',
      'X-Method-Override'
    ];

    bypassHeaders.forEach(header => {
      if (req.get(header)) {
        analysis.issues.push(`HTTP method override attempt: ${header}`);
        analysis.score += 3;
        analysis.suspicious = true;
      }
    });

    // Score final
    if (analysis.score >= 5) analysis.suspicious = true;

    return analysis;
  }

  // Middleware para análise de headers suspeitos
  headerAnalysisMiddleware() {
    return (req, res, next) => {
      const analysis = this.analyzeRequestHeaders(req);
      
      req.headerAnalysis = analysis;
      
      // Log requests suspeitos
      if (analysis.suspicious) {
        console.warn('Suspicious request headers detected:', {
          ip: req.ip,
          path: req.path,
          method: req.method,
          issues: analysis.issues,
          score: analysis.score,
          userAgent: req.get('User-Agent')
        });
      }

      // Bloqueia requests com score muito alto
      if (analysis.score >= 8) {
        return res.status(403).json({
          message: 'Request bloqueado por headers suspeitos',
          code: 'SUSPICIOUS_HEADERS'
        });
      }

      next();
    };
  }

  // Configuração personalizada de CSP para diferentes rotas
  customCSP(customDirectives) {
    return (req, res, next) => {
      const mergedDirectives = { ...this.config.csp.directives, ...customDirectives };
      
      const policies = [];
      Object.entries(mergedDirectives).forEach(([directive, sources]) => {
        if (directive === 'upgradeInsecureRequests') {
          if (sources) policies.push('upgrade-insecure-requests');
          return;
        }

        const directiveName = directive.replace(/([A-Z])/g, '-$1').toLowerCase();
        
        if (Array.isArray(sources) && sources.length > 0) {
          policies.push(`${directiveName} ${sources.join(' ')}`);
        }
      });

      res.setHeader('Content-Security-Policy', policies.join('; '));
      next();
    };
  }

  // Relatório de headers de segurança
  generateSecurityReport(req) {
    return {
      requestHeaders: {
        userAgent: req.get('User-Agent'),
        accept: req.get('Accept'),
        origin: req.get('Origin'),
        referer: req.get('Referer'),
        contentType: req.get('Content-Type'),
        authorization: req.get('Authorization') ? '[PRESENT]' : '[ABSENT]'
      },
      securityAnalysis: this.analyzeRequestHeaders(req),
      appliedHeaders: {
        csp: this.generateCSPHeader(),
        hsts: req.secure ? this.generateHSTSHeader() : '[NOT_APPLIED]',
        frameOptions: this.config.frameOptions,
        permissions: this.generatePermissionsPolicyHeader()
      },
      timestamp: new Date().toISOString()
    };
  }

  // Atualiza configuração
  updateConfig(newConfig) {
    this.config = { ...this.config, ...newConfig };
  }
}

// Singleton instance
const securityHeaders = new SecurityHeaders();

module.exports = {
  securityHeaders
};