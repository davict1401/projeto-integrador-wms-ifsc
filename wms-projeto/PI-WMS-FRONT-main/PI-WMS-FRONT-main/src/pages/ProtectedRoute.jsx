import { Navigate, useLocation } from "react-router-dom";

export default function ProtectedRoute({ children }) {
  // valida o ID do usuário em vez do nome (mais seguro)
  const userId = localStorage.getItem("userId");
  const location = useLocation();

  if (!userId) {
    return (
      <Navigate 
        to="/" 
        state={{ aviso: "Acesso restrito: faça login antes de acessar o sistema." }} 
        replace 
      />
    );
  }

  return children;
}