import { redirect } from "next/navigation";
import { hasAdminSession } from "@/lib/session";
import { LoginForm } from "@/components/login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await hasAdminSession()) redirect("/");
  const { error } = await searchParams;
  return <LoginForm initialError={error === "limited" ? "تعداد تلاش زیاد بود. کمی بعد دوباره امتحان کن." : error === "invalid" ? "رمز ورود درست نیست." : ""} />;
}
