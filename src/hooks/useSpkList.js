import { useCallback, useEffect, useRef, useState } from 'react';

const INITIAL_STATE = {
  items: [],
  total: 0,
  page: 1,
  limit: 10,
  filter: null,
  loading: false,
  error: null,
  errorCode: null,
  hasSearched: false,
};

const NETWORK_ERROR =
  'Tidak dapat terhubung ke server. Periksa koneksi internet lalu coba lagi.';

/**
 * State daftar produksi: filter efektif, loading, error, dan paginasi.
 * Setiap pemanggilan baru membatalkan request sebelumnya.
 */
export function useSpkList() {
  const [state, setState] = useState(INITIAL_STATE);
  const abortRef = useRef(null);
  const requestRef = useRef(0);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const load = useCallback(
    async ({ type, startdate, enddate, trxno, page = 1, limit = 10 }) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const requestId = requestRef.current + 1;
      requestRef.current = requestId;

      setState((current) => ({
        ...current,
        loading: true,
        error: null,
        errorCode: null,
        hasSearched: true,
        page,
        limit,
      }));

      const params = new URLSearchParams({
        type,
        page: String(page),
        limit: String(limit),
      });
      if (startdate) params.set('startdate', startdate);
      if (enddate) params.set('enddate', enddate);
      if (trxno) params.set('trxno', trxno);

      try {
        const response = await fetch(`/api/spk-list?${params.toString()}`, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });

        let payload = null;
        try {
          payload = await response.json();
        } catch {
          payload = null;
        }

        if (requestRef.current !== requestId) return;

        if (!response.ok) {
          setState((current) => ({
            ...current,
            loading: false,
            items: [],
            total: 0,
            error:
              payload?.error ||
              'Gagal mengambil daftar produksi. Coba lagi beberapa saat lagi.',
            errorCode: payload?.code || null,
          }));
          return;
        }

        setState({
          items: Array.isArray(payload?.items) ? payload.items : [],
          total: Number(payload?.total) || 0,
          page: Number(payload?.page) || page,
          limit: Number(payload?.limit) || limit,
          filter: payload?.filter ?? null,
          loading: false,
          error: null,
          errorCode: null,
          hasSearched: true,
        });
      } catch (error) {
        if (error?.name === 'AbortError') return;
        if (requestRef.current !== requestId) return;

        setState((current) => ({
          ...current,
          loading: false,
          items: [],
          total: 0,
          error: NETWORK_ERROR,
          errorCode: 'NETWORK',
        }));
      }
    },
    [],
  );

  const reset = useCallback(() => {
    abortRef.current?.abort();
    requestRef.current += 1;
    setState({ ...INITIAL_STATE });
  }, []);

  return { ...state, load, reset };
}
