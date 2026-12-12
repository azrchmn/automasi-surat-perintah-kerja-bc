import { useEffect, useRef, useState } from "react";
import AuthSettings from "./components/AuthSettings.jsx";
import DocumentSettings from "./components/DocumentSettings.jsx";
import SearchForm from "./components/SearchForm.jsx";
import SpkPreview from "./components/SpkPreview.jsx";
import { useDebouncedValue } from "./hooks/useDebouncedValue.js";
import {
  clearDocumentDetails,
  createEmptyDocumentDetails,
  loadDocumentDetails,
  saveDocumentDetails,
} from "./lib/documentDetails.js";

const ERROR_MESSAGES = {
  network:
    "Tidak dapat terhubung ke server. Periksa koneksi internet lalu coba lagi.",
  generic:
    "Terjadi kesalahan saat mengambil data. Coba lagi beberapa saat lagi.",
};

function AppLogo() {
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white shadow-sm">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="h-5 w-5"
      >
        <path
          d="M7 3.8h6.8L18 8v12.2H7V3.8Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M13.5 3.8V8H18M10 11.2h5M10 14.5h5M10 17.8h3.2"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

function ResultSummary({ spk, countBahan, countHasil }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-slate-200/80 bg-white px-4 py-3 text-xs text-slate-600 shadow-sm">
      <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-50">
          <svg
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
            className="h-3 w-3"
          >
            <path
              d="m5.2 10.2 3.1 3.1 6.5-6.6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        Data ditemukan
      </span>
      <span>
        <span className="text-slate-400">Nomor</span>{" "}
        <span className="font-medium text-slate-700">{spk.nomor}</span>
      </span>
      <span>
        <span className="text-slate-400">Tanggal</span>{" "}
        <span className="font-medium text-slate-700">{spk.tanggal}</span>
      </span>
      <span>
        <span className="text-slate-400">Bahan</span>{" "}
        <span className="font-medium text-slate-700">{countBahan}</span>
      </span>
      <span>
        <span className="text-slate-400">Hasil</span>{" "}
        <span className="font-medium text-slate-700">{countHasil}</span>
      </span>
    </div>
  );
}

export default function App() {
  const [type, setType] = useState("bom");
  const [id, setId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [spk, setSpk] = useState(null);
  const [details, setDetails] = useState(loadDocumentDetails);

  // Preview memakai nilai yang sudah stabil supaya PDF tidak dibuat ulang
  // pada setiap ketikan di form identitas.
  const previewDetails = useDebouncedValue(details, 350);

  const abortRef = useRef(null);
  const requestRef = useRef(0);
  const previewRef = useRef(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    saveDocumentDetails(details);
  }, [details]);

  function handleTypeChange(nextType) {
    if (nextType === type) return;

    abortRef.current?.abort();
    requestRef.current += 1;
    setType(nextType);
    setError(null);
    setSpk(null);
    setLoading(false);
  }

  function handleIdChange(value) {
    setId(value);
    if (error) setError(null);
  }

  function handleDetailsChange(field, value) {
    setDetails((current) => ({ ...current, [field]: value }));
  }

  function handleResetDetails() {
    clearDocumentDetails();
    setDetails(createEmptyDocumentDetails());
  }

  async function handleSubmit(event) {
    event?.preventDefault();

    const normalizedId = id.trim();

    if (!normalizedId) {
      setError("ID produksi wajib diisi.");
      return;
    }

    if (!/^\d+$/.test(normalizedId)) {
      setError("ID produksi hanya boleh berisi angka.");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const requestId = requestRef.current + 1;
    requestRef.current = requestId;

    setLoading(true);
    setError(null);
    setSpk(null);

    try {
      const response = await fetch(
        `/api/spk?type=${encodeURIComponent(type)}&id=${encodeURIComponent(normalizedId)}`,
        {
          headers: { Accept: "application/json" },
          signal: controller.signal,
        },
      );

      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (requestRef.current !== requestId) return;

      if (!response.ok) {
        setError(payload?.error || ERROR_MESSAGES.generic);
        return;
      }

      if (!payload || typeof payload !== "object") {
        setError(ERROR_MESSAGES.generic);
        return;
      }

      setSpk(payload);

      if (window.matchMedia("(max-width: 1023px)").matches) {
        window.setTimeout(() => {
          previewRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }, 80);
      }
    } catch (fetchError) {
      if (fetchError?.name === "AbortError") return;
      if (requestRef.current !== requestId) return;

      setError(ERROR_MESSAGES.network);
    } finally {
      if (requestRef.current === requestId) {
        setLoading(false);
      }
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <AppLogo />
            <div className="leading-tight">
              <p className="text-sm font-semibold tracking-tight text-slate-900">
                SPK Generator
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                Surat Perintah Kerja · Beecloud 3.0
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Akses publik
            </span>
            <AuthSettings />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-14 pt-8 sm:px-6 sm:pt-10">
        <div className="max-w-3xl animate-fade-up">
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-navy-700">
            <span className="h-px w-7 bg-navy-300" />
            Otomasi administrasi produksi
          </p>
          <h1 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-slate-900 sm:text-[2.5rem] sm:leading-[1.1]">
            Buat Surat Perintah Kerja{" "}
            <span className="text-navy-800">
              langsung dari data Beecloud 3.0
            </span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-600 sm:text-[15px]">
            Pilih jenis produksi, masukkan ID, lalu periksa pratinjau. SPK siap
            diunduh sebagai PDF A4 dengan format yang konsisten — tanpa menyalin
            data secara manual.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {[
              "Format A4 portrait",
              "Nomor halaman otomatis",
              "Tanpa login",
            ].map((feature) => (
              <span
                key={feature}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/70 px-3 py-1 text-[11px] font-medium text-slate-600"
              >
                <span className="h-1 w-1 rounded-full bg-navy-400" />
                {feature}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-x-7 lg:gap-y-5">
          <div className="min-w-0 lg:col-start-2 lg:row-start-1">
            <SearchForm
              type={type}
              onTypeChange={handleTypeChange}
              id={id}
              onIdChange={handleIdChange}
              onSubmit={handleSubmit}
              loading={loading}
              error={error}
            />
          </div>

          <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <DocumentSettings
              details={details}
              onChange={handleDetailsChange}
              onReset={handleResetDetails}
            />
          </div>

          <div
            ref={previewRef}
            className="min-w-0 scroll-mt-20 lg:col-start-2 lg:row-start-2"
          >
            {spk ? (
              <div className="mb-4">
                <ResultSummary
                  spk={spk}
                  countBahan={Array.isArray(spk.bahan) ? spk.bahan.length : 0}
                  countHasil={Array.isArray(spk.hasil) ? spk.hasil.length : 0}
                />
              </div>
            ) : null}
            <SpkPreview spk={spk} loading={loading} details={previewDetails} />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200/70 bg-white/60">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-6 text-[11px] leading-5 text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            © {new Date().getFullYear()} SPK Generator. Dokumen dibuat otomatis
            dari data Beecloud 3.0.
          </p>
          <p className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Kredensial dan token hanya berada di server.
          </p>
        </div>
      </footer>
    </div>
  );
}
