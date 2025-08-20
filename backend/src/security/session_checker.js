const { securityLogger } = require('./logger');

class SessionChecker {
  constructor() {
    this.activeSessions = new Map();
    this.sessionConfig = {
      maxAge: 24 * 60 * 60 * 1000, // 24 horas
      idleTimeout: 2 * 60 * 60 * 1000, // 2 horas de inatividade
      maxConcurrentSessions: 5, // máximo de sessões por usuário
      sessionRotationInterval: 30 * 60 * 1000, // renovar a cada 30 minutos
      suspiciousActivityThreshold: 10,
      ipChangeAllowed: false, // permitir mudança de IP na mesma sessão
      userAgentChangeAllowed: false, // permitir mudança de User-Agent
      geoLocationChangeAllowed: false // permitir mudança de localização
    };

    // Limpeza periódica de sessões expiradas
    setInterval(() => this.cleanupExpiredSessions(), 5 * 60 * 1000); // 5 minutos
  }

  // Cria uma nova sessão
  createSession(userId, req, additionalData = {}) {
    const sessionId = this.generateSessionId();
    const now = Date.now();
    const sessionData = {
      sessionId,
      userId,
      createdAt: now,
      lastActivity: now,
      expiresAt: now + this.sessionConfig.maxAge,
      renewalCount: 0,
      ip: this.getClientIP(req),
      userAgent: req.get('User-Agent'),
      originalFingerprint: this.generateFingerprint(req),
      currentFingerprint: this.generateFingerprint(req),
      isActive: true,
      suspiciousActivityCount: 0,
      activities: [],
      geoLocation: null, // seria preenchido com serviço de geolocalização
      deviceInfo: this.extractDeviceInfo(req),
      ...additionalData
    };

    // Limita sessões concorrentes por usuário
    this.limitConcurrentSessions(userId, sessionId);

    this.activeSessions.set(sessionId, sessionData);

    securityLogger.auth('New session created', {
      sessionId,
      userId,
      ip: sessionData.ip,
      userAgent: sessionData.userAgent
    }, req);

    return sessionData;
  }

  // Gera ID único para sessão
  generateSessionId() {
    const crypto = require('crypto');
    return crypto.randomBytes(32).toString('hex');
  }

  // Obtém IP do cliente
  getClientIP(req) {
    return req.ip || 
           req.connection?.remoteAddress || 
           req.socket?.remoteAddress ||
           req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
           '0.0.0.0';
  }

  // Gera fingerprint do dispositivo/browser
  generateFingerprint(req) {
    const crypto = require('crypto');
    
    const components = [
      req.get('User-Agent') || '',
      req.get('Accept') || '',
      req.get('Accept-Language') || '',
      req.get('Accept-Encoding') || '',
      req.get('Accept-Charset') || '',
      this.getClientIP(req)
    ];

    return crypto
      .createHash('sha256')
      .update(components.join('|'))
      .digest('hex');
  }

  // Extrai informações do dispositivo
  extractDeviceInfo(req) {
    const userAgent = req.get('User-Agent') || '';
    
    const info = {
      browser: 'Unknown',
      os: 'Unknown',
      device: 'Unknown',
      mobile: false
    };

    // Detecção básica de browser
    if (/Chrome/i.test(userAgent)) info.browser = 'Chrome';
    else if (/Firefox/i.test(userAgent)) info.browser = 'Firefox';
    else if (/Safari/i.test(userAgent)) info.browser = 'Safari';
    else if (/Edge/i.test(userAgent)) info.browser = 'Edge';

    // Detecção de OS
    if (/Windows/i.test(userAgent)) info.os = 'Windows';
    else if (/Mac OS/i.test(userAgent)) info.os = 'macOS';
    else if (/Linux/i.test(userAgent)) info.os = 'Linux';
    else if (/Android/i.test(userAgent)) info.os = 'Android';
    else if (/iOS/i.test(userAgent)) info.os = 'iOS';

    // Detecção de dispositivo móvel
    info.mobile = /Mobile|Android|iPhone|iPad/i.test(userAgent);

    return info;
  }

  // Limita sessões concorrentes por usuário
  limitConcurrentSessions(userId, newSessionId) {
    const userSessions = Array.from(this.activeSessions.values())
      .filter(session => session.userId === userId && session.isActive)
      .sort((a, b) => b.lastActivity - a.lastActivity); // mais recente primeiro

    if (userSessions.length >= this.sessionConfig.maxConcurrentSessions) {
      // Remove sessões mais antigas
      const sessionsToRemove = userSessions.slice(this.sessionConfig.maxConcurrentSessions - 1);
      sessionsToRemove.forEach(session => {
        this.invalidateSession(session.sessionId, 'Concurrent session limit exceeded');
      });
    }
  }

  // Valida sessão existente
  validateSession(sessionId, req) {
    const session = this.activeSessions.get(sessionId);
    
    if (!session) {
      return { valid: false, reason: 'Session not found' };
    }

    const now = Date.now();

    // Verifica se a sessão expirou
    if (now > session.expiresAt) {
      this.invalidateSession(sessionId, 'Session expired');
      return { valid: false, reason: 'Session expired' };
    }

    // Verifica timeout de inatividade
    if (now - session.lastActivity > this.sessionConfig.idleTimeout) {
      this.invalidateSession(sessionId, 'Session idle timeout');
      return { valid: false, reason: 'Session idle timeout' };
    }

    // Verifica se a sessão está ativa
    if (!session.isActive) {
      return { valid: false, reason: 'Session inactive' };
    }

    // Validações de segurança
    const securityCheck = this.performSecurityChecks(session, req);
    if (!securityCheck.passed) {
      session.suspiciousActivityCount++;
      
      if (session.suspiciousActivityCount >= this.sessionConfig.suspiciousActivityThreshold) {
        this.invalidateSession(sessionId, 'Too many suspicious activities');
        return { valid: false, reason: 'Session terminated due to suspicious activity' };
      }

      // Log atividade suspeita
      securityLogger.suspicious('Suspicious session activity', {
        sessionId,
        userId: session.userId,
        issue: securityCheck.issue,
        suspiciousCount: session.suspiciousActivityCount
      }, req);
    }

    // Atualiza atividade da sessão
    this.updateSessionActivity(sessionId, req);

    return { 
      valid: true, 
      session,
      needsRenewal: this.needsRenewal(session)
    };
  }

  // Realiza verificações de segurança
  performSecurityChecks(session, req) {
    const issues = [];

    // Verifica mudança de IP
    const currentIP = this.getClientIP(req);
    if (!this.sessionConfig.ipChangeAllowed && session.ip !== currentIP) {
      issues.push(`IP changed from ${session.ip} to ${currentIP}`);
    }

    // Verifica mudança de User-Agent
    const currentUserAgent = req.get('User-Agent');
    if (!this.sessionConfig.userAgentChangeAllowed && 
        session.userAgent !== currentUserAgent) {
      issues.push('User-Agent changed');
    }

    // Verifica fingerprint
    const currentFingerprint = this.generateFingerprint(req);
    if (session.originalFingerprint !== currentFingerprint) {
      // Permite pequenas variações no fingerprint
      if (this.calculateFingerprintSimilarity(session.currentFingerprint, currentFingerprint) < 0.8) {
        issues.push('Device fingerprint changed significantly');
      }
    }

    return {
      passed: issues.length === 0,
      issue: issues.join(', ')
    };
  }

  // Calcula similaridade entre fingerprints
  calculateFingerprintSimilarity(fp1, fp2) {
    if (fp1 === fp2) return 1.0;
    
    // Implementação básica - em produção usar algoritmo mais sofisticado
    let matches = 0;
    const minLength = Math.min(fp1.length, fp2.length);
    
    for (let i = 0; i < minLength; i++) {
      if (fp1[i] === fp2[i]) matches++;
    }
    
    return matches / Math.max(fp1.length, fp2.length);
  }

  // Atualiza atividade da sessão
  updateSessionActivity(sessionId, req) {
    const session = this.activeSessions.get(sessionId);
    if (!session) return;

    const now = Date.now();
    session.lastActivity = now;
    session.currentFingerprint = this.generateFingerprint(req);
    
    // Registra atividade
    session.activities.push({
      timestamp: now,
      path: req.path,
      method: req.method,
      ip: this.getClientIP(req),
      userAgent: req.get('User-Agent')
    });

    // Limita histórico de atividades
    if (session.activities.length > 100) {
      session.activities = session.activities.slice(-50);
    }

    this.activeSessions.set(sessionId, session);
  }

  // Verifica se a sessão precisa ser renovada
  needsRenewal(session) {
    const now = Date.now();
    const timeSinceLastRenewal = now - (session.lastRenewal || session.createdAt);
    
    return timeSinceLastRenewal >= this.sessionConfig.sessionRotationInterval;
  }

  // Renova sessão
  renewSession(sessionId, req) {
    const session = this.activeSessions.get(sessionId);
    if (!session) return null;

    const now = Date.now();
    const newSessionId = this.generateSessionId();

    // Cria nova sessão baseada na anterior
    const newSession = {
      ...session,
      sessionId: newSessionId,
      lastRenewal: now,
      lastActivity: now,
      expiresAt: now + this.sessionConfig.maxAge,
      renewalCount: session.renewalCount + 1,
      originalFingerprint: session.originalFingerprint, // Mantém fingerprint original
      currentFingerprint: this.generateFingerprint(req)
    };

    // Remove sessão antiga e adiciona nova
    this.activeSessions.delete(sessionId);
    this.activeSessions.set(newSessionId, newSession);

    securityLogger.auth('Session renewed', {
      oldSessionId: sessionId,
      newSessionId,
      userId: session.userId,
      renewalCount: newSession.renewalCount
    }, req);

    return newSession;
  }

  // Invalida sessão
  invalidateSession(sessionId, reason = 'Manual invalidation') {
    const session = this.activeSessions.get(sessionId);
    
    if (session) {
      session.isActive = false;
      session.terminatedAt = Date.now();
      session.terminationReason = reason;
      
      securityLogger.auth('Session invalidated', {
        sessionId,
        userId: session.userId,
        reason
      });

      // Remove da memória após um tempo para logs
      setTimeout(() => {
        this.activeSessions.delete(sessionId);
      }, 60 * 1000); // 1 minuto
    }
  }

  // Invalida todas as sessões de um usuário
  invalidateUserSessions(userId, reason = 'User logout', excludeSessionId = null) {
    const userSessions = Array.from(this.activeSessions.entries())
      .filter(([id, session]) => 
        session.userId === userId && 
        session.isActive && 
        id !== excludeSessionId
      );

    userSessions.forEach(([sessionId]) => {
      this.invalidateSession(sessionId, reason);
    });

    securityLogger.auth('All user sessions invalidated', {
      userId,
      sessionsInvalidated: userSessions.length,
      reason
    });
  }

  // Remove sessões expiradas
  cleanupExpiredSessions() {
    const now = Date.now();
    let removedCount = 0;

    for (const [sessionId, session] of this.activeSessions.entries()) {
      const expired = now > session.expiresAt;
      const idle = now - session.lastActivity > this.sessionConfig.idleTimeout;
      
      if (expired || idle || !session.isActive) {
        this.activeSessions.delete(sessionId);
        removedCount++;
      }
    }

    if (removedCount > 0) {
      console.info(`Cleaned up ${removedCount} expired sessions`);
    }
  }

  // Middleware para validação de sessão
  middleware(options = {}) {
    const { 
      required = true,
      autoRenew = true 
    } = options;

    return (req, res, next) => {
      const sessionId = req.headers['x-session-id'] || 
                       req.cookies?.sessionId || 
                       req.body?.sessionId;

      if (!sessionId) {
        if (required) {
          return res.status(401).json({
            message: 'Session ID required',
            code: 'SESSION_REQUIRED'
          });
        }
        return next();
      }

      const validation = this.validateSession(sessionId, req);

      if (!validation.valid) {
        return res.status(401).json({
          message: validation.reason,
          code: 'INVALID_SESSION'
        });
      }

      // Adiciona dados da sessão ao request
      req.session = validation.session;
      req.sessionId = sessionId;

      // Renova sessão se necessário
      if (autoRenew && validation.needsRenewal) {
        const newSession = this.renewSession(sessionId, req);
        if (newSession) {
          res.setHeader('X-New-Session-ID', newSession.sessionId);
          req.session = newSession;
          req.sessionId = newSession.sessionId;
        }
      }

      next();
    };
  }

  // Obtém informações da sessão
  getSessionInfo(sessionId) {
    return this.activeSessions.get(sessionId) || null;
  }

  // Lista sessões ativas de um usuário
  getUserSessions(userId) {
    return Array.from(this.activeSessions.values())
      .filter(session => session.userId === userId && session.isActive);
  }

  // Estatísticas de sessões
  getStats() {
    const sessions = Array.from(this.activeSessions.values());
    const activeSessions = sessions.filter(s => s.isActive);
    
    return {
      totalSessions: sessions.length,
      activeSessions: activeSessions.length,
      inactiveSessions: sessions.length - activeSessions.length,
      uniqueUsers: new Set(sessions.map(s => s.userId)).size,
      averageSessionAge: activeSessions.length > 0 
        ? activeSessions.reduce((sum, s) => sum + (Date.now() - s.createdAt), 0) / activeSessions.length 
        : 0,
      suspiciousSessions: activeSessions.filter(s => s.suspiciousActivityCount > 0).length
    };
  }

  // Relatório detalhado de sessões
  generateSessionReport() {
    const stats = this.getStats();
    const sessions = Array.from(this.activeSessions.values());

    return {
      ...stats,
      generatedAt: new Date().toISOString(),
      sessionDetails: sessions.map(session => ({
        sessionId: session.sessionId,
        userId: session.userId,
        createdAt: new Date(session.createdAt).toISOString(),
        lastActivity: new Date(session.lastActivity).toISOString(),
        isActive: session.isActive,
        ip: session.ip,
        deviceInfo: session.deviceInfo,
        suspiciousActivityCount: session.suspiciousActivityCount,
        renewalCount: session.renewalCount
      }))
    };
  }

  // Atualiza configuração
  updateConfig(newConfig) {
    this.sessionConfig = { ...this.sessionConfig, ...newConfig };
  }

  // Destroy service
  destroy() {
    this.activeSessions.clear();
  }
}

// Singleton instance
const sessionChecker = new SessionChecker();

module.exports = {
  sessionChecker
};