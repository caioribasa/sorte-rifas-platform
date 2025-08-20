'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import Link from 'next/link';

interface PagamentoInfo {
  rifaId: string;
  rifaTitulo: string;
  numeros: number[];
  valorTotal: number;
  tipoCompra: 'especifico' | 'aleatorio';
  quantidade?: number;
}

interface FormaPagamento {
  id: string;
  nome: string;
  icone: string;
  descricao: string;
  disponivel: boolean;
}

const formasPagamento: FormaPagamento[] = [
  {
    id: 'pix',
    nome: 'PIX',
    icone: '🔴',
    descricao: 'Pagamento instantâneo via PIX',
    disponivel: true
  },
  {
    id: 'cartao',
    nome: 'Cartão de Crédito',
    icone: '💳',
    descricao: 'Parcelamento em até 12x',
    disponivel: true
  },
  {
    id: 'boleto',
    nome: 'Boleto Bancário',
    icone: '🏦',
    descricao: 'Vencimento em 3 dias úteis',
    disponivel: true
  },
  {
    id: 'transferencia',
    nome: 'Transferência Bancária',
    icone: '🏧',
    descricao: 'TED ou DOC para conta bancária',
    disponivel: false
  }
];

export default function PagamentoPage() {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pagamentoInfo, setPagamentoInfo] = useState<PagamentoInfo | null>(null);
  const [formaPagamentoSelecionada, setFormaPagamentoSelecionada] = useState<string>('');
  const [processando, setProcessando] = useState(false);
  const [error, setError] = useState('');
  const [dadosCartao, setDadosCartao] = useState({
    numero: '',
    nome: '',
    validade: '',
    cvv: '',
    parcelas: 1
  });

  useEffect(() => {
    // Buscar informações do pagamento pelos parâmetros da URL
    const rifaId = searchParams.get('rifaId');
    const rifaTitulo = searchParams.get('rifaTitulo');
    const numeros = searchParams.get('numeros');
    const valorTotal = searchParams.get('valorTotal');
    const tipoCompra = searchParams.get('tipoCompra') as 'especifico' | 'aleatorio';
    const quantidade = searchParams.get('quantidade');

    if (rifaId && rifaTitulo && valorTotal && tipoCompra) {
      setPagamentoInfo({
        rifaId,
        rifaTitulo: decodeURIComponent(rifaTitulo),
        numeros: numeros ? JSON.parse(decodeURIComponent(numeros)) : [],
        valorTotal: parseFloat(valorTotal),
        tipoCompra,
        quantidade: quantidade ? parseInt(quantidade) : undefined
      });
    } else {
      // Se não há informações de pagamento, redirecionar para rifas
      router.push('/rifas');
    }
  }, [searchParams, router]);

  if (!user) {
    router.push('/login');
    return null;
  }

  const processarPagamento = async () => {
    if (!pagamentoInfo || !formaPagamentoSelecionada) {
      setError('Selecione uma forma de pagamento');
      return;
    }

    setProcessando(true);
    setError('');

    try {
      // Simular processamento do pagamento baseado na forma selecionada
      let dadosPagamento: any = {
        rifaId: pagamentoInfo.rifaId,
        formaPagamento: formaPagamentoSelecionada,
        valorTotal: pagamentoInfo.valorTotal
      };

      if (pagamentoInfo.tipoCompra === 'especifico') {
        dadosPagamento.numeros = pagamentoInfo.numeros;
      } else {
        dadosPagamento.tipo = 'aleatorio';
        dadosPagamento.quantidade = pagamentoInfo.quantidade;
      }

      if (formaPagamentoSelecionada === 'cartao') {
        dadosPagamento.dadosCartao = dadosCartao;
      }

      // Chamar API de compra (que pode incluir processamento de pagamento)
      await api.post(`/rifas/${pagamentoInfo.rifaId}/comprar`, dadosPagamento);

      // Redirecionar para página de sucesso
      const params = new URLSearchParams({
        rifaId: pagamentoInfo.rifaId,
        rifaTitulo: encodeURIComponent(pagamentoInfo.rifaTitulo),
        numeros: encodeURIComponent(JSON.stringify(pagamentoInfo.numeros)),
        valorTotal: pagamentoInfo.valorTotal.toString()
      });

      router.push(`/compra-sucesso?${params.toString()}`);

    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao processar pagamento');
    } finally {
      setProcessando(false);
    }
  };

  if (!pagamentoInfo) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
          <p className="mt-4 text-gray-600">Carregando informações do pagamento...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">💳 Finalizar Pagamento</h1>
          <p className="text-gray-600">
            Escolha a forma de pagamento e confirme sua compra
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Resumo da Compra */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">📋 Resumo da Compra</h2>
            
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-medium text-gray-700 mb-2">Rifa</h3>
                <p className="text-gray-900 font-semibold">{pagamentoInfo.rifaTitulo}</p>
              </div>
              
              <div>
                <h3 className="text-lg font-medium text-gray-700 mb-2">
                  {pagamentoInfo.tipoCompra === 'especifico' ? 'Números Escolhidos' : 'Números Aleatórios'}
                </h3>
                {pagamentoInfo.tipoCompra === 'especifico' ? (
                  <div className="flex flex-wrap gap-2">
                    {pagamentoInfo.numeros.map((numero) => (
                      <span
                        key={numero}
                        className="bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full text-sm font-medium"
                      >
                        {numero.toString().padStart(4, '0')}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-900">
                    {pagamentoInfo.quantidade} número(s) aleatório(s)
                  </p>
                )}
              </div>

              <hr className="border-gray-200" />
              
              <div className="flex justify-between items-center">
                <span className="text-lg font-medium text-gray-700">Total a Pagar:</span>
                <span className="text-2xl font-bold text-green-600">
                  R$ {pagamentoInfo.valorTotal.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Informações de Segurança */}
            <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-4">
              <h4 className="text-sm font-semibold text-green-800 mb-2">🔒 Compra Segura</h4>
              <ul className="text-sm text-green-700 space-y-1">
                <li>• Transação protegida com criptografia SSL</li>
                <li>• Seus dados não são armazenados em nossos servidores</li>
                <li>• Processamento via gateway de pagamento certificado</li>
              </ul>
            </div>
          </div>

          {/* Formas de Pagamento */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">💰 Forma de Pagamento</h2>
            
            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-red-800">{error}</p>
              </div>
            )}

            <div className="space-y-3 mb-6">
              {formasPagamento.map((forma) => (
                <button
                  key={forma.id}
                  onClick={() => forma.disponivel && setFormaPagamentoSelecionada(forma.id)}
                  disabled={!forma.disponivel}
                  className={`w-full p-4 border-2 rounded-lg text-left transition-colors ${
                    formaPagamentoSelecionada === forma.id
                      ? 'border-indigo-500 bg-indigo-50'
                      : forma.disponivel
                      ? 'border-gray-200 hover:border-gray-300'
                      : 'border-gray-100 bg-gray-50 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <span className="text-2xl mr-3">{forma.icone}</span>
                      <div>
                        <h3 className={`font-semibold ${forma.disponivel ? 'text-gray-900' : 'text-gray-400'}`}>
                          {forma.nome}
                        </h3>
                        <p className={`text-sm ${forma.disponivel ? 'text-gray-600' : 'text-gray-400'}`}>
                          {forma.descricao}
                        </p>
                      </div>
                    </div>
                    {!forma.disponivel && (
                      <span className="text-xs text-gray-400 bg-gray-200 px-2 py-1 rounded">
                        Em breve
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>

            {/* Dados do Cartão (se cartão selecionado) */}
            {formaPagamentoSelecionada === 'cartao' && (
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Dados do Cartão</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nome no Cartão
                    </label>
                    <input
                      type="text"
                      value={dadosCartao.nome}
                      onChange={(e) => setDadosCartao(prev => ({ ...prev, nome: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="Nome completo como no cartão"
                    />
                  </div>
                  
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Número do Cartão
                    </label>
                    <input
                      type="text"
                      value={dadosCartao.numero}
                      onChange={(e) => setDadosCartao(prev => ({ ...prev, numero: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="0000 0000 0000 0000"
                      maxLength={19}
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Validade
                    </label>
                    <input
                      type="text"
                      value={dadosCartao.validade}
                      onChange={(e) => setDadosCartao(prev => ({ ...prev, validade: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="MM/AA"
                      maxLength={5}
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      CVV
                    </label>
                    <input
                      type="text"
                      value={dadosCartao.cvv}
                      onChange={(e) => setDadosCartao(prev => ({ ...prev, cvv: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="123"
                      maxLength={4}
                    />
                  </div>
                  
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Parcelas
                    </label>
                    <select
                      value={dadosCartao.parcelas}
                      onChange={(e) => setDadosCartao(prev => ({ ...prev, parcelas: parseInt(e.target.value) }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {Array.from({ length: 12 }, (_, i) => i + 1).map(parcela => {
                        const valorParcela = pagamentoInfo.valorTotal / parcela;
                        return (
                          <option key={parcela} value={parcela}>
                            {parcela}x de R$ {valorParcela.toFixed(2)} {parcela === 1 ? '(à vista)' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Informações PIX */}
            {formaPagamentoSelecionada === 'pix' && (
              <div className="mb-6 p-4 bg-orange-50 border border-orange-200 rounded-lg">
                <h4 className="text-sm font-semibold text-orange-800 mb-2">ℹ️ Como funciona o PIX</h4>
                <ul className="text-sm text-orange-700 space-y-1">
                  <li>• Após confirmar, você receberá um QR Code para pagamento</li>
                  <li>• O pagamento é processado instantaneamente</li>
                  <li>• Seus números serão reservados imediatamente após o pagamento</li>
                </ul>
              </div>
            )}

            {/* Informações Boleto */}
            {formaPagamentoSelecionada === 'boleto' && (
              <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="text-sm font-semibold text-blue-800 mb-2">ℹ️ Como funciona o Boleto</h4>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• Após confirmar, você receberá o boleto por email</li>
                  <li>• Prazo de vencimento: 3 dias úteis</li>
                  <li>• Seus números serão reservados após compensação bancária</li>
                </ul>
              </div>
            )}

            {/* Botões de Ação */}
            <div className="flex gap-4">
              <Link
                href={`/rifas/${pagamentoInfo.rifaId}`}
                className="flex-1 border-2 border-gray-300 text-gray-700 py-3 px-4 rounded-md text-center font-semibold hover:bg-gray-50 transition-colors"
              >
                ← Voltar
              </Link>
              
              <button
                onClick={processarPagamento}
                disabled={processando || !formaPagamentoSelecionada}
                className="flex-1 bg-green-600 text-white py-3 px-4 rounded-md font-semibold hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {processando ? 'Processando...' : 'Confirmar Pagamento'}
              </button>
            </div>
          </div>
        </div>

        {/* Termos e Políticas */}
        <div className="mt-8 text-center text-sm text-gray-600">
          <p>
            Ao confirmar o pagamento, você concorda com nossos{' '}
            <Link href="/termos" className="text-indigo-600 hover:underline">
              Termos de Uso
            </Link>{' '}
            e{' '}
            <Link href="/privacidade" className="text-indigo-600 hover:underline">
              Política de Privacidade
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}