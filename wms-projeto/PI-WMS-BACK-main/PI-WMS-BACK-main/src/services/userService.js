import prisma from "../prisma/client.js";

export async function getUsers() {
  // Retorna apenas os operadores para a tela de Gestão de Usuários
  return await prisma.user.findMany({
    where: { role: "OPERATOR" },
    select: { id: true, name: true, email: true, role: true, active: true }
  });
}

export async function getAllUsers() {
  // Retorna todos os usuários (ADMIN e OPERATOR) para o filtro de movimentações
  return await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, active: true }
  });
}

export async function createUser(data) {
  return await prisma.user.create({ 
    data: { ...data, role: "OPERATOR", active: true } 
  });
}

export async function updateUser(id, data) {
  return await prisma.user.update({
    where: { id: Number(id) }, 
    data,
  });
}

export async function deleteUser(id) {
  const user = await prisma.user.findUnique({ where: { id: Number(id) } });

  if (!user) {
    throw new Error("Usuário não encontrado.");
  }

  if (user.role === "ADMIN") {
    throw new Error("Não é permitido desativar contas administrativas via sistema.");
  }

  return await prisma.user.update({
    where: { id: Number(id) },
    data: { active: false },
  });
}

export async function getUserStats() {
  const admins = await prisma.user.count({ where: { role: "ADMIN" } });
  const operators = await prisma.user.count({ where: { role: "OPERATOR", active: true } });
  
  return { admins, operators, total: admins + operators };
}

export async function getUserById(id) {
  return await prisma.user.findUnique({
    where: { id: Number(id) }
  });
} 