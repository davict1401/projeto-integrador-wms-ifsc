import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  console.log("Buscando usuários no banco de dados...");
  const users = await prisma.user.findMany();
  
  let count = 0;
  
  for (const user of users) {
    // Verifica se a senha já não é um hash do bcrypt 
    // (hashes do bcrypt geralmente começam com $2a$, $2b$ ou $2y$)
    if (!user.password.startsWith('$2')) {
      const hashedPassword = await bcrypt.hash(user.password, 10);
      
      await prisma.user.update({
        where: { id: user.id },
        data: { password: hashedPassword }
      });
      
      console.log(`Senha do usuário ID ${user.id} convertida com sucesso.`);
      count++;
    }
  }
  
  console.log(`Concluído! ${count} senhas foram atualizadas para hash.`);
}

main()
  .catch((e) => {
    console.error("Erro ao converter senhas:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });