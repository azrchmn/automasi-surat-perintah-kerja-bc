import { Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import {
  buildPages,
  buildSections,
  cellValue,
  companyMeta,
  displayValue,
  estimateLines,
  estimateNotesHeight,
  jenisLabel,
  textOf,
} from "./pdfUtils.js";

/**
 * Layout tunggal SPK — "Grafik Report" (A4 potret, hitam putih).
 *
 * Nilai visual mengikuti mockup di layout_spk/spk-a4-grafik-report:
 * kop dengan garis ganda, judul di tengah, tabel informasi bergaris,
 * tabel bahan/hasil tanpa kolom keterangan (PID di samping nama),
 * kotak keterangan/catatan, dan blok tanda tangan di bawah halaman.
 */

const PAGE = {
  width: 595.28,
  height: 841.89,
  margin: 36,
};

const CONTENT_WIDTH = PAGE.width - PAGE.margin * 2;
const CONTENT_HEIGHT = PAGE.height - PAGE.margin * 2;
// Kurangi sedikit untuk border kiri tabel agar total tetap selebar konten.
const TABLE_WIDTH = CONTENT_WIDTH - 0.6;

const QUARTER = TABLE_WIDTH / 4;
const THREE_QUARTER = TABLE_WIDTH - QUARTER;
const HALF = TABLE_WIDTH / 2;
const THIRD = TABLE_WIDTH / 3;

const BAHAN_COLUMNS = [
  { key: "no", label: "No", width: TABLE_WIDTH * 0.04, align: "center" },
  { key: "kode", label: "Kode", width: TABLE_WIDTH * 0.15, charWidth: 0.58 },
  {
    key: "nama",
    label: "Nama Bahan",
    width: TABLE_WIDTH * 0.35,
    charWidth: 0.52,
  },
  { key: "pid", label: "PID", width: TABLE_WIDTH * 0.15, charWidth: 0.6 },
  { key: "qty", label: "Qty", width: TABLE_WIDTH * 0.07, align: "right" },
  { key: "satuan", label: "Satuan", width: TABLE_WIDTH * 0.09 },
  { key: "gudang", label: "Gudang", width: TABLE_WIDTH * 0.15 },
];

const HASIL_COLUMNS = BAHAN_COLUMNS.map((column) =>
  column.key === "nama" ? { ...column, label: "Nama Barang" } : column,
);

const EMPTY_ROW = {
  no: "-",
  kode: "-",
  nama: "Tidak ada data",
  pid: "-",
  qty: "-",
  satuan: "-",
  gudang: "-",
};

const BORDER = 0.6;

const styles = StyleSheet.create({
  page: {
    paddingTop: PAGE.margin,
    paddingHorizontal: PAGE.margin,
    paddingBottom: PAGE.margin,
    fontFamily: "Inter",
    fontSize: 9.75,
    color: "#000000",
    flexDirection: "column",
  },
  body: {
    flexGrow: 1,
    flexDirection: "column",
  },

  letterhead: {
    flexDirection: "row",
    alignItems: "center",
  },
  logoBox: {
    width: 54,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: 54,
    height: 54,
    objectFit: "contain",
  },
  logoPlaceholderText: {
    fontSize: 7,
    color: "#555555",
  },
  companyBlock: {
    flex: 1,
    marginLeft: 15,
  },
  companyName: {
    fontSize: 15,
    fontWeight: 700,
    lineHeight: 1.2,
  },
  companyMeta: {
    marginTop: 3,
    fontSize: 9,
    lineHeight: 1.5,
  },
  doubleRule: {
    marginTop: 10.5,
  },
  ruleLine: {
    height: 1,
    backgroundColor: "#000000",
  },
  ruleGap: {
    height: 2,
  },

  docTitle: {
    marginTop: 16.5,
    marginBottom: 10.5,
    textAlign: "center",
    fontSize: 16.5,
    lineHeight: 1.27,
    fontWeight: 700,
    letterSpacing: 1.5,
  },

  table: {
    borderTopWidth: BORDER,
    borderLeftWidth: BORDER,
    borderColor: "#000000",
  },
  row: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  tableCell: {
    borderRightWidth: BORDER,
    borderBottomWidth: BORDER,
    borderColor: "#000000",
    paddingVertical: 6,
    paddingHorizontal: 6,
    justifyContent: "flex-start",
  },
  tableHeaderCell: {
    borderRightWidth: BORDER,
    borderBottomWidth: BORDER,
    borderColor: "#000000",
    paddingVertical: 5.25,
    paddingHorizontal: 6,
    justifyContent: "center",
  },
  text: {
    fontSize: 9.75,
    lineHeight: 1.38,
  },
  headerText: {
    fontSize: 9.75,
    lineHeight: 1.38,
    fontWeight: 700,
  },
  boldText: {
    fontWeight: 700,
  },
  center: {
    textAlign: "center",
  },
  right: {
    textAlign: "right",
  },

  sectionTitle: {
    marginTop: 16.5,
    marginBottom: 7.5,
    fontSize: 10.5,
    lineHeight: 1.2,
    fontWeight: 700,
    letterSpacing: 0.75,
  },

  notesTable: {
    marginTop: 16.5,
  },
  noteValueCell: {
    minHeight: 45,
  },

  signatureEmpty: {
    height: 57,
  },
  signatureName: {
    textAlign: "center",
  },

  tail: {
    flexGrow: 1,
    flexDirection: "column",
  },
  spacer: {
    flexGrow: 1,
    minHeight: 12,
  },

  continuationHeader: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    borderBottomWidth: 0.9,
    borderBottomColor: "#000000",
    paddingBottom: 5,
  },
  continuationCompany: {
    fontSize: 9,
    fontWeight: 700,
  },
  continuationTitle: {
    fontSize: 8,
  },

  footer: {
    position: "absolute",
    left: PAGE.margin,
    right: PAGE.margin,
    bottom: 18,
    fontSize: 8.25,
    textAlign: "center",
  },
});

/**
 * Perkiraan tinggi kop + tabel informasi pada halaman pertama. Nilainya
 * bergantung pada identitas perusahaan dan panjang nilai SPK, sehingga
 * halaman pertama tidak meluap saat nama customer/BOM panjang.
 */
function estimateFirstHeaderHeight(spk, identity) {
  const company = identity ?? {};
  const companyWidth = CONTENT_WIDTH - 54 - 15;

  const nameLines = estimateLines(company.name, companyWidth, 15, 0.55);
  const metaLines = estimateLines(
    companyMeta(company, " · "),
    companyWidth,
    9,
    0.5,
  );
  const letterhead = Math.max(
    54,
    nameLines * 15 * 1.2 + 3 + metaLines * 9 * 1.5,
  );

  const titleHeight = 16.5 + 16.5 * 1.27 + 10.5;
  const infoCellWidth = QUARTER - 12;
  const infoRows = [
    [spk.nomor, spk.tanggal],
    [jenisLabel(spk), spk.refNo],
    [spk.gudang, spk.cabang],
    [spk.customer, spk.pic],
  ];

  const infoHeight = infoRows.reduce((total, values) => {
    const lines = Math.max(
      ...values.map((value) =>
        estimateLines(displayValue(value), infoCellWidth, 9.75, 0.55),
      ),
      1,
    );
    return total + 12 + lines * 16.5 + BORDER;
  }, 0);

  const bomLines = estimateLines(
    displayValue(spk.bom),
    THREE_QUARTER - 12,
    9.75,
    0.55,
  );

  return letterhead + 14.5 + titleHeight + infoHeight + 12 + bomLines * 16.5 + BORDER;
}

function buildLayoutPages(spk, identity) {
  const notesHeight = estimateNotesHeight(spk, {
    textWidth: HALF - 12,
    fontSize: 9.75,
    lineHeight: 16.5,
    padding: 12,
    minHeight: 45,
  });

  // Tinggi minimum blok penutup: keterangan/catatan, tanda tangan, footer,
  // dan jarak fleksibel sebelum tanda tangan. Nilai tinggi baris memakai
  // metrik teks Inter yang sebenarnya agar halaman tidak meluap.
  const tailHeight = 16.5 + 27.6 + notesHeight + 118 + 22 + 12;

  return buildPages(spk, {
    contentHeight: CONTENT_HEIGHT,
    firstHeaderHeight: estimateFirstHeaderHeight(spk, identity) + 8,
    continuationHeaderHeight: 48,
    sectionGap: 0,
    sectionHeaderHeight: 66,
    rowBaseHeight: 13,
    rowLineHeight: 16.5,
    fontSize: 9.75,
    tailHeight,
    safety: 11,
    sections: buildSections(spk, {
      bahanColumns: BAHAN_COLUMNS,
      hasilColumns: HASIL_COLUMNS,
    }),
    emptyRow: EMPTY_ROW,
  });
}

function CompanyLogo({ logo }) {
  if (logo) return <Image src={logo} style={styles.logo} />;

  return (
    <View style={styles.logoBox}>
      <Text style={styles.logoPlaceholderText}>[LOGO]</Text>
    </View>
  );
}

function DoubleRule() {
  return (
    <View style={styles.doubleRule}>
      <View style={styles.ruleLine} />
      <View style={styles.ruleGap} />
      <View style={styles.ruleLine} />
    </View>
  );
}

function Cell({ width, children, bold = false, align, style }) {
  return (
    <View style={[styles.tableCell, { width }, style]}>
      <Text
        style={[
          styles.text,
          bold ? styles.boldText : null,
          align === "center" ? styles.center : null,
          align === "right" ? styles.right : null,
        ]}
      >
        {children}
      </Text>
    </View>
  );
}

function InfoTable({ spk }) {
  return (
    <View style={styles.table}>
      <View style={styles.row}>
        <Cell width={QUARTER} bold>
          Nomor SPK
        </Cell>
        <Cell width={QUARTER}>{displayValue(spk.nomor)}</Cell>
        <Cell width={QUARTER} bold>
          Tanggal
        </Cell>
        <Cell width={QUARTER}>{displayValue(spk.tanggal)}</Cell>
      </View>

      <View style={styles.row}>
        <Cell width={QUARTER} bold>
          Jenis Produksi
        </Cell>
        <Cell width={QUARTER}>{jenisLabel(spk)}</Cell>
        <Cell width={QUARTER} bold>
          No. Referensi
        </Cell>
        <Cell width={QUARTER}>{displayValue(spk.refNo)}</Cell>
      </View>

      <View style={styles.row}>
        <Cell width={QUARTER} bold>
          Gudang
        </Cell>
        <Cell width={QUARTER}>{displayValue(spk.gudang)}</Cell>
        <Cell width={QUARTER} bold>
          Cabang
        </Cell>
        <Cell width={QUARTER}>{displayValue(spk.cabang)}</Cell>
      </View>

      <View style={styles.row}>
        <Cell width={QUARTER} bold>
          Customer
        </Cell>
        <Cell width={QUARTER}>{displayValue(spk.customer)}</Cell>
        <Cell width={QUARTER} bold>
          PIC
        </Cell>
        <Cell width={QUARTER}>{displayValue(spk.pic)}</Cell>
      </View>

      <View style={styles.row}>
        <Cell width={QUARTER} bold>
          BOM
        </Cell>
        <Cell width={THREE_QUARTER}>{displayValue(spk.bom)}</Cell>
      </View>
    </View>
  );
}

function FirstPageHeader({ spk, identity }) {
  const meta = companyMeta(identity, " · ");

  return (
    <View>
      <View style={styles.letterhead}>
        <CompanyLogo logo={identity.logo} />
        <View style={styles.companyBlock}>
          <Text style={styles.companyName}>{identity.name}</Text>
          {meta ? <Text style={styles.companyMeta}>{meta}</Text> : null}
        </View>
      </View>

      <DoubleRule />

      <Text style={styles.docTitle}>SURAT PERINTAH KERJA</Text>

      <InfoTable spk={spk} />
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
    <View style={{ marginTop: gap }} wrap={false}>
      <Text style={styles.sectionTitle}>{section.title}</Text>

      <View style={styles.table}>
        <View style={styles.row}>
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
                  styles.headerText,
                  column.align === "center" ? styles.center : null,
                  column.align === "right" ? styles.right : null,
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
            style={styles.row}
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
                    styles.text,
                    column.align === "center" ? styles.center : null,
                    column.align === "right" ? styles.right : null,
                  ]}
                >
                  {cellValue(row, column.key)}
                </Text>
              </View>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

function Notes({ spk }) {
  return (
    <View style={styles.notesTable}>
      <View style={styles.table}>
        <View style={styles.row}>
          <View style={[styles.tableHeaderCell, { width: HALF }]}>
            <Text style={styles.headerText}>Keterangan</Text>
          </View>
          <View style={[styles.tableHeaderCell, { width: HALF }]}>
            <Text style={styles.headerText}>Catatan</Text>
          </View>
        </View>

        <View style={styles.row}>
          <View style={[styles.tableCell, styles.noteValueCell, { width: HALF }]}>
            <Text style={styles.text}>{displayValue(spk.keterangan)}</Text>
          </View>
          <View style={[styles.tableCell, styles.noteValueCell, { width: HALF }]}>
            <Text style={styles.text}>{displayValue(spk.catatan)}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

function SignatureHeader({ children }) {
  return (
    <View style={[styles.tableHeaderCell, { width: THIRD }]}>
      <Text style={[styles.headerText, styles.center]}>{children}</Text>
    </View>
  );
}

function Signatures({ spk, details }) {
  const checked = textOf(details?.checkedBy);
  const approved = textOf(details?.approvedBy);

  return (
    <View style={styles.table}>
      <View style={styles.row}>
        <SignatureHeader>Dibuat oleh</SignatureHeader>
        <SignatureHeader>Diperiksa oleh</SignatureHeader>
        <SignatureHeader>Disetujui oleh</SignatureHeader>
      </View>

      <View style={styles.row}>
        <View
          style={[styles.tableCell, styles.signatureEmpty, { width: THIRD }]}
        />
        <View
          style={[styles.tableCell, styles.signatureEmpty, { width: THIRD }]}
        />
        <View
          style={[styles.tableCell, styles.signatureEmpty, { width: THIRD }]}
        />
      </View>

      <View style={styles.row}>
        <View style={[styles.tableCell, { width: THIRD }]}>
          <Text style={[styles.text, styles.signatureName]}>
            {displayValue(spk.dibuatOleh)}
          </Text>
        </View>
        <View style={[styles.tableCell, { width: THIRD }]}>
          <Text style={[styles.text, styles.signatureName]}>
            {checked || "Nama & tanggal"}
          </Text>
        </View>
        <View style={[styles.tableCell, { width: THIRD }]}>
          <Text style={[styles.text, styles.signatureName]}>
            {approved || "Nama & tanggal"}
          </Text>
        </View>
      </View>
    </View>
  );
}

function PageFooter({ pageNumber, totalPages }) {
  const pageText =
    totalPages > 1 ? ` · Halaman ${pageNumber} dari ${totalPages}` : "";

  return (
    <Text style={styles.footer} fixed>
      Dokumen ini dibuat otomatis dari data Beecloud.{pageText}
    </Text>
  );
}

const layoutGrafikReport = {
  pageSize: { width: PAGE.width, height: PAGE.height },
  getPageCount(spk, identity) {
    return buildLayoutPages(spk, identity).length;
  },
  Pages({ spk, details, identity }) {
    const pages = buildLayoutPages(spk, identity);

    return pages.map((page, index) => (
      <Page
        key={`spk-grafik-page-${index + 1}`}
        size={{ width: PAGE.width, height: PAGE.height }}
        style={styles.page}
      >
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
              <View style={styles.spacer} />
              <Signatures spk={spk} details={details} />
            </View>
          ) : null}
        </View>

        <PageFooter pageNumber={index + 1} totalPages={pages.length} />
      </Page>
    ));
  },
};

export { BAHAN_COLUMNS, HASIL_COLUMNS };
export default layoutGrafikReport;
