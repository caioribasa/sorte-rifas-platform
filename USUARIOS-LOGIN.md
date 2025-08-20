# 👥 Usuários de Login - Sorte no Jogo

## 🔑 Credenciais de Acesso

### 👑 Administrador
- **Email:** `admin@sorteno.jogo`
- **Senha:** `admin123456`
- **Tipo:** `admin`
- **Acesso:** Dashboard completo, gerenciamento de usuários, relatórios de segurança

### 👤 Organizador de Rifas
- **Email:** `organizador@test.com`
- **Senha:** `123456`
- **Tipo:** `organizador`
- **Acesso:** Criar rifas, gerenciar próprias rifas, sortear rifas

### 🎯 Participante
- **Email:** `participante@test.com`
- **Senha:** `123456`
- **Tipo:** `participante`
- **Acesso:** Comprar números de rifas, visualizar participações

## 🌐 Como Acessar

1. **Acesse o sistema:** `http://localhost:3002`
2. **Clique em "Entrar"** ou acesse diretamente: `http://localhost:3002/login`
3. **Digite uma das credenciais acima**
4. **Faça login** e será redirecionado para o dashboard

## 🎯 Rifas de Demonstração Criadas

O sistema já possui **5 rifas de exemplo**:
- 🖥️ **Notebook Gamer Dell G15** - R$ 15,00 (100 números)
- 📱 **iPhone 15 Pro Max 256GB** - R$ 25,00 (200 números)  
- 🎮 **PlayStation 5 + 2 Controles** - R$ 20,00 (150 números)
- 📺 **Smart TV 55" Samsung QLED 4K** - R$ 12,00 (250 números)
- 🥩 **Kit Churrasco Premium** - R$ 8,00 (80 números)

## 📱 Funcionalidades por Tipo de Usuário

### Administrador
- ✅ Dashboard completo com estatísticas
- ✅ Visualizar todas as rifas do sistema
- ✅ Gerenciar usuários e permissões
- ✅ Acessar relatórios de segurança
- ✅ Monitorar logs e atividades
- ✅ Sortear qualquer rifa

### Organizador
- ✅ Dashboard pessoal com rifas criadas
- ✅ Criar novas rifas com upload de imagem
- ✅ Gerenciar rifas próprias
- ✅ Sortear rifas automaticamente
- ✅ Ver relatórios detalhados de vendas
- ✅ Visualizar números vendidos e participantes

### Participante
- ✅ Dashboard de participações
- ✅ Comprar números específicos ou aleatórios
- ✅ Visualizar rifas participadas
- ✅ Acompanhar resultados de sorteios
- ✅ Histórico de compras e gastos

## 🆕 Cadastrar Novo Usuário

Também é possível criar uma conta nova em:
- `http://localhost:3002/cadastro`

Escolha entre:
- **Participante:** Para comprar números de rifas
- **Organizador de Rifas:** Para criar e gerenciar rifas

## 🔒 Segurança

O sistema possui:
- ✅ Autenticação JWT
- ✅ Senhas criptografadas
- ✅ Controle de sessões
- ✅ Proteção CSRF
- ✅ Rate limiting
- ✅ Logs de segurança

## 🚀 Páginas Principais do Sistema

### Páginas Públicas
- 🏠 **Home:** `http://localhost:3002/` - Página inicial
- 📋 **Rifas:** `http://localhost:3002/rifas` - Lista todas as rifas
- 🔐 **Login:** `http://localhost:3002/login` - Página de login
- 📝 **Cadastro:** `http://localhost:3002/cadastro` - Criar conta

### Páginas Autenticadas
- 📊 **Dashboard:** `http://localhost:3002/dashboard` - Painel principal
- ➕ **Nova Rifa:** `http://localhost:3002/rifas/nova` - Criar rifa (organizadores)
- 🎯 **Rifa Específica:** `http://localhost:3002/rifas/[id]` - Detalhes e compra

## 🔧 APIs Principais Testadas

### Autenticação
- ✅ `POST /api/auth/login` - Login de usuários
- ✅ `POST /api/auth/register` - Cadastro de usuários
- ✅ `GET /api/auth/me` - Verificar token

### Rifas
- ✅ `GET /api/rifas` - Listar rifas
- ✅ `GET /api/rifas/:id` - Detalhes da rifa
- ✅ `POST /api/rifas` - Criar rifa
- ✅ `POST /api/rifas/:id/comprar` - Comprar números
- ✅ `POST /api/rifas/:id/sortear` - Sortear rifa
- ✅ `GET /api/rifas/minhas` - Rifas do organizador

### Participantes
- ✅ `GET /api/participantes/minhas-rifas` - Rifas do participante
- ✅ `GET /api/participantes/estatisticas` - Estatísticas do participante

---

**🎲 Sistema Sorte no Jogo - Totalmente Funcional e Pronto para Usar!**

> **Status:** ✅ Backend funcionando | ✅ Frontend funcionando | ✅ Banco conectado | ✅ Segurança ativa