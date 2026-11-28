"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const ITEM = "flex min-h-14 items-center rounded-xl px-4 text-2xl hover:bg-muted";

/** Menú hamburguesa de las páginas públicas en móvil: las opciones secundarias a «Agendar cita». */
export function SiteMenu({ links }: { links: Array<{ href: string; label: string }> }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={<Button variant="ghost" className="size-12 rounded-full md:hidden" aria-label="Abrir menú" />}
      >
        <Menu className="size-8" />
      </SheetTrigger>
      <SheetContent side="right" showCloseButton={false} className="data-[side=right]:w-4/5">
        <SheetHeader className="flex-row items-center justify-between pl-6">
          <SheetTitle className="text-xl">Menú</SheetTitle>
          <SheetClose
            render={<Button variant="ghost" className="size-12 rounded-full" aria-label="Cerrar menú" />}
          >
            <X className="size-7" />
          </SheetClose>
        </SheetHeader>
        <nav aria-label="Menú" className="px-2">
          <ul className="flex flex-col gap-1">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} onClick={close} className={ITEM}>
                  {link.label}
                </Link>
              </li>
            ))}
            <li className="mt-2 border-t pt-2">
              <Link href="/login" onClick={close} className={ITEM}>
                Iniciar sesión
              </Link>
            </li>
          </ul>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
