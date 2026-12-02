import { useState, useEffect } from "react";
import { Outlet, Link, useNavigate } from "react-router-dom";
import {
  Box, Drawer, List, ListItem, ListItemButton, ListItemIcon, 
  ListItemText, Toolbar, Typography, Avatar, Menu, MenuItem, Divider
} from "@mui/material";

const drawerWidth = 240;

export default function Layout() {
  const navigate = useNavigate();
  const [nomeUsuario, setNomeUsuario] = useState("");
  const [userRole, setUserRole] = useState("OPERATOR");
  const [userAvatar, setUserAvatar] = useState(null);

  const [anchorEl, setAnchorEl] = useState(null);
  const openMenu = Boolean(anchorEl);

  useEffect(() => {
    // Transformamos a busca em uma função isolada
    const carregarDadosDoUsuario = () => {
      setNomeUsuario(localStorage.getItem("userName") || "");
      setUserRole(localStorage.getItem("userRole") || "OPERATOR");
      setUserAvatar(localStorage.getItem("userAvatar") || null);
    };

    carregarDadosDoUsuario(); // Roda ao abrir a tela

    // Fica "ouvindo" caso o Perfil avise que os dados mudaram
    window.addEventListener("perfilAtualizado", carregarDadosDoUsuario);

    return () => {
      window.removeEventListener("perfilAtualizado", carregarDadosDoUsuario);
    };
  }, []);

  const getInicial = (nome) => {
    if (!nome) return "U";
    const primeiraLetra = nome.trim()[0]; 
    const ehLetra = /^[a-zA-ZÀ-ÿ]$/.test(primeiraLetra);
    return ehLetra ? primeiraLetra.toUpperCase() : "U";
  };

  const handleMenuOpen = (event) => setAnchorEl(event.currentTarget);
  const handleMenuClose = () => setAnchorEl(null);

  const handleMeuPerfil = () => {
    handleMenuClose();
    navigate("/perfil"); 
  };

  const handleLogout = () => {
    handleMenuClose();
    localStorage.clear();
    sessionStorage.clear();
    navigate("/");
  };

  const rotasBase = [
    { text: "Dashboard", path: "/dashboard" },
    { text: "Produtos", path: "/produtos" },
    { text: "Pedidos", path: "/pedidos" },
    { text: "Movimentações", path: "/movimentacoes" },
    { text: "Usuários", path: "/usuarios" },
    { text: "Localizações", path: "/localizacoes" },
  ];

  const rotasPermitidas = rotasBase.filter((rota) => {
    if (rota.text === "Usuários" && userRole !== "ADMIN") return false;
    return true; 
  });

  return (
    <Box sx={{ display: "flex" }}>
      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth, flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: drawerWidth, boxSizing: "border-box",
            backgroundColor: "#1e293b", color: "white",
            display: "flex", flexDirection: "column",
          },
        }}
      >
        <Box>
          <Toolbar sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mt: 1, mb: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: "bold", letterSpacing: 1 }}>
              WMS
            </Typography>
            
            <Avatar 
              src={userAvatar} 
              onClick={handleMenuOpen}
              sx={{ 
                bgcolor: "#3b82f6", width: 36, height: 36, 
                fontWeight: "bold", fontSize: "1rem", cursor: "pointer",
                transition: "0.2s", "&:hover": { opacity: 0.8 }
              }}
            >
              {!userAvatar && getInicial(nomeUsuario)}
            </Avatar>

            <Menu
              anchorEl={anchorEl} open={openMenu} onClose={handleMenuClose}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              PaperProps={{ sx: { mt: 1, minWidth: 150 } }}
            >
              <MenuItem onClick={handleMeuPerfil} sx={{ fontWeight: 'bold' }}>Meu Perfil</MenuItem>
              <Divider />
              <MenuItem onClick={handleLogout} sx={{ color: "error.main" }}>Sair</MenuItem>
            </Menu>
          </Toolbar>

          <List>
            {rotasPermitidas.map((item) => (
              <ListItem key={item.text} disablePadding>
                <ListItemButton
                  component={Link} to={item.path}
                  sx={{ "&:hover": { backgroundColor: "#334155" } }}
                >
                  <ListItemText primary={item.text} />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        </Box>
      </Drawer>

      <Box
        component="main"
        sx={{ flexGrow: 1, p: 4, backgroundColor: "#f1f5f9", minHeight: "100vh" }}
      >
        <Outlet />
      </Box>
    </Box>
  );
}