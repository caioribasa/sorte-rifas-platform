const express = require('express');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { verificarToken } = require('../middleware/auth');

const router = express.Router();

// Registrar usuário
router.post('/register', async (req, res) => {
  try {
    const { nome, email, senha, telefone, tipo } = req.body;

    // Verificar se usuário já existe
    const existeUser = await User.findOne({ email });

    if (existeUser) {
      return res.status(400).json({ message: 'Email já cadastrado' });
    }

    // Criar usuário (senha será hasheada automaticamente pelo middleware)
    const user = await User.create({
      nome,
      email,
      senha,
      telefone,
      tipo: tipo ? tipo.toUpperCase() : 'PARTICIPANTE'
    });

    // Gerar token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      message: 'Usuário criado com sucesso',
      token,
      user: {
        id: user._id,
        nome: user.nome,
        email: user.email,
        tipo: user.tipo.toLowerCase()
      }
    });
  } catch (error) {
    console.error('Erro ao criar usuário:', error);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ message: messages.join(', ') });
    }
    
    res.status(500).json({ message: 'Erro ao criar usuário', error: error.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password, senha } = req.body;
    const senhaParaVerificar = password || senha;

    // Verificar se usuário existe
    const user = await User.findOne({ email }).select('+senha');

    if (!user) {
      return res.status(401).json({ message: 'Credenciais inválidas' });
    }

    // Verificar senha usando método do modelo
    const senhaCorreta = await user.comparePassword(senhaParaVerificar);
    if (!senhaCorreta) {
      return res.status(401).json({ message: 'Credenciais inválidas' });
    }

    // Verificar se usuário está ativo
    if (!user.ativo) {
      return res.status(401).json({ message: 'Usuário desativado' });
    }

    // Gerar token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.json({
      message: 'Login realizado com sucesso',
      token,
      user: {
        id: user._id,
        nome: user.nome,
        email: user.email,
        tipo: user.tipo.toLowerCase()
      }
    });
  } catch (error) {
    console.error('Erro ao fazer login:', error);
    res.status(500).json({ message: 'Erro ao fazer login', error: error.message });
  }
});

// Verificar token
router.get('/me', verificarToken, (req, res) => {
  res.json({
    user: {
      id: req.user._id,
      nome: req.user.nome,
      email: req.user.email,
      tipo: req.user.tipo.toLowerCase(),
      telefone: req.user.telefone
    }
  });
});

module.exports = router;