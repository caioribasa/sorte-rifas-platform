const mongoose = require('mongoose');

const premioSchema = new mongoose.Schema({
  posicao: {
    type: Number,
    required: [true, 'Posição é obrigatória'],
    min: [1, 'Posição deve ser maior que zero']
  },
  descricao: {
    type: String,
    required: [true, 'Descrição é obrigatória'],
    trim: true,
    minlength: [3, 'Descrição deve ter pelo menos 3 caracteres'],
    maxlength: [500, 'Descrição deve ter no máximo 500 caracteres']
  },
  valor: {
    type: Number,
    required: [true, 'Valor é obrigatório'],
    min: [0, 'Valor não pode ser negativo'],
    validate: {
      validator: function(v) {
        return Number(v.toFixed(2)) === v;
      },
      message: 'Valor deve ter no máximo 2 casas decimais'
    }
  },
  
  // Relacionamento
  rifa: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Rifa',
    required: [true, 'Rifa é obrigatória']
  }
}, {
  timestamps: true,
  collection: 'premios'
});

// Índices
premioSchema.index({ rifa: 1, posicao: 1 }, { unique: true });
premioSchema.index({ rifa: 1 });

module.exports = mongoose.model('Premio', premioSchema);