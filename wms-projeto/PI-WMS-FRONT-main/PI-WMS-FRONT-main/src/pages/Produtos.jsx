import { useState, useEffect } from "react";
import {
  Typography, Paper, Table, TableHead, TableRow, TableCell,
  TableBody, Button, IconButton, Dialog, DialogTitle,
  DialogContent, DialogContentText, DialogActions, TextField, Stack,
  FormControl, InputLabel, Select, MenuItem, Chip, Box, Pagination
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";

export default function Produtos() {
  const [listaProdutos, setListaProdutos] = useState([]);
  const [listaLocalizacoes, setListaLocalizacoes] = useState([]);
  const [open, setOpen] = useState(false); 

  const [produtoAtual, setProdutoAtual] = useState({ name: "", price: "", stock: "", locationId: "" });
  const [editandoId, setEditandoId] = useState(null);

  const [openConfirmDialog, setOpenConfirmDialog] = useState(false);
  const [produtoParaExcluir, setProdutoParaExcluir] = useState(null);

  // Estado da Paginação
  const [paginaAtual, setPaginaAtual] = useState(1);
  const itensPorPagina = 10;

  const carregarDados = () => {
    // Busca produtos
    fetch("http://localhost:3000/products")
      .then((res) => res.json())
      .then((dados) => setListaProdutos(Array.isArray(dados) ? dados : []))
      .catch((err) => console.error("Erro ao carregar produtos:", err));
      
    // Busca localizações para o dropdown
    fetch("http://localhost:3000/locations")
      .then((res) => res.json())
      .then((dados) => setListaLocalizacoes(Array.isArray(dados) ? dados : []))
      .catch((err) => console.error("Erro ao carregar localizações:", err));
  };

  useEffect(() => {
    carregarDados();
  }, []);

  const totalPaginas = Math.max(1, Math.ceil(listaProdutos.length / itensPorPagina));

  // Se excluir o(s) último(s) item(ns) de uma página avançada, recua para a última página válida
  useEffect(() => {
    if (paginaAtual > totalPaginas) {
      setPaginaAtual(totalPaginas);
    }
  }, [listaProdutos.length, totalPaginas, paginaAtual]);

  const handleOpen = (produto = null) => {
    if (produto) {
      setProdutoAtual({ 
        name: produto.name, 
        price: produto.price, 
        stock: produto.stock,
        locationId: produto.locationId || ""
      });
      setEditandoId(produto.id);
    } else {
      setProdutoAtual({ name: "", price: "", stock: "", locationId: "" });
      setEditandoId(null);
    }
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setProdutoAtual({ name: "", price: "", stock: "", locationId: "" });
  };

  const handleSave = () => {
    const metodo = editandoId ? "PUT" : "POST";
    const url = editandoId 
      ? `http://localhost:3000/products/${editandoId}` 
      : "http://localhost:3000/products";

    fetch(url, {
      method: metodo,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: produtoAtual.name,
        price: Number(produtoAtual.price),
        stock: Number(produtoAtual.stock),
        locationId: produtoAtual.locationId ? Number(produtoAtual.locationId) : null
      }),
    })
    .then(() => {
      carregarDados();
      handleClose();
    })
    .catch((err) => console.error("Erro ao salvar:", err));
  };

  const handleClickExcluir = (id) => {
    setProdutoParaExcluir(id);
    setOpenConfirmDialog(true);
  };

  const confirmarExclusao = () => {
    if (produtoParaExcluir) {
      fetch(`http://localhost:3000/products/${produtoParaExcluir}`, { method: "DELETE" })
        .then(() => {
          carregarDados();
          setOpenConfirmDialog(false);
          setProdutoParaExcluir(null);
        })
        .catch((err) => console.error("Erro ao excluir:", err));
    }
  };

  const cancelarExclusao = () => {
    setOpenConfirmDialog(false);
    setProdutoParaExcluir(null);
  };

  // Lógica de Paginação
  const indiceUltimoItem = paginaAtual * itensPorPagina;
  const indicePrimeiroItem = indiceUltimoItem - itensPorPagina;
  const itensPaginados = listaProdutos.slice(indicePrimeiroItem, indiceUltimoItem);

  return (
    <>
      <Typography variant="h4" sx={{ mb: 3 }}>Produtos</Typography>

      <Paper sx={{ p: 3, borderRadius: 3 }}>
        <Button variant="contained" sx={{ mb: 2 }} onClick={() => handleOpen()}>
          Novo Produto
        </Button>

        <Table>
          <TableHead>
            <TableRow>
              <TableCell>ID</TableCell>
              <TableCell>Nome</TableCell>
              <TableCell>Preço</TableCell>
              <TableCell>Estoque</TableCell>
              <TableCell>Status / Alerta</TableCell>
              <TableCell>Localização</TableCell>
              <TableCell align="right">Ações</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {itensPaginados.length > 0 ? (
              itensPaginados.map((p) => {
                const semEstoque = p.stock === 0;
                const estoqueBaixo = p.stock > 0 && p.stock <= 3;

                return (
                  <TableRow key={p.id}>
                    <TableCell>{p.id}</TableCell>
                    <TableCell>{p.name}</TableCell>
                    <TableCell>R$ {p.price.toFixed(2)}</TableCell>
                    
                    {/* Célula de Estoque com destaque na cor */}
                    <TableCell 
                      sx={{ 
                        fontWeight: 'bold', 
                        color: semEstoque ? 'error.main' : estoqueBaixo ? 'warning.main' : 'text.primary' 
                      }}
                    >
                      {p.stock}
                    </TableCell>

                    {/* Célula do Alerta de Estoque Mínimo */}
                    <TableCell>
                      {semEstoque && (
                        <Chip label="Sem Estoque" color="error" size="small" sx={{ fontWeight: 'bold' }} />
                      )}
                      {estoqueBaixo && (
                        <Chip label="Estoque Baixo" color="warning" size="small" sx={{ fontWeight: 'bold' }} />
                      )}
                      {!semEstoque && !estoqueBaixo && (
                        <Chip label="OK" color="success" variant="outlined" size="small" />
                      )}
                    </TableCell>

                    <TableCell>
                      {p.location 
                        ? `Zona ${p.location.zone} - Corredor ${p.location.aisle} - Prateleira ${p.location.shelf}` 
                        : <Typography variant="body2" color="text.secondary">Sem localização</Typography>
                      }
                    </TableCell>
                    <TableCell align="right">
                      <IconButton color="primary" onClick={() => handleOpen(p)}>
                        <EditIcon />
                      </IconButton>
                      <IconButton color="error" onClick={() => handleClickExcluir(p.id)}>
                        <DeleteIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={7} align="center">
                  Nenhum produto cadastrado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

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

      {/* MODAL CRIAR/EDITAR */}
      <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
        <DialogTitle>{editandoId ? "Editar Produto" : "Novo Produto"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Nome do Produto"
              fullWidth
              value={produtoAtual.name}
              onChange={(e) => setProdutoAtual({ ...produtoAtual, name: e.target.value })}
            />
            <TextField
              label="Preço"
              type="number"
              fullWidth
              value={produtoAtual.price}
              onChange={(e) => setProdutoAtual({ ...produtoAtual, price: e.target.value })}
            />
            <TextField
              label="Quantidade em Estoque"
              type="number"
              fullWidth
              value={produtoAtual.stock}
              onChange={(e) => setProdutoAtual({ ...produtoAtual, stock: e.target.value })}
            />
            
            <FormControl fullWidth>
              <InputLabel>Localização física</InputLabel>
              <Select
                value={produtoAtual.locationId}
                label="Localização física"
                onChange={(e) => setProdutoAtual({ ...produtoAtual, locationId: e.target.value })}
              >
                <MenuItem value="">
                  <em>Sem localização (em trânsito)</em>
                </MenuItem>
                {listaLocalizacoes.map((loc) => (
                  <MenuItem key={loc.id} value={loc.id}>
                    Zona {loc.zone} - Corredor {loc.aisle} - Prateleira {loc.shelf}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}>Salvar</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL EXCLUSÃO CASCATA */}
      <Dialog open={openConfirmDialog} onClose={cancelarExclusao} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ color: '#d32f2f', fontWeight: 'bold' }}>
          Atenção: Excluir Produto?
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            Esta ação é irreversível. O produto será permanentemente removido, e <strong>todos os históricos de movimentação e pedidos associados também serão apagados</strong>. A localização ficará livre.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={cancelarExclusao} color="primary">Cancelar</Button>
          <Button onClick={confirmarExclusao} variant="contained" color="error">Sim, Excluir</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}