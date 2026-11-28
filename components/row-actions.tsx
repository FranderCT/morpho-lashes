"use client";

import { MoreHorizontal, MoreVertical, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type RowAction = {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  destructive?: boolean;
};

/**
 * Menú ⋮ por fila con el título «Acciones». Las acciones destructivas van al final.
 * `plain`: botón ⋯ redondo y sin línea bajo el título (listas planas).
 * `kebab` (estilo Google): botón ⋮ redondo, menú sin línea bajo el título.
 */
export function RowActions({ actions, variant = "default" }: { actions: RowAction[]; variant?: "default" | "plain" | "kebab" }) {
  const plain = variant === "plain" || variant === "kebab";
  return (
    <div className="flex justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label="Acciones"
              className={plain ? "rounded-full text-muted-foreground aria-expanded:bg-muted aria-expanded:text-foreground" : undefined}
            />
          }
        >
          {variant === "plain" ? <MoreHorizontal /> : <MoreVertical />}
        </DropdownMenuTrigger>
        {/* Título «Acciones» y espacio generoso entre opciones (más fácil de tocar). */}
        <DropdownMenuContent align="end" className="w-52 rounded-xl p-1.5">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="px-2.5 pt-1.5 pb-1 text-[11px] font-semibold tracking-[0.08em] uppercase">
              Acciones
            </DropdownMenuLabel>
            {!plain && <DropdownMenuSeparator />}
            {actions.map((a) => (
              <DropdownMenuItem
                key={a.label}
                variant={a.destructive ? "destructive" : "default"}
                onClick={a.onClick}
                className="gap-2.5 rounded-lg px-2.5 py-2"
              >
                <a.icon /> {a.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
