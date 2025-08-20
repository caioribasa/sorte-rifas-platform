const crypto = require('crypto');

class CaptchaService {
  constructor() {
    this.captchas = new Map(); // Em produção, usar Redis
    this.cleanupInterval = setInterval(() => this.cleanup(), 5 * 60 * 1000); // 5 minutos
  }

  // Gera um captcha simples matemático
  generateMathCaptcha() {
    const operations = ['+', '-', '*'];
    const operation = operations[Math.floor(Math.random() * operations.length)];
    
    let num1, num2, answer;
    
    switch(operation) {
      case '+':
        num1 = Math.floor(Math.random() * 50) + 1;
        num2 = Math.floor(Math.random() * 50) + 1;
        answer = num1 + num2;
        break;
      case '-':
        num1 = Math.floor(Math.random() * 50) + 25;
        num2 = Math.floor(Math.random() * 25) + 1;
        answer = num1 - num2;
        break;
      case '*':
        num1 = Math.floor(Math.random() * 10) + 1;
        num2 = Math.floor(Math.random() * 10) + 1;
        answer = num1 * num2;
        break;
    }

    const captchaId = crypto.randomUUID();
    const question = `${num1} ${operation} ${num2} = ?`;
    
    // Armazena o captcha com timestamp
    this.captchas.set(captchaId, {
      answer: answer.toString(),
      createdAt: Date.now(),
      attempts: 0
    });

    return {
      captchaId,
      question
    };
  }

  // Verifica se a resposta do captcha está correta
  verifyCaptcha(captchaId, userAnswer, maxAttempts = 3) {
    const captcha = this.captchas.get(captchaId);
    
    if (!captcha) {
      return {
        success: false,
        error: 'Captcha expirado ou inválido'
      };
    }

    // Verifica se expirou (10 minutos)
    if (Date.now() - captcha.createdAt > 10 * 60 * 1000) {
      this.captchas.delete(captchaId);
      return {
        success: false,
        error: 'Captcha expirado'
      };
    }

    // Incrementa tentativas
    captcha.attempts++;

    // Verifica limite de tentativas
    if (captcha.attempts > maxAttempts) {
      this.captchas.delete(captchaId);
      return {
        success: false,
        error: 'Muitas tentativas. Solicite um novo captcha'
      };
    }

    // Verifica a resposta
    if (captcha.answer === userAnswer.toString().trim()) {
      this.captchas.delete(captchaId);
      return {
        success: true
      };
    }

    // Salva o captcha atualizado com mais uma tentativa
    this.captchas.set(captchaId, captcha);

    return {
      success: false,
      error: 'Resposta incorreta',
      attemptsRemaining: maxAttempts - captcha.attempts
    };
  }

  // Remove captchas expirados
  cleanup() {
    const now = Date.now();
    for (const [id, captcha] of this.captchas.entries()) {
      if (now - captcha.createdAt > 10 * 60 * 1000) {
        this.captchas.delete(id);
      }
    }
  }

  // Middleware para verificar captcha
  middleware(required = false) {
    return (req, res, next) => {
      // Se não é obrigatório e não foi fornecido, passa adiante
      if (!required && !req.body.captchaId && !req.body.captchaAnswer) {
        return next();
      }

      const { captchaId, captchaAnswer } = req.body;

      if (!captchaId || !captchaAnswer) {
        return res.status(400).json({
          message: 'Captcha obrigatório',
          captcha: this.generateMathCaptcha()
        });
      }

      const result = this.verifyCaptcha(captchaId, captchaAnswer);

      if (!result.success) {
        return res.status(400).json({
          message: result.error,
          captcha: this.generateMathCaptcha()
        });
      }

      next();
    };
  }

  // Middleware condicional baseado em suspeita
  conditionalMiddleware(suspiciousConditions) {
    return (req, res, next) => {
      let requireCaptcha = false;

      // Verifica condições suspeitas
      for (const condition of suspiciousConditions) {
        if (condition(req)) {
          requireCaptcha = true;
          break;
        }
      }

      if (requireCaptcha) {
        return this.middleware(true)(req, res, next);
      }

      next();
    };
  }

  // Destroy service
  destroy() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    this.captchas.clear();
  }
}

// Condições suspeitas comuns
const suspiciousConditions = {
  // Muitas tentativas de login falhadas
  tooManyFailedLogins: (req) => {
    const userAgent = req.get('User-Agent');
    const ip = req.ip;
    // Implementar lógica de contagem de tentativas falhadas
    return false; // Placeholder
  },

  // Requisições muito rápidas
  tooManyRequests: (req) => {
    // Implementar rate limiting
    return false; // Placeholder
  },

  // User-Agent suspeito
  suspiciousUserAgent: (req) => {
    const userAgent = req.get('User-Agent');
    const suspiciousPatterns = [
      /bot/i,
      /crawler/i,
      /spider/i,
      /scraper/i,
      /curl/i,
      /wget/i
    ];
    
    return suspiciousPatterns.some(pattern => pattern.test(userAgent));
  },

  // Sem referrer em formulários críticos
  noReferrer: (req) => {
    const criticalPaths = ['/api/auth/login', '/api/auth/register', '/api/rifas'];
    const referrer = req.get('Referrer') || req.get('Referer');
    
    return criticalPaths.includes(req.path) && !referrer;
  }
};

// Singleton instance
const captchaService = new CaptchaService();

module.exports = {
  captchaService,
  suspiciousConditions
};