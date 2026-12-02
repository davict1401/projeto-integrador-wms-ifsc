import { useState, useEffect } from "react";
import {
  Typography,
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Button,
  IconButton,
  TextField,
  Stack,
  Box,
  Avatar,
  Alert,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Chip,
  CircularProgress,
  Pagination,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import BlockIcon from "@mui/icons-material/Block";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

const API_URL = "http://localhost:3000/users";

export default function Usuarios() {
  const [listaUsuarios, setListaUsuarios] = useState([]);
  const [loading, setLoading] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [modoView, setModoView] = useState("lista"); // "lista" | "edicao" | "cadastro"
  const [mensagemGlobal, setMensagemGlobal] = useState({ texto: "", tipo: "" });

  const [usuarioEmEdicao, setUsuarioEmEdicao] = useState(null);
  const [rascunho, setRascunho] = useState({ name: "", email: "" });
  const [novoUsuario, setNovoUsuario] = useState({ name: "", email: "", password: "", repetirSenha: "" });

  const [openConfirmDialog, setOpenConfirmDialog] = useState(false);
  const [openSenhaDialog, setOpenSenhaDialog] = useState(false);
  const [dadosSenha, setDadosSenha] = useState({ senhaAtual: "", novaSenha: "", repetirNovaSenha: "" });
  const [mensagemSenha, setMensagemSenha] = useState({ texto: "", tipo: "" });
  const [salvandoSenha, setSalvandoSenha] = useState(false);

  // Estado da Paginação
  const [paginaAtual, setPaginaAtual] = useState(1);
  const itensPorPagina = 10;

  const carregarUsuarios = async () => {
    setLoading(true);
    try {
      const res = await fetch(API_URL);
      if (!res.ok) throw new Error("Erro ao carregar lista de usuários.");
      const dados = await res.json();
      setListaUsuarios(Array.isArray(dados) ? dados : []);
    } catch (err) {
      setMensagemGlobal({ texto: err.message || "Erro de conexão.", tipo: "error" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarUsuarios();
  }, []);

  const totalPaginas = Math.max(1, Math.ceil(listaUsuarios.length / itensPorPagina));

  // Garante que paginaAtual nunca fique acima do total de páginas disponível
  useEffect(() => {
    if (paginaAtual > totalPaginas) {
      setPaginaAtual(totalPaginas);
    }
  }, [listaUsuarios.length, totalPaginas, paginaAtual]);

  const getInicial = (nome) => {
    if (!nome) return "U";
    const primeira = nome.trim()[0];
    return /^[a-zA-ZÀ-ÿ]$/.test(primeira) ? primeira.toUpperCase() : "U";
  };

  const abrirEdicao = (usuario) => {
    setUsuarioEmEdicao(usuario);
    setRascunho({ name: usuario.name, email: usuario.email });
    setDadosSenha({ senhaAtual: "", novaSenha: "", repetirNovaSenha: "" });
    setMensagemSenha({ texto: "", tipo: "" });
    setMensagemGlobal({ texto: "", tipo: "" });
    setModoView("edicao");
  };

  const abrirCadastro = () => {
    setNovoUsuario({ name: "", email: "", password: "", repetirSenha: "" });
    setMensagemGlobal({ texto: "", tipo: "" });
    setModoView("cadastro");
  };

  const voltarParaLista = (mensagemSucesso = null) => {
    setModoView("lista");
    setUsuarioEmEdicao(null);
    if (mensagemSucesso) {
      setMensagemGlobal({ texto: mensagemSucesso, tipo: "success" });
    }
  };

  const handleCriarUsuario = async (e) => {
    e.preventDefault();
    setMensagemGlobal({ texto: "", tipo: "" });

    if (!novoUsuario.name || !novoUsuario.email || !novoUsuario.password || !novoUsuario.repetirSenha) {
      setMensagemGlobal({ texto: "Preencha todos os campos obrigatórios.", tipo: "warning" });
      return;
    }

    if (novoUsuario.password !== novoUsuario.repetirSenha) {
      setMensagemGlobal({ texto: "A senha e a confirmação não coincidem!", tipo: "error" });
      return;
    }

    setSalvando(true);
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: novoUsuario.name,
          email: novoUsuario.email,
          password: novoUsuario.password,
          role: "OPERATOR",
        }),
      });

      if (response.ok) {
        await carregarUsuarios();
        setPaginaAtual(1); // Volta para a primeira página
        voltarParaLista("Usuário cadastrado com sucesso!");
      } else {
        const erroData = await response.json().catch(() => ({}));
        setMensagemGlobal({ texto: erroData.error || "Erro ao cadastrar usuário.", tipo: "error" });
      }
    } catch (error) {
      setMensagemGlobal({ texto: "Erro no servidor ao salvar.", tipo: "error" });
    } finally {
      setSalvando(false);
    }
  };

  const handleCancelarSenha = () => {
    setDadosSenha({ senhaAtual: "", novaSenha: "", repetirNovaSenha: "" });
    setMensagemSenha({ texto: "", tipo: "" });
    setOpenSenhaDialog(false);
  };

  const handleConfirmarSenha = async (e) => {
    e.preventDefault();
    setMensagemSenha({ texto: "", tipo: "" });

    if (!dadosSenha.senhaAtual || !dadosSenha.novaSenha || !dadosSenha.repetirNovaSenha) {
      setMensagemSenha({ texto: "Preencha todos os campos da senha.", tipo: "warning" });
      return;
    }
    
    if (dadosSenha.novaSenha !== dadosSenha.repetirNovaSenha) {
      setMensagemSenha({ texto: "A nova senha e a confirmação não coincidem!", tipo: "error" });
      return;
    }

    setSalvandoSenha(true);
    try {
      const response = await fetch(`${API_URL}/${usuarioEmEdicao.id}/change-password`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          currentPassword: dadosSenha.senhaAtual, 
          newPassword: dadosSenha.novaSenha 
        })
      });
      
      const dados = await response.json().catch(() => ({}));

      if (response.ok) {
        setMensagemSenha({ texto: "Senha atualizada com sucesso!", tipo: "success" });
        setDadosSenha({ senhaAtual: "", novaSenha: "", repetirNovaSenha: "" });
        setTimeout(() => {
          setOpenSenhaDialog(false);
          setMensagemSenha({ texto: "", tipo: "" });
        }, 2000);
      } else {
        setMensagemSenha({ texto: dados.error || "Senha atual inválida!", tipo: "error" });
      }
    } catch (error) {
      setMensagemSenha({ texto: "Erro no servidor ao tentar trocar senha.", tipo: "error" });
    } finally {
      setSalvandoSenha(false);
    }
  };

  const handleSalvarAlteracoes = async (e) => {
    e.preventDefault();
    setMensagemGlobal({ texto: "", tipo: "" });

    setSalvando(true);
    try {
      const response = await fetch(`${API_URL}/${usuarioEmEdicao.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: rascunho.name,
          email: rascunho.email,
        }),
      });

      if (response.ok) {
        await carregarUsuarios();
        voltarParaLista("Usuário atualizado com sucesso!");
      } else {
        const erroData = await response.json().catch(() => ({}));
        setMensagemGlobal({ texto: erroData.error || "Erro ao atualizar usuário.", tipo: "error" });
      }
    } catch (error) {
      setMensagemGlobal({ texto: "Erro no servidor ao salvar.", tipo: "error" });
    } finally {
      setSalvando(false);
    }
  };

  // Alternar Status (Ativar / Desativar)
  const alternarStatusUsuario = async () => {
    if (!usuarioEmEdicao) return;
    setSalvando(true);
    const novoStatus = !usuarioEmEdicao.active;

    try {
      if (novoStatus === false) {
        // Se for desativar, chama a rota DELETE existente (que agora faz soft delete)
        const response = await fetch(`${API_URL}/${usuarioEmEdicao.id}`, { method: "DELETE" });
        if (response.ok) {
          setOpenConfirmDialog(false);
          await carregarUsuarios();
          voltarParaLista("Usuário desativado com sucesso!");
        } else {
          const dados = await response.json().catch(() => ({}));
          setMensagemGlobal({ texto: dados.error || "Erro ao desativar usuário.", tipo: "error" });
          setOpenConfirmDialog(false);
        }
      } else {
        // Se for reativar, faz um PUT enviando active: true
        const response = await fetch(`${API_URL}/${usuarioEmEdicao.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ active: true })
        });
        if (response.ok) {
          setOpenConfirmDialog(false);
          await carregarUsuarios();
          voltarParaLista("Usuário reativado com sucesso!");
        } else {
          const dados = await response.json().catch(() => ({}));
          setMensagemGlobal({ texto: dados.error || "Erro ao reativar usuário.", tipo: "error" });
          setOpenConfirmDialog(false);
        }
      }
    } catch (error) {
      setMensagemGlobal({ texto: "Erro no servidor.", tipo: "error" });
      setOpenConfirmDialog(false);
    } finally {
      setSalvando(false);
    }
  };

  // Lógica de Paginação
  const indiceUltimoItem = paginaAtual * itensPorPagina;
  const indicePrimeiroItem = indiceUltimoItem - itensPorPagina;
  const itensPaginados = listaUsuarios.slice(indicePrimeiroItem, indiceUltimoItem);

  return (
    <Box sx={{ maxWidth: 800, mx: "auto", p: 2 }}>
      {mensagemGlobal.texto && (
        <Alert severity={mensagemGlobal.tipo} onClose={() => setMensagemGlobal({ texto: "", tipo: "" })} sx={{ mb: 3 }}>
          {mensagemGlobal.texto}
        </Alert>
      )}

      {/* VISÃO 1: LISTA DE USUÁRIOS */}
      {modoView === "lista" && (
        <>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
            <Typography variant="h4" sx={{ fontWeight: "bold" }}>Usuários</Typography>
            <Button variant="contained" color="primary" onClick={abrirCadastro}>Novo Usuário</Button>
          </Box>

          <Paper sx={{ p: 3, borderRadius: 3 }}>
            {loading ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}><CircularProgress /></Box>
            ) : (
              <>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: "bold" }}>Nome Completo</TableCell>
                      <TableCell sx={{ fontWeight: "bold" }}>Perfil</TableCell>
                      <TableCell sx={{ fontWeight: "bold" }}>Status</TableCell>
                      <TableCell align="right" sx={{ fontWeight: "bold" }}>Ações</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {itensPaginados.map((u) => (
                      <TableRow key={u.id}>
                        <TableCell>{u.name}</TableCell>
                        <TableCell>
                          <Chip label={u.role === "ADMIN" ? "Administrador" : "Operador"} color={u.role === "ADMIN" ? "primary" : "default"} size="small" />
                        </TableCell>
                        <TableCell>
                          <Chip label={u.active !== false ? "Ativo" : "Inativo"} color={u.active !== false ? "success" : "default"} variant={u.active !== false ? "filled" : "outlined"} size="small" />
                        </TableCell>
                        <TableCell align="right">
                          <IconButton color="primary" onClick={() => abrirEdicao(u)}><EditIcon /></IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                    {listaUsuarios.length === 0 && (
                      <TableRow><TableCell colSpan={4} align="center">Nenhum usuário cadastrado.</TableCell></TableRow>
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
              </>
            )}
          </Paper>
        </>
      )}

      {/* VISÃO 2: CADASTRO DE NOVO USUÁRIO */}
      {modoView === "cadastro" && (
        <>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 3 }}>
            <IconButton onClick={() => voltarParaLista()}><ArrowBackIcon /></IconButton>
            <Typography variant="h4" sx={{ fontWeight: "bold" }}>Cadastrar Novo Usuário</Typography>
          </Box>
          <Paper component="form" onSubmit={handleCriarUsuario} sx={{ p: 4, borderRadius: 3 }}>
            <Stack spacing={3}>
              <TextField label="Nome Completo *" fullWidth value={novoUsuario.name} onChange={(e) => setNovoUsuario({ ...novoUsuario, name: e.target.value })} />
              <TextField label="E-mail *" type="email" fullWidth value={novoUsuario.email} onChange={(e) => setNovoUsuario({ ...novoUsuario, email: e.target.value })} />
              <TextField label="Senha *" type="password" fullWidth value={novoUsuario.password} onChange={(e) => setNovoUsuario({ ...novoUsuario, password: e.target.value })} />
              <TextField label="Repetir Senha *" type="password" fullWidth value={novoUsuario.repetirSenha} onChange={(e) => setNovoUsuario({ ...novoUsuario, repetirSenha: e.target.value })} />
            </Stack>
            <Box sx={{ display: "flex", gap: 2, mt: 4 }}>
              <Button variant="outlined" color="inherit" size="large" fullWidth onClick={() => voltarParaLista()}>Cancelar</Button>
              <Button type="submit" variant="contained" color="primary" size="large" fullWidth disabled={salvando}>
                {salvando ? <CircularProgress size={24} /> : "Cadastrar Usuário"}
              </Button>
            </Box>
          </Paper>
        </>
      )}

      {/* VISÃO 3: EDIÇÃO DE USUÁRIO */}
      {modoView === "edicao" && usuarioEmEdicao && (
        <>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 3 }}>
            <IconButton onClick={() => voltarParaLista()}><ArrowBackIcon /></IconButton>
            <Typography variant="h4" sx={{ fontWeight: "bold" }}>Editar Usuário</Typography>
          </Box>

          <Paper component="form" onSubmit={handleSalvarAlteracoes} sx={{ p: 4, borderRadius: 3 }}>
            <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", mb: 4 }}>
              <Avatar sx={{ width: 90, height: 90, fontSize: "2.5rem", bgcolor: usuarioEmEdicao?.role === "ADMIN" ? "#3b82f6" : "#757575" }}>
                {getInicial(rascunho.name)}
              </Avatar>
            </Box>

            <Stack spacing={3}>
              <TextField label="Nome Completo *" fullWidth value={rascunho.name} onChange={(e) => setRascunho({ ...rascunho, name: e.target.value })} />
              <TextField label="E-mail *" type="email" fullWidth value={rascunho.email} onChange={(e) => setRascunho({ ...rascunho, email: e.target.value })} />

              <Box sx={{ display: "flex", justifyContent: "flex-start", py: 1 }}>
                <Button variant="outlined" size="large" onClick={() => setOpenSenhaDialog(true)}>EDITAR SENHA</Button>
              </Box>

              <Divider sx={{ my: 1 }} />

              <Box sx={{ display: "flex", justifyContent: "flex-start" }}>
                {usuarioEmEdicao.active !== false ? (
                  <Button variant="outlined" color="error" startIcon={<BlockIcon />} onClick={() => setOpenConfirmDialog(true)}>
                    Desativar Usuário
                  </Button>
                ) : (
                  <Button variant="outlined" color="success" startIcon={<CheckCircleIcon />} onClick={() => setOpenConfirmDialog(true)}>
                    Reativar Usuário
                  </Button>
                )}
              </Box>
            </Stack>

            <Box sx={{ display: "flex", gap: 2, mt: 4 }}>
              <Button variant="outlined" color="inherit" size="large" fullWidth onClick={() => voltarParaLista()}>Cancelar / Voltar</Button>
              <Button type="submit" variant="contained" color="primary" size="large" fullWidth disabled={salvando}>
                {salvando ? <CircularProgress size={24} /> : "Salvar Alterações"}
              </Button>
            </Box>
          </Paper>
        </>
      )}

      {/* DIÁLOGO ALTERAR SENHA */}
      <Dialog open={openSenhaDialog} onClose={handleCancelarSenha} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: "bold", pb: 1 }}>Alterar Senha</DialogTitle>
        <DialogContent>
          <Box component="form" onSubmit={handleConfirmarSenha}>
            {mensagemSenha.texto && <Alert severity={mensagemSenha.tipo} sx={{ mb: 2, mt: 1 }}>{mensagemSenha.texto}</Alert>}
            <Stack spacing={3} sx={{ mt: mensagemSenha.texto ? 0 : 1 }}>
              <TextField label="Senha Atual *" type="password" fullWidth value={dadosSenha.senhaAtual} onChange={(e) => setDadosSenha({ ...dadosSenha, senhaAtual: e.target.value })} />
              <TextField label="Nova Senha *" type="password" fullWidth value={dadosSenha.novaSenha} onChange={(e) => setDadosSenha({ ...dadosSenha, novaSenha: e.target.value })} />
              <TextField label="Repetir Nova Senha *" type="password" fullWidth value={dadosSenha.repetirNovaSenha} onChange={(e) => setDadosSenha({ ...dadosSenha, repetirNovaSenha: e.target.value })} />
            </Stack>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3, display: 'flex', gap: 2 }}>
          <Button variant="outlined" onClick={handleCancelarSenha} sx={{ flex: 1 }}>CANCELAR</Button>
          <Button variant="contained" color="primary" onClick={handleConfirmarSenha} sx={{ flex: 1, boxShadow: 'none' }} disabled={salvandoSenha}>
            {salvandoSenha ? <CircularProgress size={24} /> : "CONFIRMAR"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* DIÁLOGO DE CONFIRMAÇÃO DE ATIVAR/DESATIVAR */}
      <Dialog open={openConfirmDialog} onClose={() => setOpenConfirmDialog(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ color: usuarioEmEdicao?.active !== false ? "#d32f2f" : "#2e7d32", fontWeight: "bold" }}>
          {usuarioEmEdicao?.active !== false ? "Desativar Usuário" : "Reativar Usuário"}
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            {usuarioEmEdicao?.active !== false ? (
              <>
                Tem certeza de que deseja desativar o usuário <strong>{usuarioEmEdicao?.name}</strong>? Ele perderá o acesso ao sistema, mas o histórico será preservado.
              </>
            ) : (
              <>
                Deseja reativar o usuário <strong>{usuarioEmEdicao?.name}</strong>? Ele poderá voltar a acessar o sistema normalmente.
              </>
            )}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenConfirmDialog(false)} disabled={salvando}>Cancelar</Button>
          <Button onClick={alternarStatusUsuario} variant="contained" color={usuarioEmEdicao?.active !== false ? "error" : "success"} disabled={salvando}>
            {salvando ? <CircularProgress size={20} color="inherit" /> : (usuarioEmEdicao?.active !== false ? "Sim, Desativar" : "Sim, Reativar")}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}