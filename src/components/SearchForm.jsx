import { useId } from "react";

const PRODUCTION_TYPES = [
  {
    value: "bom",
    label: "BOM",
    description: "Bill of materials",
    icon: (
      <svg
        viewBox="0 0 20 20"
        fill="none"
        aria-hidden="true"
        className="h-4 w-4"
      >
        <path
          d="M10 2.5 17 6.5 10 10.5 3 6.5l7-4Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="m3 10.2 7 4 7-4M3 13.8l7 4 7-4"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    value: "manual",
    label: "Manual",
    description: "Tanpa BOM",
    icon: (
      <svg
        viewBox="0 0 20 20"
        fill="none"
        aria-hidden="true"
        className="h-4 w-4"
      >
        <path
          d="M11.7 3.4a4.4 4.4 0 0 0-5.3 5.7l-3 3a1.9 1.9 0 0 0 2.7 2.7l3-3a4.4 4.4 0 0 0 5.7-5.3l-2.3 2.3-2.4-2.4 2.3-2.3-.7-.7Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

function ErrorAlert({ children }) {
  return (
    <div
      role="alert"
      className="flex gap-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
    >
      <svg
        viewBox="0 0 20 20"
        fill="none"
        aria-hidden="true"
        className="mt-0.5 h-4 w-4 shrink-0"
      >
        <circle
          cx="10"
          cy="10"
          r="7.25"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M10 6.2v4.4"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="10" cy="13.6" r=".9" fill="currentColor" />
      </svg>
      <p className="leading-5">{children}</p>
    </div>
  );
}

const inputClassName =
  "h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-[15px] font-medium text-slate-900 shadow-sm outline-none transition placeholder:font-normal placeholder:text-slate-400 hover:border-slate-400 focus:border-navy-700 focus:ring-4 focus:ring-navy-900/10 disabled:cursor-wait disabled:bg-slate-50 disabled:text-slate-500";

const labelClassName =
  "text-xs font-semibold uppercase tracking-wide text-slate-500";

export default function SearchForm({
  type,
  onTypeChange,
  filters,
  onFilterChange,
  onSubmit,
  loading,
  error,
  errorCode,
  children,
}) {
  const typeId = useId();
  const startId = useId();
  const endId = useId();
  const trxnoId = useId();

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card sm:p-6">
      <div>
        <h2 className="text-base font-semibold text-slate-900">
          Parameter SPK
        </h2>
        <p className="mt-1 text-sm leading-5 text-slate-500">
          Pilih jenis produksi, saring daftar (opsional), lalu tampilkan SPK.
        </p>
      </div>

      <form onSubmit={onSubmit} className="mt-5" noValidate>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.1fr)_auto] xl:items-end">
          <fieldset>
            <legend id={typeId} className={labelClassName}>
              Jenis produksi
            </legend>

            <div
              role="radiogroup"
              aria-labelledby={typeId}
              className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-slate-100/80 p-1"
            >
              {PRODUCTION_TYPES.map((option) => {
                const active = type === option.value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onTypeChange(option.value)}
                    className={[
                      "group flex items-center justify-center gap-2 rounded-lg px-2 py-2.5 text-sm font-semibold transition",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700 focus-visible:ring-offset-2",
                      active
                        ? "bg-navy-900 text-white shadow-sm"
                        : "text-slate-600 hover:bg-white hover:text-navy-900",
                    ].join(" ")}
                  >
                    <span
                      className={[
                        "transition",
                        active
                          ? "text-white"
                          : "text-slate-400 group-hover:text-navy-700",
                      ].join(" ")}
                    >
                      {option.icon}
                    </span>
                    <span className="leading-none">{option.label}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label htmlFor={startId} className={labelClassName}>
              Dari tanggal
            </label>
            <input
              id={startId}
              name="startdate"
              type="date"
              value={filters.startdate}
              onChange={(event) =>
                onFilterChange("startdate", event.target.value)
              }
              disabled={loading}
              className={`${inputClassName} mt-2`}
            />
          </div>

          <div>
            <label htmlFor={endId} className={labelClassName}>
              Sampai tanggal
            </label>
            <input
              id={endId}
              name="enddate"
              type="date"
              value={filters.enddate}
              onChange={(event) =>
                onFilterChange("enddate", event.target.value)
              }
              disabled={loading}
              className={`${inputClassName} mt-2`}
            />
          </div>

          <div>
            <label htmlFor={trxnoId} className={labelClassName}>
              Nomor produksi
            </label>
            <input
              id={trxnoId}
              name="trxno"
              type="text"
              autoComplete="off"
              spellCheck={false}
              maxLength={30}
              placeholder="Contoh: PD00001003"
              value={filters.trxno}
              onChange={(event) => onFilterChange("trxno", event.target.value)}
              disabled={loading}
              className={`${inputClassName} mt-2`}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-navy-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-navy-900/20 disabled:cursor-wait disabled:bg-navy-800 sm:col-span-2 xl:col-span-1 xl:w-auto xl:whitespace-nowrap"
          >
            {loading ? (
              <>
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
                Mengambil data…
              </>
            ) : (
              <>
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  aria-hidden="true"
                  className="h-4 w-4"
                >
                  <circle
                    cx="8.5"
                    cy="8.5"
                    r="4.75"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                  <path
                    d="m12.2 12.2 3.6 3.6"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
                Tampilkan SPK
              </>
            )}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1 w-1 rounded-full bg-slate-400" />
            {type === "bom"
              ? "Produksi berbasis bill of materials."
              : "Produksi manual tanpa bill of materials."}
          </span>
        </div>

        {error ? (
          <div className="mt-4">
            <ErrorAlert>
              {errorCode === "AUTH" || errorCode === "CONFIG"
                ? "Autentikasi Beecloud 3.0 bermasalah. Cek kembali Client key, Secret key, dan UUID pada panel Authorization."
                : errorCode === "VALIDATION"
                  ? error
                  : `${error} Jika masalah berulang, cek kembali autentikasi atau kredensial pada panel Authorization.`}
            </ErrorAlert>
          </div>
        ) : null}
      </form>

      <div className="mt-5 flex gap-2.5 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">
        <svg
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
        >
          <path
            d="M10 2.8 16 5v4.4c0 3.5-2.4 6.4-6 7.8-3.6-1.4-6-4.3-6-7.8V5l6-2.2Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="m7.3 9.8 1.8 1.8 3.6-3.7"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <p>
          Data diambil dari server Beecloud 3.0. Kredensial dan access token
          tidak pernah dikirim ke browser.
        </p>
      </div>

      {children ? (
        <div className="mt-5 border-t border-slate-100 pt-5">{children}</div>
      ) : null}
    </section>
  );
}
