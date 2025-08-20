const jwt = require('jsonwebtoken');
const { User } = require('../models');

const verificarToken = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: 'Token não fornecido' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('nome email tipo telefone ativo');
    
    if (!user || !user.ativo) {
      return res.status(401).json({ message: 'Token inválido' });
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Token inválido' });
  }
};

const verificarAdmin = (req, res, next) => {
  if (req.user.tipo !== 'ADMIN') {
    return res.status(403).json({ message: 'Acesso negado. Apenas administradores.' });
  }
  next();
};

const verificarOrganizador = (req, res, next) => {
  if (req.user.tipo !== 'ADMIN' && req.user.tipo !== 'ORGANIZADOR') {
    return res.status(403).json({ message: 'Acesso negado. Apenas organizadores.' });
  }
  next();
};

module.exports = {
  verificarToken,
  verificarAdmin,
  verificarOrganizador
};