const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  nome: {
    type: String,
    required: [true, 'Nome é obrigatório'],
    trim: true,
    minlength: [2, 'Nome deve ter pelo menos 2 caracteres'],
    maxlength: [100, 'Nome deve ter no máximo 100 caracteres']
  },
  email: {
    type: String,
    required: [true, 'Email é obrigatório'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Email inválido']
  },
  senha: {
    type: String,
    required: [true, 'Senha é obrigatória'],
    minlength: [6, 'Senha deve ter pelo menos 6 caracteres']
  },
  tipo: {
    type: String,
    enum: {
      values: ['ADMIN', 'ORGANIZADOR', 'PARTICIPANTE'],
      message: 'Tipo de usuário inválido'
    },
    default: 'PARTICIPANTE'
  },
  telefone: {
    type: String,
    trim: true,
    match: [/^[\d\s\-\(\)]+$/, 'Telefone deve conter apenas números e caracteres especiais válidos']
  },
  ativo: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  collection: 'users'
});

// Índices
userSchema.index({ email: 1 });
userSchema.index({ tipo: 1 });
userSchema.index({ ativo: 1 });
userSchema.index({ createdAt: -1 });

// Middleware para hash da senha antes de salvar
userSchema.pre('save', async function(next) {
  if (!this.isModified('senha')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.senha = await bcrypt.hash(this.senha, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Método para comparar senhas
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.senha);
};

// Método para remover dados sensíveis
userSchema.methods.toJSON = function() {
  const user = this.toObject();
  delete user.senha;
  return user;
};

// Virtual para rifas organizadas
userSchema.virtual('rifasOrganizadas', {
  ref: 'Rifa',
  localField: '_id',
  foreignField: 'organizador'
});

// Virtual para números comprados
userSchema.virtual('numerosComprados', {
  ref: 'NumeroVendido',
  localField: '_id',
  foreignField: 'participante'
});

module.exports = mongoose.model('User', userSchema);