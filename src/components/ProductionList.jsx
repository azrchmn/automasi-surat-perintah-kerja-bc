import { useMemo } from "react";

function formatIsoDate(value) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function pageNumbers(current, total) {
  if (total <= 1) return [1];

  const result = [];
  for (let number = 1; number <= total; number += 1) {
    const isEdge = number === 1 || number === total;
    const isNear = Math.abs(number - current) <= 1;

    if (isEdge || isNear) {
      result.push(number);
    } else if (result[result.length - 1] !== "…") {
      result.push("…");
    }
  }

  return result;
}

function SpinnerIcon({ className = "h-3.5 w-3.5" }) {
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

function EyeIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-3.5 w-3.5">
      <path
        d="M2.5 10s2.7-4.4 7.5-4.4 7.5 4.4 7.5 4.4-2.7 4.4-7.5 4.4S2.5 10 2.5 10Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="10" r="2" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-3.5 w-3.5">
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
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-3.5 w-3.5">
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

function ChevronIcon({ direction = "left" }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className="h-4 w-4">
      <path
        d={direction === "left" ? "m12 5-5 5 5 5" : "m8 5 5 5-5 5"}
        stroke="currentColor"
        strokeWidth="1.6"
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
        d="m6 6 8 8m0-8-8 8"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ActionButton({
  label,
  icon,
  onClick,
  busy = false,
  disabled = false,
  variant = "outline",
  title,
}) {
  const variantClass =
    variant === "primary"
      ? "border-navy-900 bg-navy-900 text-white hover:bg-navy-800"
      : "border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || busy}
      title={title}
      className={[
        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold shadow-sm transition",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700 focus-visible:ring-offset-1",
        variantClass,
        disabled || busy ? "cursor-not-allowed opacity-50" : "",
      ].join(" ")}
    >
      {busy ? <SpinnerIcon className="h-3.5 w-3.5" /> : icon}
      {label}
    </button>
  );
}

function EmptyRow({ colSpan, children }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-12 text-center text-sm text-slate-500">
        {children}
      </td>
    </tr>
  );
}

export default function ProductionList({
  items = [],
  total = 0,
  page = 1,
  limit = 10,
  filter = null,
  loading = false,
  error = null,
  actionError = null,
  onDismissActionError,
  hasSearched = false,
  busy = {},
  onPageChange,
  onLimitChange,
  onView,
  onDownload,
  onPrint,
}) {
  const totalPages = Math.max(1, Math.ceil(total / Math.max(1, limit)));
  const pageList = useMemo(
    () => pageNumbers(page, totalPages),
    [page, totalPages],
  );

  const rangeLabel = filter
    ? `Menampilkan produksi ${formatIsoDate(filter.startdate)} – ${formatIsoDate(filter.enddate)}`
    : "Belum ada filter aktif";

  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);
  const showEmpty = !loading && hasSearched && !error && items.length === 0;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
            <svg
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
              className="h-[18px] w-[18px]"
            >
              <rect
                x="3"
                y="3"
                width="14"
                height="14"
                rx="2"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M6.5 7.5h7M6.5 10.5h7M6.5 13.5h4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900">
              Daftar Produksi
            </h2>
            <p className="truncate text-xs text-slate-500">
              {filter ? rangeLabel : "Pilih filter lalu tekan Tampilkan SPK"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <label
            htmlFor="spk-list-limit"
            className="text-[11px] font-medium text-slate-500"
          >
            Tampil
          </label>
          <select
            id="spk-list-limit"
            value={limit}
            onChange={(event) => onLimitChange(Number(event.target.value))}
            disabled={loading}
            className="h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-700 shadow-sm outline-none transition hover:border-slate-400 focus:border-navy-700 focus:ring-2 focus:ring-navy-900/10 disabled:opacity-50"
          >
            {[10, 25, 50].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
          <span className="text-[11px] font-medium text-slate-500">
            per halaman
          </span>
        </div>
      </div>

      {actionError ? (
        <div className="flex items-start justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:px-5">
          <p className="leading-5">{actionError}</p>
          <button
            type="button"
            onClick={onDismissActionError}
            aria-label="Tutup pesan"
            className="mt-0.5 shrink-0 rounded-md p-1 text-amber-700 transition hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600"
          >
            <CloseIcon />
          </button>
        </div>
      ) : null}

      {error ? (
        <div className="border-b border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:px-5">
          <p role="alert" className="leading-5">
            {error}
          </p>
        </div>
      ) : null}

      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[920px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <th scope="col" className="w-14 px-3 py-3 text-center">
                No
              </th>
              <th scope="col" className="px-3 py-3">
                Nomor Produksi
              </th>
              <th scope="col" className="px-3 py-3">
                Tanggal
              </th>
              <th scope="col" className="px-3 py-3">
                Gudang
              </th>
              <th scope="col" className="px-3 py-3">
                Cabang
              </th>
              <th scope="col" className="px-3 py-3">
                Customer
              </th>
              <th scope="col" className="px-3 py-3 text-right">
                Aksi
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <EmptyRow colSpan={7}>
                <span className="inline-flex items-center gap-2 text-slate-500">
                  <SpinnerIcon className="h-4 w-4" />
                  Memuat daftar produksi…
                </span>
              </EmptyRow>
            ) : null}

            {!loading && !hasSearched ? (
              <EmptyRow colSpan={7}>
                Isi filter (opsional) lalu tekan{" "}
                <span className="font-semibold text-slate-700">
                  Tampilkan SPK
                </span>{" "}
                untuk melihat daftar produksi.
              </EmptyRow>
            ) : null}

            {showEmpty ? (
              <EmptyRow colSpan={7}>
                Tidak ada produksi yang cocok dengan filter.
              </EmptyRow>
            ) : null}

            {!loading
              ? items.map((item, index) => {
                  const rowNumber = (page - 1) * limit + index + 1;
                  const rowBusy = busy[item.id] || "";
                  const missingId = item.id === null || item.id === undefined;

                  return (
                    <tr
                      key={`${item.id ?? item.nomor}-${index}`}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-3 py-3 text-center tabular-nums text-slate-500">
                        {rowNumber}
                      </td>
                      <td className="px-3 py-3 font-semibold text-slate-900">
                        {item.nomor || "-"}
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {item.tanggal || "-"}
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {item.gudang || "-"}
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {item.cabang || "-"}
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {item.customer || "-"}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <ActionButton
                            label="View"
                            icon={<EyeIcon />}
                            busy={rowBusy === "view"}
                            disabled={loading || missingId || Boolean(rowBusy)}
                            onClick={() => onView(item)}
                            title={
                              missingId
                                ? "ID produksi tidak tersedia"
                                : "Lihat pratinjau SPK"
                            }
                          />
                          <ActionButton
                            label="Unduh"
                            icon={<DownloadIcon />}
                            busy={rowBusy === "download"}
                            disabled={loading || missingId || Boolean(rowBusy)}
                            onClick={() => onDownload(item)}
                            title={
                              missingId
                                ? "ID produksi tidak tersedia"
                                : "Unduh PDF"
                            }
                          />
                          <ActionButton
                            label="Print"
                            icon={<PrintIcon />}
                            busy={rowBusy === "print"}
                            disabled={loading || missingId || Boolean(rowBusy)}
                            onClick={() => onPrint(item)}
                            title={
                              missingId
                                ? "ID produksi tidak tersedia"
                                : "Buka tab cetak"
                            }
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              : null}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p>
          {total === 0
            ? "Tidak ada produksi"
            : `Menampilkan ${startItem}–${endItem} dari ${total} produksi`}
        </p>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={loading || page <= 1}
            aria-label="Halaman sebelumnya"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 transition hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronIcon direction="left" />
          </button>

          {pageList.map((value, index) =>
            value === "…" ? (
              <span
                key={`gap-${index}`}
                className="flex h-8 w-6 items-center justify-center text-slate-400"
              >
                …
              </span>
            ) : (
              <button
                key={value}
                type="button"
                onClick={() => onPageChange(value)}
                disabled={loading}
                aria-current={value === page ? "page" : undefined}
                className={[
                  "h-8 min-w-8 rounded-lg border px-2 text-xs font-semibold transition",
                  value === page
                    ? "border-navy-900 bg-navy-900 text-white"
                    : "border-slate-300 bg-white text-slate-600 hover:border-slate-400 hover:bg-slate-50",
                  loading ? "cursor-wait opacity-50" : "",
                ].join(" ")}
              >
                {value}
              </button>
            ),
          )}

          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={loading || page >= totalPages}
            aria-label="Halaman berikutnya"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 transition hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronIcon direction="right" />
          </button>
        </div>
      </div>
    </section>
  );
}
