import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Box, Paper, Typography, TextField, Button, Avatar, 
  Alert, Divider, IconButton, Modal, Stack 
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";

export default function Perfil() {
  const navigate = useNavigate();
  const [userId, setUserId] = useState(null);
  const [mensagemGlobal, setMensagemGlobal] = useState({ texto: "", tipo: "" });

  // Dados reais que vieram do banco
  const [dadosOriginais, setDadosOriginais] = useState({ name: "", email: "" });
  
  // Rascunho para edição na tela
  const [rascunho, setRascunho] = useState({ name: "", email: "" });
  
  // Controle de qual campo está sendo editado na tela
  const [campoEmEdicao, setCampoEmEdicao] = useState(null); 
  const [valorTemporario, setValorTemporario] = useState("");

  // Controle da Janelinha (Modal) de Senha
  const [modalSenhaAberta, setModalSenhaAberta] = useState(false);
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [repetirNovaSenha, setRepetirNovaSenha] = useState("");
  const [mensagemSenha, setMensagemSenha] = useState({ texto: "", tipo: "" });

  useEffect(() => {
    const id = localStorage.getItem("userId");
    if (id) {
      setUserId(id);
      fetch(`http://localhost:3000/users/${id}`)
        .then((res) => res.json())
        .then((data) => {
          setDadosOriginais({ name: data.name || "", email: data.email || "" });
          setRascunho({ name: data.name || "", email: data.email || "" });
        })
        .catch((err) => console.error("Erro ao carregar perfil:", err));
    }
  }, []);

  // Auxiliar para a inicial do avatar
  const getInicial = (nome) => {
    if (!nome) return "U";
    const primeira = nome.trim()[0]; 
    return /^[a-zA-ZÀ-ÿ]$/.test(primeira) ? primeira.toUpperCase() : "U";
  };

  // --- FUNÇÕES DE EDIÇÃO INLINE (NOME E EMAIL) ---
  const iniciarEdicao = (campo) => {
    setCampoEmEdicao(campo);
    setValorTemporario(rascunho[campo]);
  };

  const salvarEdicaoLocal = () => {
    if (valorTemporario.trim() === "") {
      setCampoEmEdicao(null);
      return; // Não deixa salvar vazio no rascunho
    }
    setRascunho({ ...rascunho, [campoEmEdicao]: valorTemporario });
    setCampoEmEdicao(null);
  };

  // --- FUNÇÃO DO BOTÃO "SALVAR ALTERAÇÕES" ---
  const handleSalvarAlteracoes = async () => {
    setMensagemGlobal({ texto: "", tipo: "" });
    try {
      const response = await fetch(`http://localhost:3000/users/${userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: rascunho.name, email: rascunho.email })
      });

      if (response.ok) {
        setMensagemGlobal({ texto: "Perfil atualizado com sucesso!", tipo: "success" });
        setDadosOriginais({ name: rascunho.name, email: rascunho.email });
        localStorage.setItem("userName", rascunho.name); // Atualiza no navegador
        window.dispatchEvent(new Event("perfilAtualizado"));
      } else {
        setMensagemGlobal({ texto: "Erro ao atualizar perfil.", tipo: "error" });
      }
    } catch (error) {
      setMensagemGlobal({ texto: "Erro no servidor ao salvar.", tipo: "error" });
    }
  };

  // --- FUNÇÕES DA JANELA DE ALTERAR SENHA ---
  const handleAlterarSenha = async (e) => {
    e.preventDefault();
    setMensagemSenha({ texto: "", tipo: "" });

    // Validação local: verifica se as duas senhas novas são idênticas
    if (novaSenha !== repetirNovaSenha) {
      setMensagemSenha({ texto: "A nova senha e a confirmação não coincidem!", tipo: "error" });
      return;
    }

    try {
      const response = await fetch(`http://localhost:3000/users/${userId}/change-password`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: senhaAtual, newPassword: novaSenha })
      });
      const dados = await response.json();

      if (response.ok) {
        setMensagemSenha({ texto: "Senha atualizada com sucesso!", tipo: "success" });
        setSenhaAtual("");
        setNovaSenha("");
        setRepetirNovaSenha("");
        // Fecha a janelinha automaticamente após 2 segundos
        setTimeout(() => {
          setModalSenhaAberta(false);
          setMensagemSenha({ texto: "", tipo: "" });
        }, 2000);
      } else {
        setMensagemSenha({ texto: dados.error || "Erro ao alterar senha.", tipo: "error" });
      }
    } catch (error) {
      setMensagemSenha({ texto: "Erro no servidor ao tentar trocar senha.", tipo: "error" });
    }
  };

  const fecharModal = () => {
    setModalSenhaAberta(false);
    setMensagemSenha({ texto: "", tipo: "" });
    setSenhaAtual("");
    setNovaSenha("");
    setRepetirNovaSenha("");
  };

  return (
    <Box sx={{ maxWidth: 600, mx: "auto", mt: 2 }}>
      <Typography variant="h4" sx={{ mb: 3, fontWeight: "bold" }}>
        Meu Perfil
      </Typography>

      <Paper sx={{ p: 4, borderRadius: 3 }}>
        {mensagemGlobal.texto && (
          <Alert severity={mensagemGlobal.tipo} sx={{ mb: 3 }}>
            {mensagemGlobal.texto}
          </Alert>
        )}

        <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", mb: 4 }}>
          <Avatar sx={{ width: 100, height: 100, fontSize: "3rem", bgcolor: "#3b82f6" }}>
            {getInicial(dadosOriginais.name)}
          </Avatar>
        </Box>

        <Stack spacing={3} divider={<Divider />}>
          
          {/* CAMPO NOME */}
          <Box>
            <Typography variant="caption" color="text.secondary">Nome Completo</Typography>
            {campoEmEdicao === "name" ? (
              <Box sx={{ display: "flex", gap: 1, mt: 1 }}>
                <TextField 
                  size="small" fullWidth autoFocus
                  value={valorTemporario} onChange={(e) => setValorTemporario(e.target.value)} 
                />
                <Button size="small" variant="outlined" onClick={() => setCampoEmEdicao(null)}>Cancelar</Button>
                <Button size="small" variant="contained" onClick={salvarEdicaoLocal}>Salvar</Button>
              </Box>
            ) : (
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Typography variant="body1" fontWeight="500">{rascunho.name}</Typography>
                <IconButton onClick={() => iniciarEdicao("name")} color="primary"><EditIcon /></IconButton>
              </Box>
            )}
          </Box>

          {/* CAMPO E-MAIL */}
          <Box>
            <Typography variant="caption" color="text.secondary">E-mail</Typography>
            {campoEmEdicao === "email" ? (
              <Box sx={{ display: "flex", gap: 1, mt: 1 }}>
                <TextField 
                  size="small" fullWidth autoFocus
                  value={valorTemporario} onChange={(e) => setValorTemporario(e.target.value)} 
                />
                <Button size="small" variant="outlined" onClick={() => setCampoEmEdicao(null)}>Cancelar</Button>
                <Button size="small" variant="contained" onClick={salvarEdicaoLocal}>Salvar</Button>
              </Box>
            ) : (
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Typography variant="body1" fontWeight="500">{rascunho.email}</Typography>
                <IconButton onClick={() => iniciarEdicao("email")} color="primary"><EditIcon /></IconButton>
              </Box>
            )}
          </Box>

          {/* BOTÃO EDITAR SENHA */}
          <Box sx={{ pt: 1 }}>
            <Button variant="outlined" onClick={() => setModalSenhaAberta(true)}>
              Editar Senha
            </Button>
          </Box>
        </Stack>

        {/* BOTÕES GLOBAIS DE SALVAR/CANCELAR O PERFIL */}
        <Box sx={{ display: 'flex', gap: 2, mt: 4 }}>
          <Button variant="outlined" color="inherit" size="large" fullWidth onClick={() => navigate(-1)}>
            Cancelar / Voltar
          </Button>
          <Button variant="contained" color="primary" size="large" fullWidth onClick={handleSalvarAlteracoes}>
            Salvar Alterações
          </Button>
        </Box>
      </Paper>

      {/* JANELA (MODAL) DE ALTERAR SENHA */}
      <Modal open={modalSenhaAberta} onClose={fecharModal}>
        <Box sx={{
          position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
          width: 400, bgcolor: 'background.paper', borderRadius: 2, p: 4, boxShadow: 24
        }}>
          <Typography variant="h6" fontWeight="bold" sx={{ mb: 2 }}>Alterar Senha</Typography>

          {mensagemSenha.texto && (
            <Alert severity={mensagemSenha.tipo} sx={{ mb: 2 }}>{mensagemSenha.texto}</Alert>
          )}

          <form onSubmit={handleAlterarSenha}>
            <Stack spacing={2}>
              <TextField 
                label="Senha Atual" type="password" fullWidth required
                value={senhaAtual} onChange={(e) => setSenhaAtual(e.target.value)}
              />
              <TextField 
                label="Nova Senha" type="password" fullWidth required
                value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)}
              />
              <TextField 
                label="Repetir Nova Senha" type="password" fullWidth required
                value={repetirNovaSenha} onChange={(e) => setRepetirNovaSenha(e.target.value)}
              />
              <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
                <Button variant="outlined" fullWidth onClick={fecharModal}>Cancelar</Button>
                <Button type="submit" variant="contained" color="primary" fullWidth>Confirmar</Button>
              </Box>
            </Stack>
          </form>
        </Box>
      </Modal>

    </Box>
  );
}