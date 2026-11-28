import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { getSessionAdmin } from "@/lib/auth";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await getSessionAdmin();
  if (!admin) redirect("/admin/login");

  return (
    <div className="lg:flex">
      <AdminNav name={admin.name} />
      <div className="min-w-0 flex-1 px-5 py-8 md:px-10">{children}</div>
    </div>
  );
}
