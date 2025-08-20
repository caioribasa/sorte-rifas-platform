'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';

export default function NovaRifaPage() {
  const { user } = useAuth();
  const router = useRouter();
  
  const [formData, setFormData] = useState({
    titulo: '',
    descricao: '',
    preco: '',
    totalNumeros: '',
    dataSorteio: '',
    dataLimiteCompra: '',
    permitirEscolherNumero: true,
    limiteNumerosPorPessoa: '5'
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);

  // Redireciona se não for organizador ou admin
  if (!user || (user.tipo !== 'organizador' && user.tipo !== 'admin')) {
    router.push('/login');
    return null;
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      const checkbox = e.target as HTMLInputElement;
      setFormData(prev => ({
        ...prev,
        [name]: checkbox.checked
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Evitar múltiplos submits
    if (loading) return;
    
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      // Validações
      if (new Date(formData.dataSorteio) <= new Date()) {
        throw new Error('Data do sorteio deve ser futura');
      }
      
      if (new Date(formData.dataLimiteCompra) >= new Date(formData.dataSorteio)) {
        throw new Error('Data limite de compra deve ser anterior ao sorteio');
      }

      if (parseInt(formData.totalNumeros) < 10 || parseInt(formData.totalNumeros) > 10000) {
        throw new Error('Total de números deve estar entre 10 e 10.000');
      }

      // Preparar dados para envio
      const rifaData = {
        titulo: formData.titulo,
        descricao: formData.descricao,
        preco: parseFloat(formData.preco),
        totalNumeros: parseInt(formData.totalNumeros),
        dataSorteio: formData.dataSorteio,
        dataLimiteCompra: formData.dataLimiteCompra,
        permitirEscolherNumero: formData.permitirEscolherNumero,
        limiteNumerosPorPessoa: parseInt(formData.limiteNumerosPorPessoa)
      };

      // Criar rifa
      const response = await api.post('/rifas', rifaData);
      const rifaId = response.data.rifa.id;

      // Upload da imagem se fornecida
      if (imageFile) {
        const formDataUpload = new FormData();
        formDataUpload.append('imagem', imageFile);
        
        await api.post(`/rifas/${rifaId}/imagem`, formDataUpload, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
      }

      // Mostrar mensagem de sucesso e aguardar antes de redirecionar
      setSuccess('Rifa criada com sucesso!');
      
      // Aguardar 2 segundos antes de redirecionar para a página de rifas
      setTimeout(() => {
        router.push('/rifas');
      }, 2000);
      
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Erro ao criar rifa');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Criar Nova Rifa</h1>
            <p className="text-gray-600 mt-2">Preencha as informações abaixo para criar sua rifa</p>
          </div>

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

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Informações Básicas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label htmlFor="titulo" className="block text-sm font-medium text-gray-700 mb-2">
                  Título da Rifa *
                </label>
                <input
                  type="text"
                  id="titulo"
                  name="titulo"
                  required
                  value={formData.titulo}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Ex: Rifa do Notebook Gamer"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="descricao" className="block text-sm font-medium text-gray-700 mb-2">
                  Descrição *
                </label>
                <textarea
                  id="descricao"
                  name="descricao"
                  required
                  rows={4}
                  value={formData.descricao}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Descreva detalhadamente o prêmio e as regras da rifa..."
                />
              </div>

              <div>
                <label htmlFor="preco" className="block text-sm font-medium text-gray-700 mb-2">
                  Preço por Número (R$) *
                </label>
                <input
                  type="number"
                  id="preco"
                  name="preco"
                  required
                  min="0.01"
                  step="0.01"
                  value={formData.preco}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="10.00"
                />
              </div>

              <div>
                <label htmlFor="totalNumeros" className="block text-sm font-medium text-gray-700 mb-2">
                  Total de Números *
                </label>
                <input
                  type="number"
                  id="totalNumeros"
                  name="totalNumeros"
                  required
                  min="10"
                  max="10000"
                  value={formData.totalNumeros}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="100"
                />
              </div>

              <div>
                <label htmlFor="dataLimiteCompra" className="block text-sm font-medium text-gray-700 mb-2">
                  Data Limite para Compra *
                </label>
                <input
                  type="datetime-local"
                  id="dataLimiteCompra"
                  name="dataLimiteCompra"
                  required
                  value={formData.dataLimiteCompra}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>

              <div>
                <label htmlFor="dataSorteio" className="block text-sm font-medium text-gray-700 mb-2">
                  Data e Hora do Sorteio *
                </label>
                <input
                  type="datetime-local"
                  id="dataSorteio"
                  name="dataSorteio"
                  required
                  value={formData.dataSorteio}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Configurações */}
            <div className="border-t pt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Configurações</h3>
              
              <div className="space-y-4">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="permitirEscolherNumero"
                    name="permitirEscolherNumero"
                    checked={formData.permitirEscolherNumero}
                    onChange={handleInputChange}
                    className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                  />
                  <label htmlFor="permitirEscolherNumero" className="ml-2 block text-sm text-gray-700">
                    Permitir que participantes escolham números específicos
                  </label>
                </div>

                <div>
                  <label htmlFor="limiteNumerosPorPessoa" className="block text-sm font-medium text-gray-700 mb-2">
                    Limite de números por pessoa
                  </label>
                  <input
                    type="number"
                    id="limiteNumerosPorPessoa"
                    name="limiteNumerosPorPessoa"
                    min="0"
                    value={formData.limiteNumerosPorPessoa}
                    onChange={handleInputChange}
                    className="w-32 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="0 = sem limite"
                  />
                  <p className="text-xs text-gray-500 mt-1">0 = sem limite de números por pessoa</p>
                </div>
              </div>
            </div>

            {/* Upload de Imagem */}
            <div className="border-t pt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Imagem do Prêmio</h3>
              
              <div className="space-y-4">
                <input
                  type="file"
                  id="imagem"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                />
                <p className="text-xs text-gray-500 mt-1">
                  📸 Formatos aceitos: JPG, PNG, GIF | Tamanho máximo: 5MB | Resolução recomendada: 800x600 pixels
                </p>
                
                {previewImage && (
                  <div className="mt-4">
                    <p className="text-sm font-medium text-gray-700 mb-2">Preview:</p>
                    <img
                      src={previewImage}
                      alt="Preview"
                      className="max-w-xs h-auto rounded-lg border border-gray-300"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Botões */}
            <div className="flex justify-end space-x-4 pt-6 border-t">
              <button
                type="button"
                onClick={() => router.back()}
                className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Criando...' : 'Criar Rifa'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}