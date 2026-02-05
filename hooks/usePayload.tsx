import { useEffect, useState } from "react";
import { sendToContentScript } from "@/lib/messaging";
import type { PayloadData } from "@/entrypoints/content";

export const usePayload = () => {
  const [payload, setPayload] = useState<PayloadData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResponse = async () => {
      try {
        const payloadData = await sendToContentScript({ name: "query-payload-data" });

        if (chrome.runtime.lastError) {
          console.error("Error communicating with the content script:", chrome.runtime.lastError.message);
          setLoading(false);
          return;
        }

        setPayload(payloadData);
        setLoading(false);

        console.log(payloadData);

      } catch (error) {
        console.error("Error fetching payload:", error);
        setLoading(false);
      }
    };

    fetchResponse();
    return undefined;
  }, []);

  return { payload, loading };
};
