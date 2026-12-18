import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n/I18nContext";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";

const GIS_SCRIPT_URL = "https://accounts.google.com/gsi/client";
let gisLoadPromise = null;

export function loadGoogleIdentityScript() {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Browser environment required"));
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google.accounts.id);
  }
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GIS_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(window.google?.accounts?.id), { once: true });
      existing.addEventListener("error", () => {
        gisLoadPromise = null;
        reject(new Error("GIS_SCRIPT_FAILED"));
      }, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = GIS_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.accounts?.id) {
        resolve(window.google.accounts.id);
      } else {
        gisLoadPromise = null;
        reject(new Error("GIS_UNAVAILABLE"));
      }
    };
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error("GIS_SCRIPT_FAILED"));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

export function GoogleButton({
  mode = "login",
  clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || "",
  onSuccess,
  onError,
  disabled = false,
}) {
  const { t, locale } = useI18n();
  const { googleLogin } = useAuth();
  const toast = useToast();
  const buttonHostRef = useRef(null);
  const inFlightRef = useRef(false);
  const [scriptState, setScriptState] = useState(clientId ? "loading" : "unconfigured");
  const [isVerifying, setIsVerifying] = useState(false);

  const handleCredential = useCallback(
    async (response) => {
      if (disabled || inFlightRef.current) return;
      const credential = response?.credential;
      if (!credential) {
        const msg = t("pub.auth.googleFailed");
        onError?.(msg);
        return;
      }

      inFlightRef.current = true;
      setIsVerifying(true);
      onError?.("");
      try {
        const result = await googleLogin({ credential });
        toast.success(
          result.isNewUser
            ? t("pub.auth.googleWelcomeNew")
            : t("pub.auth.googleWelcomeBack"),
        );
        onSuccess?.(result);
      } catch (err) {
        const status = err.response?.status;
        let msg = err.response?.data?.message || t("pub.auth.googleFailed");
        if (status === 429) {
          msg = t("pub.auth.googleRateLimited");
        } else if (status === 503) {
          msg = t("pub.auth.googleUnavailable");
        } else if (!err.response) {
          msg = t("pub.auth.googleNetworkError");
        }
        onError?.(msg);
        toast.error(msg);
      } finally {
        inFlightRef.current = false;
        setIsVerifying(false);
      }
    },
    [disabled, googleLogin, onError, onSuccess, t],
  );

  useEffect(() => {
    const trimmedId = String(clientId || "").trim();
    if (!trimmedId) {
      setScriptState("unconfigured");
      return;
    }

    let cancelled = false;
    setScriptState("loading");

    loadGoogleIdentityScript()
      .then((gisId) => {
        if (cancelled || !gisId || !buttonHostRef.current) return;

        gisId.initialize({
          client_id: trimmedId,
          callback: handleCredential,
          ux_mode: "popup",
          auto_select: false,
        });

        buttonHostRef.current.innerHTML = "";
        const width = Math.max(240, Math.min(380, buttonHostRef.current.offsetWidth || 320));
        const gisLocale = locale === "hi" ? "hi" : "en";

        gisId.renderButton(buttonHostRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: mode === "register" ? "signup_with" : "signin_with",
          shape: "pill",
          logo_alignment: "left",
          width,
          locale: gisLocale,
        });
        setScriptState("ready");
      })
      .catch(() => {
        if (!cancelled) setScriptState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [clientId, handleCredential, locale, mode]);

  if (!String(clientId || "").trim()) {
    return null;
  }

  return (
    <div className="space-y-2.5" data-testid="google-auth-block">
      <div className="relative flex items-center py-1">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="px-3 text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">
          {t("pub.auth.orContinueWith")}
        </span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      {scriptState === "error" ? (
        <div
          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-700"
          role="status"
        >
          <span>{t("pub.auth.googleScriptFailed")}</span>
        </div>
      ) : (
        <div className="relative min-h-[44px]">
          <div
            ref={buttonHostRef}
            className={`flex w-full justify-center transition-opacity ${
              isVerifying || disabled ? "pointer-events-none opacity-60" : "opacity-100"
            }`}
          />
          {(scriptState === "loading" || isVerifying) && (
            <div
              className="mt-1.5 flex items-center justify-center gap-2 text-xs font-semibold text-slate-700"
              aria-live="polite"
            >
              <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-[color:var(--mc-royal)] border-t-transparent" />
              <span>{isVerifying ? t("pub.auth.googleVerifying") : t("pub.auth.googleLoadingButton")}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default GoogleButton;
