const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();
require('./src/lib/mongoose');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir arquivos estáticos para uploads
app.use('/uploads', express.static('uploads'));

// Conexão com MongoDB já é estabelecida no require('./src/lib/mongoose')

// Rotas
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/rifas', require('./src/routes/rifas'));
app.use('/api/participantes', require('./src/routes/participantes'));

// Rota de teste
app.get('/api/health', (req, res) => {
  res.json({ message: 'API do Sistema de Rifas funcionando!', timestamp: new Date() });
});

// Middleware de erro
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Algo deu errado!', error: err.message });
});

// Rota 404
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Rota não encontrada' });
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando na porta ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
});