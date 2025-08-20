const mongoose = require('mongoose');

const numeroVendidoSchema = new mongoose.Schema({
  numero: {
    type: Number,
    required: [true, 'Número é obrigatório'],
    min: [1, 'Número deve ser maior que zero']
  },
  dataCompra: {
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
  collection: 'numeros_vendidos'
});

// Índices
numeroVendidoSchema.index({ rifa: 1, numero: 1 }, { unique: true });
numeroVendidoSchema.index({ participante: 1 });
numeroVendidoSchema.index({ dataCompra: -1 });
numeroVendidoSchema.index({ rifa: 1, participante: 1 });

// Validação personalizada para garantir que o número está dentro do range da rifa
numeroVendidoSchema.pre('save', async function(next) {
  try {
    const Rifa = mongoose.model('Rifa');
    const rifa = await Rifa.findById(this.rifa);
    
    if (!rifa) {
      return next(new Error('Rifa não encontrada'));
    }
    
    if (this.numero > rifa.totalNumeros) {
      return next(new Error(`Número ${this.numero} é maior que o total de números da rifa (${rifa.totalNumeros})`));
    }
    
    next();
  } catch (error) {
    next(error);
  }
});

module.exports = mongoose.model('NumeroVendido', numeroVendidoSchema);