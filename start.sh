#!/bin/bash

echo "🚀 Iniciando Sistema de Rifas - Sorte no Jogo"
echo "============================================"

# Verificar se MongoDB está rodando
echo "📊 Verificando MongoDB..."
if pgrep mongod > /dev/null; then
    echo "✅ MongoDB está rodando"
else
    echo "❌ MongoDB não está rodando. Execute:"
    echo "   sudo systemctl start mongod"
    exit 1
fi

# Função para iniciar backend
start_backend() {
    echo "🔧 Iniciando Backend (porta 3001)..."
    cd backend
    npm run dev &
    BACKEND_PID=$!
    cd ..
    echo "✅ Backend iniciado (PID: $BACKEND_PID)"
}

# Função para iniciar frontend  
start_frontend() {
    echo "🎨 Iniciando Frontend (porta 3000)..."
    cd frontend
    npm run dev &
    FRONTEND_PID=$!
    cd ..
    echo "✅ Frontend iniciado (PID: $FRONTEND_PID)"
}

# Iniciar serviços
start_backend
sleep 3
start_frontend

echo ""
echo "🎉 Sistema iniciado com sucesso!"
echo "📱 Frontend: http://localhost:3000"
echo "🔌 Backend: http://localhost:3001"
echo "📋 API Health: http://localhost:3001/api/health"
echo ""
echo "Para parar os serviços, pressione Ctrl+C"

# Aguardar interrupção
wait