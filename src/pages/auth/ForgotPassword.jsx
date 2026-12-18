import { Mail, SendHorizonal } from "lucide-react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import SEOMeta from "../../components/shared/SEOMeta";
import AuthShell from "../../public/auth/AuthShell";
import Field from "../../public/ui/Field";
import { useAuth } from "../../context/AuthContext";
import { authApi } from "../../api/authApi";
import { useI18n } from "../../i18n/I18nContext";
import { useToast } from "../../context/ToastContext";
import { getSafeRedirectTarget, isBookingIntent } from "../../utils/bookingIntent";

function validateEmail(email, t) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return t("p15.forgotPassword.invalidEmail");
  return undefined;
}

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useI18n();

  const redirectTo = getSafeRedirectTarget(new URLSearchParams(location.search).get("redirect"));
  const bookingIntent = isBookingIntent(redirectTo);
  const safeReturnSearch = bookingIntent ? `?redirect=${encodeURIComponent(redirectTo)}` : "";

  if (isAuthenticated) return <Navigate to="/" replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    const validationError = validateEmail(email, t);
    if (validationError) {
      setError(validationError);
      return;
    }
    setIsSubmitting(true);
    setServerError("");
    try {
      const response = await authApi.forgotPassword({ email: email.trim() });
      const recovery = response.data;
      if (!response.success || !recovery?.recoveryId) {
        setServerError(t("p15.forgotPassword.codeSent"));
        toast.success(t("p15.forgotPassword.codeSent"));
        return;
      }
      toast.success(t("p15.forgotPassword.codeSent"));
      navigate("/verify-otp", {
        replace: true,
        state: {
          recoveryId: recovery.recoveryId,
          email: email.trim(),
          expiresInSeconds: recovery.expiresInSeconds,
          returnSearch: safeReturnSearch,
        },
      });
    } catch (submitError) {
      const code = submitError.response?.data?.code;
      const status = submitError.response?.status;
      let messageKey = "p15.forgotPassword.networkError";

      if (code === "EMAIL_PROVIDER_CREDENTIAL_ERROR") {
        messageKey = "p15.forgotPassword.emailProviderCredentialError";
      } else if (code === "EMAIL_PROVIDER_RATE_LIMITED") {
        messageKey = "p15.forgotPassword.emailProviderRateLimited";
      } else if (code === "EMAIL_PROVIDER_UNREACHABLE") {
        messageKey = "p15.forgotPassword.emailProviderUnreachable";
      } else if (code === "EMAIL_PROVIDER_UNAVAILABLE" || code === "PASSWORD_RECOVERY_UNAVAILABLE") {
        messageKey = "p15.forgotPassword.recoveryUnavailable";
      } else if (status === 429) {
        messageKey = "p15.forgotPassword.tooManyRequests";
      } else if (status === 400) {
        messageKey = "p15.forgotPassword.invalidRequest";
      }

      setServerError(t(messageKey));
      toast.error(t(messageKey));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <SEOMeta title={t("p15.seo.forgotPasswordTitle")} description={t("p15.seo.forgotPasswordDescription")} canonical="/forgot-password" noIndex />
      <AuthShell mode="recovery" bookingIntent={bookingIntent}>
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[color:var(--mc-pulse-deep)]">
            {t("p15.forgotPassword.eyebrow")}
          </p>
          <h2 className="mt-1.5 text-2xl font-black tracking-tight text-[#0a1220] sm:text-3xl">
            {t("p15.forgotPassword.title")}
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">{t("p15.forgotPassword.subtitle")}</p>
        </div>

        <form
          className="mt-5 grid gap-4"
          onSubmit={handleSubmit}
          noValidate
          aria-busy={isSubmitting}
          aria-describedby={serverError ? "recovery-error" : undefined}
        >
          <Field
            icon={Mail}
            label={t("p15.forgotPassword.emailLabel")}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder={t("p15.forgotPassword.emailPlaceholder")}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError("");
              setServerError("");
            }}
            error={error}
            hint={t("pub.auth.googleResetHint")}
            required
          />

          {serverError && (
            <div
              id="recovery-error"
              className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-bold leading-5 text-rose-800"
              role="alert"
              aria-live="assertive"
            >
              {serverError}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="mc-btn-pulse inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-extrabold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#35c4c0]/40"
          >
            {isSubmitting ? <Mail size={18} aria-hidden="true" /> : <SendHorizonal size={18} aria-hidden="true" />}
            {isSubmitting ? t("p15.forgotPassword.submitting") : t("p15.forgotPassword.submit")}
          </button>
        </form>

        <div className="mt-5 border-t border-slate-200 pt-4 text-xs">
          <Link
            className="font-extrabold text-[color:var(--mc-royal)] underline-offset-4 hover:underline"
            to={`/login${safeReturnSearch}`}
          >
            {t("p15.forgotPassword.backToLogin")}
          </Link>
        </div>
      </AuthShell>
    </>
  );
}

export default ForgotPassword;
