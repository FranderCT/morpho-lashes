export { cn } from "cn"

/** Texto para comparar al buscar: sin mayúsculas ni tildes («clasico» encuentra «Clásico»). */
export function searchable(text: string) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}
