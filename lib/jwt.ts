import { SignJWT, jwtVerify } from "jose";
import { ROLES, type Role } from "@/lib/roles";

const secret = new TextEncoder().encode(process.env.JWT_SECRET);

export type JwtPayload = {
  idUser: string;
  username: string;
  email: string;
  role: Role;
};

export async function signJwt(payload: JwtPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
}

export async function verifyJwt(token: string): Promise<JwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    // Tokens emitidos antes de existir los roles no son válidos.
    if (!ROLES.includes(payload.role as Role)) return null;
    return payload as unknown as JwtPayload;
  } catch {
    return null;
  }
}
