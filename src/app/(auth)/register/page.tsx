"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, ShieldCheck, UserPlus } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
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

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Kata sandi minimal 8 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, password, confirmPassword }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json?.error?.message ?? "Gagal mendaftarkan akun");
        setLoading(false);
        return;
      }

      router.push("/intern");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server autentikasi PRESTON");
      setLoading(false);
    }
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
            PT GLOBAL SERVICE INDONESIA — PORTAL KANDIDAT &amp; PEMAGANG
          </div>
          <h1 className="font-heading mt-8 text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight leading-[1.12] text-[#F8FAFC] max-w-[20ch]">
            Registrasi Akun Pemagang PRESTON
          </h1>
          <p className="mt-4 text-base text-[#E2E8F0] leading-relaxed max-w-[54ch]">
            Buat akun kandidat untuk memantau progres seleksi, mengunduh
            Offering Letter serta Kontrak Magang, dan mengunggah dokumen
            bertanda tangan secara nirkertas.
          </p>
        </div>

        <div className="mt-12 bg-[#1E293B] border border-[#334155] rounded-[15px] p-4 text-xs text-[#CBD5E1] leading-relaxed max-w-[56ch]">
          Gunakan alamat email yang sama dengan yang Anda daftarkan pada proses
          rekrutmen PT GSI agar profil dan dokumen Anda tertaut otomatis setelah
          keputusan interview diterbitkan.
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
          <div className="mb-7">
            <p className="text-xs font-mono-code uppercase tracking-wider text-[#088491] dark:text-[#22D3EE] font-bold">
              {staffordAuthorizeUrl ? "GSI Unified SSO (Phase 4)" : "Pendaftaran Akun INTERN"}
            </p>
            <h2 className="font-heading mt-1.5 text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              {staffordAuthorizeUrl ? "Sign-Up Tidak Tersedia" : "Daftar ke PRESTON"}
            </h2>
            <p className="mt-1 text-sm font-medium text-[#334155] dark:text-[#CBD5E1]">
              {staffordAuthorizeUrl
                ? "Pendaftaran mandiri dinonaktifkan. Akun dikelola terpusat melalui STAFFORD."
                : "Akun internal HRD/Mentor dibuat oleh Administrator IT."}
            </p>
          </div>

          {staffordAuthorizeUrl ? (
            <div className="space-y-4">
              <div className="rounded-[15px] border border-[#4338CA]/30 bg-[#EEF2FF] dark:bg-[#1E1B4B]/60 p-4 text-xs text-[#312E81] dark:text-[#E0E7FF] leading-relaxed">
                Pada Phase 4 ekosistem PT GSI, seluruh akun, kata sandi, dan peran
                (RBAC) dikelola terpusat oleh STAFFORD. Silakan masuk menggunakan
                akun STAFFORD yang telah diterbitkan oleh Administrator IT / HC.
              </div>
              <a
                href={staffordAuthorizeUrl}
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-[15px] bg-[#4338CA] px-5 text-[13px] font-bold text-white hover:bg-[#3730A3] active:scale-[0.98] transition"
              >
                <KeyRound className="w-4 h-4" strokeWidth={1.75} />
                <span>Login melalui STAFFORD (GSI Single Sign-On)</span>
              </a>
              <p className="text-center text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                Atau kembali ke{" "}
                <Link
                  href="/login"
                  className="font-bold text-[#088491] dark:text-[#22D3EE] hover:underline"
                >
                  halaman masuk PRESTON
                </Link>
              </p>
            </div>
          ) : (
            <>
              <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-col gap-2">
              <label
                htmlFor="fullName"
                className="text-[12px] font-bold text-[#0F172A]"
              >
                Nama Lengkap
              </label>
              <input
                id="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nadia Putri"
                className="w-full h-11 rounded-[15px] border border-[#CBD5E1] bg-white px-4 text-[13px] font-medium text-[#0F172A] focus:border-[#088491] focus:outline-none transition"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label
                htmlFor="email"
                className="text-[12px] font-bold text-[#0F172A]"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nadia@kampus.ac.id"
                className="w-full h-11 rounded-[15px] border border-[#CBD5E1] bg-white px-4 text-[13px] font-medium text-[#0F172A] focus:border-[#088491] focus:outline-none transition"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label
                htmlFor="password"
                className="text-[12px] font-bold text-[#0F172A]"
              >
                Kata Sandi (Min. 8 karakter)
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                className="w-full h-11 rounded-[15px] border border-[#CBD5E1] bg-white px-4 text-[13px] font-medium text-[#0F172A] focus:border-[#088491] focus:outline-none transition"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label
                htmlFor="confirmPassword"
                className="text-[12px] font-bold text-[#0F172A]"
              >
                Konfirmasi Kata Sandi
              </label>
              <input
                id="confirmPassword"
                type="password"
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi kata sandi"
                className="w-full h-11 rounded-[15px] border border-[#CBD5E1] bg-white px-4 text-[13px] font-medium text-[#0F172A] focus:border-[#088491] focus:outline-none transition"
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
              <UserPlus className="w-4 h-4" strokeWidth={1.75} />
              {loading ? "Mendaftarkan akun..." : "Buat Akun Pemagang"}
              {!loading ? (
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              ) : null}
            </button>
          </form>

          <p className="mt-6 text-center text-xs font-medium text-[#334155]">
            Sudah memiliki akun?{" "}
            <Link
              href="/login"
              className="font-bold text-[#088491] hover:underline"
            >
              Masuk di sini
            </Link>
          </p>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
