const express = require('express');
const multer = require('multer');
const path = require('path');
const { Rifa, NumeroVendido, User, Premio, NumeroSorteado } = require('../models');
const { verificarToken, verificarOrganizador } = require('../middleware/auth');

const router = express.Router();

// Configuração do multer para upload de imagens
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'rifa-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Apenas imagens são permitidas'));
    }
  }
});

// Listar rifas (públicas)
router.get('/', async (req, res) => {
  try {
    const { status, page = 1, limit = 50 } = req.query;
    
    const where = status ? { status: status.toUpperCase() } : {};
    
    const rifas = await Rifa.find(where)
      .populate('organizador', 'nome')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .lean();

    // Adiciona contagem de números vendidos para cada rifa
    for (let rifa of rifas) {
      const numerosVendidosCount = await NumeroVendido.countDocuments({ rifa: rifa._id });
      rifa._count = { numerosVendidos: numerosVendidosCount };
    }

    res.json(rifas);
  } catch (error) {
    console.error('Erro ao buscar rifas:', error);
    res.status(500).json({ message: 'Erro ao buscar rifas', error: error.message });
  }
});

// Rifas do organizador logado (DEVE vir antes de /:id)
router.get('/minhas', verificarToken, verificarOrganizador, async (req, res) => {
  try {
    const rifas = await Rifa.find({ organizador: req.user._id })
      .populate('organizador', 'nome')
      .populate({
        path: 'numerosVendidos',
        populate: {
          path: 'participante',
          select: 'nome'
        }
      })
      .populate({
        path: 'numerosSorteados', 
        populate: {
          path: 'participante',
          select: 'nome'
        }
      })
      .sort({ createdAt: -1 });

    res.json(rifas);
  } catch (error) {
    console.error('Erro ao buscar rifas do organizador:', error);
    res.status(500).json({ message: 'Erro ao buscar rifas do organizador', error: error.message });
  }
});

// Buscar rifa por ID (pública)
router.get('/:id', async (req, res) => {
  try {
    const rifa = await Rifa.findById(req.params.id)
      .populate('organizador', 'nome telefone')
      .populate({
        path: 'numerosVendidos',
        populate: {
          path: 'participante',
          select: 'nome'
        }
      })
      .populate('premios')
      .populate({
        path: 'numerosSorteados',
        populate: {
          path: 'participante', 
          select: 'nome'
        }
      });

    if (!rifa) {
      return res.status(404).json({ message: 'Rifa não encontrada' });
    }

    res.json(rifa);
  } catch (error) {
    console.error('Erro ao buscar rifa:', error);
    res.status(500).json({ message: 'Erro ao buscar rifa', error: error.message });
  }
});

// Criar rifa (apenas organizadores)
router.post('/', verificarToken, verificarOrganizador, async (req, res) => {
  try {
    const {
      titulo,
      descricao,
      preco,
      totalNumeros,
      premios,
      dataSorteio,
      dataLimiteCompra,
      permitirEscolherNumero,
      limiteNumerosPorPessoa
    } = req.body;

    const rifaData = {
      titulo,
      descricao,
      preco: parseFloat(preco),
      totalNumeros: parseInt(totalNumeros),
      dataSorteio: new Date(dataSorteio),
      dataLimiteCompra: new Date(dataLimiteCompra),
      organizador: req.user._id,
      imagem: null,
      permitirEscolherNumero: permitirEscolherNumero === 'true',
      limiteNumerosPorPessoa: limiteNumerosPorPessoa ? parseInt(limiteNumerosPorPessoa) : 0
    };

    const rifa = await Rifa.create(rifaData);
    
    // Criar prêmios se foram fornecidos
    if (premios) {
      const premiosData = JSON.parse(premios).map(premio => ({
        ...premio,
        rifa: rifa._id
      }));
      await Premio.create(premiosData);
    }

    // Popular os dados para retorno
    await rifa.populate('organizador', 'nome');
    await rifa.populate('premios');

    res.status(201).json({ message: 'Rifa criada com sucesso', rifa });
  } catch (error) {
    console.error('Erro ao criar rifa:', error);
    res.status(500).json({ message: 'Erro ao criar rifa', error: error.message });
  }
});

// Comprar número
router.post('/:id/comprar', verificarToken, async (req, res) => {
  try {
    const { numeros } = req.body; // Array de números
    const rifaId = req.params.id;

    const rifa = await Rifa.findById(rifaId);
    const numerosVendidos = await NumeroVendido.find({ rifa: rifaId });

    if (!rifa) {
      return res.status(404).json({ message: 'Rifa não encontrada' });
    }

    if (rifa.status !== 'ATIVA') {
      return res.status(400).json({ message: 'Rifa não está ativa' });
    }

    if (new Date() > rifa.dataLimiteCompra) {
      return res.status(400).json({ message: 'Prazo para compra expirado' });
    }

    // Verificar se todos os números estão disponíveis
    const numerosJaVendidos = numerosVendidos.map(n => n.numero);
    for (const numero of numeros) {
      if (numerosJaVendidos.includes(numero)) {
        return res.status(400).json({ message: `Número ${numero} já foi vendido` });
      }
      if (numero < 1 || numero > rifa.totalNumeros) {
        return res.status(400).json({ message: `Número ${numero} é inválido` });
      }
    }

    // Criar registros de números vendidos
    const numerosVendidosData = numeros.map(numero => ({
      numero,
      rifa: rifaId,
      participante: req.user._id
    }));

    await NumeroVendido.create(numerosVendidosData);

    res.json({
      message: 'Números comprados com sucesso',
      numeros,
      total: numeros.length * rifa.preco
    });
  } catch (error) {
    console.error('Erro ao comprar números:', error);
    res.status(500).json({ message: 'Erro ao comprar números', error: error.message });
  }
});

// Sortear rifa (apenas organizador da rifa)
router.post('/:id/sortear', verificarToken, verificarOrganizador, async (req, res) => {
  try {
    const rifaId = req.params.id;

    const rifa = await Rifa.findById(rifaId).populate('organizador');
    const numerosVendidos = await NumeroVendido.find({ rifa: rifaId })
      .populate('participante', 'nome telefone');

    if (!rifa) {
      return res.status(404).json({ message: 'Rifa não encontrada' });
    }

    if (rifa.organizador._id.toString() !== req.user._id.toString() && req.user.tipo !== 'ADMIN') {
      return res.status(403).json({ message: 'Apenas o organizador pode sortear esta rifa' });
    }

    if (rifa.status !== 'ATIVA') {
      return res.status(400).json({ message: 'Rifa não pode ser sorteada' });
    }

    if (numerosVendidos.length === 0) {
      return res.status(400).json({ message: 'Nenhum número foi vendido' });
    }

    // Realizar sorteio
    const numeroAleatorio = Math.floor(Math.random() * numerosVendidos.length);
    const numeroSorteado = numerosVendidos[numeroAleatorio];

    // Salvar resultado do sorteio
    const numeroSorteadoDoc = await NumeroSorteado.create({
      posicao: 1,
      numero: numeroSorteado.numero,
      rifa: rifaId,
      participante: numeroSorteado.participante._id
    });

    // Atualizar status da rifa
    rifa.status = 'SORTEADA';
    await rifa.save();

    res.json({
      message: 'Rifa sorteada com sucesso',
      resultado: {
        numero: numeroSorteado.numero,
        vencedor: numeroSorteado.participante
      }
    });
  } catch (error) {
    console.error('Erro ao sortear rifa:', error);
    res.status(500).json({ message: 'Erro ao sortear rifa', error: error.message });
  }
});

// Upload de imagem da rifa
router.post('/:id/imagem', verificarToken, verificarOrganizador, upload.single('imagem'), async (req, res) => {
  try {
    const rifaId = req.params.id;

    const rifa = await Rifa.findById(rifaId).populate('organizador');

    if (!rifa) {
      return res.status(404).json({ message: 'Rifa não encontrada' });
    }

    if (rifa.organizador._id.toString() !== req.user._id.toString() && req.user.tipo !== 'ADMIN') {
      return res.status(403).json({ message: 'Apenas o organizador pode alterar esta rifa' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Nenhuma imagem foi enviada' });
    }

    rifa.imagem = `/uploads/${req.file.filename}`;
    await rifa.save();

    res.json({
      message: 'Imagem atualizada com sucesso',
      imagem: rifa.imagem
    });
  } catch (error) {
    console.error('Erro ao fazer upload da imagem:', error);
    res.status(500).json({ message: 'Erro ao fazer upload da imagem', error: error.message });
  }
});

// Números disponíveis
router.get('/:id/numeros-disponiveis', async (req, res) => {
  try {
    const rifa = await Rifa.findById(req.params.id);
    const numerosVendidos = await NumeroVendido.find({ rifa: req.params.id }).select('numero');

    if (!rifa) {
      return res.status(404).json({ message: 'Rifa não encontrada' });
    }

    const numerosJaVendidos = numerosVendidos.map(n => n.numero);
    const numerosDisponiveis = [];

    for (let i = 1; i <= rifa.totalNumeros; i++) {
      if (!numerosJaVendidos.includes(i)) {
        numerosDisponiveis.push(i);
      }
    }

    res.json({ 
      numerosDisponiveis, 
      totalDisponiveis: numerosDisponiveis.length,
      totalVendidos: numerosJaVendidos.length
    });
  } catch (error) {
    console.error('Erro ao buscar números disponíveis:', error);
    res.status(500).json({ message: 'Erro ao buscar números disponíveis', error: error.message });
  }
});


module.exports = router;