import { useState, useEffect, useMemo } from "react";
import { 
  Typography, Paper, Stack, Box, Button 
} from "@mui/material";
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid 
} from "recharts";

export default function Dashboard() {
  const [totais, setTotais] = useState({
    produtos: 0,
    pedidosPendentes: 0,
    administradores: 0,
    operadores: 0,
    estoqueBaixoCount: 0,
  });

  const [rawMovimentacoes, setRawMovimentacoes] = useState([]);
  const [semanaOffset, setSemanaOffset] = useState(0); // 0 = semana atual, -1 = semana anterior, etc.
  const [produtosEstoqueBaixo, setProdutosEstoqueBaixo] = useState([]);

  useEffect(() => {
    // Busca dados em paralelo das rotas existentes
    Promise.all([
      fetch("http://localhost:3000/products").then((res) => res.json()),
      fetch("http://localhost:3000/orders").then((res) => res.json()),
      fetch("http://localhost:3000/users/stats").then((res) => res.json()),
      fetch("http://localhost:3000/movements").then((res) => res.json()),
    ])
      .then(([produtos, pedidos, userStats, movimentacoes]) => {
        // 1. Pedidos pendentes
        const pendentes = Array.isArray(pedidos)
          ? pedidos.filter(
              (p) =>
                p.status?.toLowerCase() === "pendente" ||
                p.status?.toLowerCase() === "pending"
            ).length
          : 0;

        // 2. Produtos com estoque baixo (<= 3 unidades)
        const limiteEstoqueBaixo = 3;
        const prodsBaixos = Array.isArray(produtos)
          ? produtos.filter((p) => p.stock <= limiteEstoqueBaixo)
          : [];

        setProdutosEstoqueBaixo(prodsBaixos);

        setTotais({
          produtos: Array.isArray(produtos) ? produtos.length : 0,
          pedidosPendentes: pendentes,
          administradores: userStats.admins || 0,
          operadores: userStats.operators || 0,
          estoqueBaixoCount: prodsBaixos.length,
        });

        // 3. Salvar movimentações brutas para manipulação dinâmica da semana
        if (Array.isArray(movimentacoes)) {
          setRawMovimentacoes(movimentacoes);
        }
      })
      .catch((err) => console.error("Erro ao carregar dados do Dashboard:", err));
  }, []);

  // Processa dinamicamente a semana selecionada (dados do gráfico, pico, hoje e maior giro do período)
  const { dadosSemana, semanaLabel, diaPico, movimentacoesHoje, produtoMaiorGiroSemana, maiorBarraSemana } = useMemo(() => {
    const hoje = new Date();
    const diaDaSemana = hoje.getDay(); // 0 (Dom) a 6 (Sáb)
    
    // Domingo da semana atual
    const domingoAtual = new Date(hoje);
    domingoAtual.setDate(hoje.getDate() - diaDaSemana);
    domingoAtual.setHours(0, 0, 0, 0);

    // Domingo da semana ajustado pelo offset de navegação
    const domingoAlvo = new Date(domingoAtual);
    domingoAlvo.setDate(domingoAtual.getDate() + (semanaOffset * 7));

    const sabadoAlvo = new Date(domingoAlvo);
    sabadoAlvo.setDate(domingoAlvo.getDate() + 6);
    sabadoAlvo.setHours(23, 59, 59, 999);

    const labelInicio = domingoAlvo.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
    const labelFim = sabadoAlvo.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
    const semanaLabelText = `${labelInicio} a ${labelFim}`;

    // Gerar os 7 dias (Domingo a Sábado) do período selecionado
    const diasMap = {};
    const diasArr = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(domingoAlvo);
      d.setDate(domingoAlvo.getDate() + i);
      const dataStr = d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
      diasMap[dataStr] = { data: dataStr, entradas: 0, saidas: 0, totalMov: 0 };
      diasArr.push(diasMap[dataStr]);
    }

    let maiorMovimentoPico = -1;
    let nomeDiaPico = "Nenhum";
    let movHojeCount = 0;
    let maxBarra = 0;
    const hojeStr = hoje.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
    const giroSemanaMap = {};

    rawMovimentacoes.forEach((mov) => {
      const dataObj = new Date(mov.createdAt);
      
      // Filtra apenas movimentações que caem exatamente dentro da semana selecionada (Domingo a Sábado)
      if (dataObj >= domingoAlvo && dataObj <= sabadoAlvo) {
        const dataStr = dataObj.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
        const qtd = mov.quantity || 0;
        const tipo = mov.type?.toLowerCase();

        if (diasMap[dataStr]) {
          if (tipo === "entrada") {
            diasMap[dataStr].entradas += qtd;
          } else if (tipo === "saida" || tipo === "saída") {
            diasMap[dataStr].saidas += qtd;
            const prodName = mov.product?.name || "Produto Removido";
            giroSemanaMap[prodName] = (giroSemanaMap[prodName] || 0) + qtd;
          }
          diasMap[dataStr].totalMov = diasMap[dataStr].entradas + diasMap[dataStr].saidas;
        }
      }
    });

    diasArr.forEach(d => {
      if (d.totalMov > maiorMovimentoPico) {
        maiorMovimentoPico = d.totalMov;
        nomeDiaPico = `${d.data} (${d.totalMov} mov.)`;
      }
      // Considera apenas o maior valor individual entre entradas e saídas (se empatarem, ambos atingem esse mesmo topo)
      const maiorBarraDoDia = Math.max(d.entradas, d.saidas);
      if (maiorBarraDoDia > maxBarra) {
        maxBarra = maiorBarraDoDia;
      }
      if (d.data === hojeStr && semanaOffset === 0) {
        movHojeCount = d.totalMov;
      }
    });

    // Encontrar o produto com maior saída na semana
    const giroOrdenado = Object.entries(giroSemanaMap)
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total);

    const topGiro = giroOrdenado.length > 0 ? giroOrdenado[0] : null;

    return {
      dadosSemana: diasArr,
      semanaLabel: semanaLabelText,
      diaPico: { label: maiorMovimentoPico > 0 ? nomeDiaPico : "Nenhum", total: maiorMovimentoPico },
      movimentacoesHoje: movHojeCount,
      produtoMaiorGiroSemana: topGiro,
      maiorBarraSemana: maxBarra
    };
  }, [rawMovimentacoes, semanaOffset]);

  // Baseia-se na maior barra individual (entradas ou saídas) e adiciona sobra de ~500 arredondada para centena
  const tetoEixoY = useMemo(() => {
    if (maiorBarraSemana <= 0) return 500;
    return Math.ceil((maiorBarraSemana + 500) / 100) * 100;
  }, [maiorBarraSemana]);

  return (
    <Box sx={{ p: 2 }}>
      <Typography variant="h4" sx={{ mb: 3, fontWeight: "bold" }}>
        Painel de Controle do Galpão
      </Typography>

      {/* CARDS DE RESUMO SUPERIOR */}
      <Stack direction="row" spacing={3} useFlexGap flexWrap="wrap" sx={{ mb: 4 }}>
        {/* TOTAL PRODUTOS */}
        <Paper elevation={2} sx={{ p: 3, minWidth: 150, textAlign: "center", borderRadius: 3, flex: 1 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Total Produtos</Typography>
          <Typography variant="h4" sx={{ fontWeight: "bold" }}>{totais.produtos}</Typography>
        </Paper>

        {/* ESTOQUE BAIXO */}
        <Paper 
          elevation={2} 
          sx={{ 
            p: 3, 
            minWidth: 150, 
            textAlign: "center", 
            borderRadius: 3, 
            flex: 1, 
            bgcolor: "#fff"
          }}
        >
          <Typography variant="body2" color="error.main" sx={{ mb: 1, fontWeight: 'bold' }}>
            Estoque Baixo (≤ 3)
          </Typography>
          <Typography variant="h4" sx={{ fontWeight: "bold", color: "error.main" }}>
            {totais.estoqueBaixoCount}
          </Typography>
        </Paper>

        {/* PEDIDOS PENDENTES */}
        <Paper elevation={2} sx={{ p: 3, minWidth: 150, textAlign: "center", borderRadius: 3, flex: 1 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Pedidos Pendentes</Typography>
          <Typography variant="h4" sx={{ fontWeight: "bold" }}>{totais.pedidosPendentes}</Typography>
        </Paper>

        {/* ADMINISTRADORES */}
        <Paper elevation={2} sx={{ p: 3, minWidth: 150, textAlign: "center", borderRadius: 3, flex: 1 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Administradores</Typography>
          <Typography variant="h4" sx={{ fontWeight: "bold", color: "#3b82f6" }}>{totais.administradores}</Typography>
        </Paper>

        {/* OPERADORES */}
        <Paper elevation={2} sx={{ p: 3, minWidth: 150, textAlign: "center", borderRadius: 3, flex: 1 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Operadores</Typography>
          <Typography variant="h4" sx={{ fontWeight: "bold", color: "#10b981" }}>{totais.operadores}</Typography>
        </Paper>
      </Stack>

      {/* SEÇÃO DE GRÁFICO UNIFICADO DE MOVIMENTAÇÕES NA SEMANA */}
      <Paper elevation={3} sx={{ p: 3, borderRadius: 3, mb: 4 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mb: 2 }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
              Fluxo de Movimentações na Semana ({semanaLabel})
            </Typography>
            
            {/* MÉTRICAS INTEGRADAS NO CARD DO GRÁFICO */}
            <Stack direction="row" spacing={3} sx={{ mt: 1, flexWrap: 'wrap' }}>
              <Typography variant="body2" color="text.secondary">
                📅 <strong>Movimentações hoje:</strong> {movimentacoesHoje} mov.
              </Typography>
              <Typography variant="body2" color="text.secondary">
                ⚡ <strong>Dia de Maior Pico no Período:</strong> {diaPico.label}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                🔥 <strong>Maior Giro na Semana:</strong> {produtoMaiorGiroSemana ? `${produtoMaiorGiroSemana.name} (${produtoMaiorGiroSemana.total} unidades)` : "Nenhuma saída"}
              </Typography>
            </Stack>
          </Box>

          {/* BOTÕES DE NAVEGAÇÃO ENTRE SEMANAS CENTRALIZADOS */}
          <Box sx={{ display: 'flex', justifyContent: 'center', pt: 1 }}>
            <Stack direction="row" spacing={1}>
              <Button 
                variant="outlined" 
                size="small"
                onClick={() => setSemanaOffset(prev => prev - 1)}
              >
                ◀ Semana Anterior
              </Button>
              <Button 
                variant="outlined" 
                size="small"
                disabled={semanaOffset === 0}
                onClick={() => setSemanaOffset(prev => prev + 1)}
              >
                Próxima Semana ▶
              </Button>
            </Stack>
          </Box>
        </Box>

        <Box sx={{ width: "100%", height: 320 }}>
          {dadosSemana.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dadosSemana}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="data" />
                <YAxis domain={[0, tetoEixoY]} />

                {/* TOOLTIP PERSONALIZADO COM TOTAL DE MOVIMENTAÇÕES */}
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const dados = payload[0].payload;

                      return (
                        <Paper
                          elevation={3}
                          sx={{
                            p: 1.5,
                            bgcolor: "#fff",
                            border: "1px solid #ddd"
                          }}
                        >
                          <Typography variant="body2" sx={{ mb: 0.5, fontWeight: "bold" }}>
                            {label}
                          </Typography>

                          <Typography variant="body2" sx={{ color: "#10b981" }}>
                            Entradas (+): {dados.entradas}
                          </Typography>

                          <Typography variant="body2" sx={{ color: "#ef4444" }}>
                            Saídas (-): {dados.saidas}
                          </Typography>

                          <Typography variant="body2" sx={{ mt: 0.5, fontWeight: "bold" }}>
                            Total de movimentações: {dados.totalMov}
                          </Typography>
                        </Paper>
                      );
                    }

                    return null;
                  }}
                />

                <Legend />
                <Bar dataKey="entradas" fill="#10b981" name="Entradas (+)" />
                <Bar dataKey="saidas" fill="#ef4444" name="Saídas (-)" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <Box sx={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
              <Typography color="text.secondary">Nenhuma movimentação registrada nesta semana.</Typography>
            </Box>
          )}
        </Box>
      </Paper>
    </Box>
  );
}