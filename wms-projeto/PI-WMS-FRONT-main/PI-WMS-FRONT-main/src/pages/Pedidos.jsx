import React, { useState, useEffect } from "react";
import { 
  Box, Paper, Typography, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, Button, Alert, Chip,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, 
  Select, MenuItem, FormControl, InputLabel, Pagination
} from "@mui/material";

export default function Pedidos() {
  const [orders, setOrders] = useState([]);
  const [produtos, setProdutos] = useState([]); // guarda os produtos para o select
  const [mensagem, setMensagem] = useState({ texto: "", tipo: "" });

  // estados dos modais
  const [isCriarModalOpen, setIsCriarModalOpen] = useState(false);
  const [isConfirmarModalOpen, setIsConfirmarModalOpen] = useState(false);
  const [pedidoSelecionado, setPedidoSelecionado] = useState(null);
  const [novoPedido, setNovoPedido] = useState({ customerName: "", quantity: 1, productId: "" });

  // Estado da Paginação
  const [paginaAtual, setPaginaAtual] = useState(1);
  const itensPorPagina = 10;

  // buscar pedidos no banco
  const fetchOrders = async () => {
    try {
      const response = await fetch("http://localhost:3000/orders");
      const data = await response.json();
      if (Array.isArray(data)) setOrders(data);
    } catch (error) {
      console.error("Erro ao buscar pedidos:", error);
    }
  };

  // buscar produtos no banco para usar na criação de pedidos
  const fetchProdutos = async () => {
    try {
      const response = await fetch("http://localhost:3000/products"); 
      const data = await response.json();
      if (Array.isArray(data)) setProdutos(data);
    } catch (error) {
      console.error("Erro ao buscar produtos:", error);
    }
  };

  // carrega pedidos e produtos quando a tela abre
  useEffect(() => {
    fetchOrders();
    fetchProdutos();
  }, []);

  // lógica modal de criar pedido
  const handleCriarPedido = async () => {
    try {
      const response = await fetch("http://localhost:3000/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(novoPedido)
      });
      
      if (response.ok) {
        setMensagem({ texto: "Pedido criado com sucesso!", tipo: "success" });
        setIsCriarModalOpen(false);
        setNovoPedido({ customerName: "", quantity: 1, productId: "" }); // Limpa o form
        setPaginaAtual(1); // Volta para a primeira página ao inserir novo item
        fetchOrders(); // atualiza a tabela
      } else {
        const data = await response.json();
        setMensagem({ texto: data.error || "Erro ao criar pedido.", tipo: "error" });
      }
    } catch (error) {
      setMensagem({ texto: "Erro de conexão ao criar pedido.", tipo: "error" });
    }
  };


  // lógica modal de separação

  const abrirModalSeparacao = (order) => {
    setPedidoSelecionado(order);
    setIsConfirmarModalOpen(true);
  };

  const confirmarSeparacao = async () => {
    if (!pedidoSelecionado) return;

    // Busca exatamente pela chave "userId" (com 'I' maiúsculo) que está no LocalStorage do print
    const userIdLogado = localStorage.getItem("userId");

    try {
      const response = await fetch(`http://localhost:3000/orders/${pedidoSelecionado.id}/separar`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          userId: userIdLogado ? Number(userIdLogado) : null 
        })
      });
      const data = await response.json();

      if (response.ok) {
        setMensagem({ texto: "Pedido separado com sucesso!", tipo: "success" });
        fetchOrders(); // recarrega a tabela
      } else {
        setMensagem({ texto: data.error, tipo: "error" });
      }
    } catch (error) {
      setMensagem({ texto: "Erro de conexão ao separar o pedido.", tipo: "error" });
    } finally {
      setIsConfirmarModalOpen(false); // fecha o modal sempre no final
      setPedidoSelecionado(null);
    }
  };

  // Lógica de Paginação
  const totalPaginas = Math.ceil(orders.length / itensPorPagina);
  const indiceUltimoItem = paginaAtual * itensPorPagina;
  const indicePrimeiroItem = indiceUltimoItem - itensPorPagina;
  const itensPaginados = orders.slice(indicePrimeiroItem, indiceUltimoItem);

  return (
    <Box sx={{ p: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Fila de Pedidos</Typography>
        <Button 
          variant="contained" 
          color="success" 
          onClick={() => setIsCriarModalOpen(true)}
        >
          Novo Pedido
        </Button>
      </Box>

      {mensagem.texto && <Alert severity={mensagem.tipo} sx={{ mb: 3 }}>{mensagem.texto}</Alert>}

      <TableContainer component={Paper} elevation={3}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell><strong>ID</strong></TableCell>
              <TableCell><strong>Cliente</strong></TableCell>
              <TableCell><strong>Produto</strong></TableCell>
              <TableCell><strong>Qtd</strong></TableCell>
              <TableCell><strong>Status</strong></TableCell>
              <TableCell><strong>Ação</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {itensPaginados.length > 0 ? (
              itensPaginados.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>{order.id}</TableCell>
                  <TableCell>{order.customerName}</TableCell>
                  <TableCell>{order.product?.name}</TableCell>
                  <TableCell>{order.quantity}</TableCell>
                  <TableCell>
                    <Chip 
                      label={order.status} 
                      color={order.status === "Separado" ? "success" : "warning"} 
                      variant="filled"
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <Button 
                      variant="contained" 
                      color="primary" 
                      disabled={order.status === "Separado"} 
                  
                      onClick={() => abrirModalSeparacao(order)}
                    >
                      {order.status === "Separado" ? "CONCLUÍDO" : "SEPARAR"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} align="center">
                  Nenhum pedido encontrado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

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

      {/* criar novo pedido*/}
      <Dialog open={isCriarModalOpen} onClose={() => setIsCriarModalOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Criar Novo Pedido</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          <TextField 
            label="Nome do Cliente" 
            fullWidth 
            value={novoPedido.customerName}
            onChange={(e) => setNovoPedido({ ...novoPedido, customerName: e.target.value })}
            sx={{ mt: 1 }}
          />
          <TextField 
            label="Quantidade" 
            type="number" 
            fullWidth 
            value={novoPedido.quantity}
            onChange={(e) => setNovoPedido({ ...novoPedido, quantity: e.target.value })}
          />
          <FormControl fullWidth>
            <InputLabel id="produto-select-label">Produto</InputLabel>
            <Select
              labelId="produto-select-label"
              label="Produto"
              value={novoPedido.productId}
              onChange={(e) => setNovoPedido({ ...novoPedido, productId: e.target.value })}
            >
              {produtos.map((prod) => (
                <MenuItem key={prod.id} value={prod.id}>{prod.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsCriarModalOpen(false)} color="inherit">Cancelar</Button>
          <Button onClick={handleCriarPedido} variant="contained" color="success">Salvar Pedido</Button>
        </DialogActions>
      </Dialog>

      {/* confirmar separação */}
      <Dialog open={isConfirmarModalOpen} onClose={() => setIsConfirmarModalOpen(false)}>
        <DialogTitle>Confirmar Separação</DialogTitle>
        <DialogContent>
          <Typography>
            Deseja confirmar a separação do pedido <strong>nº {pedidoSelecionado?.id}</strong> (Cliente: {pedidoSelecionado?.customerName})?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsConfirmarModalOpen(false)} color="inherit">
            Cancelar
          </Button>
          <Button onClick={confirmarSeparacao} variant="contained" color="primary">
            Confirmar
          </Button>
        </DialogActions>
      </Dialog>

    </Box>
  );
}