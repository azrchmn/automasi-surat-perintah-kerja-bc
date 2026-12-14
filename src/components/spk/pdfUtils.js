/**
 * Utilitas bersama untuk seluruh template SPK berbasis @react-pdf/renderer.
 * Setiap layout hanya mendefinisikan gaya visual, ukuran halaman, dan kolom
 * tabel; proses pagination tetap memakai mesin yang sama di sini.
 */

const qtyFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 4,
});

/**
 * Nilai dari API yang kosong (null, undefined, atau string kosong) tetap
 * ditampilkan sebagai "-" agar field tidak hilang dari dokumen.
 */
export function displayValue(value) {
  if (value === null || value === undefined) return "-";
  const text = String(value).trim();
  if (!text || /^(null|undefined)$/i.test(text)) return "-";
  return text;
}

export function displayQty(qty) {
  if (typeof qty === "number" && Number.isFinite(qty)) {
    return qtyFormatter.format(qty);
  }
  return displayValue(qty);
}

export function cellValue(row, key) {
  if (key === "qty") return displayQty(row.qty);
  return displayValue(row[key]);
}

export function textOf(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function jenisLabel(spk) {
  return spk.jenis === "manual" ? "PRODUKSI MANUAL" : "PRODUKSI BOM";
}

/**
 * Identitas kop surat: nilai dari form menimpa default di company.js.
 * Bila belum ada satu pun data perusahaan yang diisi, teks kop memakai
 * identitas bawaan. Logo hanya ditampilkan jika diunggah pengguna.
 */
export function resolveIdentity(details, company) {
  const name = textOf(details?.companyName);
  const address = textOf(details?.companyAddress);
  const phone = textOf(details?.companyPhone);
  const email = textOf(details?.companyEmail);
  const hasCompanyDetails = Boolean(name || address || phone || email);

  return {
    name: name || company.name,
    address: hasCompanyDetails ? address : company.address,
    phone: hasCompanyDetails ? phone : company.phone,
    email: hasCompanyDetails ? email : company.email,
    logo: textOf(details?.companyLogo),
  };
}

export function companyMeta(identity, separator = "  ·  ") {
  return [identity.address, identity.phone, identity.email]
    .filter(Boolean)
    .join(separator);
}

/**
 * Perkiraan jumlah baris teks dengan simulasi word-wrap sederhana.
 * Dipakai hanya untuk menentukan batas halaman; hasil PDF tetap dirender
 * oleh mesin layout react-pdf.
 */
export function estimateLines(value, width, fontSize = 9, charWidthFactor = 0.5) {
  const text = String(value ?? "").trim();
  if (!text) return 1;

  const maxChars = Math.max(
    3,
    Math.floor((width - 10) / (fontSize * charWidthFactor)),
  );
  const words = text.split(/\s+/).filter(Boolean);
  let lines = 1;
  let current = 0;

  for (const word of words) {
    if (word.length > maxChars) {
      if (current > 0) {
        lines += 1;
        current = 0;
      }

      lines += Math.floor((word.length - 1) / maxChars);
      current = word.length % maxChars || maxChars;
      continue;
    }

    if (current === 0) {
      current = word.length;
    } else if (current + 1 + word.length <= maxChars) {
      current += 1 + word.length;
    } else {
      lines += 1;
      current = word.length;
    }
  }

  return lines;
}

/**
 * Perkiraan tinggi satu baris tabel. `fontSize` dan `rowLineHeight` mengikuti
 * gaya tabel layout yang sedang dipakai.
 */
export function estimateRowHeight(
  row,
  columns,
  { fontSize = 9, rowBaseHeight = 11, rowLineHeight = 11.7 } = {},
) {
  const lines = columns.reduce(
    (max, column) =>
      Math.max(
        max,
        estimateLines(
          cellValue(row, column.key),
          column.width,
          fontSize,
          column.charWidth,
        ),
      ),
    1,
  );

  return rowBaseHeight + lines * rowLineHeight;
}

/**
 * Perkiraan tinggi blok keterangan/catatan agar keputusan pindah halaman
 * tidak memotong kotak.
 */
export function estimateNotesHeight(
  spk,
  {
    textWidth,
    fontSize = 9.2,
    lineHeight = 12.8,
    padding = 42,
    minHeight = 56,
  } = {},
) {
  const lines = Math.max(
    estimateLines(spk.keterangan, textWidth, fontSize, 0.48),
    estimateLines(spk.catatan, textWidth, fontSize, 0.48),
  );

  return Math.max(minHeight, padding + lines * lineHeight);
}

export function buildSections(spk, { bahanColumns, hasilColumns }) {
  return [
    {
      key: "bahan",
      title: "BAHAN BAKU",
      columns: bahanColumns,
      rows: spk.bahan,
    },
    {
      key: "hasil",
      title: "HASIL PRODUKSI",
      columns: hasilColumns,
      rows: spk.hasil,
    },
  ];
}

/**
 * Mesin pagination deterministik.
 *
 * Dokumen dibuat per halaman secara manual supaya blok tanda tangan selalu
 * utuh di halaman terakhir dan header tabel terulang pada halaman lanjutan.
 * Tinggi blok diestimasi konservatif; react-pdf tetap menjadi penentu akhir.
 */
export function buildPages(spk, config) {
  const {
    contentHeight,
    firstHeaderHeight,
    continuationHeaderHeight,
    sectionGap = 18,
    sectionHeaderHeight = 38,
    rowBaseHeight = 11,
    rowLineHeight = 11.7,
    fontSize = 9,
    tailHeight = 0,
    safety = 0,
    sections: sourceSections,
    emptyRow,
  } = config;

  // Ruang aman agar perkiraan tinggi yang meleset sedikit tidak memaksa
  // react-pdf menambah halaman otomatis (yang akan menggeser penomoran).
  const usableHeight = contentHeight - safety;

  const sections = sourceSections.map((section) => ({
    ...section,
    rows:
      Array.isArray(section.rows) && section.rows.length > 0
        ? section.rows
        : [{ ...emptyRow }],
  }));

  const rowMetrics = { fontSize, rowBaseHeight, rowLineHeight };
  const rowHeight = (row, columns) =>
    estimateRowHeight(row, columns, rowMetrics);

  const pages = [];
  let current = {
    first: true,
    blocks: [],
    used: firstHeaderHeight,
    tail: false,
  };
  pages.push(current);

  const startPage = () => {
    current = {
      first: false,
      blocks: [],
      used: continuationHeaderHeight,
      tail: false,
    };
    pages.push(current);
    return current;
  };

  for (const section of sections) {
    let index = 0;

    while (index < section.rows.length) {
      const gap = current.blocks.length > 0 ? sectionGap : 0;
      const overhead = gap + sectionHeaderHeight;
      const available = usableHeight - current.used;
      const firstRowHeight = rowHeight(section.rows[index], section.columns);

      // Halaman baru hanya berguna bila baris pertama masih mungkin muat.
      // Bila halaman lanjutan sudah kosong tetapi estimasi baris tetap lebih
      // tinggi dari area konten, biarkan blok berikutnya memaksa satu baris
      // agar proses tidak berputar tanpa henti.
      if (available < overhead + firstRowHeight) {
        if (current.first || current.blocks.length > 0) {
          startPage();
          continue;
        }
      }

      const rowsAvailable = usableHeight - current.used - overhead;
      let end = index;
      let rowsHeight = 0;

      while (end < section.rows.length) {
        const height = rowHeight(section.rows[end], section.columns);

        if (end > index && rowsHeight + height > rowsAvailable) break;
        if (end === index && height > rowsAvailable) break;

        rowsHeight += height;
        end += 1;
      }

      if (end === index) {
        // Baris tunggal yang lebih tinggi dari halaman tidak boleh membuat
        // proses pagination berputar tanpa henti. Paksa satu baris pada
        // halaman lanjutan yang masih kosong.
        if (!current.first && current.blocks.length === 0) {
          end = index + 1;
          rowsHeight = Math.min(
            rowHeight(section.rows[index], section.columns),
            Math.max(usableHeight - current.used - overhead, 0),
          );
        } else {
          startPage();
          continue;
        }
      }

      current.blocks.push({
        section,
        gap,
        rows: section.rows.slice(index, end),
      });
      current.used += overhead + rowsHeight;
      index = end;

      if (index < section.rows.length) startPage();
    }
  }

  if (usableHeight - current.used < tailHeight) startPage();
  current.tail = true;

  return pages;
}
