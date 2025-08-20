# Sorte no Jogo - Sistema de Rifas

Sistema completo para gerenciamento de rifas online com frontend e backend.

## Estrutura do Projeto

```
sorte-no-jogo/
├── backend/          # API REST (Node.js + Express + MongoDB)
├── frontend/         # Interface web (Next.js + React)
├── docs/            # Documentação
└── README.md
```

## Funcionalidades Principais

### Backend (API)
- Autenticação e autorização
- CRUD de rifas
- Gerenciamento de participantes
- Sistema de sorteios
- Relatórios e estatísticas
- Upload de imagens

### Frontend (Web)
- Dashboard administrativo
- Página pública das rifas
- Sistema de compra de números
- Área do participante
- Interface responsiva

## Tecnologias

- **Backend**: Node.js, Express, MongoDB, JWT
- **Frontend**: Next.js, React, Tailwind CSS
- **Database**: MongoDB
- **Authentication**: JWT

## Como Executar

### Backend
```bash
cd backend
npm install
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Desenvolvimento

Cada pasta (backend/frontend) possui seu próprio package.json e pode ser desenvolvida independentemente.