import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "@/src/lib/prisma";

const SALT_ROUNDS = 10;

async function main() {
  const passwordHash = await bcrypt.hash("Frander123", SALT_ROUNDS);

  const user = await prisma.user.upsert({
    where: { email: "frandercarrillo2@gmail.com" },
    update: {},
    create: {
      username: "franderct",
      email: "frandercarrillo2@gmail.com",
      passwordHash,
    },
  });

  console.log("Seeded user:", user.idUser, user.username, user.email);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
