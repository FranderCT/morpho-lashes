import { createHash } from "node:crypto";

/** Verifica PKCE S256 (o plain). */
export function verifyPkce(
  codeVerifier: string,
  codeChallenge: string,
  method: string | null | undefined
): boolean {
  if (!codeVerifier || !codeChallenge) return false;

  if (method === "S256" || !method) {
    const digest = createHash("sha256").update(codeVerifier).digest();
    const computed = digest
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
    return computed === codeChallenge;
  }

  if (method === "plain") {
    return codeVerifier === codeChallenge;
  }

  return false;
}
