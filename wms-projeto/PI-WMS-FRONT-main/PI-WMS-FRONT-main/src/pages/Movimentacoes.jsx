import { useState, useEffect } from "react";
import {
  Typography, Paper, Button, TextField, Select, MenuItem,
  InputLabel, FormControl, Stack, Table, TableHead,
  TableRow, TableCell, TableBody, Alert, Box, Pagination
} from "@mui/material";

export default function Movimentacoes() {
  const [produtos, setProdutos] = useState([]);
  const [historico, setHistorico] = useState([]); 
  const [listaUsuarios, setListaUsuarios] = useState([]);
  
  // Estados do formulário de cadastro
  const [productId, setProductId] = useState("");
  const [type, setType] = useState("entrada");
  const [quantity, setQuantity] = useState("");
  const [mensagem, setMensagem] = useState({ texto: "", tipo: "" });

  // Estados dos Filtros
  const [filtroPeriodo, setFiltroPeriodo] = useState("todos");
  const [filtroTipo, setFiltroTipo] = useState("todos");
  const [filtroUsuario, setFiltroUsuario] = useState("todos");

  // Estado da Paginação
  const [paginaAtual, setPaginaAtual] = useState(1);
  const itensPorPagina = 10;

  const carregarDados = () => {
    // Busca produtos
    fetch("http://localhost:3000/products")
      .then((res) => res.json())
      .then((dados) => setProdutos(dados))
      .catch((err) => console.error("Erro ao carregar produtos:", err));

    // Busca histórico de movimentações
    fetch("http://localhost:3000/movements")
      .then((res) => res.json())
      .then((dados) => setHistorico(dados))
      .catch((err) => console.error("Erro ao carregar histórico:", err));

    // Busca todos os usuários (incluindo administradores e operadores para o filtro)
    fetch("http://localhost:3000/users/all")
      .then((res) => res.json())
      .then((dados) => setListaUsuarios(dados))
      .catch((err) => console.error("Erro ao carregar usuários:", err));
  };

  useEffect(() => {
    carregarDados();
  }, []);

  const handleSalvar = () => {
    if (!productId || !quantity || quantity <= 0) {
      setMensagem({ texto: "Preencha todos os campos com valores válidos.", tipo: "error" });
      return;
    }

    const userIdLogado = localStorage.getItem("userId");

    const payload = {
      productId: Number(productId),
      type: type,
      quantity: Number(quantity),
      userId: userIdLogado ? Number(userIdLogado) : null
    };

    fetch("http://localhost:3000/movements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(async (res) => {
        if (!res.ok) {
          const erro = await res.json();
          throw new Error(erro.error || "Erro ao registrar movimentação");
        }
        return res.json();
      })
      .then(() => {
        setMensagem({ texto: "Movimentação registrada com sucesso!", tipo: "success" });
        setQuantity(""); 
        setPaginaAtual(1); // Volta para a primeira página ao inserir novo item
        carregarDados(); 
      })
      .catch((err) => {
        setMensagem({ texto: err.message, tipo: "error" });
      });
  };

  // Lógica de Filtragem do Histórico
  const historicoFiltrado = historico.filter((mov) => {
    // 1. Filtro por Tipo
    if (filtroTipo !== "todos" && mov.type !== filtroTipo) {
      return false;
    }

    // 2. Filtro por Usuário
    if (filtroUsuario !== "todos") {
      if (!mov.user || mov.user.id !== Number(filtroUsuario)) {
        return false;
      }
    }

    // 3. Filtro por Período / Data
    if (filtroPeriodo !== "todos") {
      const dataMov = new Date(mov.createdAt);
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);

      if (filtroPeriodo === "hoje") {
        const dataMovSemHora = new Date(dataMov);
        dataMovSemHora.setHours(0, 0, 0, 0);
        if (dataMovSemHora.getTime() !== hoje.getTime()) return false;
      } else if (filtroPeriodo === "7dias") {
        const limite = new Date();
        limite.setDate(limite.getDate() - 7);
        if (dataMov < limite) return false;
      } else if (filtroPeriodo === "30dias") {
        const limite = new Date();
        limite.setDate(limite.getDate() - 30);
        if (dataMov < limite) return false;
      }
    }

    return true;
  });

  // Lógica de Paginação (Fatiamento dos dados filtrados)
  const totalPaginas = Math.ceil(historicoFiltrado.length / itensPorPagina);
  const indiceUltimoItem = paginaAtual * itensPorPagina;
  const indicePrimeiroItem = indiceUltimoItem - itensPorPagina;
  const itensPaginados = historicoFiltrado.slice(indicePrimeiroItem, indiceUltimoItem);

  // Trata alteração nos filtros para resetar a página para 1
  const handleFiltroChange = (setter) => (e) => {
    setter(e.target.value);
    setPaginaAtual(1);
  };

  return (
    <Box sx={{ maxWidth: 1000, mx: "auto" }}>
      <Typography variant="h4" sx={{ mb: 3 }}>Movimentações de Estoque</Typography>
   
      {/* FORMULÁRIO DE REGISTRO */}
      <Paper sx={{ p: 3, borderRadius: 3, mb: 4 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Registrar Nova Movimentação</Typography>
        
        {mensagem.texto && (
          <Alert severity={mensagem.tipo} sx={{ mb: 2 }}>
            {mensagem.texto}
          </Alert>
        )}

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center">
          <FormControl fullWidth>
            <InputLabel>Produto</InputLabel>
            <Select
              value={productId}
              label="Produto"
              onChange={(e) => setProductId(e.target.value)}
            >
              {produtos.map((p) => (
                <MenuItem key={p.id} value={p.id}>
                  {p.name} (Estoque atual: {p.stock})
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel>Tipo</InputLabel>
            <Select
              value={type}
              label="Tipo"
              onChange={(e) => setType(e.target.value)}
            >
              <MenuItem value="entrada">Entrada (+)</MenuItem>
              <MenuItem value="saida">Saída (-)</MenuItem>
            </Select>
          </FormControl>

          <TextField
            label="Quantidade"
            type="number"
            fullWidth
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />

          <Button 
            variant="contained" 
            size="large" 
            onClick={handleSalvar}
            sx={{ minWidth: '150px', height: '56px' }}
          >
            Registrar
          </Button>
        </Stack>
      </Paper>

      {/* HISTÓRICO DE MOVIMENTAÇÕES COM FILTROS */}
      <Paper sx={{ p: 3, borderRadius: 3 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Histórico de Movimentações</Typography>

        {/* SEÇÃO DE FILTROS */}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 3 }}>
          <FormControl fullWidth size="small">
            <InputLabel>Período</InputLabel>
            <Select
              value={filtroPeriodo}
              label="Período"
              onChange={handleFiltroChange(setFiltroPeriodo)}
            >
              <MenuItem value="todos">Todos os períodos</MenuItem>
              <MenuItem value="hoje">Hoje</MenuItem>
              <MenuItem value="7dias">Últimos 7 dias</MenuItem>
              <MenuItem value="30dias">Últimos 30 dias</MenuItem>
            </Select>
          </FormControl>

          <FormControl fullWidth size="small">
            <InputLabel>Tipo</InputLabel>
            <Select
              value={filtroTipo}
              label="Tipo"
              onChange={handleFiltroChange(setFiltroTipo)}
            >
              <MenuItem value="todos">Todos os tipos</MenuItem>
              <MenuItem value="entrada">Entrada</MenuItem>
              <MenuItem value="saida">Saída</MenuItem>
            </Select>
          </FormControl>

          <FormControl fullWidth size="small">
            <InputLabel>Usuário</InputLabel>
            <Select
              value={filtroUsuario}
              label="Usuário"
              onChange={handleFiltroChange(setFiltroUsuario)}
            >
              <MenuItem value="todos">Todos os usuários</MenuItem>
              {listaUsuarios.map((u) => (
                <MenuItem key={u.id} value={u.id}>
                  {u.name} {u.active === false ? "(Inativo)" : ""}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>

        <Box sx={{ overflowX: 'auto' }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Data/Hora</TableCell>
                <TableCell>Produto</TableCell>
                <TableCell>Tipo</TableCell>
                <TableCell>Quantidade</TableCell>
                <TableCell>Responsável</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {itensPaginados.length > 0 ? (
                itensPaginados.map((mov) => (
                  <TableRow key={mov.id}>
                    <TableCell>
                      {new Date(mov.createdAt).toLocaleString('pt-BR')}
                    </TableCell>
                    <TableCell>{mov.product?.name || "Produto Removido"}</TableCell>
                    <TableCell>
                      <Typography 
                        variant="body2" 
                        sx={{ 
                        fontWeight: 'bold', 
                        color: mov.type === "entrada" ? "success.main" : "error.main" 
                        }}
                      >
                        {mov.type === "entrada" ? "ENTRADA" : "SAÍDA"}
                      </Typography>
                    </TableCell>
                    <TableCell>{mov.quantity}</TableCell>
                    <TableCell>
                      {mov.user 
                        ? `${mov.user.name}${mov.user.active === false ? " (Inativo)" : ""}` 
                        : "Usuário Excluído"}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} align="center">
                    Nenhuma movimentação encontrada com os filtros selecionados.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Box>

        {/* COMPONENTE DE PAGINAÇÃO */}
        {totalPaginas > 1 && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
            <Pagination 
              count={totalPaginas} 
              page={paginaAtual} 
              onChange={(e, novaPagina) => setPaginaAtual(novaPagina)} 
              color="primary" 
              showFirstButton 
              showLastButton 
            />
          </Box>
        )}
      </Paper>
    </Box>
  );
}