require('dotenv').config();
require('../src/lib/mongoose');
const { User, Rifa, NumeroVendido, Premio } = require('../src/models');

async function seedDatabase() {
  try {
    console.log('🌱 Iniciando seed do banco de dados...');

    // Limpar dados existentes
    await NumeroVendido.deleteMany({});
    await Premio.deleteMany({});
    await Rifa.deleteMany({});
    await User.deleteMany({});

    console.log('🧹 Dados existentes removidos');

    // Criar usuários
    const admin = await User.create({
      nome: 'Admin Sistema',
      email: 'admin@sortenojogo.com',
      senha: 'admin123',
      tipo: 'ADMIN'
    });

    const organizador = await User.create({
      nome: 'João Organizador',
      email: 'organizador@teste.com',
      senha: '123456',
      tipo: 'ORGANIZADOR',
      telefone: '(11) 99999-9999'
    });

    const participantes = await User.create([
      {
        nome: 'Maria Silva',
        email: 'maria@teste.com',
        senha: '123456',
        tipo: 'PARTICIPANTE',
        telefone: '(11) 88888-8888'
      },
      {
        nome: 'José Santos',
        email: 'jose@teste.com',
        senha: '123456',
        tipo: 'PARTICIPANTE',
        telefone: '(11) 77777-7777'
      }
    ]);

    console.log('👥 Usuários criados');

    // Criar rifa de exemplo
    const rifa = await Rifa.create({
      titulo: 'iPhone 15 Pro Max',
      descricao: 'Rifa de um iPhone 15 Pro Max 256GB na cor azul titânio',
      preco: 15.0,
      totalNumeros: 100,
      dataSorteio: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 dias
      dataLimiteCompra: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000), // 6 dias
      organizador: organizador._id,
      status: 'ATIVA'
    });

    // Criar prêmios
    await Premio.create([
      {
        posicao: 1,
        descricao: '1º Lugar - iPhone 15 Pro Max',
        valor: 8000.0,
        rifa: rifa._id
      }
    ]);

    // Simular algumas compras
    const numerosComprados = [];
    for (let i = 1; i <= 20; i++) {
      const participante = participantes[Math.floor(Math.random() * participantes.length)];
      numerosComprados.push({
        numero: i,
        rifa: rifa._id,
        participante: participante._id
      });
    }

    await NumeroVendido.create(numerosComprados);

    console.log('🎲 Rifa de exemplo criada com números vendidos');
    console.log('✅ Seed concluído com sucesso!');
    console.log('\n📝 Credenciais:');
    console.log('Admin: admin@sortenojogo.com / admin123');
    console.log('Organizador: organizador@teste.com / 123456');
    console.log('Participantes: maria@teste.com / 123456');
    console.log('              jose@teste.com / 123456');

    process.exit(0);
  } catch (error) {
    console.error('❌ Erro no seed:', error);
    process.exit(1);
  }
}

seedDatabase();