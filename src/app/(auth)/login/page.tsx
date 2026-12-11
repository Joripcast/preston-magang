"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, FileCheck2, KeyRound, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { getRoleHomePath, ROLE_LIST } from "@/lib/rbac";

const DEMO_ACCOUNTS = ROLE_LIST.map((r) => ({
  role: r.role,
  label: r.label,
  email: r.demoEmail,
  desc: r.demoDesc,
}));

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [staffordAuthorizeUrl, setStaffordAuthorizeUrl] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/v1/auth/config")
      .then((r) => r.json())
      .then((json) => {
        if (json?.data?.phase4Enabled && json?.data?.staffordBaseUrl) {
          const cb = `${window.location.origin}/api/auth/sso-callback`;
          setStaffordAuthorizeUrl(
            `${json.data.staffordBaseUrl}/api/sso/authorize?client_id=PRESTON&redirect_uri=${encodeURIComponent(cb)}`
          );
        }
      })
      .catch(() => {});
  }, []);

  async function performLogin(targetEmail: string, targetPassword: string) {
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json?.error?.message ?? "Email atau kata sandi tidak valid");
        setLoading(false);
        return;
      }

      const role = json.data?.user?.role as string | undefined;
      router.push(getRoleHomePath(role));
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server autentikasi PRESTON");
      setLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await performLogin(email, password);
  }

  return (
    <main className="min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden grid grid-cols-1 lg:grid-cols-12 bg-[#F8FAFC] dark:bg-[#0B1120]">
      <section className="lg:col-span-7 lg:h-[100dvh] lg:overflow-y-auto bg-[#0F172A] text-[#F8FAFC] p-8 sm:p-12 lg:p-16 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#334155]">
        <div>
          <div className="mb-6">
            <Link href="/" title="Ke Beranda PRESTON" className="inline-block hover:opacity-85 transition">
              <Image
                src="/images/preston-logo.svg"
                alt="Preston"
                width={144}
                height={36}
                priority
                unoptimized
                className="h-9 w-auto object-contain brightness-150"
              />
            </Link>
          </div>
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-[15px] bg-[#1E293B] border border-[#475569] text-xs font-bold tracking-wide text-[#22D3EE]">
            <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
            PT GLOBAL SERVICE INDONESIA — DIGITAL SOLUTION / HC
          </div>
          <h1 className="font-heading mt-8 text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight leading-[1.12] text-[#F8FAFC] max-w-[20ch]">
            PRESTON E-Document &amp; Recruitment Hub
          </h1>
          <p className="mt-4 text-base text-[#E2E8F0] leading-relaxed max-w-[54ch]">
            Satu pintu manajemen kandidat, otomasi penerbitan Offering Letter
            hingga Kontrak Magang, serta penguncian integritas kontrak setelah
            disetujui tanpa kertas.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 gap-6 pt-8 border-t border-[#334155]">
          <div className="animate-stagger-in card-interactive bg-[#1E293B] border border-[#334155] rounded-[15px] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#F8FAFC]">
              <FileCheck2 className="w-4 h-4 text-[#22D3EE]" strokeWidth={1.75} />
              Input Satu Kali
            </div>
            <p className="text-xs text-[#CBD5E1] leading-relaxed">
              Data kandidat diinput satu kali saat pendaftaran dan mengalir
              otomatis ke Offering Letter dan Kontrak final.
            </p>
          </div>
          <div className="bg-[#1E293B] border border-[#334155] rounded-[15px] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#F8FAFC]">
              <Lock className="w-4 h-4 text-[#22D3EE]" strokeWidth={1.75} />
              Immutability Lock
            </div>
            <p className="text-xs text-[#CBD5E1] leading-relaxed">
              Dokumen berstatus APPROVED terkunci permanen di tingkat API
              dengan jejak audit lengkap.
            </p>
          </div>
        </div>
      </section>

      <section className="lg:col-span-5 lg:h-[100dvh] lg:overflow-y-auto flex flex-col items-center p-6 sm:p-10">
        <div className="my-auto animate-modal-in w-full max-w-md bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-[15px] p-8 shadow-sm">
          <div className="mb-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#088491] dark:text-[#22D3EE] hover:underline"
            >
              &larr; Kembali ke Beranda
            </Link>
          </div>
          <div className="mb-6">
            <p className="text-xs font-mono-code uppercase tracking-wider text-[#088491] dark:text-[#22D3EE] font-bold">
              Portal Masuk Terotorisasi
            </p>
            <h2 className="font-heading mt-1.5 text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Masuk ke PRESTON
            </h2>
            <p className="mt-1 text-sm font-medium text-[#334155] dark:text-[#CBD5E1]">
              {staffordAuthorizeUrl
                ? "Gunakan Single Sign-On STAFFORD untuk akses terpadu seluruh aplikasi GSI."
                : "Gunakan akun korporat GSI atau akun pemagang Anda."}
            </p>
          </div>

          {staffordAuthorizeUrl ? (
            <div className="mb-5 rounded-[15px] border border-[#4338CA]/30 bg-[#EEF2FF] dark:bg-[#1E1B4B]/60 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#4338CA] dark:text-[#A5B4FC]">
                <KeyRound className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                <span>GSI Unified SSO Aktif (Phase 4)</span>
              </div>
              <p className="text-xs text-[#312E81] dark:text-[#E0E7FF] leading-relaxed">
                Akun korporat dan pemagang dikelola terpusat melalui STAFFORD.
                Pendaftaran mandiri (Sign-Up) dinonaktifkan pada fase ini.
              </p>
              <a
                href={staffordAuthorizeUrl}
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-[15px] bg-[#4338CA] px-5 text-[13px] font-bold text-white hover:bg-[#3730A3] active:scale-[0.98] transition"
              >
                <KeyRound className="w-4 h-4" strokeWidth={1.75} />
                <span>Login melalui STAFFORD (GSI Single Sign-On)</span>
              </a>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="flex flex-col gap-2">
              <label
                htmlFor="email"
                className="text-[12px] font-bold text-[#0F172A] dark:text-[#F8FAFC]"
              >
                Email Korporat / Kandidat
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@gsi.co.id"
                className="w-full h-11 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] px-4 text-[13px] font-medium text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#334155]/70 dark:placeholder:text-[#CBD5E1]/60 focus:border-[#088491] dark:focus:border-[#22D3EE] focus:outline-none transition"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label
                htmlFor="password"
                className="text-[12px] font-bold text-[#0F172A] dark:text-[#F8FAFC]"
              >
                Kata Sandi
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="w-full h-11 rounded-[15px] border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] px-4 text-[13px] font-medium text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#334155]/70 dark:placeholder:text-[#CBD5E1]/60 focus:border-[#088491] dark:focus:border-[#22D3EE] focus:outline-none transition"
              />
            </div>

            {error ? (
              <div
                role="alert"
                className="rounded-[15px] border border-[#FCA5A5] bg-[#DC2626] px-4 py-2.5 text-[13px] font-semibold text-white"
              >
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-[15px] bg-[#088491] px-5 text-[13px] font-bold text-white hover:bg-[#066A74] active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed transition cursor-pointer"
            >
              {loading ? "Memverifikasi kredensial..." : "Masuk ke Workspace"}
              {!loading ? (
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              ) : null}
            </button>
          </form>

          {!staffordAuthorizeUrl ? (
            <p className="mt-6 text-center text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
              Kandidat / Pemagang baru?{" "}
              <Link
                href="/register"
                className="font-bold text-[#088491] dark:text-[#22D3EE] hover:underline"
              >
                Daftar akun pemagang
              </Link>
            </p>
          ) : null}

          {process.env.NODE_ENV !== "production" ||
          process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === "true" ? (
            <div className="mt-6 pt-5 border-t border-[#E2E8F0] dark:border-[#334155] space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0F172A] dark:text-[#F8FAFC]">
                <Sparkles className="w-3.5 h-3.5 text-[#088491] dark:text-[#22D3EE]" />
                Akun Demo Simulasi
              </span>
              <span className="text-[10.5px] font-mono-code font-semibold text-[#334155] dark:text-[#CBD5E1]">
                Klik 1x untuk masuk
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.role}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword("Preston@2026!");
                    void performLogin(acc.email, "Preston@2026!");
                  }}
                  className="btn-tactile text-left rounded-[12px] border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] hover:border-[#088491] dark:hover:border-[#22D3EE] hover:bg-[#ECFEFF] dark:hover:bg-[#1E293B]/80 px-3 py-2 transition disabled:opacity-60 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono-code text-[10px] font-bold text-[#088491] dark:text-[#22D3EE]">
                      {acc.role}
                    </span>
                    <span className="text-[10px] font-semibold text-[#334155] dark:text-[#CBD5E1] truncate">
                      {acc.label}
                    </span>
                  </div>
                  <div className="text-[10.5px] text-[#334155] dark:text-[#CBD5E1] truncate mt-0.5">
                    {acc.desc}
                  </div>
                </button>
              ))}
            </div>
          </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
