"use client";

import { useEffect, useState } from "react";

type Channel = { total: number; failed: number; unfinished: number; reply_sent: number; reply_published: number; no_reply: number; model_error: number; avg_duration_ms: number };
type Report = { hours: number; channels: Record<string, Channel> };
const number = new Intl.NumberFormat("fa-IR");

export function Performance() {
  const [hours, setHours] = useState(24);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/admin/turn-health?hours=${hours}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("request_failed");
        return response.json() as Promise<Report>;
      })
      .then((value) => { setReport(value); setError(""); })
      .catch(() => { if (!controller.signal.aborted) setError("گزارش عملکرد در دسترس نیست."); });
    return () => controller.abort();
  }, [hours]);

  const channels = Object.entries(report?.channels ?? {});
  return <div className="space-y-5">
    <div className="flex items-center gap-3 text-sm">
      <label htmlFor="performance-window">بازه</label>
      <select id="performance-window" value={hours} onChange={(event) => setHours(Number(event.target.value))} className="rounded-xl border border-separator bg-surface px-3 py-2">
        <option value={24}>۲۴ ساعت</option><option value={72}>۳ روز</option><option value={168}>۷ روز</option>
      </select>
    </div>
    <p className="text-sm text-muted">هر نوبت ممکن است چند پیام کاربر داشته باشد. «ارسال تلگرام» یعنی Telegram API درخواست را پذیرفته؛ «انتشار وب» یعنی رویداد پاسخ منتشر شده است. خوانده‌شدن توسط کاربر اندازه‌گیری نمی‌شود.</p>
    {error && <p role="alert" className="rounded-xl border border-danger/30 p-4 text-danger">{error}</p>}
    {!error && report && channels.length === 0 && <p className="rounded-xl border border-separator p-5">هنوز نوبتی در این بازه ثبت نشده است. ثبت این گزارش از نسخهٔ جدید شروع شده است.</p>}
    <div className="grid gap-4 md:grid-cols-2">
      {channels.map(([name, item]) => {
        const failures = item.failed;
        const failureShare = item.total ? Math.round(failures * 100 / item.total) : 0;
        const attention = failureShare >= 5 || item.unfinished > 0;
        return <section key={name} className="rounded-2xl border border-separator bg-surface p-5">
          <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-bold">{name === "web" ? "وب" : name === "telegram" ? "تلگرام" : name}</h2><span className={attention ? "text-danger" : "text-success"}>{attention ? "نیاز به بررسی" : "خطای ثبت‌شده کم"}</span></div>
          <p className="mt-3 text-sm">از {number.format(item.total)} نوبت پردازش، {number.format(failures)} مورد خطا داشته‌اند ({number.format(failureShare)}٪).</p>
          {item.unfinished > 0 && <p className="mt-2 text-sm text-warning">{number.format(item.unfinished)} نوبت هنوز پایان ثبت‌شده ندارد؛ ممکن است در حال اجرا یا پس از توقف سرویس نیمه‌کاره مانده باشد.</p>}
          <p className="mt-2 text-sm text-muted">پاسخ {name === "telegram" ? "ارسال‌شده" : "منتشرشده"}: {number.format(name === "telegram" ? item.reply_sent : item.reply_published)} · بدون پاسخ عمدی: {number.format(item.no_reply)}</p>
          <p className="mt-2 text-sm text-muted">میانگین زمان پردازش: {number.format(item.avg_duration_ms)} میلی‌ثانیه</p>
        </section>;
      })}
    </div>
    <p className="text-xs text-muted">این گزارش فقط نوبت‌هایی را می‌سنجد که به مرحلهٔ پردازش رسیده‌اند. دریافت، فیلتر و تأخیر صف هنوز در این عدد نیستند.</p>
  </div>;
}
