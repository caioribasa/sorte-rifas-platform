'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import Link from 'next/link';
import Image from 'next/image';

interface Rifa {
  id: string;
  titulo: string;
  descricao: string;
  preco: number;
  totalNumeros: number;
  _count: {
    numerosVendidos: number;
  };
  dataSorteio: string;
  dataLimiteCompra: string;
  imagem?: string;
  status: 'ATIVA' | 'ENCERRADA' | 'SORTEADA' | 'CANCELADA';
  organizador: {
    id: string;
    nome: string;
  };
  numerosSorteados?: {
    posicao: number;
    numero: number;
    participante: { nome: string };
  }[];
}

export default function RifasPage() {
  const { user } = useAuth();
  const [rifas, setRifas] = useState<Rifa[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filtro, setFiltro] = useState<'todas' | 'ativas' | 'encerradas' | 'sorteadas'>('ativas');

  useEffect(() => {
    carregarRifas();
  }, []);

  const carregarRifas = async () => {
    try {
      const response = await api.get('/rifas');
      setRifas(response.data);
    } catch (error) {
      console.error('Erro ao carregar rifas:', error);
      setError('Erro ao carregar rifas');
    } finally {
      setLoading(false);
    }
  };

  const rifasFiltradas = rifas.filter(rifa => {
    switch (filtro) {
      case 'ativas':
        return rifa.status === 'ATIVA';
      case 'encerradas':
        return rifa.status === 'ENCERRADA';
      case 'sorteadas':
        return rifa.status === 'SORTEADA';
      default:
        return true;
    }
  });

  const calcularProgresso = (rifa: Rifa) => {
    return ((rifa._count?.numerosVendidos || 0) / rifa.totalNumeros) * 100;
  };

  const formatarData = (data: string) => {
    return new Date(data).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ATIVA':
        return 'bg-green-100 text-green-800';
      case 'ENCERRADA':
        return 'bg-yellow-100 text-yellow-800';
      case 'SORTEADA':
        return 'bg-blue-100 text-blue-800';
      case 'CANCELADA':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'ATIVA':
        return 'Ativa';
      case 'ENCERRADA':
        return 'Encerrada';
      case 'SORTEADA':
        return 'Sorteada';
      case 'CANCELADA':
        return 'Cancelada';
      default:
        return status;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
          <p className="mt-4 text-gray-600">Carregando rifas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Rifas</h1>
            <p className="text-gray-600 mt-2">Explore as rifas disponíveis e participe!</p>
          </div>

          <div className="flex gap-3">
            {user && (
              <Link
                href="/dashboard"
                className="bg-gray-600 text-white px-6 py-2 rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                Dashboard
              </Link>
            )}
            
            {user && (user.tipo === 'organizador' || user.tipo === 'admin') && (
              <Link
                href="/rifas/nova"
                className="bg-indigo-600 text-white px-6 py-2 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                Nova Rifa
              </Link>
            )}
          </div>
        </div>

        {/* Filtros */}
        <div className="mb-6">
          <div className="flex space-x-4">
            <button
              onClick={() => setFiltro('todas')}
              className={`px-4 py-2 rounded-md font-medium ${
                filtro === 'todas'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
              }`}
            >
              Todas ({rifas.length})
            </button>
            <button
              onClick={() => setFiltro('ativas')}
              className={`px-4 py-2 rounded-md font-medium ${
                filtro === 'ativas'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
              }`}
            >
              Ativas ({rifas.filter(r => r.status === 'ATIVA').length})
            </button>
            <button
              onClick={() => setFiltro('sorteadas')}
              className={`px-4 py-2 rounded-md font-medium ${
                filtro === 'sorteadas'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
              }`}
            >
              Sorteadas ({rifas.filter(r => r.status === 'SORTEADA').length})
            </button>
            <button
              onClick={() => setFiltro('encerradas')}
              className={`px-4 py-2 rounded-md font-medium ${
                filtro === 'encerradas'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
              }`}
            >
              Encerradas ({rifas.filter(r => r.status === 'ENCERRADA').length})
            </button>
          </div>
        </div>

        {/* Lista de Rifas */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {rifasFiltradas.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-gray-500 mb-4">
              <svg className="mx-auto h-16 w-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} 
                      d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M9 21V9l3-3 3 3v12" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhuma rifa encontrada</h3>
            <p className="text-gray-600 mb-4">
              {filtro === 'todas' 
                ? 'Ainda não há rifas cadastradas.'
                : `Não há rifas ${filtro} no momento.`}
            </p>
            
            {user && (user.tipo === 'organizador' || user.tipo === 'admin') && (
              <Link
                href="/rifas/nova"
                className="bg-indigo-600 text-white px-6 py-2 rounded-md hover:bg-indigo-700 inline-block"
              >
                Criar Primeira Rifa
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {rifasFiltradas.map((rifa) => {
              const progresso = calcularProgresso(rifa);
              
              return (
                <div key={rifa.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
                  {/* Imagem */}
                  {rifa.imagem ? (
                    <div className="aspect-video bg-gray-200">
                      <Image
                        src={rifa.imagem}
                        alt={rifa.titulo}
                        width={400}
                        height={225}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="aspect-video bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                      <span className="text-white text-6xl">🎁</span>
                    </div>
                  )}

                  <div className="p-6">
                    {/* Status */}
                    <div className="flex justify-between items-start mb-3">
                      <span className={`px-2 py-1 text-xs rounded-full font-medium ${getStatusColor(rifa.status)}`}>
                        {getStatusText(rifa.status)}
                      </span>
                      <span className="text-lg font-bold text-green-600">
                        R$ {rifa.preco.toFixed(2)}
                      </span>
                    </div>

                    {/* Título e Descrição */}
                    <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
                      {rifa.titulo}
                    </h3>
                    <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                      {rifa.descricao}
                    </p>

                    {/* Progresso */}
                    <div className="mb-4">
                      <div className="flex justify-between text-sm text-gray-600 mb-1">
                        <span>Vendidos</span>
                        <span>{rifa._count?.numerosVendidos || 0}/{rifa.totalNumeros}</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-indigo-600 h-2 rounded-full transition-all"
                          style={{ width: `${progresso}%` }}
                        ></div>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {progresso.toFixed(1)}% vendidos
                      </p>
                    </div>

                    {/* Data do Sorteio */}
                    <div className="text-sm text-gray-600 mb-4">
                      <p><strong>Sorteio:</strong> {formatarData(rifa.dataSorteio)}</p>
                      <p><strong>Organizador:</strong> {rifa.organizador.nome}</p>
                    </div>

                    {/* Vencedor (se sorteada) */}
                    {rifa.status === 'SORTEADA' && rifa.numerosSorteados?.length > 0 && (
                      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
                        <p className="text-sm font-medium text-yellow-800">
                          🎉 Vencedor: {rifa.numerosSorteados[0].participante.nome}
                        </p>
                        <p className="text-sm text-yellow-700">
                          Número sorteado: {rifa.numerosSorteados[0].numero}
                        </p>
                      </div>
                    )}

                    {/* Botão de Ação */}
                    <Link
                      href={`/rifas/${rifa.id}`}
                      className={`block w-full text-center py-2 px-4 rounded-md font-medium transition-colors ${
                        rifa.status === 'ATIVA'
                          ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      {rifa.status === 'ATIVA' ? 'Participar' : 'Ver Detalhes'}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}