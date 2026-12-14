import { useId, useRef, useState } from "react";

const MAX_LOGO_BYTES = 500 * 1024;
const MAX_LOGO_DIMENSION = 384;

const labelClassName = "mb-1 block text-xs font-medium text-slate-600";
const inputClassName =
  "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-navy-700 focus:ring-4 focus:ring-navy-900/10";
const groupTitleClassName =
  "text-[10px] font-semibold uppercase tracking-wide text-slate-500";

function TextField({
  id,
  name,
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  inputMode,
  autoComplete,
}) {
  return (
    <div>
      <label htmlFor={id} className={labelClassName}>
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        value={value ?? ""}
        onChange={onChange}
        placeholder={placeholder}
        className={inputClassName}
      />
    </div>
  );
}

function ChevronIcon({ open }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className={[
        "h-4 w-4 shrink-0 text-slate-400 transition-transform",
        open ? "rotate-180" : "",
      ].join(" ")}
    >
      <path
        d="m5 7.5 5 5 5-5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function normalizeLogo(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);

      try {
        if (!image.naturalWidth || !image.naturalHeight) {
          throw new Error("Dimensi gambar tidak valid.");
        }

        const scale = Math.min(
          1,
          MAX_LOGO_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight),
        );
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas tidak tersedia.");

        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/png"));
      } catch (error) {
        reject(error);
      }
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Gambar tidak dapat dibaca."));
    };

    image.src = objectUrl;
  });
}

export default function DocumentSettings({
  details = {},
  onChange,
  onReset,
  embedded = false,
}) {
  const [open, setOpen] = useState(true);
  const [logoError, setLogoError] = useState("");
  const panelId = useId();
  const fieldId = useId();
  const fileInputRef = useRef(null);

  const filledCount = Object.values(details ?? {}).filter(
    (value) => typeof value === "string" && value.trim(),
  ).length;

  const fieldsClassName = embedded
    ? "grid gap-3 sm:grid-cols-2"
    : "space-y-3";
  const groupTitleFull = embedded ? "sm:col-span-2" : "";

  function handleField(field) {
    return (event) => onChange(field, event.target.value);
  }

  function handleLogoChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setLogoError("");

    if (!["image/png", "image/jpeg"].includes(file.type)) {
      setLogoError("Logo harus berupa file PNG atau JPG.");
      return;
    }

    if (file.size > MAX_LOGO_BYTES) {
      setLogoError("Ukuran logo maksimal 500 KB.");
      return;
    }

    normalizeLogo(file)
      .then((dataUrl) => onChange("companyLogo", dataUrl))
      .catch(() =>
        setLogoError("Gagal memproses logo. Coba simpan ulang sebagai PNG/JPG."),
      );
  }

  function handleRemoveLogo() {
    setLogoError("");
    onChange("companyLogo", "");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleReset() {
    const confirmed = window.confirm(
      "Hapus semua data identitas yang tersimpan di browser ini?",
    );
    if (!confirmed) return;

    setLogoError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    onReset();
  }

  return (
    <section
      className={
        embedded
          ? ""
          : "overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card"
      }
    >
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        className={[
          "flex w-full items-center gap-3 text-left transition hover:bg-slate-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-navy-700",
          embedded ? "-mx-2 rounded-xl px-2 py-2" : "px-5 py-4",
        ].join(" ")}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
          <svg
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
            className="h-[18px] w-[18px]"
          >
            <path
              d="M4 17V4.5A1.5 1.5 0 0 1 5.5 3h9A1.5 1.5 0 0 1 16 4.5V17"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M2.8 17h14.4M7 6.5h1.5M11.5 6.5H13M7 9.5h1.5M11.5 9.5H13M8.5 17v-3.5h3V17"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-slate-900">
            Identitas Dokumen
          </span>
          <span className="mt-0.5 block text-xs text-slate-500">
            Kop surat, logo &amp; nama tanda tangan
          </span>
        </span>
        <span
          className={[
            "shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold",
            filledCount
              ? "bg-emerald-50 text-emerald-700"
              : "bg-slate-100 text-slate-500",
          ].join(" ")}
        >
          {filledCount ? `${filledCount} terisi` : "Opsional"}
        </span>
        <ChevronIcon open={open} />
      </button>

      <div
        id={panelId}
        hidden={!open}
        className={[
          "border-t border-slate-100 pt-4",
          embedded ? "" : "px-5 pb-4",
        ].join(" ")}
      >
        <div className="flex items-center gap-3">
          <span className="flex h-[72px] w-[108px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
            {details.companyLogo ? (
              <img
                src={details.companyLogo}
                alt="Logo perusahaan"
                className="h-full w-full object-contain"
              />
            ) : (
              <span className="text-[10px] font-medium text-slate-400">
                Logo
              </span>
            )}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-8 items-center rounded-lg border border-slate-300 bg-white px-3 text-[11px] font-semibold text-slate-700 shadow-sm transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700"
              >
                {details.companyLogo ? "Ganti logo" : "Unggah logo"}
              </button>
              {details.companyLogo ? (
                <button
                  type="button"
                  onClick={handleRemoveLogo}
                  className="text-[11px] font-medium text-slate-500 transition hover:text-red-600"
                >
                  Hapus
                </button>
              ) : null}
            </div>
            <p className="mt-1 text-[10px] leading-4 text-slate-400">
              PNG/JPG, maks. 500 KB
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            name="companyLogo"
            accept="image/png,image/jpeg"
            tabIndex={-1}
            className="sr-only"
            onChange={handleLogoChange}
          />
        </div>

        <div className={`mt-4 ${fieldsClassName} border-t border-slate-100 pt-4`}>
          <p className={`${groupTitleClassName} ${groupTitleFull}`}>Perusahaan</p>
          <TextField
            id={`${fieldId}-name`}
            name="companyName"
            label="Nama perusahaan"
            value={details.companyName}
            onChange={handleField("companyName")}
            placeholder="PT Contoh Indonesia"
            autoComplete="organization"
          />
          <TextField
            id={`${fieldId}-address`}
            name="companyAddress"
            label="Alamat"
            value={details.companyAddress}
            onChange={handleField("companyAddress")}
            placeholder="Jl. Contoh No. 1, Surabaya"
            autoComplete="street-address"
          />
        </div>

        <div className={`mt-4 ${fieldsClassName} border-t border-slate-100 pt-4`}>
          <p className={`${groupTitleClassName} ${groupTitleFull}`}>Kontak</p>
          <TextField
            id={`${fieldId}-phone`}
            name="companyPhone"
            label="Telepon"
            value={details.companyPhone}
            onChange={handleField("companyPhone")}
            placeholder="(031) 1234567"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
          />
          <TextField
            id={`${fieldId}-email`}
            name="companyEmail"
            label="Email"
            value={details.companyEmail}
            onChange={handleField("companyEmail")}
            placeholder="admin@contoh.co.id"
            type="email"
            inputMode="email"
            autoComplete="email"
          />
        </div>

        <div className={`mt-4 ${fieldsClassName} border-t border-slate-100 pt-4`}>
          <p className={`${groupTitleClassName} ${groupTitleFull}`}>
            Tanda tangan
          </p>
          <TextField
            id={`${fieldId}-checked`}
            name="checkedBy"
            label="Diperiksa oleh"
            value={details.checkedBy}
            onChange={handleField("checkedBy")}
            placeholder="Nama pemeriksa"
            autoComplete="off"
          />
          <TextField
            id={`${fieldId}-approved`}
            name="approvedBy"
            label="Disetujui oleh"
            value={details.approvedBy}
            onChange={handleField("approvedBy")}
            placeholder="Nama penyetuju"
            autoComplete="off"
          />
          <p className={`text-[10px] leading-4 text-slate-400 ${groupTitleFull}`}>
            &quot;Dibuat oleh&quot; diambil otomatis dari data Beecloud 3.0
          </p>
        </div>

        {logoError ? (
          <p role="alert" className="mt-3 text-xs text-red-600">
            {logoError}
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <p className="text-[11px] leading-5 text-slate-400">
            Tersimpan otomatis di browser ini. Jika kosong, akan berisikan
            default.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="shrink-0 text-[11px] font-semibold text-slate-500 transition hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
          >
            Hapus data
          </button>
        </div>
      </div>
    </section>
  );
}
