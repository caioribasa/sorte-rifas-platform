const express = require('express');
const { Rifa, NumeroVendido, NumeroSorteado } = require('../models');
const { verificarToken } = require('../middleware/auth');

const router = express.Router();

// Minhas rifas (números comprados)
router.get('/minhas-rifas', verificarToken, async (req, res) => {
  try {
    // Buscar números vendidos do usuário
    const numerosVendidos = await NumeroVendido.find({ participante: req.user._id })
      .populate('rifa')
      .sort({ dataCompra: -1 });

    // Buscar rifas distintas
    const rifaIds = [...new Set(numerosVendidos.map(n => n.rifa._id.toString()))];
    const rifas = await Rifa.find({ _id: { $in: rifaIds } })
      .populate('organizador', 'nome telefone')
      .sort({ createdAt: -1 });

    // Buscar números sorteados
    const numerosSorteados = await NumeroSorteado.find({ rifa: { $in: rifaIds } })
      .populate('participante', 'nome');

    const minhasRifas = rifas.map(rifa => {
      const meusNumeros = numerosVendidos.filter(n => n.rifa._id.toString() === rifa._id.toString());
      const sorteados = numerosSorteados.filter(s => s.rifa.toString() === rifa._id.toString());
      
      return {
        rifa: {
          id: rifa._id,
          titulo: rifa.titulo,
          descricao: rifa.descricao,
          preco: rifa.preco,
          status: rifa.status,
          dataSorteio: rifa.dataSorteio,
          organizador: rifa.organizador,
          imagem: rifa.imagem,
          numerosSorteados: sorteados
        },
        numeros: meusNumeros.map(n => n.numero),
        data_compra: meusNumeros[0]?.dataCompra,
        valor_total: meusNumeros.length * rifa.preco
      };
    });

    res.json(minhasRifas);
  } catch (error) {
    console.error('Erro ao buscar suas rifas:', error);
    res.status(500).json({ message: 'Erro ao buscar suas rifas', error: error.message });
  }
});

// Estatísticas do participante
router.get('/estatisticas', verificarToken, async (req, res) => {
  try {
    // Buscar números comprados pelo usuário
    const numerosComprados = await NumeroVendido.find({ participante: req.user._id })
      .populate('rifa');

    // Buscar números sorteados pelo usuário
    const numerosSorteados = await NumeroSorteado.find({ participante: req.user._id })
      .populate('rifa');

    // Agrupar por rifa
    const rifasMap = new Map();
    numerosComprados.forEach(numero => {
      const rifaId = numero.rifa._id.toString();
      if (!rifasMap.has(rifaId)) {
        rifasMap.set(rifaId, {
          rifa: numero.rifa,
          numerosComprados: [],
          numerosSorteados: []
        });
      }
      rifasMap.get(rifaId).numerosComprados.push(numero);
    });

    numerosSorteados.forEach(numero => {
      const rifaId = numero.rifa._id.toString();
      if (rifasMap.has(rifaId)) {
        rifasMap.get(rifaId).numerosSorteados.push(numero);
      }
    });

    const rifas = Array.from(rifasMap.values());

    let totalGasto = 0;
    let totalNumeros = 0;
    const rifasParticipadas = rifas.length;
    let rifasGanhas = 0;

    rifas.forEach(rifaData => {
      const meusNumeros = rifaData.numerosComprados;
      totalNumeros += meusNumeros.length;
      totalGasto += meusNumeros.length * rifaData.rifa.preco;

      // Verificar se ganhou esta rifa
      if (rifaData.numerosSorteados.length > 0) {
        rifasGanhas++;
      }
    });

    res.json({
      rifasParticipadas,
      rifasGanhas,
      totalNumeros,
      totalGasto,
      percentualVitorias: rifasParticipadas > 0 ? ((rifasGanhas / rifasParticipadas) * 100).toFixed(2) : 0
    });
  } catch (error) {
    console.error('Erro ao calcular estatísticas:', error);
    res.status(500).json({ message: 'Erro ao calcular estatísticas', error: error.message });
  }
});

module.exports = router;