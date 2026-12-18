import { Check, Eye, EyeOff, Lock, LogIn, Mail } from "lucide-react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useId, useState } from "react";
import SEOMeta from "../../components/shared/SEOMeta";
import AuthShell from "../../public/auth/AuthShell";
import GoogleButton from "../../public/auth/GoogleButton";
import Field from "../../public/ui/Field";
import { usePrefersReducedMotion } from "../../public/motion/presets";
import { roleDashboardPath, useAuth } from "../../context/AuthContext";
import { getSafeRedirectTarget, isBookingIntent } from "../../utils/bookingIntent";
import { getAuthErrorMessage } from "../../utils/authErrors";
import { useI18n } from "../../i18n/I18nContext";
import { useToast } from "../../context/ToastContext";

const initialForm = { email: "", password: "" };

function validateForm(form, t) {
  const errors = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = t("p14.login.invalidEmail");
  if (!form.password) errors.password = t("p14.login.passwordRequired");
  return errors;
}

function Login() {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);
  const [shakeCount, setShakeCount] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [isClearingNonPatientSession, setIsClearingNonPatientSession] = useState(false);
  const { login, logout, isAuthenticated, role } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const passwordId = useId();
  const { t } = useI18n();
  const reducedMotion = usePrefersReducedMotion();

  const [sessionExpired] = useState(() => {
    const expired = sessionStorage.getItem("hms_session_expired") === "1";
    if (expired) sessionStorage.removeItem("hms_session_expired");
    return expired;
  });

  const redirectTo = (() => {
    const params = new URLSearchParams(location.search);
    const qRedirect = params.get("redirect");
    const stateFrom = location.state?.from;
    const stateRedirect = stateFrom?.pathname
      ? `${stateFrom.pathname}${stateFrom.search || ""}${stateFrom.hash || ""}`
      : null;
    return getSafeRedirectTarget(qRedirect || stateRedirect);
  })();
  const bookingIntent = isBookingIntent(redirectTo);

  useEffect(() => {
    if (!isAuthenticated || !bookingIntent || role === "patient") return;
    setIsClearingNonPatientSession(true);
    logout();
  }, [bookingIntent, isAuthenticated, logout, role]);

  if (isClearingNonPatientSession && isAuthenticated) return null;
  if (isAuthenticated && !loginSuccess) return <Navigate to={redirectTo || roleDashboardPath(role)} replace />;

  const triggerShake = () => {
    if (!reducedMotion) setShakeCount((c) => c + 1);
  };

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setServerError("");
  };

  const handleAuthComplete = (user) => {
    if (bookingIntent && user.role !== "patient") {
      logout();
      const message = t("p14.login.roleBookingError");
      setServerError(message);
      toast.error(message);
      triggerShake();
      return;
    }
    setLoginSuccess(true);
    const target = redirectTo || roleDashboardPath(user.role);
    if (reducedMotion) {
      navigate(target, { replace: true });
    } else {
      window.setTimeout(() => navigate(target, { replace: true }), 260);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    const validationErrors = validateForm(form, t);
    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      triggerShake();
      return;
    }
    setIsSubmitting(true);
    setServerError("");
    try {
      const user = await login({ email: form.email.trim(), password: form.password });
      toast.success(t("auth.login.success"));
      handleAuthComplete(user);
    } catch (error) {
      const message = getAuthErrorMessage(error, t, "login");
      setServerError(message);
      toast.error(message);
      triggerShake();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <SEOMeta title={t("p14.seo.loginTitle")} description={t("p14.seo.loginDescription")} canonical="/login" noIndex />
      <AuthShell mode="login" bookingIntent={bookingIntent}>
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[color:var(--mc-pulse-deep)]">
            {t("p14.login.eyebrow")}
          </p>
          <h2 className="mt-1.5 text-2xl font-black tracking-tight text-[#0a1220] sm:text-3xl">
            {t("p14.login.title")}
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">{t("p14.login.subtitle")}</p>
        </div>

        {sessionExpired && (
          <div className="mt-4 rounded-xl border border-[#cba135]/40 bg-[#cba135]/10 px-4 py-3 text-xs font-semibold leading-5 text-[#0a1220]" role="status">
            {t("pub.auth.sessionExpired")}
          </div>
        )}

        {bookingIntent && (
          <div className="mt-4 rounded-xl border border-[#3a5ba0]/25 bg-[#e8f0fb] px-4 py-3 text-xs font-semibold leading-5 text-[#0a1220]" role="status">
            {t("p14.login.bookingNote")}
          </div>
        )}

        <form
          key={`login-form-${shakeCount}`}
          className={`mt-5 grid gap-4 ${shakeCount > 0 ? "mc-auth-shake" : ""}`}
          onSubmit={handleSubmit}
          noValidate
          aria-busy={isSubmitting}
          aria-describedby={serverError ? "auth-error" : undefined}
        >
          <Field
            icon={Mail}
            label={t("p14.login.emailLabel")}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder={t("p14.login.emailPlaceholder")}
            value={form.email}
            onChange={updateField}
            error={errors.email}
            required
          />

          <Field
            id={passwordId}
            icon={Lock}
            label={t("p14.login.passwordLabel")}
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder={t("p14.login.passwordPlaceholder")}
            value={form.password}
            onChange={updateField}
            error={errors.password}
            required
            trailing={
              <button
                type="button"
                aria-label={showPassword ? t("p14.login.hidePassword") : t("p14.login.showPassword")}
                aria-controls={passwordId}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((value) => !value)}
                className="rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-[#0a1220] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3a5ba0]"
              >
                {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
              </button>
            }
          />

          <div className="-mt-1 flex items-center justify-end">
            <Link
              className="text-xs font-extrabold text-[color:var(--mc-royal)] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3a5ba0]"
              to={`/forgot-password${location.search}`}
            >
              {t("p15.login.forgotPassword")}
            </Link>
          </div>

          {serverError && (
            <div
              id="auth-error"
              className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-bold leading-5 text-rose-800"
              role="alert"
              aria-live="assertive"
            >
              {serverError}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || loginSuccess}
            className="mc-btn-pulse inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-extrabold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#35c4c0]/40"
            aria-describedby={serverError ? "auth-error" : undefined}
          >
            {loginSuccess ? (
              <>
                <Check size={18} aria-hidden="true" />
                {t("auth.login.success")}
              </>
            ) : (
              <>
                <LogIn size={18} aria-hidden="true" />
                {isSubmitting ? t("p14.login.submitting") : t("p14.login.submit")}
              </>
            )}
          </button>
        </form>

        <div className="mt-4">
          <GoogleButton
            mode="login"
            disabled={isSubmitting || loginSuccess}
            onError={(msg) => {
              setServerError(msg);
              if (msg) triggerShake();
            }}
            onSuccess={({ user }) => handleAuthComplete(user)}
          />
        </div>

        <div className="mt-5 border-t border-slate-200 pt-4 text-xs leading-5">
          <p className="font-medium text-slate-700">
            {t("p14.login.noAccount")}{" "}
            <Link
              className="font-extrabold text-[color:var(--mc-royal)] underline-offset-4 hover:underline"
              to={`/register${location.search}`}
            >
              {t("p14.login.createAccount")}
            </Link>
          </p>
          <p className="mt-2 text-slate-600">{t("p14.login.secureNote")}</p>
        </div>
      </AuthShell>
    </>
  );
}

export default Login;
