'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import Link from 'next/link';
import Image from 'next/image';

interface Rifa {
  id: string;
  titulo: string;
  descricao: string;
  preco: number;
  total_numeros: number;
  numeros_vendidos: number[];
  data_sorteio: string;
  imagem?: string;
  status: 'ativa' | 'encerrada' | 'sorteada';
  organizador: {
    nome: string;
  };
}

interface Participacao {
  rifa: Rifa;
  numeros: number[];
  data_compra: string;
  valor_total: number;
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [minhasRifas, setMinhasRifas] = useState<Rifa[]>([]);
  const [participacoes, setParticipacoes] = useState<Participacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'rifas' | 'participacoes'>('overview');

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }

    carregarDados();
  }, [user, router]);

  const carregarDados = async () => {
    try {
      const [rifasResponse, participacoesResponse] = await Promise.all([
        user?.tipo !== 'participante' ? api.get('/rifas/minhas') : Promise.resolve({ data: [] }),
        api.get('/participantes/minhas-rifas')
      ]);

      setMinhasRifas(rifasResponse.data);
      setParticipacoes(participacoesResponse.data);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const sortearRifa = async (rifaId: string) => {
    try {
      await api.post(`/rifas/${rifaId}/sortear`);
      await carregarDados();
      alert('Rifa sorteada com sucesso!');
    } catch (error: any) {
      alert(error.response?.data?.message || 'Erro ao sortear rifa');
    }
  };

  if (!user) return null;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
          <p className="mt-4 text-gray-600">Carregando dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
              <p className="text-gray-600">Bem-vindo, {user.nome}!</p>
            </div>
            <div className="flex space-x-4">
              <Link
                href="/"
                className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md"
              >
                Ver Rifas
              </Link>
              <button
                onClick={logout}
                className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
              >
                Sair
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="border-b border-gray-200 mb-8">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('overview')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'overview'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Visão Geral
            </button>
            
            {user.tipo !== 'participante' && (
              <button
                onClick={() => setActiveTab('rifas')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'rifas'
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Minhas Rifas ({minhasRifas.length})
              </button>
            )}
            
            <button
              onClick={() => setActiveTab('participacoes')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'participacoes'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Participações ({participacoes.length})
            </button>
          </nav>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {user.tipo !== 'participante' && (
              <>
                <div className="bg-white overflow-hidden shadow rounded-lg">
                  <div className="p-5">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <div className="w-8 h-8 bg-indigo-500 rounded-md flex items-center justify-center">
                          <span className="text-white font-bold">R</span>
                        </div>
                      </div>
                      <div className="ml-5 w-0 flex-1">
                        <dl>
                          <dt className="text-sm font-medium text-gray-500 truncate">
                            Minhas Rifas
                          </dt>
                          <dd className="text-lg font-medium text-gray-900">
                            {minhasRifas.length}
                          </dd>
                        </dl>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white overflow-hidden shadow rounded-lg">
                  <div className="p-5">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <div className="w-8 h-8 bg-green-500 rounded-md flex items-center justify-center">
                          <span className="text-white font-bold">A</span>
                        </div>
                      </div>
                      <div className="ml-5 w-0 flex-1">
                        <dl>
                          <dt className="text-sm font-medium text-gray-500 truncate">
                            Rifas Ativas
                          </dt>
                          <dd className="text-lg font-medium text-gray-900">
                            {minhasRifas.filter(r => r.status === 'ativa').length}
                          </dd>
                        </dl>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-blue-500 rounded-md flex items-center justify-center">
                      <span className="text-white font-bold">P</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        Participações
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {participacoes.length}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-yellow-500 rounded-md flex items-center justify-center">
                      <span className="text-white font-bold">💰</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        Total Investido
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        R$ {participacoes.reduce((total, p) => total + p.valor_total, 0).toFixed(2)}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Minhas Rifas Tab */}
        {activeTab === 'rifas' && user.tipo !== 'participante' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Minhas Rifas</h2>
              <Link
                href="/rifas/nova"
                className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700"
              >
                Nova Rifa
              </Link>
            </div>

            {minhasRifas.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-500 mb-4">Você ainda não criou nenhuma rifa.</p>
                <Link
                  href="/rifas/nova"
                  className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700"
                >
                  Criar Primeira Rifa
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {minhasRifas.map((rifa) => (
                  <div key={rifa.id} className="bg-white overflow-hidden shadow rounded-lg">
                    {rifa.imagem && (
                      <Image
                        src={rifa.imagem}
                        alt={rifa.titulo}
                        width={300}
                        height={200}
                        className="w-full h-48 object-cover"
                      />
                    )}
                    <div className="p-6">
                      <h3 className="text-lg font-medium text-gray-900 mb-2">
                        {rifa.titulo}
                      </h3>
                      <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                        {rifa.descricao}
                      </p>
                      
                      <div className="flex justify-between items-center text-sm text-gray-500 mb-4">
                        <span>R$ {rifa.preco.toFixed(2)}</span>
                        <span>{rifa.numeros_vendidos.length}/{rifa.total_numeros}</span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          rifa.status === 'ativa' ? 'bg-green-100 text-green-800' :
                          rifa.status === 'encerrada' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {rifa.status === 'ativa' ? 'Ativa' :
                           rifa.status === 'encerrada' ? 'Encerrada' : 'Sorteada'}
                        </span>

                        <div className="flex space-x-2">
                          <Link
                            href={`/rifas/${rifa.id}`}
                            className="text-indigo-600 hover:text-indigo-900 text-sm"
                          >
                            Ver
                          </Link>
                          {rifa.status === 'ativa' && rifa.numeros_vendidos.length > 0 && (
                            <button
                              onClick={() => sortearRifa(rifa.id)}
                              className="text-green-600 hover:text-green-900 text-sm"
                            >
                              Sortear
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Participações Tab */}
        {activeTab === 'participacoes' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Minhas Participações</h2>

            {participacoes.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-500 mb-4">Você ainda não participou de nenhuma rifa.</p>
                <Link
                  href="/"
                  className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700"
                >
                  Ver Rifas Disponíveis
                </Link>
              </div>
            ) : (
              <div className="space-y-6">
                {participacoes.map((participacao, index) => (
                  <div key={index} className="bg-white shadow rounded-lg p-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="text-lg font-medium text-gray-900 mb-2">
                          {participacao.rifa.titulo}
                        </h3>
                        <p className="text-gray-600 mb-4">
                          Organizador: {participacao.rifa.organizador.nome}
                        </p>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                          <div>
                            <p className="text-sm text-gray-500">Números comprados</p>
                            <p className="font-medium">
                              {participacao.numeros.sort((a, b) => a - b).join(', ')}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500">Valor investido</p>
                            <p className="font-medium text-green-600">
                              R$ {participacao.valor_total.toFixed(2)}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500">Data da compra</p>
                            <p className="font-medium">
                              {new Date(participacao.data_compra).toLocaleDateString('pt-BR')}
                            </p>
                          </div>
                        </div>

                        <div className="flex justify-between items-center">
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            participacao.rifa.status === 'ativa' ? 'bg-green-100 text-green-800' :
                            participacao.rifa.status === 'encerrada' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {participacao.rifa.status === 'ativa' ? 'Em andamento' :
                             participacao.rifa.status === 'encerrada' ? 'Aguardando sorteio' : 'Sorteada'}
                          </span>

                          <Link
                            href={`/rifas/${participacao.rifa.id}`}
                            className="text-indigo-600 hover:text-indigo-900 text-sm font-medium"
                          >
                            Ver Rifa →
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}