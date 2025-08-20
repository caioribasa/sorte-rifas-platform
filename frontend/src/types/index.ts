export interface User {
  id: string;
  nome: string;
  email: string;
  tipo: 'admin' | 'organizador' | 'participante';
  telefone?: string;
}

export interface Rifa {
  _id: string;
  titulo: string;
  descricao: string;
  preco: number;
  totalNumeros: number;
  numerosVendidos: {
    numero: number;
    participante: string;
    dataCompra: string;
  }[];
  premios: {
    posicao: number;
    descricao: string;
    valor: number;
  }[];
  imagem?: string;
  dataSorteio: string;
  dataLimiteCompra: string;
  status: 'ativa' | 'encerrada' | 'sorteada' | 'cancelada';
  organizador: {
    _id: string;
    nome: string;
    telefone?: string;
  };
  numerosSorteados: {
    posicao: number;
    numero: number;
    participante: string;
  }[];
  configuracoes: {
    permitirEscolherNumero: boolean;
    limiteNumerosPorPessoa: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: User;
}

export interface ApiResponse<T> {
  data?: T;
  message: string;
  error?: string;
}