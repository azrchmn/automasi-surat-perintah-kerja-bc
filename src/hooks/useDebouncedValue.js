import { useEffect, useState } from 'react';

/**
 * Menunda pembaruan nilai. Dipakai agar preview PDF tidak dibuat ulang pada
 * setiap ketikan saat pengguna mengisi identitas dokumen.
 */
export function useDebouncedValue(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
