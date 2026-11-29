import { useEffect, useState } from "react";
import { useAuthenticatedContext } from "../ContextProvider/useAuthenticatedContext"

const REFRESH_BEFORE_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes

export function TokenRefreshComponent() {
  const authContext = useAuthenticatedContext();
  const [exp, setExp] = useState<number | null>(null);

  useEffect(() => {
    if (authContext === null || !authContext.exp) {
      console.warn("Exp is not setup yet");
      return;
    }
    if (exp !== null && (authContext.exp < Date.now() || authContext.exp < exp)) {
      console.warn("Somehow the auth context got reset and going to provide bad data.");
      return;
    }
    setExp(authContext.exp);

  }, [authContext]);

  useEffect(() => {

    if (exp === null) {
      console.warn("Expiration is null");
      return;
    }

    const refreshAtMs = exp * 1000 - REFRESH_BEFORE_EXPIRY_MS;
    const delayMs = Math.max(refreshAtMs - Date.now(), 0);
    console.log("Refreshing in (ms): ", delayMs, exp);

    const timer = setTimeout(async () => {
      if (authContext === null || authContext.client === null) {
        console.warn("Auth context is not initialized");
        return;
      }
      console.info("Refreshing token");
      authContext.client.http.post("/token/refresh")
        .then((res) => res.data.exp)
        .then((exp: number): void => setExp(exp))
        .catch((ex) => {
          console.error("ERROR during refresh", ex);
          throw new Error(ex);
        })
    }, delayMs);

    return () => {
      clearTimeout(timer);
    }
  }, [exp]);

  return <></>
}
