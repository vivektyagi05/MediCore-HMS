import { useCallback, useEffect, useRef, useState } from "react";

export function usePublicResource(loaderFn, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const abortRef = useRef(null);
  const seqRef = useRef(0);
  const loaderRef = useRef(loaderFn);
  const depsKey = JSON.stringify(deps);

  useEffect(() => {
    loaderRef.current = loaderFn;
  }, [loaderFn]);

  const run = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const seq = ++seqRef.current;

    setLoading(true);
    setError("");
    try {
      const result = await loaderRef.current(controller.signal);
      if (seq !== seqRef.current) return;
      setData(result);
    } catch (err) {
      if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") return;
      if (seq === seqRef.current) {
        setData(null);
        setError(err?.response?.data?.message || err?.message || "Unable to load data.");
      }
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, [depsKey]);

  useEffect(() => {
    run();
    return () => abortRef.current?.abort();
  }, [run]);

  return { data, loading, error, retry: run };
}
