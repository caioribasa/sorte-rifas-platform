const mongoose = require('mongoose');

const numeroSorteadoSchema = new mongoose.Schema({
  posicao: {
    type: Number,
    required: [true, 'Posição é obrigatória'],
    min: [1, 'Posição deve ser maior que zero']
  },
  numero: {
    type: Number,
    required: [true, 'Número é obrigatório'],
    min: [1, 'Número deve ser maior que zero']
  },
  dataSorteio: {
    type: Date,
    default: Date.now
  },
  
  // Relacionamentos
  rifa: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Rifa',
    required: [true, 'Rifa é obrigatória']
  },
  participante: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Participante é obrigatório']
  }
}, {
  timestamps: true,
  collection: 'numeros_sorteados'
});

// Índices
numeroSorteadoSchema.index({ rifa: 1, posicao: 1 }, { unique: true });
numeroSorteadoSchema.index({ rifa: 1 });
numeroSorteadoSchema.index({ participante: 1 });
numeroSorteadoSchema.index({ dataSorteio: -1 });

// Validação para garantir que o número sorteado foi realmente vendido
numeroSorteadoSchema.pre('save', async function(next) {
  try {
    const NumeroVendido = mongoose.model('NumeroVendido');
    const numeroVendido = await NumeroVendido.findOne({
      rifa: this.rifa,
      numero: this.numero
    }).populate('participante');
    
    if (!numeroVendido) {
      return next(new Error(`Número ${this.numero} não foi vendido nesta rifa`));
    }
    
    // Atualiza o participante baseado no número vendido
    this.participante = numeroVendido.participante._id;
    
    next();
  } catch (error) {
    next(error);
  }
});

module.exports = mongoose.model('NumeroSorteado', numeroSorteadoSchema);