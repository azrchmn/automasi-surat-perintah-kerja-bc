/**
 * Aksi dokumen dari tabel daftar produksi: unduh PDF dan buka tab cetak.
 * Modul ini hanya dipakai di browser.
 */

import { createElement } from "react";
import { pdf } from "@react-pdf/renderer";
import SpkDocument from "../components/SpkDocument.jsx";

export function safeFileName(spk) {
  const number =
    String(spk?.nomor || "DOKUMEN").replace(/[^A-Za-z0-9._-]/g, "") ||
    "DOKUMEN";
  return `SPK-${number}.pdf`;
}

export async function buildPdfBlob(spk, details) {
  const document = createElement(SpkDocument, { spk, details });
  return pdf(document).toBlob();
}

export async function downloadSpkPdf(spk, details) {
  const blob = await buildPdfBlob(spk, details);
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = safeFileName(spk);
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

/**
 * Membuka tab kosong secara sinkron saat tombol diklik agar tidak diblokir
 * popup blocker. Tab diisi PDF setelah proses selesai.
 */
export function reservePrintTab() {
  const tab = window.open("", "_blank");

  if (!tab) {
    throw new Error(
      "Tab cetak diblokir browser. Izinkan pop-up untuk situs ini, lalu coba lagi.",
    );
  }

  try {
    tab.document.write(
      '<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Menyiapkan SPK…</title></head><body style="margin:0;padding:32px;font-family:Arial,sans-serif;color:#334155">Menyiapkan dokumen untuk dicetak…</body></html>',
    );
    tab.document.close();
  } catch {
    // about:blank tanpa akses dokumen tetap dapat diarahkan ke PDF nanti.
  }

  return tab;
}

export async function printSpkPdf(tab, spk, details) {
  const blob = await buildPdfBlob(spk, details);
  const url = URL.createObjectURL(blob);

  try {
    tab.location.replace(url);
  } catch {
    tab.location.href = url;
  }

  // Sebagian browser mengizinkan dialog cetak dipicu otomatis; bila tidak,
  // pengguna tetap dapat menekan tombol cetak pada penampil PDF.
  window.setTimeout(() => {
    try {
      tab.focus();
      tab.print();
    } catch {
      // Diabaikan: penampil PDF browser menyediakan tombol cetak manual.
    }
  }, 800);

  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
