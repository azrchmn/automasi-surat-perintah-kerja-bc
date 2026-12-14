import { useEffect, useRef, useState } from "react";
import AuthSettings from "./components/AuthSettings.jsx";
import DocumentSettings from "./components/DocumentSettings.jsx";
import ProductionList from "./components/ProductionList.jsx";
import SearchForm from "./components/SearchForm.jsx";
import SpkModal from "./components/SpkModal.jsx";
import { useSpkList } from "./hooks/useSpkList.js";
import {
  clearDocumentDetails,
  createEmptyDocumentDetails,
  loadDocumentDetails,
  saveDocumentDetails,
} from "./lib/documentDetails.js";
import {
  downloadSpkPdf,
  printSpkPdf,
  reservePrintTab,
} from "./lib/spkActions.js";

const DETAIL_ERROR =
  "Gagal mengambil detail produksi. Coba lagi beberapa saat lagi.";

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

const EMPTY_FILTERS = {
  startdate: "",
  enddate: "",
  trxno: "",
};

export default function App() {
  const [type, setType] = useState("bom");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [formError, setFormError] = useState(null);
  const [details, setDetails] = useState(loadDocumentDetails);
  const list = useSpkList();

  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState({});
  const [actionError, setActionError] = useState(null);
  const [modalBusy, setModalBusy] = useState({
    download: false,
    print: false,
  });

  const detailCache = useRef(new Map());

  useEffect(() => {
    saveDocumentDetails(details);
  }, [details]);

  function setRowBusy(id, action) {
    setBusy((current) => ({ ...current, [id]: action }));
  }

  function clearRowBusy(id) {
    setBusy((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  function handleTypeChange(nextType) {
    if (nextType === type) return;

    setType(nextType);
    setFormError(null);
    setActionError(null);
    setModal(null);
    list.reset();
  }

  function handleFilterChange(field, value) {
    setFilters((current) => ({ ...current, [field]: value }));
    if (formError) setFormError(null);
  }

  function validateFilters() {
    if (
      filters.startdate &&
      filters.enddate &&
      filters.enddate < filters.startdate
    ) {
      return "Tanggal akhir tidak boleh lebih awal dari tanggal awal.";
    }

    return null;
  }

  /**
   * Filter yang sedang aktif di tabel. Paginasi dan perubahan jumlah baris
   * memakai filter efektif dari pencarian terakhir, bukan isian form yang
   * mungkin sudah diubah tetapi belum dikirim.
   */
  function effectiveFilters() {
    if (!list.filter) return filters;

    return {
      startdate: list.filter.startdate || "",
      enddate: list.filter.enddate || "",
      trxno: list.filter.trxno || "",
    };
  }

  async function handleSubmit(event) {
    event?.preventDefault();

    const validation = validateFilters();
    if (validation) {
      setFormError(validation);
      return;
    }

    setFormError(null);
    setActionError(null);

    await list.load({
      type,
      ...filters,
      page: 1,
      limit: list.limit,
    });
  }

  async function handlePageChange(page) {
    if (page < 1) return;
    await list.load({
      type,
      ...effectiveFilters(),
      page,
      limit: list.limit,
    });
  }

  async function handleLimitChange(limit) {
    await list.load({
      type,
      ...effectiveFilters(),
      page: 1,
      limit,
    });
  }

  function getDetail(item) {
    const id = item?.id;
    if (id === null || id === undefined) {
      return Promise.reject(new Error("ID produksi tidak tersedia."));
    }

    const key = `${type}:${id}`;
    if (detailCache.current.has(key)) {
      return detailCache.current.get(key);
    }

    const promise = fetch(
      `/api/spk?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}`,
      { headers: { Accept: "application/json" } },
    )
      .then(async (response) => {
        let payload = null;
        try {
          payload = await response.json();
        } catch {
          payload = null;
        }

        if (!response.ok) {
          throw new Error(payload?.error || DETAIL_ERROR);
        }

        if (!payload || typeof payload !== "object") {
          throw new Error(DETAIL_ERROR);
        }

        return payload;
      })
      .catch((error) => {
        detailCache.current.delete(key);
        throw error;
      });

    detailCache.current.set(key, promise);
    return promise;
  }

  function beginRowAction(item, action) {
    const id = item?.id;
    setRowBusy(id, action);
    setActionError(null);
    return () => clearRowBusy(id);
  }

  async function handleView(item) {
    if (busy[item.id]) return;

    const done = beginRowAction(item, "view");
    try {
      const spk = await getDetail(item);
      setModal({ item, spk });
    } catch (error) {
      setActionError(error?.message || DETAIL_ERROR);
    } finally {
      done();
    }
  }

  async function handleDownload(item) {
    if (busy[item.id]) return;

    const done = beginRowAction(item, "download");
    try {
      const spk = await getDetail(item);
      await downloadSpkPdf(spk, details);
    } catch (error) {
      setActionError(error?.message || DETAIL_ERROR);
    } finally {
      done();
    }
  }

  async function handlePrint(item) {
    if (busy[item.id]) return;

    let tab;
    try {
      tab = reservePrintTab();
    } catch (error) {
      setActionError(error.message);
      return;
    }

    const done = beginRowAction(item, "print");
    try {
      const spk = await getDetail(item);
      await printSpkPdf(tab, spk, details);
    } catch (error) {
      try {
        tab?.close();
      } catch {
        // abaikan
      }
      setActionError(error?.message || DETAIL_ERROR);
    } finally {
      done();
    }
  }

  async function handleModalDownload() {
    if (!modal || modalBusy.download) return;

    setModalBusy((current) => ({ ...current, download: true }));
    setActionError(null);

    try {
      await downloadSpkPdf(modal.spk, details);
    } catch (error) {
      setActionError(error?.message || DETAIL_ERROR);
    } finally {
      setModalBusy((current) => ({ ...current, download: false }));
    }
  }

  async function handleModalPrint() {
    if (!modal || modalBusy.print) return;

    let tab;
    try {
      tab = reservePrintTab();
    } catch (error) {
      setActionError(error.message);
      return;
    }

    setModalBusy((current) => ({ ...current, print: true }));

    try {
      await printSpkPdf(tab, modal.spk, details);
    } catch (error) {
      try {
        tab?.close();
      } catch {
        // abaikan
      }
      setActionError(error?.message || DETAIL_ERROR);
    } finally {
      setModalBusy((current) => ({ ...current, print: false }));
    }
  }

  function handleDetailsChange(field, value) {
    setDetails((current) => ({ ...current, [field]: value }));
  }

  function handleResetDetails() {
    clearDocumentDetails();
    setDetails(createEmptyDocumentDetails());
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6">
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

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-14 pt-8 sm:px-6 sm:pt-10">
        {/* <div className="max-w-3xl animate-fade-up">
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-navy-700">
            <span className="h-px w-7 bg-navy-300" />
            Otomasi administrasi produksi
          </p>
          <h1 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-slate-900 sm:text-[2.5rem] sm:leading-[1.1]">
            Cari produksi, lalu{" "}
            <span className="text-navy-800">lihat, unduh, atau cetak SPK</span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-600 sm:text-[15px]">
            Pilih jenis produksi dan saring daftar berdasarkan tanggal atau
            nomor produksi. Dari tabel hasil, buka pratinjau, unduh PDF, atau
            cetak SPK dengan format yang konsisten — tanpa menyalin data secara
            manual.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {[
              "Filter tanggal & nomor",
              "View · Unduh · Print",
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
        </div> */}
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
            Pilih jenis produksi dan saring daftar berdasarkan tanggal atau
            nomor produksi. Dari tabel hasil, buka pratinjau, unduh PDF, atau
            cetak SPK dengan format yang konsisten — tanpa menyalin data secara
            manual.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {[
              "Filter tanggal & nomor",
              "View · Unduh · Print",
              "Tanpa Login",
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

        <div className="mt-8">
          <SearchForm
            type={type}
            onTypeChange={handleTypeChange}
            filters={filters}
            onFilterChange={handleFilterChange}
            onSubmit={handleSubmit}
            loading={list.loading}
            error={formError || list.error}
            errorCode={formError ? "VALIDATION" : list.errorCode}
          >
            <DocumentSettings
              details={details}
              onChange={handleDetailsChange}
              onReset={handleResetDetails}
              embedded
            />
          </SearchForm>
        </div>

        <div className="mt-6">
          <ProductionList
            items={list.items}
            total={list.total}
            page={list.page}
            limit={list.limit}
            filter={list.filter}
            loading={list.loading}
            error={list.error}
            actionError={actionError}
            onDismissActionError={() => setActionError(null)}
            hasSearched={list.hasSearched}
            busy={busy}
            onPageChange={handlePageChange}
            onLimitChange={handleLimitChange}
            onView={handleView}
            onDownload={handleDownload}
            onPrint={handlePrint}
          />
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

      {modal ? (
        <SpkModal
          spk={modal.spk}
          details={details}
          onClose={() => setModal(null)}
          onDownload={handleModalDownload}
          onPrint={handleModalPrint}
          downloading={modalBusy.download}
          printing={modalBusy.print}
        />
      ) : null}
    </div>
  );
}
