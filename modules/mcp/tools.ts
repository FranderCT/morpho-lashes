import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import {
  bulkCreateSlots,
  confirmSlot,
  createSlot,
  deleteSlot,
  listSlots,
  releaseSlot,
} from "@/app/api/appointments/repository";
import { createSlotSchema } from "@/app/api/appointments/schema";
import { bulkCreateSlotsSchema } from "@/app/api/appointments/bulk/schema";
import {
  bookSlot,
  listAvailableSlots,
  listSlotsForCustomer,
} from "@/app/api/public/appointments/repository";
import { bookSlotSchema } from "@/app/api/public/appointments/schema";
import {
  createServiceType,
  deleteServiceType,
  getServices,
  toPublicService,
  updateServiceType,
} from "@/app/api/services/service";
import { listActiveServices } from "@/app/api/services/repository";
import {
  createServiceSchema,
  updateServiceSchema,
} from "@/app/api/services/schema";
import {
  createStaffOrClient,
  deleteUser,
  getUserById,
  getUsers,
  toPublicUser,
  updateUser,
  updateUserPhone,
} from "@/app/api/users/service";
import {
  createUserSchema,
  updateUserSchema,
} from "@/app/api/users/schema";
import { canManageUsers, isStaff } from "@/lib/roles";
import { getMcpActor } from "@/modules/mcp/auth-context";
import { errorResult, jsonResult } from "@/modules/mcp/result";

function requireStaff() {
  const actor = getMcpActor();
  if (!isStaff(actor.role)) {
    throw new Error("FORBIDDEN");
  }
  return actor;
}

function requireAdmin() {
  const actor = getMcpActor();
  if (!canManageUsers(actor.role)) {
    throw new Error("FORBIDDEN");
  }
  return actor;
}

async function wrap(run: () => Promise<unknown>) {
  try {
    return jsonResult(await run());
  } catch (error) {
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return errorResult("No tienes permiso para esta acción.");
    }
    throw error;
  }
}

/** Registra tools visibles según el role del actor actual. */
export function registerMorphoTools(server: McpServer) {
  const actor = getMcpActor();

  server.registerTool(
    "whoami",
    {
      title: "Who am I",
      description: "Devuelve el perfil Morpho autenticado (id, email, role).",
    },
    async () =>
      wrap(async () => {
        const user = await getUserById(actor.idUser);
        if (!user) return { error: "NOT_FOUND" };
        return { user: toPublicUser(user), scopes: actor.scopes };
      })
  );

  server.registerTool(
    "list_public_services",
    {
      title: "List public services",
      description: "Lista el catálogo de servicios activos de Morpho Lash.",
    },
    async () => wrap(async () => ({ services: await listActiveServices() }))
  );

  server.registerTool(
    "list_available_slots",
    {
      title: "List available slots",
      description: "Lista horarios disponibles para agendar (futuros).",
    },
    async () => wrap(async () => ({ slots: await listAvailableSlots(actor.idUser) }))
  );

  server.registerTool(
    "book_slot",
    {
      title: "Book slot",
      description:
        "Reserva un horario disponible para la persona autenticada.",
      inputSchema: bookSlotSchema.extend({
        idSlot: z.uuid(),
      }),
    },
    async (input) =>
      wrap(async () => {
        const user = await getUserById(actor.idUser);
        if (!user) return { error: "UNAUTHORIZED" };

        const { idSlot, ...booking } = input;
        const result = await bookSlot(
          idSlot,
          { idUser: user.idUser, email: user.email },
          booking
        );
        if ("error" in result) return result;

        if (user.phone !== booking.customerPhone) {
          await updateUserPhone(user.idUser, booking.customerPhone);
        }
        return { ok: true, idSlot };
      })
  );

  server.registerTool(
    "list_my_appointments",
    {
      title: "List my appointments",
      description: "Lista las próximas citas de la persona autenticada.",
    },
    async () =>
      wrap(async () => ({
        appointments: await listSlotsForCustomer(actor.idUser),
      }))
  );

  if (!isStaff(actor.role)) return;

  server.registerTool(
    "list_appointments",
    {
      title: "List appointments",
      description: "Lista todos los horarios/citas (staff).",
    },
    async () =>
      wrap(async () => {
        requireStaff();
        return { slots: await listSlots() };
      })
  );

  server.registerTool(
    "create_slot",
    {
      title: "Create slot",
      description: "Crea un horario disponible (ISO 8601).",
      inputSchema: createSlotSchema,
    },
    async (input) =>
      wrap(async () => {
        requireStaff();
        const slot = await createSlot(new Date(input.startAt));
        return { slot };
      })
  );

  server.registerTool(
    "bulk_create_slots",
    {
      title: "Bulk create slots",
      description: "Crea varios horarios disponibles. Omite duplicados.",
      inputSchema: bulkCreateSlotsSchema,
    },
    async (input) =>
      wrap(async () => {
        requireStaff();
        return bulkCreateSlots(input.startAts.map((value) => new Date(value)));
      })
  );

  server.registerTool(
    "import_schedule",
    {
      title: "Import schedule",
      description:
        "Importa horarios desde una lista de fechas ISO (texto/JSON). Equivalente a bulk_create_slots.",
      inputSchema: bulkCreateSlotsSchema,
    },
    async (input) =>
      wrap(async () => {
        requireStaff();
        return bulkCreateSlots(input.startAts.map((value) => new Date(value)));
      })
  );

  server.registerTool(
    "delete_slot",
    {
      title: "Delete slot",
      description: "Elimina un horario por id.",
      inputSchema: z.object({ idSlot: z.uuid() }),
    },
    async ({ idSlot }) =>
      wrap(async () => {
        requireStaff();
        try {
          await deleteSlot(idSlot);
          return { ok: true };
        } catch {
          return { error: "NOT_FOUND" };
        }
      })
  );

  server.registerTool(
    "release_slot",
    {
      title: "Release slot",
      description: "Libera una reserva y deja el horario disponible otra vez.",
      inputSchema: z.object({ idSlot: z.uuid() }),
    },
    async ({ idSlot }) =>
      wrap(async () => {
        requireStaff();
        const ok = await releaseSlot(idSlot);
        return ok ? { ok: true } : { error: "NOT_BOOKED" };
      })
  );

  server.registerTool(
    "confirm_slot",
    {
      title: "Confirm slot",
      description: "Marca una reserva como confirmada.",
      inputSchema: z.object({ idSlot: z.uuid() }),
    },
    async ({ idSlot }) =>
      wrap(async () => {
        requireStaff();
        const ok = await confirmSlot(idSlot);
        return ok ? { ok: true } : { error: "NOT_BOOKED" };
      })
  );

  server.registerTool(
    "list_services",
    {
      title: "List services",
      description: "Lista todos los servicios (incluidos inactivos) para staff.",
    },
    async () =>
      wrap(async () => {
        requireStaff();
        return { services: await getServices() };
      })
  );

  server.registerTool(
    "create_service",
    {
      title: "Create service",
      description: "Crea un servicio del catálogo. La imagen se sube en el dashboard.",
      inputSchema: createServiceSchema,
    },
    async (input) =>
      wrap(async () => {
        requireStaff();
        const { service } = await createServiceType(input);
        return { service: toPublicService(service) };
      })
  );

  server.registerTool(
    "update_service",
    {
      title: "Update service",
      description: "Actualiza un servicio existente.",
      inputSchema: z.intersection(
        z.object({ idService: z.uuid() }),
        updateServiceSchema
      ),
    },
    async (input) =>
      wrap(async () => {
        requireStaff();
        const { idService, ...data } = input;
        const result = await updateServiceType(idService, data);
        if ("error" in result) return result;
        return { service: toPublicService(result.service) };
      })
  );

  server.registerTool(
    "delete_service",
    {
      title: "Delete service",
      description: "Elimina (soft-delete) un servicio.",
      inputSchema: z.object({ idService: z.uuid() }),
    },
    async ({ idService }) =>
      wrap(async () => {
        requireStaff();
        return deleteServiceType(idService);
      })
  );

  if (!canManageUsers(actor.role)) return;

  server.registerTool(
    "list_users",
    {
      title: "List users",
      description: "Lista usuarios del sistema (solo SUPER_ADMIN).",
    },
    async () =>
      wrap(async () => {
        requireAdmin();
        return { users: await getUsers() };
      })
  );

  server.registerTool(
    "create_user",
    {
      title: "Create user",
      description:
        "Crea un usuario. Password opcional (sin password entra solo con Google).",
      inputSchema: createUserSchema,
    },
    async (input) =>
      wrap(async () => {
        requireAdmin();
        const result = await createStaffOrClient(input);
        if ("error" in result) return result;
        return { user: toPublicUser(result.user) };
      })
  );

  server.registerTool(
    "update_user",
    {
      title: "Update user",
      description: "Actualiza un usuario existente.",
      inputSchema: z.intersection(
        z.object({ idUser: z.uuid() }),
        updateUserSchema
      ),
    },
    async (input) =>
      wrap(async () => {
        requireAdmin();
        const { idUser, ...data } = input;
        const result = await updateUser(idUser, data);
        if ("error" in result) return result;
        return { user: toPublicUser(result.user) };
      })
  );

  server.registerTool(
    "delete_user",
    {
      title: "Delete user",
      description: "Elimina (soft-delete) un usuario.",
      inputSchema: z.object({ idUser: z.uuid() }),
    },
    async ({ idUser }) =>
      wrap(async () => {
        requireAdmin();
        const result = await deleteUser(idUser);
        if ("error" in result) return result;
        return { ok: true, idUser };
      })
  );
}
