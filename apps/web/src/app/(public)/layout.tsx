import "@/design-system/flagship.css";
import "@/features/public-polish.css";
import { PublicShell } from "@/components/public-shell";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <PublicShell>{children}</PublicShell>;
}
