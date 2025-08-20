'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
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
  organizador: {
    nome: string;
    email: string;
  };
  status: 'ativa' | 'encerrada' | 'sorteada';
  vencedor?: {
    nome: string;
    numero: number;
  };
}

export default function RifaDetalhePage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [rifa, setRifa] = useState<Rifa | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [numerosSelecionados, setNumerosSelecionados] = useState<number[]>([]);
  const [tipoCompra, setTipoCompra] = useState<'especifico' | 'aleatorio'>('especifico');
  const [quantidadeAleatoria, setQuantidadeAleatoria] = useState(1);

  useEffect(() => {
    carregarRifa();
  }, [params.id]);

  const carregarRifa = async () => {
    try {
      const response = await api.get(`/rifas/${params.id}`);
      setRifa(response.data);
    } catch (error) {
      setError('Erro ao carregar rifa');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const toggleNumero = (numero: number) => {
    if (numerosSelecionados.includes(numero)) {
      setNumerosSelecionados(prev => prev.filter(n => n !== numero));
    } else {
      setNumerosSelecionados(prev => [...prev, numero]);
    }
  };

  const irParaPagamento = () => {
    if (!user) {
      router.push('/login');
      return;
    }

    if (tipoCompra === 'especifico' && numerosSelecionados.length === 0) {
      setError('Selecione pelo menos um número');
      return;
    }

    if (tipoCompra === 'aleatorio' && quantidadeAleatoria < 1) {
      setError('Selecione a quantidade de números');
      return;
    }

    // Preparar parâmetros para a página de pagamento
    const valorTotal = tipoCompra === 'aleatorio' 
      ? quantidadeAleatoria * rifa.preco
      : numerosSelecionados.length * rifa.preco;

    const params = new URLSearchParams({
      rifaId: rifa.id,
      rifaTitulo: encodeURIComponent(rifa.titulo),
      valorTotal: valorTotal.toString(),
      tipoCompra
    });

    if (tipoCompra === 'especifico') {
      params.append('numeros', encodeURIComponent(JSON.stringify(numerosSelecionados)));
    } else {
      params.append('quantidade', quantidadeAleatoria.toString());
    }

    router.push(`/pagamento?${params.toString()}`);
  };

  const renderNumeros = () => {
    if (!rifa) return null;

    const numeros = Array.from({ length: rifa.total_numeros }, (_, i) => i + 1);
    
    return (
      <div className="grid grid-cols-10 gap-2">
        {numeros.map(numero => {
          const vendido = rifa.numeros_vendidos.includes(numero);
          const selecionado = numerosSelecionados.includes(numero);
          
          return (
            <button
              key={numero}
              onClick={() => !vendido && toggleNumero(numero)}
              disabled={vendido}
              className={`
                w-12 h-12 text-sm font-medium rounded-md border-2 transition-colors
                ${vendido 
                  ? 'bg-red-100 border-red-300 text-red-800 cursor-not-allowed' 
                  : selecionado
                    ? 'bg-green-500 border-green-600 text-white'
                    : 'bg-white border-gray-300 text-gray-900 hover:bg-gray-50'
                }
              `}
            >
              {numero}
            </button>
          );
        })}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
          <p className="mt-4 text-gray-600">Carregando rifa...</p>
        </div>
      </div>
    );
  }

  if (error && !rifa) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => router.push('/')}
            className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700"
          >
            Voltar
          </button>
        </div>
      </div>
    );
  }

  if (!rifa) return null;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Informações da Rifa */}
          <div className="bg-white rounded-lg shadow-md p-6">
            {rifa.imagem && (
              <div className="mb-6">
                <Image
                  src={rifa.imagem}
                  alt={rifa.titulo}
                  width={500}
                  height={300}
                  className="w-full h-64 object-cover rounded-lg"
                />
              </div>
            )}

            <h1 className="text-3xl font-bold text-gray-900 mb-4">{rifa.titulo}</h1>
            <p className="text-gray-700 mb-6">{rifa.descricao}</p>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-500">Preço por número</h3>
                <p className="text-2xl font-bold text-green-600">
                  R$ {rifa.preco.toFixed(2)}
                </p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-500">Data do sorteio</h3>
                <p className="text-lg font-semibold text-gray-900">
                  {new Date(rifa.data_sorteio).toLocaleDateString('pt-BR')}
                </p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-500">Total de números</h3>
                <p className="text-lg font-semibold text-gray-900">{rifa.total_numeros}</p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-500">Números vendidos</h3>
                <p className="text-lg font-semibold text-gray-900">{rifa.numeros_vendidos.length}</p>
              </div>
            </div>

            {rifa.status === 'sorteada' && rifa.vencedor && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                <h3 className="text-lg font-semibold text-yellow-800 mb-2">🎉 Rifa Sorteada!</h3>
                <p className="text-yellow-700">
                  <strong>Vencedor:</strong> {rifa.vencedor.nome}<br/>
                  <strong>Número sorteado:</strong> {rifa.vencedor.numero}
                </p>
              </div>
            )}

            <div className="text-sm text-gray-500">
              <p><strong>Organizador:</strong> {rifa.organizador.nome}</p>
              <p><strong>Contato:</strong> {rifa.organizador.email}</p>
            </div>
          </div>

          {/* Compra de Números */}
          <div className="bg-white rounded-lg shadow-md p-6">
            {rifa.status === 'ativa' && (
              <>
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Comprar Números</h2>

                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                    <p className="text-red-800">{error}</p>
                  </div>
                )}

                <div className="mb-6">
                  <div className="flex space-x-4 mb-4">
                    <button
                      onClick={() => setTipoCompra('especifico')}
                      className={`px-4 py-2 rounded-md font-medium ${
                        tipoCompra === 'especifico'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      Escolher números
                    </button>
                    <button
                      onClick={() => setTipoCompra('aleatorio')}
                      className={`px-4 py-2 rounded-md font-medium ${
                        tipoCompra === 'aleatorio'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      Números aleatórios
                    </button>
                  </div>

                  {tipoCompra === 'aleatorio' && (
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Quantidade de números
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={quantidadeAleatoria}
                        onChange={(e) => setQuantidadeAleatoria(parseInt(e.target.value) || 1)}
                        className="w-20 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  )}
                </div>

                {tipoCompra === 'especifico' && (
                  <div className="mb-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">
                      Números disponíveis
                    </h3>
                    <div className="max-h-96 overflow-y-auto">
                      {renderNumeros()}
                    </div>
                    
                    {numerosSelecionados.length > 0 && (
                      <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                        <p className="text-sm font-medium text-blue-800">
                          Números selecionados: {numerosSelecionados.sort((a, b) => a - b).join(', ')}
                        </p>
                        <p className="text-sm text-blue-700">
                          Total: R$ {(numerosSelecionados.length * rifa.preco).toFixed(2)}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {tipoCompra === 'aleatorio' && (
                  <div className="mb-6 p-3 bg-blue-50 rounded-lg">
                    <p className="text-sm font-medium text-blue-800">
                      {quantidadeAleatoria} número(s) aleatório(s)
                    </p>
                    <p className="text-sm text-blue-700">
                      Total: R$ {(quantidadeAleatoria * rifa.preco).toFixed(2)}
                    </p>
                  </div>
                )}

                <button
                  onClick={irParaPagamento}
                  disabled={tipoCompra === 'especifico' && numerosSelecionados.length === 0}
                  className="w-full bg-green-600 text-white py-3 px-4 rounded-md font-medium hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Ir para Pagamento →
                </button>

                <div className="mt-4 flex items-center space-x-4 text-sm">
                  <div className="flex items-center">
                    <div className="w-4 h-4 bg-white border-2 border-gray-300 rounded mr-2"></div>
                    <span>Disponível</span>
                  </div>
                  <div className="flex items-center">
                    <div className="w-4 h-4 bg-red-100 border-2 border-red-300 rounded mr-2"></div>
                    <span>Vendido</span>
                  </div>
                  <div className="flex items-center">
                    <div className="w-4 h-4 bg-green-500 border-2 border-green-600 rounded mr-2"></div>
                    <span>Selecionado</span>
                  </div>
                </div>
              </>
            )}

            {rifa.status === 'encerrada' && (
              <div className="text-center py-8">
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Rifa Encerrada</h3>
                <p className="text-gray-600">Esta rifa não está mais vendendo números.</p>
              </div>
            )}

            {rifa.status === 'sorteada' && (
              <div className="text-center py-8">
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Rifa Finalizada</h3>
                <p className="text-gray-600">O sorteio já foi realizado!</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}