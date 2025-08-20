// Arquivo principal do módulo de segurança
// Integra todos os componentes de segurança em uma interface unificada

const { captchaService, suspiciousConditions } = require('./captcha');
const { csrfService } = require('./csrf');
const { firewallService } = require('./firewall');
const { securityHeaders } = require('./headers');
const { securityLogger } = require('./logger');
const { sessionChecker } = require('./session_checker');
const { securityUtils } = require('./utils');

class SecurityManager {
  constructor() {
    this.captcha = captchaService;
    this.csrf = csrfService;
    this.firewall = firewallService;
    this.headers = securityHeaders;
    this.logger = securityLogger;
    this.session = sessionChecker;
    this.utils = securityUtils;
    
    this.isInitialized = false;
  }

  // Inicializa o sistema de segurança
  initialize(app, options = {}) {
    if (this.isInitialized) {
      console.warn('Security system already initialized');
      return;
    }

    const config = {
      enableCaptcha: true,
      enableCSRF: true,
      enableFirewall: true,
      enableHeaders: true,
      enableLogging: true,
      enableSessions: true,
      ...options
    };

    console.info('🔒 Initializing Security System...');

    // Headers de segurança (primeiro middleware)
    if (config.enableHeaders) {
      app.use(this.headers.middleware());
      app.use('/api', this.headers.apiMiddleware());
      console.info('✓ Security headers enabled');
    }

    // Sistema de logging
    if (config.enableLogging) {
      app.use(this.logger.requestLogger());
      app.use('/api/auth', this.logger.authLogger());
      console.info('✓ Security logging enabled');
    }

    // Firewall (rate limiting, IP blocking)
    if (config.enableFirewall) {
      app.use(this.firewall.middleware());
      
      // Rate limiters específicos
      const rateLimiters = this.firewall.getRateLimiters();
      app.use('/api/auth/login', rateLimiters.login);
      app.use('/api/auth/register', rateLimiters.register);
      app.use('/api/rifas/*/comprar', rateLimiters.purchase);
      app.use('/api/upload', rateLimiters.upload);
      app.use('/api', rateLimiters.general);
      
      console.info('✓ Firewall and rate limiting enabled');
    }

    // Detecção CSRF
    if (config.enableCSRF) {
      app.use(this.csrf.detectionMiddleware());
      
      // Endpoint para obter token CSRF
      app.get('/api/csrf-token', this.csrf.getTokenEndpoint());
      
      // CSRF protection em endpoints críticos
      app.use('/api/auth/register', this.csrf.middleware());
      app.use('/api/rifas', this.csrf.middleware({
        methods: ['POST', 'PUT', 'DELETE']
      }));
      
      console.info('✓ CSRF protection enabled');
    }

    // Sistema de sessões
    if (config.enableSessions) {
      // Middleware aplicado apenas em rotas que precisam de autenticação
      // Será usado individualmente nas rotas
      console.info('✓ Session management enabled');
    }

    // Endpoints de segurança para monitoramento
    this.setupSecurityEndpoints(app);

    // Middleware de análise final
    app.use(this.securityAnalysisMiddleware());

    this.isInitialized = true;
    console.info('🔒 Security System initialized successfully');
  }

  // Configura endpoints de monitoramento de segurança
  setupSecurityEndpoints(app) {
    // Status de segurança geral
    app.get('/api/security/status', this.requireAdminAuth(), async (req, res) => {
      try {
        const status = await this.getSecurityStatus();
        res.json(status);
      } catch (error) {
        res.status(500).json({ message: 'Error getting security status' });
      }
    });

    // Relatório de segurança
    app.get('/api/security/report', this.requireAdminAuth(), async (req, res) => {
      try {
        const hours = parseInt(req.query.hours) || 24;
        const report = await this.logger.generateSecurityReport(hours);
        res.json(report);
      } catch (error) {
        res.status(500).json({ message: 'Error generating security report' });
      }
    });

    // Análise de logs
    app.get('/api/security/logs/:type', this.requireAdminAuth(), async (req, res) => {
      try {
        const { type } = req.params;
        const hours = parseInt(req.query.hours) || 24;
        const analysis = await this.logger.analyzeLogs(type, hours);
        res.json(analysis);
      } catch (error) {
        res.status(500).json({ message: 'Error analyzing logs' });
      }
    });

    // Relatório de firewall
    app.get('/api/security/firewall', this.requireAdminAuth(), (req, res) => {
      const report = this.firewall.getSecurityReport();
      res.json(report);
    });

    // Estatísticas de sessões
    app.get('/api/security/sessions', this.requireAdminAuth(), (req, res) => {
      const stats = this.session.getStats();
      res.json(stats);
    });

    // Relatório detalhado de sessões
    app.get('/api/security/sessions/report', this.requireAdminAuth(), (req, res) => {
      const report = this.session.generateSessionReport();
      res.json(report);
    });

    // Endpoint para gerar captcha
    app.get('/api/security/captcha', (req, res) => {
      const captcha = this.captcha.generateMathCaptcha();
      res.json(captcha);
    });

    // Bloquear/desbloquear IP manualmente
    app.post('/api/security/block-ip', this.requireAdminAuth(), (req, res) => {
      const { ip, reason, duration } = req.body;
      this.firewall.blockIP(ip, reason, duration);
      this.logger.security('IP blocked manually', { ip, reason, admin: req.user.id });
      res.json({ message: 'IP blocked successfully' });
    });

    app.post('/api/security/unblock-ip', this.requireAdminAuth(), (req, res) => {
      const { ip } = req.body;
      this.firewall.unblockIP(ip);
      this.logger.security('IP unblocked manually', { ip, admin: req.user.id });
      res.json({ message: 'IP unblocked successfully' });
    });
  }

  // Middleware de análise de segurança final
  securityAnalysisMiddleware() {
    return (req, res, next) => {
      // Análise final da requisição
      const bypassDetection = this.utils.detectBypass(req);
      const headerAnalysis = req.headerAnalysis;
      const csrfDetection = req.csrfDetection;

      // Combina todas as análises
      const overallRisk = this.calculateOverallRisk({
        bypass: bypassDetection,
        headers: headerAnalysis,
        csrf: csrfDetection
      });

      req.securityAnalysis = {
        bypass: bypassDetection,
        headers: headerAnalysis,
        csrf: csrfDetection,
        overallRisk
      };

      // Log requests de alto risco
      if (overallRisk === 'HIGH') {
        this.logger.suspicious('High-risk request detected', {
          overallRisk,
          analyses: req.securityAnalysis
        }, req);
      }

      next();
    };
  }

  // Calcula risco geral
  calculateOverallRisk(analyses) {
    let totalScore = 0;
    let analysisCount = 0;

    const riskScores = {
      'NONE': 0, 'LOW': 1, 'MEDIUM': 2, 'HIGH': 3
    };

    Object.values(analyses).forEach(analysis => {
      if (analysis && analysis.riskLevel) {
        totalScore += riskScores[analysis.riskLevel] || 0;
        analysisCount++;
      }
    });

    if (analysisCount === 0) return 'NONE';

    const averageScore = totalScore / analysisCount;
    
    if (averageScore >= 2.5) return 'HIGH';
    if (averageScore >= 1.5) return 'MEDIUM';
    if (averageScore >= 0.5) return 'LOW';
    return 'NONE';
  }

  // Middleware para autenticação de admin
  requireAdminAuth() {
    return (req, res, next) => {
      // Implementar verificação de admin
      // Por enquanto, verificação simples baseada em JWT
      const token = req.get('Authorization')?.replace('Bearer ', '');
      
      if (!token) {
        return res.status(401).json({ message: 'Token required' });
      }

      try {
        // Implementar verificação JWT
        // req.user = jwt.verify(token, process.env.JWT_SECRET);
        
        // if (req.user.tipo !== 'admin') {
        //   return res.status(403).json({ message: 'Admin access required' });
        // }
        
        next();
      } catch (error) {
        return res.status(401).json({ message: 'Invalid token' });
      }
    };
  }

  // Status geral do sistema de segurança
  async getSecurityStatus() {
    const [securityLogs, authLogs, suspiciousLogs] = await Promise.all([
      this.logger.analyzeLogs('security', 24).catch(() => ({ totalEntries: 0, suspiciousPatterns: [] })),
      this.logger.analyzeLogs('auth', 24).catch(() => ({ totalEntries: 0 })),
      this.logger.analyzeLogs('suspicious', 24).catch(() => ({ totalEntries: 0 }))
    ]);

    const sessionStats = this.session.getStats();
    const firewallReport = this.firewall.getSecurityReport();

    return {
      timestamp: new Date().toISOString(),
      status: 'OPERATIONAL',
      components: {
        firewall: {
          status: 'ACTIVE',
          blockedIPs: firewallReport.totalBlocked,
          suspiciousIPs: firewallReport.totalSuspicious
        },
        sessions: {
          status: 'ACTIVE',
          activeSessions: sessionStats.activeSessions,
          suspiciousSessions: sessionStats.suspiciousSessions
        },
        logging: {
          status: 'ACTIVE',
          securityEvents: securityLogs.totalEntries,
          authEvents: authLogs.totalEntries,
          suspiciousEvents: suspiciousLogs.totalEntries
        },
        csrf: {
          status: 'ACTIVE'
        },
        captcha: {
          status: 'ACTIVE'
        },
        headers: {
          status: 'ACTIVE'
        }
      },
      threats: {
        high: securityLogs.suspiciousPatterns?.filter(p => p.severity === 'HIGH')?.length || 0,
        medium: securityLogs.suspiciousPatterns?.filter(p => p.severity === 'MEDIUM')?.length || 0,
        low: securityLogs.suspiciousPatterns?.filter(p => p.severity === 'LOW')?.length || 0
      }
    };
  }

  // Configurações avançadas
  configure(component, config) {
    switch (component) {
      case 'firewall':
        this.firewall.updateConfig(config);
        break;
      case 'headers':
        this.headers.updateConfig(config);
        break;
      case 'session':
        this.session.updateConfig(config);
        break;
      default:
        throw new Error(`Unknown component: ${component}`);
    }
    
    this.logger.security('Security configuration updated', { component, config });
  }

  // Middleware helpers para uso específico
  middlewares() {
    return {
      // Proteção básica para todas as rotas
      basic: [
        this.headers.middleware(),
        this.firewall.middleware(),
        this.logger.requestLogger()
      ],

      // Proteção para APIs
      api: [
        this.headers.apiMiddleware(),
        this.firewall.middleware(),
        this.csrf.detectionMiddleware(),
        this.logger.requestLogger()
      ],

      // Proteção para autenticação
      auth: [
        this.headers.apiMiddleware(),
        this.firewall.protectEndpoint('HIGH'),
        this.captcha.conditionalMiddleware([
          suspiciousConditions.tooManyFailedLogins,
          suspiciousConditions.suspiciousUserAgent,
          suspiciousConditions.noReferrer
        ]),
        this.csrf.middleware(),
        this.logger.authLogger()
      ],

      // Proteção para sessões
      session: this.session.middleware(),

      // Proteção para uploads
      upload: [
        this.headers.uploadMiddleware(),
        this.firewall.protectEndpoint('MEDIUM'),
        this.csrf.middleware()
      ]
    };
  }

  // Shutdown graceful
  shutdown() {
    console.info('🔒 Shutting down security system...');
    
    this.captcha.destroy();
    this.csrf.destroy();
    this.firewall.destroy();
    this.session.destroy();
    
    console.info('🔒 Security system shutdown complete');
  }
}

// Singleton instance
const securityManager = new SecurityManager();

// Exporta tanto o manager quanto os componentes individuais
module.exports = {
  securityManager,
  captchaService,
  csrfService,
  firewallService,
  securityHeaders,
  securityLogger,
  sessionChecker,
  securityUtils,
  suspiciousConditions
};