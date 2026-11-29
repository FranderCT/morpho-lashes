"use client";

import { useState } from "react";
import { SearchInput } from "@/components/search-input";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

/**
 * Diálogo para buscar y elegir: título, buscador fijo arriba, resultados con desplazamiento
 * y, si se quiere, un pie. La búsqueda empieza vacía cada vez que se abre.
 */
export function PickerDialog({
  open,
  onClose,
  ...content
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  placeholder: string;
  children: (search: string) => React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      {/* Alto fijo: la ventana no salta mientras se filtra. */}
      <DialogContent className="flex h-[min(36rem,85dvh)] flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-lg [&>[data-slot=dialog-close]]:top-5 [&>[data-slot=dialog-close]]:right-5">
        <PickerBody {...content} />
      </DialogContent>
    </Dialog>
  );
}

function PickerBody({
  title,
  placeholder,
  children,
  footer,
}: Omit<React.ComponentProps<typeof PickerDialog>, "open" | "onClose">) {
  const [search, setSearch] = useState("");
  return (
    <>
      <div className="flex flex-col gap-4 border-b px-6 pt-6 pb-4">
        <DialogTitle className="pr-10 text-xl leading-tight font-semibold">{title}</DialogTitle>
        <SearchInput
          variant="soft"
          className="flex-none"
          placeholder={placeholder}
          value={search}
          onChange={setSearch}
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">{children(search)}</div>
      {footer && <div className="flex items-center justify-between gap-4 border-t px-6 py-4">{footer}</div>}
    </>
  );
}
