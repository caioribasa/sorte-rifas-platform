const crypto = require('crypto');
const bcrypt = require('bcryptjs');

class SecurityUtils {
  constructor() {
    this.algorithms = {
      hash: 'sha256',
      encrypt: 'aes-256-gcm'
    };
  }

  // Gera hash seguro
  generateHash(data, salt = null) {
    const actualSalt = salt || crypto.randomBytes(16).toString('hex');
    const hash = crypto
      .createHash(this.algorithms.hash)
      .update(data + actualSalt)
      .digest('hex');
    
    return {
      hash,
      salt: actualSalt
    };
  }

  // Verifica hash
  verifyHash(data, hash, salt) {
    const generated = this.generateHash(data, salt);
    return generated.hash === hash;
  }

  // Hash de senha com bcrypt
  async hashPassword(password) {
    const saltRounds = 12;
    return await bcrypt.hash(password, saltRounds);
  }

  // Verifica senha com bcrypt
  async verifyPassword(password, hash) {
    return await bcrypt.compare(password, hash);
  }

  // Gera token seguro
  generateSecureToken(length = 32) {
    return crypto.randomBytes(length).toString('hex');
  }

  // Gera UUID
  generateUUID() {
    return crypto.randomUUID();
  }

  // Encriptação simétrica
  encrypt(text, password) {
    const algorithm = this.algorithms.encrypt;
    const key = crypto.scryptSync(password, 'salt', 32);
    const iv = crypto.randomBytes(16);
    
    const cipher = crypto.createCipher(algorithm, key, iv);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag();
    
    return {
      encrypted,
      iv: iv.toString('hex'),
      authTag: authTag.toString('hex')
    };
  }

  // Descriptografia simétrica
  decrypt(encryptedData, password) {
    const algorithm = this.algorithms.encrypt;
    const key = crypto.scryptSync(password, 'salt', 32);
    const iv = Buffer.from(encryptedData.iv, 'hex');
    const authTag = Buffer.from(encryptedData.authTag, 'hex');
    
    const decipher = crypto.createDecipher(algorithm, key, iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encryptedData.encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }

  // Sanitização de entrada
  sanitizeInput(input, options = {}) {
    if (typeof input !== 'string') {
      return input;
    }

    const {
      removeHTML = true,
      removeSQLChars = true,
      removeScriptTags = true,
      maxLength = 1000,
      allowedChars = null
    } = options;

    let sanitized = input.trim();

    // Limita comprimento
    if (maxLength && sanitized.length > maxLength) {
      sanitized = sanitized.substring(0, maxLength);
    }

    // Remove HTML tags
    if (removeHTML) {
      sanitized = sanitized.replace(/<[^>]*>/g, '');
    }

    // Remove script tags especificamente
    if (removeScriptTags) {
      sanitized = sanitized.replace(/<script[^>]*>.*?<\/script>/gi, '');
      sanitized = sanitized.replace(/javascript:/gi, '');
      sanitized = sanitized.replace(/on\w+\s*=/gi, '');
    }

    // Remove caracteres perigosos para SQL
    if (removeSQLChars) {
      sanitized = sanitized.replace(/['";\\]/g, '');
      sanitized = sanitized.replace(/(\b(ALTER|CREATE|DELETE|DROP|EXEC(UTE){0,1}|INSERT( +INTO){0,1}|MERGE|SELECT|UPDATE|UNION( +ALL){0,1})\b)/gi, '');
    }

    // Permite apenas caracteres específicos
    if (allowedChars) {
      const regex = new RegExp(`[^${allowedChars}]`, 'g');
      sanitized = sanitized.replace(regex, '');
    }

    return sanitized;
  }

  // Validação de email
  validateEmail(email) {
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
    return emailRegex.test(email);
  }

  // Validação de senha forte
  validatePassword(password) {
    const issues = [];

    if (password.length < 8) {
      issues.push('Senha deve ter pelo menos 8 caracteres');
    }

    if (!/[a-z]/.test(password)) {
      issues.push('Senha deve conter pelo menos uma letra minúscula');
    }

    if (!/[A-Z]/.test(password)) {
      issues.push('Senha deve conter pelo menos uma letra maiúscula');
    }

    if (!/\d/.test(password)) {
      issues.push('Senha deve conter pelo menos um número');
    }

    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      issues.push('Senha deve conter pelo menos um caractere especial');
    }

    // Verifica padrões comuns
    const commonPatterns = [
      /123456/,
      /password/i,
      /qwerty/i,
      /abc/i,
      /(\w)\1{2,}/ // caracteres repetidos
    ];

    commonPatterns.forEach((pattern, index) => {
      if (pattern.test(password)) {
        const messages = [
          'Não use sequências numéricas simples',
          'Não use a palavra "password"',
          'Não use sequências de teclado como "qwerty"',
          'Não use sequências alfabéticas',
          'Evite caracteres repetidos'
        ];
        issues.push(messages[index]);
      }
    });

    return {
      valid: issues.length === 0,
      issues,
      strength: this.calculatePasswordStrength(password)
    };
  }

  // Calcula força da senha
  calculatePasswordStrength(password) {
    let score = 0;

    // Comprimento
    if (password.length >= 8) score += 1;
    if (password.length >= 12) score += 1;
    if (password.length >= 16) score += 1;

    // Tipos de caracteres
    if (/[a-z]/.test(password)) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/\d/.test(password)) score += 1;
    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) score += 1;

    // Diversidade
    const uniqueChars = new Set(password).size;
    if (uniqueChars >= password.length * 0.6) score += 1;

    // Não segue padrões comuns
    const hasCommonPattern = /123|abc|qwerty|password/i.test(password);
    if (!hasCommonPattern) score += 1;

    const levels = ['Muito Fraca', 'Fraca', 'Regular', 'Boa', 'Forte', 'Muito Forte'];
    const level = Math.min(Math.floor(score * levels.length / 10), levels.length - 1);

    return {
      score,
      level: levels[level],
      percentage: Math.min((score / 10) * 100, 100)
    };
  }

  // Gerador de senhas seguras
  generateSecurePassword(length = 16, options = {}) {
    const {
      includeUppercase = true,
      includeLowercase = true,
      includeNumbers = true,
      includeSymbols = true,
      excludeSimilar = true,
      excludeAmbiguous = true
    } = options;

    let charset = '';
    
    if (includeLowercase) charset += 'abcdefghijklmnopqrstuvwxyz';
    if (includeUppercase) charset += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (includeNumbers) charset += '0123456789';
    if (includeSymbols) charset += '!@#$%^&*()_+-=[]{}|;:,.<>?';

    // Remove caracteres similares/ambíguos
    if (excludeSimilar) {
      charset = charset.replace(/[il1Lo0O]/g, '');
    }
    
    if (excludeAmbiguous) {
      charset = charset.replace(/[{}[\]()\/\\'"~,;<>.]/g, '');
    }

    let password = '';
    for (let i = 0; i < length; i++) {
      const randomIndex = crypto.randomInt(0, charset.length);
      password += charset[randomIndex];
    }

    return password;
  }

  // Rate limiting helper
  createRateLimiter(windowMs = 15 * 60 * 1000, max = 100) {
    const attempts = new Map();

    return (identifier) => {
      const now = Date.now();
      const windowStart = now - windowMs;

      // Limpa tentativas antigas
      if (attempts.has(identifier)) {
        const userAttempts = attempts.get(identifier);
        const validAttempts = userAttempts.filter(time => time > windowStart);
        attempts.set(identifier, validAttempts);
      } else {
        attempts.set(identifier, []);
      }

      const userAttempts = attempts.get(identifier);
      
      if (userAttempts.length >= max) {
        const oldestAttempt = userAttempts[0];
        const resetTime = oldestAttempt + windowMs;
        
        return {
          allowed: false,
          resetTime: new Date(resetTime),
          remainingAttempts: 0,
          retryAfter: Math.ceil((resetTime - now) / 1000)
        };
      }

      // Registra nova tentativa
      userAttempts.push(now);
      attempts.set(identifier, userAttempts);

      return {
        allowed: true,
        remainingAttempts: max - userAttempts.length,
        resetTime: new Date(now + windowMs),
        retryAfter: 0
      };
    };
  }

  // Gerador de TOTP (Time-based One-Time Password)
  generateTOTP(secret, window = 30) {
    const epoch = Math.floor(Date.now() / 1000);
    const counter = Math.floor(epoch / window);
    
    const buffer = Buffer.alloc(8);
    buffer.writeUInt32BE(0, 0);
    buffer.writeUInt32BE(counter, 4);

    const hmac = crypto.createHmac('sha1', Buffer.from(secret, 'base32'));
    hmac.update(buffer);
    const hash = hmac.digest();

    const offset = hash[hash.length - 1] & 0x0f;
    const code = ((hash[offset] & 0x7f) << 24) |
                 ((hash[offset + 1] & 0xff) << 16) |
                 ((hash[offset + 2] & 0xff) << 8) |
                 (hash[offset + 3] & 0xff);

    return String(code % 1000000).padStart(6, '0');
  }

  // Verificação de TOTP
  verifyTOTP(token, secret, window = 30, tolerance = 1) {
    for (let i = -tolerance; i <= tolerance; i++) {
      const testTime = Math.floor(Date.now() / 1000) + (i * window);
      const testCounter = Math.floor(testTime / window);
      
      const buffer = Buffer.alloc(8);
      buffer.writeUInt32BE(0, 0);
      buffer.writeUInt32BE(testCounter, 4);

      const hmac = crypto.createHmac('sha1', Buffer.from(secret, 'base32'));
      hmac.update(buffer);
      const hash = hmac.digest();

      const offset = hash[hash.length - 1] & 0x0f;
      const code = ((hash[offset] & 0x7f) << 24) |
                   ((hash[offset + 1] & 0xff) << 16) |
                   ((hash[offset + 2] & 0xff) << 8) |
                   (hash[offset + 3] & 0xff);

      const expectedToken = String(code % 1000000).padStart(6, '0');
      
      if (token === expectedToken) {
        return true;
      }
    }
    
    return false;
  }

  // Detecta tentativas de bypass de segurança
  detectBypass(req) {
    const suspiciousIndicators = [];

    // Headers de bypass
    const bypassHeaders = [
      'x-forwarded-for', 'x-real-ip', 'x-forwarded-host',
      'x-http-method-override', 'x-forwarded-proto'
    ];

    bypassHeaders.forEach(header => {
      if (req.get(header)) {
        suspiciousIndicators.push(`Bypass header: ${header}`);
      }
    });

    // Parâmetros suspeitos
    const suspiciousParams = [
      'callback', 'jsonp', '_method', '__proto__',
      'constructor', 'prototype'
    ];

    Object.keys(req.query).forEach(param => {
      if (suspiciousParams.includes(param.toLowerCase())) {
        suspiciousIndicators.push(`Suspicious parameter: ${param}`);
      }
    });

    // Encoding suspeito
    const url = req.originalUrl || req.url;
    if (/%00|%2e%2e|%252e|%c0%af/.test(url)) {
      suspiciousIndicators.push('Suspicious URL encoding');
    }

    // User-Agent de ferramentas automatizadas
    const userAgent = req.get('User-Agent') || '';
    const automatedTools = [
      /curl/i, /wget/i, /python/i, /java/i, /php/i,
      /scanner/i, /bot/i, /crawler/i, /spider/i
    ];

    if (automatedTools.some(tool => tool.test(userAgent))) {
      suspiciousIndicators.push('Automated tool User-Agent');
    }

    return {
      suspicious: suspiciousIndicators.length > 0,
      indicators: suspiciousIndicators,
      risk: this.calculateRiskScore(suspiciousIndicators.length)
    };
  }

  // Calcula score de risco
  calculateRiskScore(indicatorCount) {
    if (indicatorCount >= 5) return 'HIGH';
    if (indicatorCount >= 3) return 'MEDIUM';
    if (indicatorCount >= 1) return 'LOW';
    return 'NONE';
  }

  // Máscara de dados sensíveis para logs
  maskSensitiveData(data, sensitiveFields = []) {
    const defaultSensitive = [
      'password', 'senha', 'token', 'secret', 'key',
      'authorization', 'cpf', 'cnpj', 'credit_card',
      'ssn', 'social_security'
    ];

    const allSensitive = [...defaultSensitive, ...sensitiveFields];
    
    if (typeof data === 'string') {
      // Mascarar email parcialmente
      return data.replace(/(\w{1,3})\w*@(\w{1,3})\w*\./, '$1***@$2***.***');
    }

    if (Array.isArray(data)) {
      return data.map(item => this.maskSensitiveData(item, sensitiveFields));
    }

    if (typeof data === 'object' && data !== null) {
      const masked = {};
      
      Object.keys(data).forEach(key => {
        const isKeySensitive = allSensitive.some(sensitive => 
          key.toLowerCase().includes(sensitive.toLowerCase())
        );

        if (isKeySensitive) {
          masked[key] = '[MASKED]';
        } else if (typeof data[key] === 'object') {
          masked[key] = this.maskSensitiveData(data[key], sensitiveFields);
        } else {
          masked[key] = data[key];
        }
      });

      return masked;
    }

    return data;
  }
}

// Singleton instance
const securityUtils = new SecurityUtils();

module.exports = {
  securityUtils
};