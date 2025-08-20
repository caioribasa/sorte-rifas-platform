# 📡 Documentação da API

Base URL: `http://localhost:3001/api`

## Autenticação

Todas as rotas protegidas requerem o header:
```
Authorization: Bearer <token>
```

## Endpoints

### 🔐 Autenticação (`/auth`)

#### POST `/auth/register`
Registrar novo usuário

**Body:**
```json
{
  "nome": "João Silva",
  "email": "joao@email.com",
  "senha": "123456",
  "telefone": "(11) 99999-9999",
  "tipo": "participante" // opcional: participante, organizador, admin
}
```

#### POST `/auth/login`
Fazer login

**Body:**
```json
{
  "email": "joao@email.com",
  "senha": "123456"
}
```

#### GET `/auth/me`
Obter dados do usuário atual (requer autenticação)

### 🎲 Rifas (`/rifas`)

#### GET `/rifas`
Listar rifas públicas

**Query Params:**
- `status`: ativa, encerrada, sorteada, cancelada (default: ativa)
- `page`: número da página (default: 1)
- `limit`: itens por página (default: 10)

#### GET `/rifas/:id`
Obter detalhes de uma rifa específica

#### POST `/rifas`
Criar nova rifa (requer auth + organizador)

**Body (multipart/form-data):**
```json
{
  "titulo": "Rifa do Carro",
  "descricao": "Descrição da rifa",
  "preco": 10.00,
  "totalNumeros": 100,
  "dataSorteio": "2024-12-31T20:00:00Z",
  "dataLimiteCompra": "2024-12-30T23:59:59Z",
  "premios": "[{\"posicao\":1,\"descricao\":\"Carro 0km\",\"valor\":50000}]",
  "configuracoes": "{\"permitirEscolherNumero\":true,\"limiteNumerosPorPessoa\":5}",
  "imagem": "arquivo-imagem" // opcional
}
```

#### POST `/rifas/:id/comprar`
Comprar números da rifa (requer auth)

**Body:**
```json
{
  "numeros": [1, 5, 10, 23]
}
```

#### POST `/rifas/:id/sortear`
Sortear rifa (requer auth + ser organizador da rifa)

#### GET `/rifas/:id/numeros-disponiveis`
Obter números disponíveis para compra

### 👤 Participantes (`/participantes`)

#### GET `/participantes/minhas-rifas`
Obter rifas que o usuário participa (requer auth)

#### GET `/participantes/estatisticas`
Obter estatísticas do participante (requer auth)

## Status Codes

- `200`: Sucesso
- `201`: Criado com sucesso
- `400`: Dados inválidos
- `401`: Não autorizado
- `403`: Acesso negado
- `404`: Não encontrado
- `500`: Erro interno do servidor

## Exemplos de Resposta

### Sucesso
```json
{
  "message": "Operação realizada com sucesso",
  "data": { /* dados */ }
}
```

### Erro
```json
{
  "message": "Descrição do erro",
  "error": "Detalhes técnicos"
}
```