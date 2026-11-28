import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

const SALT_ROUNDS = 10;

async function main() {
  // Sin contraseñas en el código: se entra con Google. Para acceso con contraseña en local,
  // define SEED_ADMIN_PASSWORD antes de sembrar.
  const seedPassword = process.env.SEED_ADMIN_PASSWORD;
  const passwordHash = seedPassword ? await bcrypt.hash(seedPassword, SALT_ROUNDS) : null;

  const user = await prisma.user.upsert({
    where: { email: "frandercarrillo2@gmail.com" },
    update: { role: "SUPER_ADMIN", ...(passwordHash ? { passwordHash } : {}) },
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
    // Catálogo de ejemplo. Precios en colones; en la base se guardan en céntimos (×100).
    const catalog = [
      { name: "Extensiones clásicas", description: "Aplicación de una extensión por pestaña natural para un look natural y definido.", category: "Extensiones", priceColones: 25000, durationMinutes: 120 },
      { name: "Extensiones híbridas", description: "Mezcla de clásicas y volumen: un look con textura, más lleno que el clásico sin perder naturalidad.", category: "Extensiones", priceColones: 28000, durationMinutes: 135 },
      { name: "Extensiones volumen", description: "Abundancia y densidad con abanicos ligeros para un acabado más intenso.", category: "Extensiones", priceColones: 32000, durationMinutes: 150 },
      { name: "Mega volumen", description: "Abanicos ultrafinos de muchas extensiones por pestaña para un resultado dramático y muy denso.", category: "Extensiones", priceColones: 38000, durationMinutes: 180 },
      { name: "Efecto wet", description: "Pestañas con acabado húmedo y puntas definidas, el look de tendencia en redes.", category: "Extensiones", priceColones: 30000, durationMinutes: 150 },
      { name: "Retoque clásicas", description: "Relleno de extensiones clásicas entre 2 y 3 semanas después de la aplicación.", category: "Retoques", priceColones: 15000, durationMinutes: 75 },
      { name: "Retoque híbridas", description: "Relleno de extensiones híbridas entre 2 y 3 semanas después de la aplicación.", category: "Retoques", priceColones: 17000, durationMinutes: 90 },
      { name: "Retoque volumen", description: "Relleno de volumen o mega volumen entre 2 y 3 semanas después de la aplicación.", category: "Retoques", priceColones: 18000, durationMinutes: 90 },
      { name: "Lifting de pestañas", description: "Curva tus pestañas naturales desde la raíz; dura de 6 a 8 semanas, sin extensiones.", category: "Lifting", priceColones: 15000, durationMinutes: 60 },
      { name: "Lifting + tinte", description: "Lifting de pestañas con tinte negro para que se vean más largas y oscuras.", category: "Lifting", priceColones: 18000, durationMinutes: 75 },
      { name: "Laminado de cejas", description: "Peina y fija las cejas en la dirección deseada para un efecto lleno y ordenado.", category: "Cejas", priceColones: 15000, durationMinutes: 60 },
      { name: "Diseño de cejas", description: "Diseño según tu rostro con depilación con pinza y cera.", category: "Cejas", priceColones: 6000, durationMinutes: 30 },
      { name: "Diseño + tinte de cejas", description: "Diseño de cejas con tinte para definir y rellenar espacios.", category: "Cejas", priceColones: 10000, durationMinutes: 45 },
      { name: "Retiro de extensiones", description: "Retiro seguro de extensiones con removedor profesional, sin dañar tus pestañas.", category: "Otros", priceColones: 5000, durationMinutes: 30 },
    ];
    await prisma.serviceType.createMany({
      data: catalog.map(({ priceColones, ...service }) => ({
        ...service,
        priceCents: priceColones * 100,
        isActive: true,
      })),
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
