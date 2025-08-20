'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';

interface CompraInfo {
  rifaId: string;
  rifaTitulo: string;
  numeros: number[];
  valorTotal: number;
  dataCompra: string;
}

export default function CompraSucessoPage() {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [compraInfo, setCompraInfo] = useState<CompraInfo | null>(null);

  useEffect(() => {
    // Buscar informações da compra pelos parâmetros da URL
    const rifaId = searchParams.get('rifaId');
    const rifaTitulo = searchParams.get('rifaTitulo');
    const numeros = searchParams.get('numeros');
    const valorTotal = searchParams.get('valorTotal');

    if (rifaId && rifaTitulo && numeros && valorTotal) {
      setCompraInfo({
        rifaId,
        rifaTitulo: decodeURIComponent(rifaTitulo),
        numeros: JSON.parse(decodeURIComponent(numeros)),
        valorTotal: parseFloat(valorTotal),
        dataCompra: new Date().toLocaleString('pt-BR')
      });
    }
  }, [searchParams]);

  if (!user) {
    router.push('/login');
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Success Header */}
        <div className="text-center mb-8">
          <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-12 h-12 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">🎉 Compra Realizada com Sucesso!</h1>
          <p className="text-xl text-gray-600">
            Parabéns! Seus números foram reservados e você já está participando da rifa.
          </p>
        </div>

        {/* Purchase Details Card */}
        {compraInfo && (
          <div className="bg-white rounded-lg shadow-md p-8 mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-6">Detalhes da Compra</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-medium text-gray-700 mb-2">Rifa</h3>
                <p className="text-gray-900 font-semibold">{compraInfo.rifaTitulo}</p>
              </div>
              
              <div>
                <h3 className="text-lg font-medium text-gray-700 mb-2">Data da Compra</h3>
                <p className="text-gray-900">{compraInfo.dataCompra}</p>
              </div>
              
              <div>
                <h3 className="text-lg font-medium text-gray-700 mb-2">Seus Números</h3>
                <div className="flex flex-wrap gap-2">
                  {compraInfo.numeros.map((numero) => (
                    <span
                      key={numero}
                      className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium"
                    >
                      {numero.toString().padStart(4, '0')}
                    </span>
                  ))}
                </div>
              </div>
              
              <div>
                <h3 className="text-lg font-medium text-gray-700 mb-2">Valor Total</h3>
                <p className="text-2xl font-bold text-green-600">
                  R$ {compraInfo.valorTotal.toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Next Steps */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
          <h3 className="text-lg font-semibold text-blue-900 mb-3">📋 Próximos Passos</h3>
          <ul className="space-y-2 text-blue-800">
            <li className="flex items-start">
              <span className="w-6 h-6 bg-blue-200 rounded-full flex items-center justify-center text-xs font-bold mr-3 mt-0.5">1</span>
              Guarde seus números em local seguro
            </li>
            <li className="flex items-start">
              <span className="w-6 h-6 bg-blue-200 rounded-full flex items-center justify-center text-xs font-bold mr-3 mt-0.5">2</span>
              Acompanhe o sorteio na data indicada
            </li>
            <li className="flex items-start">
              <span className="w-6 h-6 bg-blue-200 rounded-full flex items-center justify-center text-xs font-bold mr-3 mt-0.5">3</span>
              Confira os resultados no seu dashboard
            </li>
          </ul>
        </div>

        {/* Contact Info */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-8">
          <h3 className="text-lg font-semibold text-yellow-900 mb-3">📞 Dúvidas ou Suporte?</h3>
          <p className="text-yellow-800 mb-3">
            Se você tiver alguma dúvida sobre sua compra ou precisar de suporte, entre em contato:
          </p>
          <div className="space-y-2 text-yellow-800">
            <p><strong>Email:</strong> suporte@sortenojogo.com</p>
            <p><strong>WhatsApp:</strong> (11) 99999-9999</p>
            <p><strong>Horário:</strong> Segunda a Sexta, 9h às 18h</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/dashboard"
            className="bg-indigo-600 text-white px-8 py-3 rounded-md text-center font-semibold hover:bg-indigo-700 transition-colors"
          >
            Ver Minhas Rifas
          </Link>
          
          <Link
            href="/rifas"
            className="bg-green-600 text-white px-8 py-3 rounded-md text-center font-semibold hover:bg-green-700 transition-colors"
          >
            Participar de Mais Rifas
          </Link>
          
          <Link
            href="/"
            className="border-2 border-gray-300 text-gray-700 px-8 py-3 rounded-md text-center font-semibold hover:bg-gray-50 transition-colors"
          >
            Voltar ao Início
          </Link>
        </div>

        {/* Share Section */}
        <div className="mt-12 text-center">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">🎁 Convide seus amigos!</h3>
          <p className="text-gray-600 mb-6">
            Compartilhe esta rifa com seus amigos e aumente suas chances de ganhar!
          </p>
          
          <div className="flex justify-center gap-4">
            <button
              onClick={() => {
                if (typeof window !== 'undefined' && compraInfo) {
                  const text = `Acabei de participar da rifa "${compraInfo.rifaTitulo}" no Sorte no Jogo! 🎲 Vem participar você também!`;
                  const url = `${window.location.origin}/rifas/${compraInfo.rifaId}`;
                  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`;
                  window.open(whatsappUrl, '_blank');
                }
              }}
              className="bg-green-500 text-white px-6 py-2 rounded-md hover:bg-green-600 transition-colors"
            >
              📱 WhatsApp
            </button>
            
            <button
              onClick={() => {
                if (typeof window !== 'undefined' && compraInfo) {
                  const text = `Acabei de participar da rifa "${compraInfo.rifaTitulo}" no Sorte no Jogo! 🎲`;
                  const url = `${window.location.origin}/rifas/${compraInfo.rifaId}`;
                  navigator.clipboard.writeText(`${text} ${url}`);
                  alert('Link copiado para a área de transferência!');
                }
              }}
              className="bg-blue-500 text-white px-6 py-2 rounded-md hover:bg-blue-600 transition-colors"
            >
              📋 Copiar Link
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}