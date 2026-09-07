import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Inicio</h1>
        <p className="text-muted-foreground">Bienvenida al panel de Morpho Lashes.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Todo listo</CardTitle>
          <CardDescription>
            Este es el punto de partida del dashboard. Agrega nuevas secciones al
            sidebar en components/app-sidebar/navigation.ts.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
