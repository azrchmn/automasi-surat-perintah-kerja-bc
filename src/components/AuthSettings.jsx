import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

const inputClassName =
  "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-navy-700 focus:ring-4 focus:ring-navy-900/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400";

const labelClassName = "mb-1 block text-xs font-medium text-slate-600";

const FIELDS = [
  {
    name: "clientKey",
    label: "Client key",
    env: "BEE_CLIENT_ID",
    placeholder: "Client ID Beecloud",
  },
  {
    name: "secretKey",
    label: "Secret key",
    env: "BEE_CLIENT_SECRET",
    placeholder: "Client Secret Beecloud",
    secret: true,
  },
  {
    name: "uuid",
    label: "UUID",
    env: "BEE_UUID",
    placeholder: "UUID Beecloud",
  },
];

const EMPTY_FORM = { clientKey: "", secretKey: "", uuid: "" };

function KeyIcon({ className = "h-3.5 w-3.5" }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="7.2"
        cy="12.8"
        r="3.4"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="m9.8 10.2 6.4-6.4m-2 2 2 2m-4-4 2 2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
      <path
        d="m5.5 5.5 9 9m0-9-9 9"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className="h-3.5 w-3.5"
    >
      <path
        d="M15.5 8.2A5.7 5.7 0 1 0 16 11"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M15.7 3.6v4.8h-4.8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function EyeIcon({ open }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
      {open ? (
        <>
          <path
            d="M2.5 10S5.2 4.8 10 4.8 17.5 10 17.5 10 14.8 15.2 10 15.2 2.5 10 2.5 10Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle
            cx="10"
            cy="10"
            r="2.3"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </>
      ) : (
        <>
          <path
            d="M2.5 10S5.2 4.8 10 4.8c1.3 0 2.4.35 3.4.9M17.5 10s-2.7 5.2-7.5 5.2c-1.3 0-2.4-.35-3.4-.9"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="m3.5 3.5 13 13"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

function CheckIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="m6.4 10.2 2.5 2.5 4.7-5.1"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SpinnerIcon({ className = "h-4 w-4" }) {
  return (
    <svg
      className={`${className} animate-spin`}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeOpacity=".25"
        strokeWidth="3"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Notice({ tone = "info", children }) {
  const tones = {
    info: "border-slate-200 bg-slate-50 text-slate-600",
    success: "border-emerald-200 bg-emerald-50 text-emerald-700",
    warning: "border-amber-200 bg-amber-50 text-amber-700",
    error: "border-red-200 bg-red-50 text-red-700",
  };

  return (
    <div
      className={`rounded-lg border px-3 py-2 text-xs leading-5 ${tones[tone] || tones.info}`}
    >
      {children}
    </div>
  );
}

function AuthDialog({ onClose }) {
  const titleId = useId();
  const successTitleId = useId();
  const formId = useId();
  const firstFieldRef = useRef(null);

  const [phase, setPhase] = useState("loading");
  const [form, setForm] = useState(EMPTY_FORM);
  const [meta, setMeta] = useState({ writable: true, source: ".env.local" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showSecret, setShowSecret] = useState(false);

  const load = useCallback(async () => {
    setPhase("loading");
    setError("");

    try {
      const response = await fetch("/api/credentials", {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setError(payload?.error || "Gagal memuat kredensial.");
        setPhase("error");
        return;
      }

      setForm({
        clientKey: payload?.clientKey ?? "",
        secretKey: payload?.secretKey ?? "",
        uuid: payload?.uuid ?? "",
      });
      setMeta({
        writable: Boolean(payload?.writable),
        source: payload?.source || ".env.local",
      });
      setPhase("ready");
    } catch {
      setError("Tidak dapat terhubung ke server.");
      setPhase("error");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  useEffect(() => {
    if (phase === "ready") firstFieldRef.current?.focus();
  }, [phase]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!meta.writable || saving) return;

    setSaving(true);
    setError("");

    try {
      const response = await fetch("/api/credentials", {
        method: "PUT",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setError(payload?.error || "Gagal menyimpan kredensial.");
        return;
      }

      setForm({
        clientKey: payload?.clientKey ?? form.clientKey,
        secretKey: payload?.secretKey ?? form.secretKey,
        uuid: payload?.uuid ?? form.uuid,
      });
      // Tampilkan pop up sukses; panel ditutup setelah pengguna menekan OK.
      setSuccess(true);
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setSaving(false);
    }
  }

  const ready = phase === "ready";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div
        className="absolute inset-0 bg-navy-950/40 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-float sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
              <KeyIcon className="h-[18px] w-[18px]" />
            </span>
            <div>
              <h2 id={titleId} className="text-sm font-semibold text-slate-900">
                Authorization
              </h2>
              <p className="text-xs text-slate-500">Kredensial Beecloud 3.0</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-thin px-5 py-4">
          {phase === "loading" ? (
            <p className="flex items-center gap-2 py-6 text-sm text-slate-500">
              <SpinnerIcon /> Memuat kredensial…
            </p>
          ) : phase === "error" ? (
            <div className="space-y-3 py-2">
              <Notice tone="error">{error}</Notice>
              <button
                type="button"
                onClick={load}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                <RefreshIcon /> Coba lagi
              </button>
            </div>
          ) : (
            <form id={formId} onSubmit={handleSubmit} className="space-y-4">
              {!meta.writable ? (
                <Notice tone="warning">
                  Panel ini hanya dapat mengubah kredensial di server
                  pengembangan lokal. Di production, atur lewat environment
                  variable deployment.
                </Notice>
              ) : null}

              {error ? <Notice tone="error">{error}</Notice> : null}

              {FIELDS.map((field) => (
                <div key={field.name}>
                  <label
                    htmlFor={`${formId}-${field.name}`}
                    className={labelClassName}
                  >
                    {field.label}
                  </label>

                  <div className="relative">
                    <input
                      ref={
                        field.name === "clientKey" ? firstFieldRef : undefined
                      }
                      id={`${formId}-${field.name}`}
                      name={field.name}
                      type={field.secret && !showSecret ? "password" : "text"}
                      value={form[field.name]}
                      onChange={handleChange}
                      placeholder={field.placeholder}
                      autoComplete="off"
                      spellCheck="false"
                      disabled={!meta.writable || saving}
                      className={`${inputClassName} ${field.secret ? "pr-10" : ""}`}
                    />

                    {field.secret ? (
                      <button
                        type="button"
                        onClick={() => setShowSecret((current) => !current)}
                        aria-label={
                          showSecret
                            ? "Sembunyikan secret key"
                            : "Tampilkan secret key"
                        }
                        className="absolute inset-y-0 right-1 my-auto flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700"
                      >
                        <EyeIcon open={showSecret} />
                      </button>
                    ) : null}
                  </div>

                  <p className="mt-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">
                    {field.env}
                  </p>
                </div>
              ))}

              <p className="text-[11px] leading-5 text-slate-400">
                Nilai disimpan di{" "}
                <span className="font-medium text-slate-500">server</span>.
                Perubahan manual pada file tersebut tampil saat panel dibuka
                kembali atau ditekan Muat ulang.
              </p>
            </form>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-3">
          <button
            type="button"
            onClick={load}
            disabled={phase === "loading"}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-navy-800 disabled:opacity-50"
          >
            <RefreshIcon /> Muat ulang
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700"
            >
              Tutup
            </button>
            <button
              type="submit"
              form={formId}
              disabled={!ready || !meta.writable || saving}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-navy-900 px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-navy-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-navy-900/20 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {saving ? <SpinnerIcon className="h-3.5 w-3.5" /> : null}
              {saving ? "Menyimpan…" : "Simpan"}
            </button>
          </div>
        </div>
      </div>

      {success ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-navy-950/30 p-5 backdrop-blur-sm">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={successTitleId}
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-float"
          >
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckIcon className="h-6 w-6" />
            </span>
            <h2
              id={successTitleId}
              className="mt-4 text-base font-semibold text-slate-900"
            >
              Kredensial tersimpan
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Kredensial Beecloud 3.0 berhasil tersimpan
            </p>
            <button
              type="button"
              autoFocus
              onClick={onClose}
              className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-lg bg-navy-900 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-navy-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-navy-900/20"
            >
              OK
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function AuthSettings() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="inline-flex h-9 items-center gap-2 rounded-lg bg-navy-900 px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-navy-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-navy-900/20"
      >
        <KeyIcon />
        <span>Authorization</span>
      </button>

      {open
        ? createPortal(
            <AuthDialog onClose={() => setOpen(false)} />,
            document.body,
          )
        : null}
    </>
  );
}
