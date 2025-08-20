const mongoose = require('mongoose');

class Database {
  constructor() {
    this.connect();
  }

  connect() {
    mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    })
    .then(() => {
      console.log('✅ Conectado ao MongoDB');
    })
    .catch((error) => {
      console.error('❌ Erro ao conectar ao MongoDB:', error);
      process.exit(1);
    });

    // Log queries em desenvolvimento
    if (process.env.NODE_ENV === 'development') {
      mongoose.set('debug', true);
    }
  }
}

module.exports = new Database();