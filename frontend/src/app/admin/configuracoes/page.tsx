'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';

interface ConfiguracoesGerais {
  siteName: string;
  siteDescription: string;
  supportEmail: string;
  supportPhone: string;
  maintenanceMode: boolean;
  allowRegistrations: boolean;
  maxNumbersPerUser: number;
  minRaffleNumbers: number;
  maxRaffleNumbers: number;
  defaultRaffleImageUrl: string;
}

interface ConfiguracoesPagamento {
  pixEnabled: boolean;
  pixKey: string;
  pixBankName: string;
  creditCardEnabled: boolean;
  maxInstallments: number;
  boletoEnabled: boolean;
  transferEnabled: boolean;
  processingFeePercentage: number;
}

interface ConfiguracoesEmail {
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPassword: string;
  fromEmail: string;
  fromName: string;
  emailEnabled: boolean;
}

export default function AdminConfiguracoes() {
  const { user } = useAuth();
  const router = useRouter();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState<'geral' | 'pagamento' | 'email'>('geral');

  const [configGeral, setConfigGeral] = useState<ConfiguracoesGerais>({
    siteName: 'Sorte no Jogo',
    siteDescription: 'Plataforma de rifas online segura e confiável',
    supportEmail: 'suporte@sortenojogo.com',
    supportPhone: '(11) 99999-9999',
    maintenanceMode: false,
    allowRegistrations: true,
    maxNumbersPerUser: 10,
    minRaffleNumbers: 10,
    maxRaffleNumbers: 10000,
    defaultRaffleImageUrl: ''
  });

  const [configPagamento, setConfigPagamento] = useState<ConfiguracoesPagamento>({
    pixEnabled: true,
    pixKey: '',
    pixBankName: '',
    creditCardEnabled: true,
    maxInstallments: 12,
    boletoEnabled: true,
    transferEnabled: false,
    processingFeePercentage: 3.5
  });

  const [configEmail, setConfigEmail] = useState<ConfiguracoesEmail>({
    smtpHost: '',
    smtpPort: 587,
    smtpUser: '',
    smtpPassword: '',
    fromEmail: '',
    fromName: 'Sorte no Jogo',
    emailEnabled: false
  });

  // Verificar se é admin
  useEffect(() => {
    if (!user || user.tipo !== 'admin') {
      router.push('/dashboard');
      return;
    }
    carregarConfiguracoes();
  }, [user, router]);

  const carregarConfiguracoes = async () => {
    try {
      const response = await api.get('/admin/configuracoes');
      const configs = response.data;
      
      if (configs.geral) setConfigGeral(configs.geral);
      if (configs.pagamento) setConfigPagamento(configs.pagamento);
      if (configs.email) setConfigEmail(configs.email);
    } catch (error) {
      console.error('Erro ao carregar configurações:', error);
      setError('Erro ao carregar configurações');
    } finally {
      setLoading(false);
    }
  };

  const salvarConfiguracoes = async () => {
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const dados = {
        geral: configGeral,
        pagamento: configPagamento,
        email: configEmail
      };

      await api.put('/admin/configuracoes', dados);
      setSuccess('Configurações salvas com sucesso!');
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao salvar configurações');
    } finally {
      setSaving(false);
    }
  };

  if (!user || user.tipo !== 'admin') {
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
          <p className="mt-4 text-gray-600">Carregando configurações...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">⚙️ Configurações do Sistema</h1>
          <p className="text-gray-600 mt-2">
            Gerencie as configurações gerais da plataforma
          </p>
        </div>

        {/* Messages */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
            <p className="text-green-800">✅ {success}</p>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex">
              <button
                onClick={() => setActiveTab('geral')}
                className={`py-4 px-6 text-sm font-medium border-b-2 ${
                  activeTab === 'geral'
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                🏢 Configurações Gerais
              </button>
              <button
                onClick={() => setActiveTab('pagamento')}
                className={`py-4 px-6 text-sm font-medium border-b-2 ${
                  activeTab === 'pagamento'
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                💳 Pagamentos
              </button>
              <button
                onClick={() => setActiveTab('email')}
                className={`py-4 px-6 text-sm font-medium border-b-2 ${
                  activeTab === 'email'
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                📧 Email
              </button>
            </nav>
          </div>

          <div className="p-6">
            {/* Tab: Configurações Gerais */}
            {activeTab === 'geral' && (
              <div className="space-y-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Configurações Gerais</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nome do Site
                    </label>
                    <input
                      type="text"
                      value={configGeral.siteName}
                      onChange={(e) => setConfigGeral(prev => ({ ...prev, siteName: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email de Suporte
                    </label>
                    <input
                      type="email"
                      value={configGeral.supportEmail}
                      onChange={(e) => setConfigGeral(prev => ({ ...prev, supportEmail: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Telefone de Suporte
                    </label>
                    <input
                      type="text"
                      value={configGeral.supportPhone}
                      onChange={(e) => setConfigGeral(prev => ({ ...prev, supportPhone: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Máximo de Números por Usuário
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={configGeral.maxNumbersPerUser}
                      onChange={(e) => setConfigGeral(prev => ({ ...prev, maxNumbersPerUser: parseInt(e.target.value) || 10 }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Mínimo de Números por Rifa
                    </label>
                    <input
                      type="number"
                      min="10"
                      max="1000"
                      value={configGeral.minRaffleNumbers}
                      onChange={(e) => setConfigGeral(prev => ({ ...prev, minRaffleNumbers: parseInt(e.target.value) || 10 }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Máximo de Números por Rifa
                    </label>
                    <input
                      type="number"
                      min="100"
                      max="50000"
                      value={configGeral.maxRaffleNumbers}
                      onChange={(e) => setConfigGeral(prev => ({ ...prev, maxRaffleNumbers: parseInt(e.target.value) || 10000 }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Descrição do Site
                  </label>
                  <textarea
                    rows={3}
                    value={configGeral.siteDescription}
                    onChange={(e) => setConfigGeral(prev => ({ ...prev, siteDescription: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-4">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="maintenanceMode"
                      checked={configGeral.maintenanceMode}
                      onChange={(e) => setConfigGeral(prev => ({ ...prev, maintenanceMode: e.target.checked }))}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor="maintenanceMode" className="ml-2 block text-sm text-gray-700">
                      🔧 Modo de Manutenção (site ficará offline para usuários)
                    </label>
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="allowRegistrations"
                      checked={configGeral.allowRegistrations}
                      onChange={(e) => setConfigGeral(prev => ({ ...prev, allowRegistrations: e.target.checked }))}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor="allowRegistrations" className="ml-2 block text-sm text-gray-700">
                      👤 Permitir novos cadastros de usuários
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Configurações de Pagamento */}
            {activeTab === 'pagamento' && (
              <div className="space-y-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Configurações de Pagamento</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Taxa de Processamento (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="10"
                      step="0.1"
                      value={configPagamento.processingFeePercentage}
                      onChange={(e) => setConfigPagamento(prev => ({ ...prev, processingFeePercentage: parseFloat(e.target.value) || 0 }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Máximo de Parcelas (Cartão)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="24"
                      value={configPagamento.maxInstallments}
                      onChange={(e) => setConfigPagamento(prev => ({ ...prev, maxInstallments: parseInt(e.target.value) || 12 }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Chave PIX
                    </label>
                    <input
                      type="text"
                      value={configPagamento.pixKey}
                      onChange={(e) => setConfigPagamento(prev => ({ ...prev, pixKey: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="Email, telefone, CPF/CNPJ ou chave aleatória"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Banco PIX
                    </label>
                    <input
                      type="text"
                      value={configPagamento.pixBankName}
                      onChange={(e) => setConfigPagamento(prev => ({ ...prev, pixBankName: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="Nome do banco para PIX"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-900">Formas de Pagamento Ativas</h3>
                  
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="pixEnabled"
                      checked={configPagamento.pixEnabled}
                      onChange={(e) => setConfigPagamento(prev => ({ ...prev, pixEnabled: e.target.checked }))}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor="pixEnabled" className="ml-2 block text-sm text-gray-700">
                      🔴 PIX (Pagamento instantâneo)
                    </label>
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="creditCardEnabled"
                      checked={configPagamento.creditCardEnabled}
                      onChange={(e) => setConfigPagamento(prev => ({ ...prev, creditCardEnabled: e.target.checked }))}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor="creditCardEnabled" className="ml-2 block text-sm text-gray-700">
                      💳 Cartão de Crédito
                    </label>
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="boletoEnabled"
                      checked={configPagamento.boletoEnabled}
                      onChange={(e) => setConfigPagamento(prev => ({ ...prev, boletoEnabled: e.target.checked }))}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor="boletoEnabled" className="ml-2 block text-sm text-gray-700">
                      🏦 Boleto Bancário
                    </label>
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="transferEnabled"
                      checked={configPagamento.transferEnabled}
                      onChange={(e) => setConfigPagamento(prev => ({ ...prev, transferEnabled: e.target.checked }))}
                      className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    />
                    <label htmlFor="transferEnabled" className="ml-2 block text-sm text-gray-700">
                      🏧 Transferência Bancária
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Configurações de Email */}
            {activeTab === 'email' && (
              <div className="space-y-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Configurações de Email</h2>
                
                <div className="flex items-center mb-4">
                  <input
                    type="checkbox"
                    id="emailEnabled"
                    checked={configEmail.emailEnabled}
                    onChange={(e) => setConfigEmail(prev => ({ ...prev, emailEnabled: e.target.checked }))}
                    className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                  />
                  <label htmlFor="emailEnabled" className="ml-2 block text-sm text-gray-700">
                    📧 Habilitar envio de emails
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Servidor SMTP
                    </label>
                    <input
                      type="text"
                      value={configEmail.smtpHost}
                      onChange={(e) => setConfigEmail(prev => ({ ...prev, smtpHost: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="smtp.gmail.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Porta SMTP
                    </label>
                    <input
                      type="number"
                      value={configEmail.smtpPort}
                      onChange={(e) => setConfigEmail(prev => ({ ...prev, smtpPort: parseInt(e.target.value) || 587 }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Usuário SMTP
                    </label>
                    <input
                      type="text"
                      value={configEmail.smtpUser}
                      onChange={(e) => setConfigEmail(prev => ({ ...prev, smtpUser: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="usuario@gmail.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Senha SMTP
                    </label>
                    <input
                      type="password"
                      value={configEmail.smtpPassword}
                      onChange={(e) => setConfigEmail(prev => ({ ...prev, smtpPassword: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email de Envio
                    </label>
                    <input
                      type="email"
                      value={configEmail.fromEmail}
                      onChange={(e) => setConfigEmail(prev => ({ ...prev, fromEmail: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="noreply@sortenojogo.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nome de Envio
                    </label>
                    <input
                      type="text"
                      value={configEmail.fromName}
                      onChange={(e) => setConfigEmail(prev => ({ ...prev, fromName: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="Sorte no Jogo"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Save Button */}
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
            <div className="flex justify-end">
              <button
                onClick={salvarConfiguracoes}
                disabled={saving}
                className="bg-indigo-600 text-white px-6 py-2 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? 'Salvando...' : 'Salvar Configurações'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}