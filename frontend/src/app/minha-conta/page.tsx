'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

interface UserProfile {
  id: string;
  nome: string;
  email: string;
  telefone?: string;
  tipo: string;
}

interface UserStats {
  rifasParticipadas: number;
  rifasGanhas: number;
  totalNumeros: number;
  totalGasto: number;
  percentualVitorias: string;
}

export default function MinhaContaPage() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    nome: '',
    telefone: ''
  });

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }
    
    carregarDados();
  }, [user, router]);

  const carregarDados = async () => {
    try {
      // Carregar perfil
      const profileResponse = await api.get('/auth/me');
      setProfile(profileResponse.data.user);
      setFormData({
        nome: profileResponse.data.user.nome,
        telefone: profileResponse.data.user.telefone || ''
      });

      // Carregar estatísticas se for participante
      if (user?.tipo === 'participante') {
        try {
          const statsResponse = await api.get('/participantes/estatisticas');
          setStats(statsResponse.data);
        } catch (error) {
          console.log('Estatísticas não disponíveis');
        }
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      await api.put('/auth/profile', formData);
      setProfile(prev => prev ? { ...prev, ...formData } : null);
      setEditing(false);
    } catch (error) {
      console.error('Erro ao atualizar perfil:', error);
      alert('Erro ao atualizar perfil');
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
          <p className="mt-4 text-gray-600">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Erro ao carregar perfil</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Minha Conta</h1>
          <p className="text-gray-600 mt-2">Gerencie suas informações pessoais</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Perfil */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold">Informações Pessoais</h2>
                <button
                  onClick={() => editing ? handleSave() : setEditing(true)}
                  className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700"
                >
                  {editing ? 'Salvar' : 'Editar'}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nome
                  </label>
                  {editing ? (
                    <input
                      type="text"
                      value={formData.nome}
                      onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  ) : (
                    <p className="py-2 text-gray-900">{profile.nome}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email
                  </label>
                  <p className="py-2 text-gray-900">{profile.email}</p>
                  <p className="text-xs text-gray-500">Email não pode ser alterado</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Telefone
                  </label>
                  {editing ? (
                    <input
                      type="tel"
                      value={formData.telefone}
                      onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="(11) 99999-9999"
                    />
                  ) : (
                    <p className="py-2 text-gray-900">{profile.telefone || 'Não informado'}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tipo de Conta
                  </label>
                  <p className="py-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800 capitalize">
                      {profile.tipo}
                    </span>
                  </p>
                </div>
              </div>

              {editing && (
                <div className="mt-6 flex gap-4">
                  <button
                    onClick={handleSave}
                    className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
                  >
                    Salvar Alterações
                  </button>
                  <button
                    onClick={() => setEditing(false)}
                    className="bg-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-400"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Estatísticas (só para participantes) */}
            {user?.tipo === 'participante' && stats && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold mb-4">Minhas Estatísticas</h3>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Rifas Participadas:</span>
                    <span className="font-semibold">{stats.rifasParticipadas}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Rifas Ganhas:</span>
                    <span className="font-semibold text-green-600">{stats.rifasGanhas}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Números Comprados:</span>
                    <span className="font-semibold">{stats.totalNumeros}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Gasto:</span>
                    <span className="font-semibold">R$ {stats.totalGasto.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Taxa de Sucesso:</span>
                    <span className="font-semibold text-blue-600">{stats.percentualVitorias}%</span>
                  </div>
                </div>
              </div>
            )}

            {/* Ações Rápidas */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold mb-4">Ações Rápidas</h3>
              <div className="space-y-3">
                <button
                  onClick={() => router.push('/dashboard')}
                  className="w-full text-left px-4 py-2 rounded-md hover:bg-gray-50 flex items-center"
                >
                  <span>📊</span>
                  <span className="ml-2">Dashboard</span>
                </button>
                
                {user?.tipo === 'participante' && (
                  <button
                    onClick={() => router.push('/rifas')}
                    className="w-full text-left px-4 py-2 rounded-md hover:bg-gray-50 flex items-center"
                  >
                    <span>🎯</span>
                    <span className="ml-2">Ver Rifas</span>
                  </button>
                )}

                {(user?.tipo === 'organizador' || user?.tipo === 'admin') && (
                  <button
                    onClick={() => router.push('/rifas/nova')}
                    className="w-full text-left px-4 py-2 rounded-md hover:bg-gray-50 flex items-center"
                  >
                    <span>➕</span>
                    <span className="ml-2">Nova Rifa</span>
                  </button>
                )}

                <hr className="my-2" />
                
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-2 rounded-md hover:bg-red-50 text-red-600 flex items-center"
                >
                  <span>🚪</span>
                  <span className="ml-2">Sair</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}