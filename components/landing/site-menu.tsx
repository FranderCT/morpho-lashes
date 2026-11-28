"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const ITEM = "flex min-h-12 items-center rounded-xl px-4 text-lg hover:bg-muted";

/** Menú hamburguesa de la landing en móvil: las opciones secundarias a «Agendar cita». */
export function SiteMenu({ links }: { links: Array<{ href: string; label: string }> }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={<Button variant="ghost" className="size-11 rounded-full md:hidden" aria-label="Abrir menú" />}
      >
        <Menu className="size-6" />
      </SheetTrigger>
      <SheetContent side="right">
        <SheetHeader>
          <SheetTitle>Menú</SheetTitle>
        </SheetHeader>
        <nav aria-label="Menú" className="px-2">
          <ul className="flex flex-col gap-1">
            {links.map((link) => (
              <li key={link.href}>
                <a href={link.href} onClick={close} className={ITEM}>
                  {link.label}
                </a>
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
