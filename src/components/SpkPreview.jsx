import {
  Component,
  memo,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { PDFDownloadLink, PDFViewer } from "@react-pdf/renderer";
import SpkDocument, { getSpkPageCount } from "./SpkDocument.jsx";

// Dimensi A4 dalam poin (satuan yang dipakai @react-pdf/renderer).
const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const A4_RATIO = A4_HEIGHT / A4_WIDTH;

// Penampil PDF bawaan Chrome memberi jarak tetap di sekitar halaman.
// Nilai di bawah diukur dari penampil tersebut agar tinggi area pratinjau
// pas dengan seluruh halaman — tanpa scrollbar di dalam iframe.
const VIEWER_SIDE_INSET = 10;
const VIEWER_PAGE_GAP = 14;
const VIEWER_VERTICAL_MARGIN = 16;

function safeFileName(spk) {
  const number = String(spk?.nomor || "DOKUMEN").replace(
    /[^A-Za-z0-9._-]/g,
    "",
  );
  return `SPK-${number}.pdf`;
}

function PreviewChrome({ children, downloadButton, fileName }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
            <svg
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
              className="h-[18px] w-[18px]"
            >
              <path
                d="M5.5 2.8h6.2L15 6.1v11.1H5.5V2.8Z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <path
                d="M11.5 2.8v3.4H15M8 10h4.5M8 13h3.2"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-slate-900">
              Pratinjau dokumen
            </h2>
            <p className="truncate text-xs text-slate-500">
              {fileName || "SPK akan ditampilkan dalam format A4"}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">{downloadButton}</div>
      </div>
      {children}
    </section>
  );
}

function DownloadButton({ spk, document }) {
  if (!spk) {
    return (
      <button
        type="button"
        disabled
        className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-100 px-3.5 text-xs font-semibold text-slate-400"
      >
        <DownloadIcon />
        Unduh PDF
      </button>
    );
  }

  return (
    <PDFDownloadLink
      document={document}
      fileName={safeFileName(spk)}
      className="inline-flex h-9 items-center gap-2 rounded-lg bg-navy-900 px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-navy-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-navy-900/20"
    >
      {({ loading, error }) => (
        <>
          {loading ? <SpinnerIcon /> : <DownloadIcon />}
          {error ? "Gagal membuat PDF" : loading ? "Menyiapkan…" : "Unduh PDF"}
        </>
      )}
    </PDFDownloadLink>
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

function EmptyState() {
  return (
    <div className="flex min-h-[520px] items-center justify-center bg-slate-50/70 px-6 py-12">
      <div className="w-full max-w-md text-center">
        <div className="relative mx-auto w-44 animate-fade-up">
          <div className="absolute inset-x-6 -bottom-2 h-4 rounded-full bg-navy-900/10 blur-md" />
          <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white p-4 text-left shadow-float">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <span className="h-7 w-7 rounded-md bg-slate-100" />
              <div className="space-y-1.5">
                <div className="h-2 w-20 rounded-full bg-navy-900/80" />
                <div className="h-1.5 w-28 rounded-full bg-slate-200" />
              </div>
            </div>
            <div className="mt-4 space-y-2">
              <div className="h-2 w-24 rounded-full bg-navy-900/70" />
              <div className="h-1.5 w-full rounded-full bg-slate-200" />
              <div className="h-1.5 w-4/5 rounded-full bg-slate-200" />
            </div>
            <div className="mt-4 overflow-hidden rounded-md">
              <div className="h-6 bg-navy-900" />
              <div className="space-y-2 border-x border-b border-slate-100 px-2 py-2.5">
                <div className="h-1.5 w-full rounded-full bg-slate-200" />
                <div className="h-1.5 w-11/12 rounded-full bg-slate-200" />
                <div className="h-1.5 w-4/5 rounded-full bg-slate-200" />
              </div>
            </div>
            <div className="mt-4 flex justify-between gap-3">
              <div className="h-6 w-12 rounded border border-slate-200" />
              <div className="h-6 w-12 rounded border border-slate-200" />
            </div>
          </div>
        </div>

        <h3 className="mt-8 text-base font-semibold text-slate-900">
          Belum ada dokumen
        </h3>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
          Pilih jenis produksi, masukkan ID, lalu tekan Tampilkan SPK. Pratinjau
          PDF akan muncul di area ini.
        </p>

        <ol className="mx-auto mt-6 flex max-w-md flex-col gap-2 text-left text-xs text-slate-600 sm:flex-row sm:gap-2">
          {["Pilih jenis", "Masukkan ID", "Unduh PDF"].map((step, index) => (
            <li
              key={step}
              className="flex flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2"
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy-50 text-[10px] font-semibold text-navy-800">
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex min-h-[520px] items-center justify-center bg-slate-50/70 px-6 py-12">
      <div className="w-full max-w-sm text-center">
        <div className="relative mx-auto w-48 overflow-hidden rounded-xl border border-slate-200 bg-white p-4 text-left shadow-card">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <span className="h-7 w-7 rounded-md bg-slate-100" />
            <div className="space-y-1.5">
              <div className="h-2 w-24 rounded-full bg-slate-200" />
              <div className="h-1.5 w-32 rounded-full bg-slate-100" />
            </div>
          </div>
          <div className="mt-4 space-y-2">
            <div className="h-2 w-28 rounded-full bg-slate-200" />
            <div className="h-1.5 w-full rounded-full bg-slate-100" />
            <div className="h-1.5 w-5/6 rounded-full bg-slate-100" />
          </div>
          <div className="mt-4 space-y-1.5 rounded-md border border-slate-100 p-2">
            <div className="h-5 rounded bg-navy-900/90" />
            <div className="h-1.5 w-full rounded-full bg-slate-100" />
            <div className="h-1.5 w-11/12 rounded-full bg-slate-100" />
            <div className="h-1.5 w-10/12 rounded-full bg-slate-100" />
          </div>
          <div className="pointer-events-none absolute inset-0 animate-shimmer bg-gradient-to-r from-transparent via-white/70 to-transparent" />
        </div>
        <p className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-slate-600">
          <SpinnerIcon />
          Mengambil data dari Beecloud 3.0…
        </p>
        <p className="mt-1.5 text-xs text-slate-400">
          Biasanya hanya butuh beberapa detik.
        </p>
      </div>
    </div>
  );
}

class PdfErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error("Gagal merender pratinjau PDF:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[520px] items-center justify-center bg-slate-50/70 px-6 py-12">
          <div className="max-w-sm text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className="h-6 w-6"
              >
                <path
                  d="M12 3 3.8 18h16.4L12 3Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path
                  d="M12 9v4.5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <circle cx="12" cy="16.4" r=".9" fill="currentColor" />
              </svg>
            </span>
            <h3 className="mt-4 text-base font-semibold text-slate-900">
              Pratinjau gagal dimuat
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Dokumen masih dapat diunduh melalui tombol PDF. Jika masalah
              berlanjut, muat ulang halaman.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function SpkPreview({ spk, loading, details }) {
  // Dokumen PDF dipertahankan selama data SPK dan identitas dokumen tidak
  // berubah. Tanpa ini, setiap ketikan pada input ID membuat ulang blob PDF
  // dan iframe preview berkedip, walaupun data yang ditampilkan masih sama.
  const pdfDocument = useMemo(
    () => (spk ? <SpkDocument spk={spk} details={details} /> : null),
    [spk, details],
  );
  const downloadButton = useMemo(
    () => <DownloadButton spk={spk} document={pdfDocument} />,
    [spk, pdfDocument],
  );

  const pageCount = useMemo(() => (spk ? getSpkPageCount(spk) : 0), [spk]);

  // Lebar area pratinjau dipantau agar tinggi dapat dihitung dalam piksel
  // dan seluruh halaman tampil tanpa scroll internal.
  const stageRef = useRef(null);
  const [stageWidth, setStageWidth] = useState(0);

  useLayoutEffect(() => {
    const element = stageRef.current;
    if (!element) return undefined;

    const measure = () => setStageWidth(element.clientWidth);
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(element);

    return () => observer.disconnect();
  }, [spk]);

  const stageStyle = useMemo(() => {
    if (!spk || !pageCount) return undefined;

    if (!stageWidth) {
      // Perkiraan sebelum lebar terukur: rasio A4 murni.
      return {
        aspectRatio: `${A4_WIDTH} / ${
          A4_HEIGHT * pageCount +
          VIEWER_PAGE_GAP * (pageCount - 1) +
          VIEWER_VERTICAL_MARGIN
        }`,
      };
    }

    const pageHeight = Math.max(0, stageWidth - VIEWER_SIDE_INSET) * A4_RATIO;
    const height =
      pageHeight * pageCount +
      VIEWER_PAGE_GAP * (pageCount - 1) +
      VIEWER_VERTICAL_MARGIN;

    return { height: Math.ceil(height) };
  }, [spk, pageCount, stageWidth]);

  const previewKey = spk
    ? `${spk.jenis}-${spk.nomor}-${details?.companyLogo ? "logo" : "nologo"}`
    : "empty";

  if (!spk) {
    return (
      <PreviewChrome
        downloadButton={downloadButton}
        fileName={loading ? "Menghubungi Beecloud 3.0…" : undefined}
      >
        {loading ? <LoadingState /> : <EmptyState />}
      </PreviewChrome>
    );
  }

  return (
    <PreviewChrome downloadButton={downloadButton} fileName={safeFileName(spk)}>
      <div className="bg-slate-200/60 p-2 sm:p-3">
        <div
          ref={stageRef}
          className="pdf-stage w-full overflow-hidden rounded-lg border border-slate-300/60 bg-slate-100"
          style={stageStyle}
        >
          <PdfErrorBoundary key={previewKey}>
            <PDFViewer
              showToolbar={false}
              className="h-full w-full border-0"
              style={{ width: "100%", height: "100%", border: "none" }}
            >
              {pdfDocument}
            </PDFViewer>
          </PdfErrorBoundary>
        </div>
      </div>
    </PreviewChrome>
  );
}

// Cegah preview ikut dirender ulang saat state form (mis. ketikan ID) berubah.
export default memo(SpkPreview);
