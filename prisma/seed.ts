import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

const SALT_ROUNDS = 10;

async function main() {
  const passwordHash = await bcrypt.hash("Frander123", SALT_ROUNDS);

  const user = await prisma.user.upsert({
    where: { email: "frandercarrillo2@gmail.com" },
    update: { role: "SUPER_ADMIN" },
    create: {
      username: "franderct",
      email: "frandercarrillo2@gmail.com",
      passwordHash,
      role: "SUPER_ADMIN",
    },
  });

  console.log("Seeded user:", user.idUser, user.username, user.email, user.role);

  const existingServices = await prisma.serviceType.count({
    where: { deletedAt: null },
  });

  if (existingServices === 0) {
    await prisma.serviceType.createMany({
      data: [
        {
          name: "Extensiones clásicas",
          description:
            "Aplicación de una extensión por pestaña natural para un look natural y definido.",
          priceCents: 45000,
          durationMinutes: 120,
          isActive: true,
        },
        {
          name: "Extensiones volumen",
          description:
            "Abundancia y densidad con abanicos ligeros para un acabado más intenso.",
          priceCents: 65000,
          durationMinutes: 150,
          isActive: true,
        },
      ],
    });
    console.log("Seeded sample service types");
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
