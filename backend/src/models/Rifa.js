const mongoose = require('mongoose');

const rifaSchema = new mongoose.Schema({
  titulo: {
    type: String,
    required: [true, 'Título é obrigatório'],
    trim: true,
    minlength: [5, 'Título deve ter pelo menos 5 caracteres'],
    maxlength: [200, 'Título deve ter no máximo 200 caracteres']
  },
  descricao: {
    type: String,
    required: [true, 'Descrição é obrigatória'],
    trim: true,
    minlength: [10, 'Descrição deve ter pelo menos 10 caracteres'],
    maxlength: [2000, 'Descrição deve ter no máximo 2000 caracteres']
  },
  preco: {
    type: Number,
    required: [true, 'Preço é obrigatório'],
    min: [0.01, 'Preço deve ser maior que zero'],
    validate: {
      validator: function(v) {
        return Number(v.toFixed(2)) === v;
      },
      message: 'Preço deve ter no máximo 2 casas decimais'
    }
  },
  totalNumeros: {
    type: Number,
    required: [true, 'Total de números é obrigatório'],
    min: [1, 'Deve ter pelo menos 1 número'],
    max: [10000, 'Máximo de 10.000 números por rifa']
  },
  imagem: {
    type: String,
    trim: true
  },
  dataSorteio: {
    type: Date,
    required: [true, 'Data do sorteio é obrigatória'],
    validate: {
      validator: function(v) {
        return v > new Date();
      },
      message: 'Data do sorteio deve ser futura'
    }
  },
  dataLimiteCompra: {
    type: Date,
    required: [true, 'Data limite para compra é obrigatória'],
    validate: {
      validator: function(v) {
        return v > new Date() && v <= this.dataSorteio;
      },
      message: 'Data limite deve ser futura e anterior ao sorteio'
    }
  },
  status: {
    type: String,
    enum: {
      values: ['ATIVA', 'ENCERRADA', 'SORTEADA', 'CANCELADA'],
      message: 'Status inválido'
    },
    default: 'ATIVA'
  },
  
  // Configurações
  permitirEscolherNumero: {
    type: Boolean,
    default: true
  },
  limiteNumerosPorPessoa: {
    type: Number,
    default: 0,
    min: [0, 'Limite não pode ser negativo'],
    validate: {
      validator: function(v) {
        return v === 0 || v <= this.totalNumeros;
      },
      message: 'Limite não pode ser maior que o total de números'
    }
  },

  // Relacionamentos
  organizador: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Organizador é obrigatório']
  }
}, {
  timestamps: true,
  collection: 'rifas'
});

// Índices
rifaSchema.index({ organizador: 1 });
rifaSchema.index({ status: 1 });
rifaSchema.index({ dataSorteio: 1 });
rifaSchema.index({ dataLimiteCompra: 1 });
rifaSchema.index({ createdAt: -1 });
rifaSchema.index({ titulo: 'text', descricao: 'text' });

// Virtual para números vendidos
rifaSchema.virtual('numerosVendidos', {
  ref: 'NumeroVendido',
  localField: '_id',
  foreignField: 'rifa'
});

// Virtual para prêmios
rifaSchema.virtual('premios', {
  ref: 'Premio',
  localField: '_id',
  foreignField: 'rifa'
});

// Virtual para números sorteados
rifaSchema.virtual('numerosSorteados', {
  ref: 'NumeroSorteado',
  localField: '_id',
  foreignField: 'rifa'
});

// Virtual para calcular números disponíveis
rifaSchema.virtual('numerosDisponiveisCount').get(function() {
  return this.totalNumeros - (this.numerosVendidosCount || 0);
});

// Virtual para contar números vendidos
rifaSchema.virtual('numerosVendidosCount').get(function() {
  return this.numerosVendidos ? this.numerosVendidos.length : 0;
});

// Método para verificar se rifa está ativa
rifaSchema.methods.isAtiva = function() {
  const now = new Date();
  return this.status === 'ATIVA' && 
         now <= this.dataLimiteCompra &&
         this.numerosDisponiveisCount > 0;
};

// Método para verificar se número está disponível
rifaSchema.methods.isNumeroDisponivel = function(numero) {
  return numero >= 1 && 
         numero <= this.totalNumeros && 
         !this.numerosVendidos.some(n => n.numero === numero);
};

module.exports = mongoose.model('Rifa', rifaSchema);