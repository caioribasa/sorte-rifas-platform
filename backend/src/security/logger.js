const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class SecurityLogger {
  constructor() {
    this.logDir = path.join(process.cwd(), 'logs');
    this.logFiles = {
      security: 'security.log',
      auth: 'auth.log',
      errors: 'errors.log',
      access: 'access.log',
      suspicious: 'suspicious.log'
    };

    this.initializeLogDirectory();
    this.logQueue = [];
    this.isProcessing = false;
    
    // Process queue periodically
    setInterval(() => this.processQueue(), 1000);
    
    // Rotate logs daily
    setInterval(() => this.rotateLogs(), 24 * 60 * 60 * 1000);
  }

  // Inicializa diretório de logs
  initializeLogDirectory() {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }

    // Cria arquivos de log se não existirem
    Object.values(this.logFiles).forEach(filename => {
      const filepath = path.join(this.logDir, filename);
      if (!fs.existsSync(filepath)) {
        fs.writeFileSync(filepath, '');
      }
    });
  }

  // Cria entrada de log estruturada
  createLogEntry(level, category, message, details = {}, req = null) {
    const timestamp = new Date().toISOString();
    const id = crypto.randomUUID().substring(0, 8);

    const entry = {
      id,
      timestamp,
      level: level.toUpperCase(),
      category,
      message,
      details,
      request: req ? this.extractRequestInfo(req) : null,
      server: {
        pid: process.pid,
        memory: process.memoryUsage(),
        uptime: process.uptime()
      }
    };

    return entry;
  }

  // Extrai informações relevantes do request
  extractRequestInfo(req) {
    return {
      method: req.method,
      url: req.originalUrl || req.url,
      path: req.path,
      ip: req.ip || req.connection?.remoteAddress,
      userAgent: req.get('User-Agent'),
      referer: req.get('Referer'),
      origin: req.get('Origin'),
      contentType: req.get('Content-Type'),
      contentLength: req.get('Content-Length'),
      userId: req.user?.id,
      sessionId: req.session?.id,
      headers: this.sanitizeHeaders(req.headers)
    };
  }

  // Remove headers sensíveis dos logs
  sanitizeHeaders(headers) {
    const sanitized = { ...headers };
    const sensitiveHeaders = [
      'authorization', 'cookie', 'x-api-key', 
      'x-auth-token', 'x-access-token', 'x-csrf-token'
    ];

    sensitiveHeaders.forEach(header => {
      if (sanitized[header]) {
        sanitized[header] = '[REDACTED]';
      }
    });

    return sanitized;
  }

  // Adiciona log à fila
  addToQueue(entry, logType = 'security') {
    this.logQueue.push({ entry, logType });
    
    // Process immediately for high priority logs
    if (entry.level === 'ERROR' || entry.level === 'CRITICAL') {
      this.processQueue();
    }
  }

  // Processa fila de logs
  async processQueue() {
    if (this.isProcessing || this.logQueue.length === 0) return;
    
    this.isProcessing = true;
    
    try {
      while (this.logQueue.length > 0) {
        const { entry, logType } = this.logQueue.shift();
        await this.writeToFile(entry, logType);
      }
    } catch (error) {
      console.error('Error processing log queue:', error);
    } finally {
      this.isProcessing = false;
    }
  }

  // Escreve log no arquivo
  async writeToFile(entry, logType) {
    const filename = this.logFiles[logType] || this.logFiles.security;
    const filepath = path.join(this.logDir, filename);
    
    const logLine = JSON.stringify(entry) + '\n';
    
    return new Promise((resolve, reject) => {
      fs.appendFile(filepath, logLine, 'utf8', (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  // Métodos de logging específicos

  // Log de segurança geral
  security(message, details = {}, req = null) {
    const entry = this.createLogEntry('info', 'SECURITY', message, details, req);
    this.addToQueue(entry, 'security');
  }

  // Log de tentativas de autenticação
  auth(message, details = {}, req = null) {
    const entry = this.createLogEntry('info', 'AUTH', message, details, req);
    this.addToQueue(entry, 'auth');
  }

  // Log de atividades suspeitas
  suspicious(message, details = {}, req = null) {
    const entry = this.createLogEntry('warning', 'SUSPICIOUS', message, details, req);
    this.addToQueue(entry, 'suspicious');
    
    // Também loga no security para análise cruzada
    this.addToQueue(entry, 'security');
  }

  // Log de erros de segurança
  error(message, details = {}, req = null) {
    const entry = this.createLogEntry('error', 'ERROR', message, details, req);
    this.addToQueue(entry, 'errors');
    this.addToQueue(entry, 'security');
  }

  // Log crítico
  critical(message, details = {}, req = null) {
    const entry = this.createLogEntry('critical', 'CRITICAL', message, details, req);
    this.addToQueue(entry, 'errors');
    this.addToQueue(entry, 'security');
    
    // Para logs críticos, também envia para console imediatamente
    console.error('CRITICAL SECURITY EVENT:', message, details);
  }

  // Log de acesso
  access(message, details = {}, req = null) {
    const entry = this.createLogEntry('info', 'ACCESS', message, details, req);
    this.addToQueue(entry, 'access');
  }

  // Middleware para logging de requests
  requestLogger() {
    return (req, res, next) => {
      const startTime = Date.now();
      
      // Log do request
      this.access('Request received', {
        method: req.method,
        path: req.path,
        query: req.query,
        body: this.sanitizeRequestBody(req.body)
      }, req);

      // Override res.end para capturar response
      const originalEnd = res.end;
      res.end = function(chunk, encoding) {
        const responseTime = Date.now() - startTime;
        
        securityLogger.access('Request completed', {
          method: req.method,
          path: req.path,
          statusCode: res.statusCode,
          responseTime: `${responseTime}ms`,
          contentLength: res.get('content-length')
        }, req);

        originalEnd.call(res, chunk, encoding);
      };

      next();
    };
  }

  // Remove dados sensíveis do body
  sanitizeRequestBody(body) {
    if (!body || typeof body !== 'object') return body;
    
    const sanitized = { ...body };
    const sensitiveFields = [
      'password', 'senha', 'token', 'secret', 'key',
      'authorization', 'auth', 'credential', 'pin'
    ];

    const sanitizeObject = (obj) => {
      Object.keys(obj).forEach(key => {
        if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
          obj[key] = '[REDACTED]';
        } else if (typeof obj[key] === 'object' && obj[key] !== null) {
          sanitizeObject(obj[key]);
        }
      });
    };

    sanitizeObject(sanitized);
    return sanitized;
  }

  // Middleware para logging de autenticação
  authLogger() {
    return (req, res, next) => {
      const originalJson = res.json;
      
      res.json = function(data) {
        // Log baseado no status da resposta
        if (res.statusCode === 401) {
          securityLogger.auth('Authentication failed', {
            reason: data.message || 'Unauthorized',
            attemptedEmail: req.body?.email
          }, req);
        } else if (res.statusCode === 200 && req.path.includes('login')) {
          securityLogger.auth('Authentication successful', {
            userId: data.user?.id,
            userType: data.user?.tipo
          }, req);
        }

        originalJson.call(res, data);
      };

      next();
    };
  }

  // Análise de logs para detectar padrões
  async analyzeLogs(logType = 'security', hoursBack = 24) {
    const filepath = path.join(this.logDir, this.logFiles[logType]);
    
    return new Promise((resolve, reject) => {
      fs.readFile(filepath, 'utf8', (err, data) => {
        if (err) return reject(err);

        const lines = data.trim().split('\n').filter(line => line);
        const entries = lines.map(line => {
          try {
            return JSON.parse(line);
          } catch (e) {
            return null;
          }
        }).filter(Boolean);

        const cutoff = new Date(Date.now() - (hoursBack * 60 * 60 * 1000));
        const recentEntries = entries.filter(entry => 
          new Date(entry.timestamp) >= cutoff
        );

        const analysis = this.performLogAnalysis(recentEntries);
        resolve(analysis);
      });
    });
  }

  // Realiza análise dos logs
  performLogAnalysis(entries) {
    const analysis = {
      totalEntries: entries.length,
      levelDistribution: {},
      categoryDistribution: {},
      topIPs: {},
      topPaths: {},
      suspiciousPatterns: [],
      timeDistribution: {},
      recommendations: []
    };

    entries.forEach(entry => {
      // Distribuição por nível
      analysis.levelDistribution[entry.level] = 
        (analysis.levelDistribution[entry.level] || 0) + 1;

      // Distribuição por categoria
      analysis.categoryDistribution[entry.category] = 
        (analysis.categoryDistribution[entry.category] || 0) + 1;

      // Top IPs
      if (entry.request?.ip) {
        analysis.topIPs[entry.request.ip] = 
          (analysis.topIPs[entry.request.ip] || 0) + 1;
      }

      // Top paths
      if (entry.request?.path) {
        analysis.topPaths[entry.request.path] = 
          (analysis.topPaths[entry.request.path] || 0) + 1;
      }

      // Distribuição temporal
      const hour = new Date(entry.timestamp).getHours();
      analysis.timeDistribution[hour] = 
        (analysis.timeDistribution[hour] || 0) + 1;
    });

    // Detecta padrões suspeitos
    this.detectSuspiciousPatterns(entries, analysis);

    // Gera recomendações
    this.generateRecommendations(analysis);

    return analysis;
  }

  // Detecta padrões suspeitos
  detectSuspiciousPatterns(entries, analysis) {
    // IPs com muitas tentativas
    Object.entries(analysis.topIPs).forEach(([ip, count]) => {
      if (count > 100) {
        analysis.suspiciousPatterns.push({
          type: 'HIGH_FREQUENCY_IP',
          description: `IP ${ip} fez ${count} requests`,
          severity: count > 500 ? 'HIGH' : 'MEDIUM',
          ip
        });
      }
    });

    // Muitos erros de autenticação
    const authErrors = entries.filter(e => 
      e.category === 'AUTH' && e.level === 'ERROR'
    ).length;
    
    if (authErrors > 50) {
      analysis.suspiciousPatterns.push({
        type: 'AUTH_BRUTE_FORCE',
        description: `${authErrors} tentativas de autenticação falhadas`,
        severity: 'HIGH'
      });
    }

    // Atividade em horários incomuns
    const nightActivity = Object.entries(analysis.timeDistribution)
      .filter(([hour]) => parseInt(hour) >= 2 && parseInt(hour) <= 5)
      .reduce((sum, [, count]) => sum + count, 0);
    
    if (nightActivity > analysis.totalEntries * 0.2) {
      analysis.suspiciousPatterns.push({
        type: 'UNUSUAL_TIME_ACTIVITY',
        description: `${((nightActivity / analysis.totalEntries) * 100).toFixed(1)}% da atividade entre 2h-5h`,
        severity: 'MEDIUM'
      });
    }
  }

  // Gera recomendações
  generateRecommendations(analysis) {
    if (analysis.suspiciousPatterns.some(p => p.type === 'HIGH_FREQUENCY_IP')) {
      analysis.recommendations.push('Implementar rate limiting mais agressivo');
    }

    if (analysis.suspiciousPatterns.some(p => p.type === 'AUTH_BRUTE_FORCE')) {
      analysis.recommendations.push('Implementar bloqueio temporário após tentativas falhadas');
    }

    if (analysis.levelDistribution.ERROR > analysis.totalEntries * 0.1) {
      analysis.recommendations.push('Investigar causa dos erros frequentes');
    }
  }

  // Rotaciona logs diariamente
  rotateLogs() {
    const today = new Date().toISOString().split('T')[0];
    
    Object.entries(this.logFiles).forEach(([type, filename]) => {
      const currentPath = path.join(this.logDir, filename);
      const archivePath = path.join(this.logDir, `${filename}.${today}`);
      
      if (fs.existsSync(currentPath)) {
        // Move arquivo atual para arquivo do dia
        fs.rename(currentPath, archivePath, (err) => {
          if (err) {
            console.error(`Error rotating log ${filename}:`, err);
          } else {
            // Cria novo arquivo vazio
            fs.writeFileSync(currentPath, '');
            console.info(`Log rotated: ${filename}`);
          }
        });
      }
    });

    // Remove logs antigos (mantém 30 dias)
    this.cleanOldLogs(30);
  }

  // Remove logs antigos
  cleanOldLogs(daysToKeep) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    fs.readdir(this.logDir, (err, files) => {
      if (err) return console.error('Error reading log directory:', err);

      files.forEach(file => {
        if (!file.includes('.log.')) return; // Não é um arquivo de log rotacionado

        const filePath = path.join(this.logDir, file);
        fs.stat(filePath, (err, stats) => {
          if (err) return;

          if (stats.mtime < cutoffDate) {
            fs.unlink(filePath, (err) => {
              if (!err) {
                console.info(`Old log file removed: ${file}`);
              }
            });
          }
        });
      });
    });
  }

  // Relatório de segurança
  async generateSecurityReport(hours = 24) {
    try {
      const [securityAnalysis, authAnalysis, suspiciousAnalysis] = await Promise.all([
        this.analyzeLogs('security', hours),
        this.analyzeLogs('auth', hours),
        this.analyzeLogs('suspicious', hours)
      ]);

      return {
        period: `${hours} hours`,
        generatedAt: new Date().toISOString(),
        summary: {
          totalSecurityEvents: securityAnalysis.totalEntries,
          totalAuthEvents: authAnalysis.totalEntries,
          totalSuspiciousEvents: suspiciousAnalysis.totalEntries
        },
        security: securityAnalysis,
        authentication: authAnalysis,
        suspicious: suspiciousAnalysis,
        overallRecommendations: this.generateOverallRecommendations(
          securityAnalysis, authAnalysis, suspiciousAnalysis
        )
      };
    } catch (error) {
      console.error('Error generating security report:', error);
      throw error;
    }
  }

  generateOverallRecommendations(security, auth, suspicious) {
    const recommendations = new Set();

    // Combina recomendações de todas as análises
    [...security.recommendations, ...auth.recommendations, ...suspicious.recommendations]
      .forEach(rec => recommendations.add(rec));

    // Adiciona recomendações baseadas em análise cruzada
    if (suspicious.totalEntries > security.totalEntries * 0.3) {
      recommendations.add('Aumentar monitoramento de atividades suspeitas');
    }

    if (auth.totalEntries > 1000) {
      recommendations.add('Considerar implementar autenticação de dois fatores');
    }

    return Array.from(recommendations);
  }
}

// Singleton instance
const securityLogger = new SecurityLogger();

module.exports = {
  securityLogger
};