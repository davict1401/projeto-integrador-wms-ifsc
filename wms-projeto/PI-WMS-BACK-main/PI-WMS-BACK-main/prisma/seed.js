import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.user.upsert({
    where: { email: "admin1@wms.com" },
    update: {},
    create: {
      name: "Admin 1",
      email: "admin1@wms.com",
      password: "admi1npassword123", // Altere para a senha desejada
      role: "ADMIN",
    },
  });

  await prisma.user.upsert({
    where: { email: "admin2@wms.com" },
    update: {},
    create: {
      name: "Admin 2",
      email: "admin2@wms.com",
      password: "admi2npassword123", // Altere para a senha desejada
      role: "ADMIN",
    },
  });

  console.log("Administradores criados com sucesso no banco!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });