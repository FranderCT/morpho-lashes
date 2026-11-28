import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

export function hashToken(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function generateOpaqueToken(bytes = 32) {
  return randomBytes(bytes).toString("base64url");
}

export function findOAuthClient(clientId: string) {
  return prisma.oAuthClient.findUnique({ where: { clientId } });
}

export function createOAuthClient(data: {
  clientId: string;
  clientSecretHash: string | null;
  clientName: string | null;
  redirectUris: string[];
  grantTypes: string[];
  tokenEndpointAuthMethod: string;
}) {
  return prisma.oAuthClient.create({ data });
}

export function createAuthCode(data: {
  code: string;
  clientId: string;
  idUser: string;
  redirectUri: string;
  codeChallenge: string | null;
  codeChallengeMethod: string | null;
  scopes: string[];
  expiresAt: Date;
}) {
  return prisma.oAuthAuthCode.create({ data });
}

export function findAuthCode(code: string) {
  return prisma.oAuthAuthCode.findUnique({
    where: { code },
    include: { client: true },
  });
}

export function markAuthCodeUsed(id: string) {
  return prisma.oAuthAuthCode.update({
    where: { id },
    data: { usedAt: new Date() },
  });
}

export function createRefreshToken(data: {
  tokenHash: string;
  clientId: string;
  idUser: string;
  scopes: string[];
  expiresAt: Date;
}) {
  return prisma.oAuthRefreshToken.create({ data });
}

export function findRefreshToken(tokenHash: string) {
  return prisma.oAuthRefreshToken.findUnique({
    where: { tokenHash },
    include: { client: true },
  });
}

export function revokeRefreshToken(id: string) {
  return prisma.oAuthRefreshToken.update({
    where: { id },
    data: { revokedAt: new Date() },
  });
}
