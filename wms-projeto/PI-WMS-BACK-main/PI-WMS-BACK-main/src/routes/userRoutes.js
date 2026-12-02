import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import { getAll, create, update, remove, changePassword, getAllWithAdmins } from "../controllers/userController.js"; // changePassword adicionado aqui

const router = Router();
const prisma = new PrismaClient(); 

router.get("/all", getAllWithAdmins);
router.get("/", getAll);
router.post("/", create);

// ROTA DE ESTATÍSTICAS DO DASHBOARD (DEVE vir antes de /:id)
router.get("/stats", async (req, res) => {
  try {
    const admins = await prisma.user.count({ where: { role: "ADMIN" } });
    const operators = await prisma.user.count({ where: { role: "OPERATOR" } });

    res.status(200).json({
      admins,
      operators,
      total: admins + operators
    });
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar estatísticas de usuários." });
  }
});

// alterar Senha com validação via Controller (usando bcrypt)
router.put('/:id/change-password', changePassword);

// buscar usuário por ID (para carregar o perfil)
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const user = await prisma.user.findUnique({ where: { id: Number(id) } });
    if (user) {
      res.status(200).json(user);
    } else {
      res.status(404).json({ error: "Usuário não encontrado." });
    }
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar usuário." });
  }
});

// a rota original de update fica por último
router.put("/:id", update);
router.delete("/:id", remove);

export default router;