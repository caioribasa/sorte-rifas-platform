require('dotenv').config();
require('../src/lib/mongoose');
const { User } = require('../src/models');

async function createAdmin() {
  try {
    // Verificar se já existe um admin
    const adminExists = await User.findOne({ tipo: 'ADMIN' });
    
    if (adminExists) {
      console.log('❌ Admin já existe:', adminExists.email);
      return;
    }

    const adminData = {
      nome: 'Administrador do Sistema',
      email: 'admin@sortenojogo.com',
      senha: 'admin123456',
      tipo: 'ADMIN',
      telefone: '(11) 99999-9999'
    };

    const admin = await User.create(adminData);
    console.log('✅ Admin criado com sucesso!');
    console.log(`📧 Email: ${admin.email}`);
    console.log(`🔑 Senha: admin123456`);
    console.log(`👤 ID: ${admin._id}`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro ao criar admin:', error);
    process.exit(1);
  }
}

createAdmin();