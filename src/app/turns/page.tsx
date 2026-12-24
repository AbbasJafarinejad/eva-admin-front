/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useMemo, useState, ChangeEvent } from "react";
import { Button, Card } from "@heroui/react";
import { DownloadSimple, FunnelSimple } from "@phosphor-icons/react";
import { tehranDateString } from "@/lib/dates";
import Link from "next/link";

type TurnMeta = {
  oid: string;
  ts?: string;
  source?: string;
  model?: string;
  status?: string;
  latency_ms?: number;
  tokens?: number;
  silence?: boolean;
  routing_decision?: string;
};

type ListResponse = { items?: TurnMeta[]; next_page?: number } | { error: string };

import { AdminShell } from "@/components/admin-shell";

export default function TurnsPage() {
  const [from, setFrom] = useState<string>("");
  const [to, setTo] = useState<string>("");
  const [channel, setChannel] = useState<string>("");
  const [status, setStatus] = useState<string>("");
  const [model, setModel] = useState<string>("");
  const [limit, setLimit] = useState<number>(50);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [data, setData] = useState<TurnMeta[]>([]);
  const [truncated, setTruncated] = useState<boolean>(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    if (channel) p.set("channel", channel);
    if (status) p.set("status", status);
    if (model) p.set("model", model);
    p.set("limit", String(limit));
    return p.toString();
  }, [from, to, channel, status, model, limit]);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/admin/turns?${query}`, { cache: "no-store", signal: controller.signal });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body?.error || "request_failed");
        }
        const body = (await res.json()) as { items?: TurnMeta[]; truncated?: boolean; error?: string };
        if ("error" in body) throw new Error(body.error);
        setData(body.items || []);
        setTruncated(Boolean(body.truncated));
        setError("");
      } catch {
        if (controller.signal.aborted) return;
        setData([]);
        setTruncated(false);
        setError("دریافت فهرست گفت‌وگوها ناموفق بود.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [query]);


  const exportQuery = new URLSearchParams(query);
  if (!from) exportQuery.set("from", to || tehranDateString(new Date()));
  if (!to) exportQuery.set("to", from || tehranDateString(new Date()));
  if (channel) exportQuery.set("source", channel);
  exportQuery.delete("channel");
  exportQuery.delete("limit");
  const exportCsvHref = `/api/admin/prompt-logs/export?${exportQuery}&format=csv&content=meta`;
  const exportJsonlHref = `/api/admin/prompt-logs/export?${exportQuery}&format=jsonl&content=meta`;

  async function downloadExport(href: string, filename: string, full = false) {
    if (full && !window.confirm("این فایل ممکن است متن خصوصی گفت‌وگوها را داشته باشد. دانلود شود؟")) return;
    setExporting(true);
    setExportError("");
    try {
      const response = await fetch(href, { cache: "no-store" });
      if (response.status === 401) { window.location.assign("/login"); return; }
      if (!response.ok) {
        const body = await response.json().catch(() => ({})) as { error?: string };
        setExportError(body.error === "window_too_large" ? "بازهٔ خروجی باید حداکثر ۳۱ روز باشد." :
          body.error === "feature_disabled" || body.error === "feature_not_configured" ? "مجوز خروجی کامل فعال نیست." :
          "خروجی آماده نشد؛ بازه و دسترسی سرور را بررسی کن.");
        return;
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      setExportError("ارتباط برای دریافت خروجی برقرار نشد.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <AdminShell title="لاگ‌ها و خروجی‌ها" subtitle="پیش‌نمایش فراداده؛ خروجی کامل بازه جداگانه دانلود می‌شود">
      <div className="flex flex-wrap items-center justify-between gap-4 px-1 py-2">
        <div />
        <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={exporting} onClick={() => void downloadExport(exportCsvHref, "eva-prompt-logs-meta.csv.zip")} className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-50">
              <DownloadSimple size={18} />خروجی CSV
            </button>
            <button type="button" disabled={exporting} onClick={() => void downloadExport(exportJsonlHref, "eva-prompt-logs-meta.jsonl.zip")} className="inline-flex h-10 items-center gap-2 rounded-xl border border-separator bg-surface px-4 text-sm font-semibold transition hover:border-accent/50 disabled:opacity-50">
              <DownloadSimple size={18} />JSONL
            </button>
            <button type="button" disabled={exporting} onClick={() => void downloadExport(`/api/admin/prompt-logs/export?${exportQuery}&format=jsonl&content=full`, "eva-prompt-logs-full.jsonl.zip", true)} className="inline-flex h-10 items-center gap-2 rounded-xl border border-warning/40 bg-warning/10 px-4 text-sm font-semibold text-warning transition hover:border-warning/60 disabled:opacity-50" title="نیازمند مجوز ویژه و کنترل‌های امنیتی؛ متن/کانتکست کامل">
              <DownloadSimple size={18} />دانلود کامل بازه (متنی)
            </button>
        </div>
      </div>
      <div className="px-1">
        {exportError && <div role="alert" className="mb-5 rounded-2xl border border-danger/30 bg-danger/10 p-4 text-sm">{exportError}</div>}
        <Card className="mb-5 gap-3 rounded-2xl border border-separator bg-surface p-4">
          <div className="flex items-center gap-2 text-sm font-bold"><FunnelSimple size={18} />فیلترها</div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex flex-wrap gap-2 text-xs">
              <button type="button" className="rounded-xl border border-separator px-3 py-2" onClick={() => {
                const d = new Date(); const iso = tehranDateString(d); setFrom(iso); setTo(iso);
              }}>امروز</button>
              <button type="button" className="rounded-xl border border-separator px-3 py-2" onClick={() => {
                const d = new Date(); d.setDate(d.getDate() - 1); const iso = tehranDateString(d); setFrom(iso); setTo(iso);
              }}>دیروز</button>
              <button type="button" className="rounded-xl border border-separator px-3 py-2" onClick={() => {
                const end = new Date(); const start = new Date(); start.setDate(end.getDate() - 6);
                setFrom(tehranDateString(start)); setTo(tehranDateString(end));
              }}>۷ روز گذشته</button>
              <span className="rounded-xl bg-surface-secondary px-3 py-2 text-muted">بازهٔ دلخواه:</span>
            </div>
            <label className="flex flex-col gap-1 text-sm"><span className="text-muted">از تاریخ</span><input type="date" value={from} onChange={(e: ChangeEvent<HTMLInputElement>) => setFrom(e.target.value)} className="h-10 rounded-xl border border-separator bg-surface px-3" /></label>
            <label className="flex flex-col gap-1 text-sm"><span className="text-muted">تا تاریخ</span><input type="date" value={to} onChange={(e: ChangeEvent<HTMLInputElement>) => setTo(e.target.value)} className="h-10 rounded-xl border border-separator bg-surface px-3" /></label>
            <label className="flex flex-col gap-1 text-sm"><span className="text-muted">منبع</span><input placeholder="web/telegram/..." value={channel} onChange={(e: ChangeEvent<HTMLInputElement>) => setChannel(e.target.value)} className="h-10 rounded-xl border border-separator bg-surface px-3" /></label>
            <label className="flex flex-col gap-1 text-sm"><span className="text-muted">وضعیت</span><input placeholder="ok/error" value={status} onChange={(e: ChangeEvent<HTMLInputElement>) => setStatus(e.target.value)} className="h-10 rounded-xl border border-separator bg-surface px-3" /></label>
            <label className="flex flex-col gap-1 text-sm"><span className="text-muted">مدل</span><input placeholder="gpt-4o-mini/..." value={model} onChange={(e: ChangeEvent<HTMLInputElement>) => setModel(e.target.value)} className="h-10 rounded-xl border border-separator bg-surface px-3" /></label>
            <label className="flex items-center gap-2 text-sm text-muted">
              حداکثر ردیف‌ها
              <select aria-label="حداکثر ردیف‌ها" value={limit} onChange={(e) => setLimit(Number(e.target.value))} className="h-10 rounded-xl border border-separator bg-surface px-3">
                {[25, 50, 100, 200].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          </div>
        </Card>

        {error && <div role="alert" className="mb-5 rounded-2xl border border-danger/30 bg-danger/10 p-4 text-sm">{error}</div>}
        <Card className="rounded-2xl border border-separator bg-surface p-0">
          <div className="overflow-x-auto">
            <table className="min-w-full text-right text-sm">
              <thead className="sticky top-0 bg-surface-secondary">
                <tr className="[&>th]:px-4 [&>th]:py-3 [&>th]:font-semibold [&>th]:text-muted">
                  <th>زمان</th>
                  <th>شناسه</th>
                  <th>منبع</th>
                  <th>مدل</th>
                  <th>وضعیت</th>
                  <th>تاخیر (ms)</th>
                  <th>توکن‌ها</th>
                  <th>سکوت</th>
                  <th>مسیر</th>
                </tr>
              </thead>
              <tbody className="[&>tr:nth-child(even)]:bg-surface-secondary/40">
                {!loading && data.length === 0 && (
                  <tr><td colSpan={9} className="px-4 py-6 text-center text-muted">داده‌ای برای نمایش نیست.</td></tr>
                )}
                {data.map((t) => (
                  <tr key={t.oid} className="hover:bg-accent/10">
                    <td className="px-4 py-3 tabular-nums">{t.ts ? new Date(t.ts).toLocaleString("fa-IR", { timeZone: "Asia/Tehran" }) : "—"}</td>
                    <td className="px-4 py-3 font-mono text-xs"><Link href={`/turns/${encodeURIComponent(t.oid)}`} className="rounded text-accent underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">{t.oid}</Link></td>
                    <td className="px-4 py-3">{t.source || "—"}</td>
                    <td className="px-4 py-3">{t.model || "—"}</td>
                    <td className="px-4 py-3">{t.status || "—"}</td>
                    <td className="px-4 py-3 tabular-nums">{t.latency_ms ?? "—"}</td>
                    <td className="px-4 py-3 tabular-nums">{t.tokens ?? "—"}</td>
                    <td className="px-4 py-3">{t.silence == null ? "—" : (t.silence ? "بله" : "خیر")}</td>
                    <td className="px-4 py-3">{t.routing_decision || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between gap-3 p-4 text-xs text-muted">
            <span>فهرست فقط فراداده را نشان می‌دهد. متن‌ها صرفاً با مجوز ویژه و ثبت رویداد قابل مشاهده است.</span>
            {truncated && <span className="font-bold text-warning">نمایش دم‌آخر: داده‌ها به {limit} ردیف اخیر محدود شده‌اند.</span>}
          </div>
        </Card>

        <Card className="mt-6 rounded-2xl border border-separator bg-surface p-4 text-sm">
          <p className="font-bold">راهنمای خروجی داده</p>
          <p className="mt-2 text-muted">CSV (UTF-8) و JSONL برای ابزارهای تحلیل. ستون‌ها (در صورت موجود بودن): oid, ts (UTC), source, model, status, latency_ms, tokens, silence, routing_decision.</p>
          <p className="mt-1 text-muted">برای جلوگیری از حملات فرمولی، هر مقدار CSV که با = یا + یا - یا @ شروع شود با &apos; پیشوند امن می‌شود.</p>
        </Card>
      </div>
    </AdminShell>
  );
}

