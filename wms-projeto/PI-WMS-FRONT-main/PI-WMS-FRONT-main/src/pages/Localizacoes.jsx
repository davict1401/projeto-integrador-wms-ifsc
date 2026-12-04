import { useState, useEffect } from "react";
import {
  Typography, Paper, Table, TableHead, TableRow, TableCell,
  TableBody, Button, IconButton, Dialog, DialogTitle,
  DialogContent, DialogContentText, DialogActions, TextField, Stack, Box, Pagination, Alert
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";

export default function Localizacoes() {
  const [listaLocalizacoes, setListaLocalizacoes] = useState([]);
  const [open, setOpen] = useState(false); 

  const [localAtual, setLocalAtual] = useState({ zone: "", aisle: "", shelf: "" });
  const [editandoId, setEditandoId] = useState(null);
  const [mensagem, setMensagem] = useState({ texto: "", tipo: "success" });

  // Estados do Modal de Exclusão
  const [openConfirmDialog, setOpenConfirmDialog] = useState(false);
  const [localParaExcluir, setLocalParaExcluir] = useState(null);

  // Estado da Paginação
  const [paginaAtual, setPaginaAtual] = useState(1);
  const itensPorPagina = 10;

  const carregarLocalizacoes = () => {
    fetch("http://localhost:3000/locations")
      .then((res) => res.json())
      .then((dados) => setListaLocalizacoes(Array.isArray(dados) ? dados : []))
      .catch((err) => console.error("Erro ao carregar:", err));
  };

  useEffect(() => {
    carregarLocalizacoes();
  }, []);

  const totalPaginas = Math.max(1, Math.ceil(listaLocalizacoes.length / itensPorPagina));

  // Se excluir o(s) último(s) item(ns) de uma página avançada, recua para a última página válida
  useEffect(() => {
    if (paginaAtual > totalPaginas) {
      setPaginaAtual(totalPaginas);
    }
  }, [listaLocalizacoes.length, totalPaginas, paginaAtual]);

  const handleOpen = (local = null) => {
    if (local) {
      setLocalAtual({ zone: local.zone, aisle: local.aisle, shelf: local.shelf });
      setEditandoId(local.id);
    } else {
      setLocalAtual({ zone: "", aisle: "", shelf: "" });
      setEditandoId(null);
    }
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setLocalAtual({ zone: "", aisle: "", shelf: "" });
  };

  const handleSave = () => {
    const foiEdicao = Boolean(editandoId);
    const metodo = foiEdicao ? "PUT" : "POST";
    const url = foiEdicao 
      ? `http://localhost:3000/locations/${editandoId}` 
      : "http://localhost:3000/locations";

    fetch(url, {
      method: metodo,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(localAtual),
    })
    .then((res) => {
      if (!res.ok) throw new Error("Erro ao salvar localização.");
      carregarLocalizacoes();
      if (!foiEdicao) setPaginaAtual(1); // Volta para a primeira página ao criar novo item
      handleClose();
      setMensagem({
        texto: foiEdicao ? "Localização Atualizada com Sucesso" : "Localização cadastrada com sucesso!",
        tipo: "success",
      });
    })
    .catch((err) => {
      console.error("Erro ao salvar:", err);
      setMensagem({ texto: "Erro ao salvar localização.", tipo: "error" });
    });
  };

  const handleClickExcluir = (id) => {
    setLocalParaExcluir(id);
    setOpenConfirmDialog(true);
  };

  const confirmarExclusao = () => {
    if (localParaExcluir) {
      fetch(`http://localhost:3000/locations/${localParaExcluir}`, { method: "DELETE" })
        .then((res) => {
          if (!res.ok) throw new Error("Erro ao excluir localização.");
          carregarLocalizacoes();
          setOpenConfirmDialog(false);
          setLocalParaExcluir(null);
          setMensagem({ texto: "Localização excluída com sucesso!", tipo: "success" });
        })
        .catch((err) => {
          console.error("Erro ao excluir:", err);
          setMensagem({ texto: "Erro ao excluir localização.", tipo: "error" });
        });
    }
  };

  const cancelarExclusao = () => {
    setOpenConfirmDialog(false);
    setLocalParaExcluir(null);
  };

  // Lógica de Paginação
  const indiceUltimoItem = paginaAtual * itensPorPagina;
  const indicePrimeiroItem = indiceUltimoItem - itensPorPagina;
  const itensPaginados = listaLocalizacoes.slice(indicePrimeiroItem, indiceUltimoItem);

  return (
    <>
      <Typography variant="h4" sx={{ mb: 3 }}>Localizações</Typography>

      {mensagem.texto && (
        <Alert
          severity={mensagem.tipo}
          onClose={() => setMensagem({ texto: "", tipo: "success" })}
          sx={{ mb: 3 }}
        >
          {mensagem.texto}
        </Alert>
      )}

      <Paper sx={{ p: 3, borderRadius: 3 }}>
        <Button variant="contained" sx={{ mb: 2 }} onClick={() => handleOpen()}>
          Nova Localização
        </Button>

        <Table>
          <TableHead>
            <TableRow>
              <TableCell>ID</TableCell>
              <TableCell>Zona</TableCell>
              <TableCell>Corredor</TableCell>
              <TableCell>Prateleira</TableCell>
              <TableCell align="right">Ações</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {itensPaginados.length > 0 ? (
              itensPaginados.map((loc) => (
                <TableRow key={loc.id}>
                  <TableCell>{loc.id}</TableCell>
                  <TableCell>{loc.zone}</TableCell>
                  <TableCell>{loc.aisle}</TableCell>
                  <TableCell>{loc.shelf}</TableCell>
                  <TableCell align="right">
                    <IconButton color="primary" onClick={() => handleOpen(loc)}>
                      <EditIcon />
                    </IconButton>
                    <IconButton color="error" onClick={() => handleClickExcluir(loc.id)}>
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  Nenhuma localização cadastrada.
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
        <DialogTitle>{editandoId ? "Editar Localização" : "Nova Localização"}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Zona (ex: A, B)"
              fullWidth
              value={localAtual.zone}
              onChange={(e) => setLocalAtual({ ...localAtual, zone: e.target.value })}
            />
            <TextField
              label="Corredor (ex: 1, 2)"
              fullWidth
              value={localAtual.aisle}
              onChange={(e) => setLocalAtual({ ...localAtual, aisle: e.target.value })}
            />
            <TextField
              label="Prateleira (ex: 01, 02)"
              fullWidth
              value={localAtual.shelf}
              onChange={(e) => setLocalAtual({ ...localAtual, shelf: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}>Salvar</Button>
        </DialogActions>
      </Dialog>

      {/* MODAL CONFIRMAR EXCLUSÃO */}
      <Dialog open={openConfirmDialog} onClose={cancelarExclusao} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ color: '#d32f2f', fontWeight: 'bold' }}>Atenção</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Tem certeza de que deseja excluir esta localização física do sistema?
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