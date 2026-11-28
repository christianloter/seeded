import { ensureBootstrap } from "@/lib/bootstrap";

export default async function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await ensureBootstrap();
  return <div className="admin-shell min-h-screen">{children}</div>;
}
