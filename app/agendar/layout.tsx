import { AgendarHeader } from "./agendar-header";

export default function AgendarLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <AgendarHeader />
      {children}
    </div>
  );
}
