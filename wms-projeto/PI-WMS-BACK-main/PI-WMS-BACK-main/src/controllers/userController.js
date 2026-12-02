import * as userService from "../services/userService.js";
import bcrypt from "bcrypt";

export async function getAll(req, res) {
  try {
    const users = await userService.getUsers();
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar usuários" });
  }
}

export async function create(req, res) {
  try {
    const { name, email, password, role } = req.body;
    
    // 1. Gera o hash da senha usando bcrypt (10 rounds de processamento é o padrão seguro)
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const userData = {
      name,
      email,
      password: hashedPassword, // Salva o hash em vez da senha em texto puro
      role: role || "OPERATOR" // Garante o padrão caso não seja enviado
    };

    const newUser = await userService.createUser(userData);
    res.status(201).json(newUser);
  } catch (error) {
    res.status(500).json({ error: "Erro ao criar usuário" });
  }
}

export async function update(req, res) {
  try {
    const updatedUser = await userService.updateUser(req.params.id, req.body);
    res.json(updatedUser);
  } catch (error) {
    res.status(500).json({ error: "Erro ao atualizar usuário" });
  }
}

export async function remove(req, res) {
  try {
    await userService.deleteUser(req.params.id);
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: "Erro ao excluir usuário" });
  }
}

export async function getUserStats(req, res) {
  try {
    const stats = await userService.getUserStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar estatísticas de usuários." });
  }
}

export async function getAllWithAdmins(req, res) {
  try {
    const users = await userService.getAllUsers();
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar todos os usuários" });
  }
}

// alteração de Senha ---
export async function changePassword(req, res) {
  try {
    const { id } = req.params;
    const { currentPassword, newPassword } = req.body;

    // 1. Busca o usuário no banco (necessário para pegar o hash atual da senha)
    const user = await userService.getUserById(Number(id));
    if (!user) {
      return res.status(404).json({ error: "Usuário não encontrado." });
    }

    // 2. Compara a senha digitada no modal com o hash salvo no banco
    const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
    
    if (!isPasswordValid) {
      // Retorna exatamente a string de erro mapeada para a tela
      return res.status(400).json({ error: "Senha atual inválida!" });
    }

    // 3. Criptografa a nova senha
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);

    // 4. Atualiza o usuário no banco de dados apenas com a nova senha
    await userService.updateUser(id, { password: hashedNewPassword });

    res.json({ message: "Senha atualizada com sucesso!" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro interno ao atualizar a senha." });
  }
}