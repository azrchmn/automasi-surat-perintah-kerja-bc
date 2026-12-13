import { useEffect } from "react";
import { PDFViewer } from "@react-pdf/renderer";
import SpkDocument from "./SpkDocument.jsx";

function SpinnerIcon() {
  return (
    <svg
      className="h-4 w-4 animate-spin"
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

function DownloadIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
      <path
        d="M10 3v8.2m0 0 3-3m-3 3-3-3"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.5 12.8v2.4a1.8 1.8 0 0 0 1.8 1.8h7.4a1.8 1.8 0 0 0 1.8-1.8v-2.4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PrintIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
      <path
        d="M6 7V3.5h8V7M6 14.5H4.5A1.5 1.5 0 0 1 3 13V9a1.5 1.5 0 0 1 1.5-1.5h11A1.5 1.5 0 0 1 17 9v4a1.5 1.5 0 0 1-1.5 1.5H14"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="6"
        y="11"
        width="8"
        height="5.5"
        rx="0.8"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle cx="14.2" cy="9.4" r=".7" fill="currentColor" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-5 w-5">
      <path
        d="m5.5 5.5 9 9m0-9-9 9"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function SpkModal({
  spk,
  details,
  onClose,
  onDownload,
  onPrint,
  downloading = false,
  printing = false,
}) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") onClose();
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  if (!spk) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Pratinjau SPK ${spk.nomor || ""}`}
        onClick={(event) => event.stopPropagation()}
        className="flex h-full w-full flex-col overflow-hidden bg-white shadow-2xl sm:h-[90vh] sm:max-w-5xl sm:rounded-2xl"
      >
        <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900">
              Pratinjau SPK
            </h2>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {spk.nomor || "-"} · {spk.tanggal || "-"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onDownload}
              disabled={downloading || printing}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-navy-900 px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-navy-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-navy-900/20 disabled:cursor-wait disabled:opacity-70"
            >
              {downloading ? <SpinnerIcon /> : <DownloadIcon />}
              {downloading ? "Menyiapkan…" : "Unduh"}
            </button>

            <button
              type="button"
              onClick={onPrint}
              disabled={downloading || printing}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-navy-900/10 disabled:cursor-wait disabled:opacity-70"
            >
              {printing ? <SpinnerIcon /> : <PrintIcon />}
              {printing ? "Menyiapkan…" : "Print"}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700"
            >
              <CloseIcon />
            </button>
          </div>
        </div>

        <div className="relative flex-1 bg-slate-200">
          <PDFViewer
            showToolbar={false}
            className="h-full w-full border-0"
            style={{ width: "100%", height: "100%", border: "none" }}
          >
            <SpkDocument spk={spk} details={details} />
          </PDFViewer>
        </div>

        <div className="border-t border-slate-200 px-4 py-2 text-center text-[11px] text-slate-500 sm:px-5">
          Tekan Esc atau klik di luar pratinjau untuk menutup.
        </div>
      </div>
    </div>
  );
}
