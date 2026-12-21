import { useEffect, useState } from "react";
import axios from "axios";

export default function useMarketplaceData(url, validate = Array.isArray) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    const { signal } = controller;

    async function load() {
      try {
        const { data } = await axios.get(url, { signal, timeout: 15000 });
        if (signal.aborted) return;
        if (!validate(data)) throw new Error("Invalid marketplace response");
        setResult({ url, data });
      } catch {
        if (!signal.aborted) setResult({ url, failed: true });
      }
    }

    load();
    return () => controller.abort();
  }, [url, validate, attempt]);

  function retry() {
    setResult(null);
    setAttempt((count) => count + 1);
  }

  // A changed route must never display the previous request's data.
  const current = result?.url === url ? result : null;
  return { data: current?.data, failed: current?.failed, retry };
}
