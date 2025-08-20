# 📋 Guia de Instalação - Sorte no Jogo

## Pré-requisitos

- Node.js 18+ instalado
- MongoDB instalado e rodando
- Git (opcional)

## Instalação

### 1. Clone/Baixe o Projeto

```bash
git clone <seu-repositorio>
cd sorte-no-jogo
```

### 2. Configurar Backend

```bash
cd backend
npm install

# Copiar arquivo de exemplo das variáveis de ambiente
cp .env.example .env

# Editar o arquivo .env com suas configurações
# PORT=3001
# MONGODB_URI=mongodb://localhost:27017/sorte-no-jogo
# JWT_SECRET=seu_jwt_secret_muito_seguro_aqui
# NODE_ENV=development
```

### 3. Configurar Frontend

```bash
cd ../frontend
npm install

# Copiar arquivo de exemplo das variáveis de ambiente
cp .env.local.example .env.local

# Editar o arquivo .env.local
# NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

### 4. Configurar MongoDB

Certifique-se que o MongoDB está rodando na porta padrão (27017) ou configure a URL correta no arquivo `.env` do backend.

## Executar o Projeto

### Terminal 1 - Backend
```bash
cd backend
npm run dev
```

### Terminal 2 - Frontend
```bash
cd frontend
npm run dev
```

## Acessar a Aplicação

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Teste da API**: http://localhost:3001/api/health

## Primeiro Acesso

1. Acesse http://localhost:3000
2. Clique em "Cadastrar" para criar sua conta
3. Para ter acesso de organizador/admin, você pode:
   - Editar diretamente no banco de dados
   - Ou modificar o tipo no código durante o cadastro

## Troubleshooting

### Erro de Conexão com MongoDB
- Verifique se o MongoDB está rodando
- Confirme a string de conexão no `.env`

### Erro de CORS
- Verifique se as URLs estão corretas nos arquivos `.env`
- Backend e frontend devem estar rodando nas portas corretas

### Erro de Token
- Limpe o localStorage do navegador
- Faça login novamente