import { Document, Font } from "@react-pdf/renderer";
import { company } from "../config/company.js";
import layoutGrafikReport from "./spk/layoutGrafikReport.jsx";
import { displayValue, resolveIdentity } from "./spk/pdfUtils.js";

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

export function getSpkPageCount(spk, details = {}) {
  return layoutGrafikReport.getPageCount(
    spk,
    resolveIdentity(details, company),
  );
}

export default function SpkDocument({ spk, details = {} }) {
  const identity = resolveIdentity(details, company);
  const Pages = layoutGrafikReport.Pages;

  return (
    <Document
      title={`SPK ${displayValue(spk.nomor)}`}
      author={identity.name}
      subject="Surat Perintah Kerja"
      creator="SPK Generator"
      producer="SPK Generator"
      language="id-ID"
    >
      <Pages spk={spk} details={details} identity={identity} />
    </Document>
  );
}
