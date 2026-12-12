import {
  Document,
  Font,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { company } from "../config/company.js";

Font.register({
  family: "Inter",
  fonts: [
    { src: "/fonts/Inter-400.woff", fontWeight: 400 },
    { src: "/fonts/Inter-500.woff", fontWeight: 500 },
    { src: "/fonts/Inter-600.woff", fontWeight: 600 },
    { src: "/fonts/Inter-700.woff", fontWeight: 700 },
  ],
});

// Karena dokumen dibuat per halaman secara manual, hindari pemotongan kata
// yang membuat estimasi tinggi baris meleset jauh.
Font.registerHyphenationCallback((word) => [word]);

const COLORS = {
  navy: "#1F3A5F",
  title: "#16233A",
  text: "#1A1A1A",
  label: "#555555",
  line: "#D0D5DB",
  soft: "#F2F4F7",
  white: "#FFFFFF",
  footer: "#6B7280",
};

const PAGE = {
  width: 595.28,
  height: 841.89,
  margin: 34,
  bottom: 48,
};

const CONTENT_WIDTH = PAGE.width - PAGE.margin * 2; // 527.28 pt
const CONTENT_HEIGHT = PAGE.height - PAGE.margin - PAGE.bottom; // ±760 pt

// Estimasi tinggi blok untuk menentukan batas halaman secara deterministik.
// Nilai sengaja dibuat sedikit konservatif agar isi tidak meluber.
const FIRST_HEADER_HEIGHT = 288;
const CONTINUATION_HEADER_HEIGHT = 38;
const SECTION_GAP = 18;
const SECTION_HEADER_HEIGHT = 38;
const ROW_LINE_HEIGHT = 11.7;
const ROW_BASE_HEIGHT = 11;
const NOTES_MARGIN_TOP = 22;
const SIGNATURE_HEIGHT = 130;
const TAIL_GAP = 12;

const BAHAN_COLUMNS = [
  { key: "no", label: "No", width: 28, align: "center", charWidth: 0.55 },
  { key: "kode", label: "Kode", width: 56, charWidth: 0.55 },
  { key: "nama", label: "Nama Bahan", width: 150, charWidth: 0.48 },
  { key: "qty", label: "Qty", width: 32, align: "center", charWidth: 0.55 },
  { key: "satuan", label: "Satuan", width: 48, charWidth: 0.55 },
  { key: "gudang", label: "Gudang", width: 70, charWidth: 0.6 },
  { key: "ket", label: "Keterangan", width: 143.28, charWidth: 0.5 },
];

const HASIL_COLUMNS = BAHAN_COLUMNS.map((column) =>
  column.key === "nama" ? { ...column, label: "Nama Barang" } : column,
);

const EMPTY_ROW = {
  no: "-",
  kode: "-",
  nama: "Tidak ada data",
  qty: "-",
  satuan: "-",
  gudang: "-",
  ket: "-",
};

const qtyFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 4,
});

function displayQty(qty) {
  if (typeof qty === "number" && Number.isFinite(qty)) {
    return qtyFormatter.format(qty);
  }
  return displayValue(qty);
}

function cellValue(row, key) {
  if (key === "qty") return displayQty(row.qty);
  return displayValue(row[key]);
}

/**
 * Perkiraan jumlah baris teks dengan simulasi word-wrap sederhana.
 * Dipakai hanya untuk menentukan batas halaman; hasil PDF tetap dirender
 * oleh mesin layout react-pdf.
 */
function estimateLines(value, width, fontSize = 9, charWidthFactor = 0.5) {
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

function estimateRowHeight(row, columns) {
  const lines = columns.reduce(
    (max, column) =>
      Math.max(
        max,
        estimateLines(
          cellValue(row, column.key),
          column.width,
          9,
          column.charWidth,
        ),
      ),
    1,
  );

  return ROW_BASE_HEIGHT + lines * ROW_LINE_HEIGHT;
}

function estimateNotesHeight(spk) {
  const boxTextWidth = (CONTENT_WIDTH - 14) / 2 - 20;
  const lines = Math.max(
    estimateLines(spk.keterangan, boxTextWidth, 9.2, 0.48),
    estimateLines(spk.catatan, boxTextWidth, 9.2, 0.48),
  );

  return Math.max(60, 48 + lines * 12.8);
}

function estimateTailHeight(spk) {
  return (
    NOTES_MARGIN_TOP + estimateNotesHeight(spk) + TAIL_GAP + SIGNATURE_HEIGHT
  );
}

function buildPages(spk) {
  const sections = [
    {
      key: "bahan",
      title: "BAHAN BAKU",
      columns: BAHAN_COLUMNS,
      rows: spk.bahan?.length ? spk.bahan : [EMPTY_ROW],
    },
    {
      key: "hasil",
      title: "HASIL PRODUKSI",
      columns: HASIL_COLUMNS,
      rows: spk.hasil?.length ? spk.hasil : [EMPTY_ROW],
    },
  ];

  const pages = [];
  let current = {
    first: true,
    blocks: [],
    used: FIRST_HEADER_HEIGHT,
    tail: false,
  };
  pages.push(current);

  const startPage = () => {
    current = {
      first: false,
      blocks: [],
      used: CONTINUATION_HEADER_HEIGHT,
      tail: false,
    };
    pages.push(current);
    return current;
  };

  for (const section of sections) {
    let index = 0;

    while (index < section.rows.length) {
      const gap = current.blocks.length > 0 ? SECTION_GAP : 0;
      const overhead = gap + SECTION_HEADER_HEIGHT;
      const available = CONTENT_HEIGHT - current.used;
      const firstRowHeight = estimateRowHeight(
        section.rows[index],
        section.columns,
      );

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

      const rowsAvailable = CONTENT_HEIGHT - current.used - overhead;
      let end = index;
      let rowsHeight = 0;

      while (end < section.rows.length) {
        const height = estimateRowHeight(section.rows[end], section.columns);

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
            estimateRowHeight(section.rows[index], section.columns),
            Math.max(CONTENT_HEIGHT - current.used - overhead, 0),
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

  const tailHeight = estimateTailHeight(spk);
  if (CONTENT_HEIGHT - current.used < tailHeight) startPage();
  current.tail = true;

  return pages;
}

const styles = StyleSheet.create({
  page: {
    paddingTop: PAGE.margin,
    paddingHorizontal: PAGE.margin,
    paddingBottom: PAGE.bottom,
    fontFamily: "Inter",
    fontSize: 10,
    color: COLORS.text,
    flexDirection: "column",
  },
  body: {
    flexGrow: 1,
    flexDirection: "column",
  },

  // Kop surat
  letterhead: {
    flexDirection: "row",
    alignItems: "center",
  },
  logo: {
    width: 86,
    height: 62,
    borderRadius: 2,
    objectFit: "contain",
    backgroundColor: COLORS.soft,
  },
  logoPlaceholder: {
    width: 86,
    height: 62,
    borderRadius: 2,
    backgroundColor: COLORS.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  logoPlaceholderText: {
    fontSize: 7,
    color: "#6B7280",
  },
  companyBlock: {
    flex: 1,
    marginLeft: 20,
  },
  companyName: {
    fontSize: 16.5,
    fontWeight: 700,
    color: COLORS.navy,
    lineHeight: 1.2,
  },
  companyMeta: {
    marginTop: 5,
    fontSize: 8.2,
    color: COLORS.label,
    lineHeight: 1.35,
  },
  letterheadRule: {
    marginTop: 14,
    height: 2.4,
    backgroundColor: COLORS.navy,
  },

  // Judul
  titleRow: {
    marginTop: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  titleColumn: {
    flex: 1,
    paddingRight: 16,
  },
  docTitle: {
    fontSize: 19,
    fontWeight: 700,
    color: COLORS.title,
    letterSpacing: 0.15,
    lineHeight: 1.15,
  },
  docNumber: {
    marginTop: 4,
    fontSize: 10,
    color: COLORS.text,
    lineHeight: 1.3,
  },
  docNumberLabel: {
    color: COLORS.label,
  },
  typeBadge: {
    borderWidth: 0.9,
    borderColor: COLORS.navy,
    borderRadius: 3,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  typeBadgeText: {
    fontSize: 8,
    fontWeight: 700,
    color: COLORS.navy,
    letterSpacing: 0.55,
  },

  // Info umum
  info: {
    marginTop: 16,
    marginBottom: 22,
  },
  infoRow: {
    flexDirection: "row",
    marginBottom: 8,
  },
  infoField: {
    width: "50%",
    flexDirection: "row",
    alignItems: "flex-start",
  },
  infoFieldFull: {
    width: "100%",
    flexDirection: "row",
    alignItems: "flex-start",
  },
  infoLabel: {
    width: 92,
    fontSize: 9.2,
    color: COLORS.label,
    lineHeight: 1.35,
  },
  infoValue: {
    flex: 1,
    fontSize: 9.2,
    color: COLORS.text,
    lineHeight: 1.35,
  },

  // Header halaman lanjutan
  continuationHeader: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    borderBottomWidth: 1.2,
    borderBottomColor: COLORS.navy,
    paddingBottom: 6,
    marginBottom: 16,
  },
  continuationCompany: {
    fontSize: 8.8,
    fontWeight: 600,
    color: COLORS.navy,
  },
  continuationTitle: {
    fontSize: 8,
    color: COLORS.label,
  },

  // Tabel
  section: {
    marginTop: 0,
  },
  sectionTitle: {
    marginBottom: 4,
    fontSize: 9.3,
    fontWeight: 700,
    color: COLORS.navy,
    letterSpacing: 0.65,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: COLORS.navy,
    alignItems: "stretch",
  },
  tableHeaderCell: {
    paddingVertical: 6,
    paddingHorizontal: 5,
    justifyContent: "center",
  },
  tableHeaderText: {
    fontSize: 8.6,
    fontWeight: 600,
    color: COLORS.white,
    lineHeight: 1.2,
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    borderBottomWidth: 0.6,
    borderBottomColor: COLORS.line,
    paddingVertical: 5,
  },
  tableCell: {
    paddingHorizontal: 5,
  },
  tableText: {
    fontSize: 9,
    color: COLORS.text,
    lineHeight: 1.3,
  },

  // Keterangan & catatan
  tail: {
    flexGrow: 1,
    flexDirection: "column",
  },
  notes: {
    marginTop: NOTES_MARGIN_TOP,
    flexDirection: "row",
    alignItems: "stretch",
  },
  noteBox: {
    flexGrow: 1,
    flexBasis: 0,
    minHeight: 60,
    borderWidth: 0.7,
    borderColor: COLORS.line,
    borderRadius: 4,
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  noteBoxFirst: {
    marginRight: 14,
  },
  noteLabel: {
    fontSize: 8.4,
    color: COLORS.label,
    lineHeight: 1.3,
  },
  noteValue: {
    marginTop: 5,
    fontSize: 9.2,
    color: COLORS.text,
    lineHeight: 1.35,
  },
  tailSpacer: {
    flexGrow: 1,
    minHeight: TAIL_GAP,
  },

  // Tanda tangan
  signatureRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  signatureColumn: {
    flexGrow: 1,
    flexBasis: 0,
    paddingHorizontal: 8,
    alignItems: "center",
  },
  signatureTitle: {
    fontSize: 9.2,
    fontWeight: 600,
    color: COLORS.text,
    textAlign: "center",
  },
  signatureSpace: {
    height: 92,
  },
  signatureLine: {
    width: "100%",
    height: 0.7,
    backgroundColor: COLORS.text,
  },
  signatureName: {
    marginTop: 5,
    fontSize: 9.2,
    color: COLORS.text,
    textAlign: "center",
  },
  signaturePlaceholder: {
    color: COLORS.label,
  },

  footer: {
    position: "absolute",
    left: PAGE.margin,
    right: PAGE.margin,
    bottom: 26,
    fontSize: 7.2,
    color: COLORS.footer,
    textAlign: "center",
  },
});

function textOf(value) {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Nilai dari API yang kosong (null, undefined, atau string kosong) tetap
 * ditampilkan sebagai "-" agar field tidak hilang dari dokumen.
 */
function displayValue(value) {
  if (value === null || value === undefined) return "-";
  const text = String(value).trim();
  if (!text || /^(null|undefined)$/i.test(text)) return "-";
  return text;
}

/**
 * Identitas kop surat: nilai dari form menimpa default di company.js.
 * Bila belum ada satu pun data perusahaan yang diisi, seluruh kop memakai
 * identitas bawaan (termasuk placeholder).
 */
function resolveIdentity(details) {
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
    logo: textOf(details?.companyLogo) || company.logo,
  };
}

function CompanyLogo({ logo }) {
  if (logo) {
    return <Image src={logo} style={styles.logo} />;
  }

  return (
    <View style={styles.logoPlaceholder}>
      <Text style={styles.logoPlaceholderText}>Logo</Text>
    </View>
  );
}

function FirstPageHeader({ spk, identity }) {
  const meta = [identity.address, identity.phone, identity.email]
    .filter(Boolean)
    .join("  ·  ");
  const jenisLabel =
    spk.jenis === "manual" ? "PRODUKSI MANUAL" : "PRODUKSI BOM";

  return (
    <View>
      <View style={styles.letterhead}>
        <CompanyLogo logo={identity.logo} />
        <View style={styles.companyBlock}>
          <Text style={styles.companyName}>{identity.name}</Text>
          {meta ? <Text style={styles.companyMeta}>{meta}</Text> : null}
        </View>
      </View>

      <View style={styles.letterheadRule} />

      <View style={styles.titleRow}>
        <View style={styles.titleColumn}>
          <Text style={styles.docTitle}>SURAT PERINTAH KERJA</Text>
          <Text style={styles.docNumber}>
            <Text style={styles.docNumberLabel}>No. </Text>
            {displayValue(spk.nomor)}
          </Text>
        </View>
        <View style={styles.typeBadge}>
          <Text style={styles.typeBadgeText}>{jenisLabel}</Text>
        </View>
      </View>

      <View style={styles.info}>
        <View style={styles.infoRow}>
          <View style={styles.infoField}>
            <Text style={styles.infoLabel}>Tanggal</Text>
            <Text style={styles.infoValue}>{displayValue(spk.tanggal)}</Text>
          </View>
          <View style={styles.infoField}>
            <Text style={styles.infoLabel}>No. Referensi</Text>
            <Text style={styles.infoValue}>{displayValue(spk.refNo)}</Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoField}>
            <Text style={styles.infoLabel}>Gudang</Text>
            <Text style={styles.infoValue}>{displayValue(spk.gudang)}</Text>
          </View>
          <View style={styles.infoField}>
            <Text style={styles.infoLabel}>Cabang</Text>
            <Text style={styles.infoValue}>{displayValue(spk.cabang)}</Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoField}>
            <Text style={styles.infoLabel}>Customer</Text>
            <Text style={styles.infoValue}>{displayValue(spk.customer)}</Text>
          </View>
          <View style={styles.infoField}>
            <Text style={styles.infoLabel}>PIC</Text>
            <Text style={styles.infoValue}>{displayValue(spk.pic)}</Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoFieldFull}>
            <Text style={styles.infoLabel}>BOM</Text>
            <Text style={styles.infoValue}>{displayValue(spk.bom)}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

function ContinuationHeader({ spk, identity }) {
  return (
    <View style={styles.continuationHeader}>
      <Text style={styles.continuationCompany}>{identity.name}</Text>
      <Text style={styles.continuationTitle}>
        SURAT PERINTAH KERJA · No. {displayValue(spk.nomor)}
      </Text>
    </View>
  );
}

function TableBlock({ block }) {
  const { section, rows, gap } = block;

  return (
    <View style={[styles.section, { marginTop: gap }]} wrap={false}>
      <Text style={styles.sectionTitle}>{section.title}</Text>

      <View style={styles.tableHeader}>
        {section.columns.map((column) => (
          <View
            key={column.key}
            style={[
              styles.tableHeaderCell,
              { width: column.width },
              column.align === "center" ? { alignItems: "center" } : null,
            ]}
          >
            <Text
              style={[
                styles.tableHeaderText,
                column.align === "center" ? { textAlign: "center" } : null,
              ]}
            >
              {column.label}
            </Text>
          </View>
        ))}
      </View>

      {rows.map((row, rowIndex) => (
        <View
          key={`${section.key}-${row.no}-${rowIndex}`}
          style={styles.tableRow}
          wrap={false}
        >
          {section.columns.map((column) => (
            <View
              key={column.key}
              style={[
                styles.tableCell,
                { width: column.width },
                column.align === "center" ? { alignItems: "center" } : null,
              ]}
            >
              <Text
                style={[
                  styles.tableText,
                  column.align === "center" ? { textAlign: "center" } : null,
                ]}
              >
                {cellValue(row, column.key)}
              </Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

function Notes({ spk }) {
  return (
    <View style={styles.notes}>
      <View style={[styles.noteBox, styles.noteBoxFirst]}>
        <Text style={styles.noteLabel}>Keterangan</Text>
        <Text style={styles.noteValue}>{displayValue(spk.keterangan)}</Text>
      </View>
      <View style={styles.noteBox}>
        <Text style={styles.noteLabel}>Catatan</Text>
        <Text style={styles.noteValue}>{displayValue(spk.catatan)}</Text>
      </View>
    </View>
  );
}

function Signatures({ spk, checkedBy, approvedBy }) {
  const checked = textOf(checkedBy);
  const approved = textOf(approvedBy);

  return (
    <View style={styles.signatureRow}>
      <View style={styles.signatureColumn}>
        <Text style={styles.signatureTitle}>Dibuat oleh</Text>
        <View style={styles.signatureSpace} />
        <View style={styles.signatureLine} />
        <Text style={styles.signatureName}>
          {displayValue(spk.dibuatOleh)}
        </Text>
      </View>

      <View style={styles.signatureColumn}>
        <Text style={styles.signatureTitle}>Diperiksa oleh</Text>
        <View style={styles.signatureSpace} />
        <View style={styles.signatureLine} />
        <Text
          style={
            checked
              ? styles.signatureName
              : [styles.signatureName, styles.signaturePlaceholder]
          }
        >
          {checked || "Nama & tanggal"}
        </Text>
      </View>

      <View style={styles.signatureColumn}>
        <Text style={styles.signatureTitle}>Disetujui oleh</Text>
        <View style={styles.signatureSpace} />
        <View style={styles.signatureLine} />
        <Text
          style={
            approved
              ? styles.signatureName
              : [styles.signatureName, styles.signaturePlaceholder]
          }
        >
          {approved || "Nama & tanggal"}
        </Text>
      </View>
    </View>
  );
}

function PageFooter({ pageNumber, totalPages }) {
  const pageText =
    totalPages > 1 ? ` · Halaman ${pageNumber} dari ${totalPages}` : "";

  return (
    <Text style={styles.footer} fixed>
      Dokumen ini dibuat otomatis dari data Beecloud 3.0{pageText}
    </Text>
  );
}

export function getSpkPageCount(spk) {
  return buildPages(spk).length;
}

export default function SpkDocument({ spk, details = {} }) {
  const pages = buildPages(spk);
  const identity = resolveIdentity(details);

  return (
    <Document
      title={`SPK ${displayValue(spk.nomor)}`}
      author={identity.name}
      subject="Surat Perintah Kerja"
      creator="SPK Generator"
      producer="SPK Generator"
      language="id-ID"
    >
      {pages.map((page, index) => (
        <Page key={`spk-page-${index + 1}`} size="A4" style={styles.page}>
          {page.first ? (
            <FirstPageHeader spk={spk} identity={identity} />
          ) : (
            <ContinuationHeader spk={spk} identity={identity} />
          )}

          <View style={styles.body}>
            {page.blocks.map((block, blockIndex) => (
              <TableBlock
                key={`${block.section.key}-${index}-${blockIndex}`}
                block={block}
              />
            ))}

            {page.tail ? (
              <View style={styles.tail}>
                <Notes spk={spk} />
                <View style={styles.tailSpacer} />
                <Signatures
                  spk={spk}
                  checkedBy={details.checkedBy}
                  approvedBy={details.approvedBy}
                />
              </View>
            ) : null}
          </View>

          <PageFooter pageNumber={index + 1} totalPages={pages.length} />
        </Page>
      ))}
    </Document>
  );
}
