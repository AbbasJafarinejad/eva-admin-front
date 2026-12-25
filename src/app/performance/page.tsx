import { redirect } from "next/navigation";
import { hasAdminSession } from "@/lib/session";
import { AdminShell } from "@/components/admin-shell";
import { Performance } from "./performance";

export const dynamic = "force-dynamic";

export default async function PerformancePage() {
  if (!(await hasAdminSession())) redirect("/login");
  return <AdminShell title="عملکرد ایوا" subtitle="نتیجهٔ پردازش پیام‌ها"><Performance /></AdminShell>;
}
