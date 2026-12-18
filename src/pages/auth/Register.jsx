import { Check, Eye, EyeOff, Lock, Mail, ShieldCheck, User, UserPlus } from "lucide-react";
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

const initialForm = {
  name: "",
  role: "patient",
  email: "",
  password: "",
  confirmPassword: "",
  termsAccepted: false,
};

function validateForm(form, t) {
  const errors = {};
  if (form.name.trim().length < 2) errors.name = t("p14.register.nameShort");
  else if (form.name.trim().length > 100) errors.name = t("p14.register.nameShort");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) || form.email.trim().length > 120) {
    errors.email = t("p14.register.invalidEmail");
  }
  if (form.password.length < 8) errors.password = t("p14.register.passwordShort");
  else if (form.password.length > 128) errors.password = t("p14.register.passwordShort");
  else if (!/\S/.test(form.password)) errors.password = t("p14.register.passwordShort");
  if (form.confirmPassword !== form.password) errors.confirmPassword = t("p14.register.passwordMismatch");
  if (!form.termsAccepted) errors.termsAccepted = t("p16.common.termsRequired");
  return errors;
}

function Register() {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registerSuccess, setRegisterSuccess] = useState(false);
  const [shakeCount, setShakeCount] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isClearingNonPatientSession, setIsClearingNonPatientSession] = useState(false);
  const { register, logout, isAuthenticated, role } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const passwordId = useId();
  const confirmPasswordId = useId();
  const { t } = useI18n();
  const reducedMotion = usePrefersReducedMotion();

  const redirectTo = (() => {
    const params = new URLSearchParams(location.search);
    return getSafeRedirectTarget(params.get("redirect"));
  })();
  const bookingIntent = isBookingIntent(redirectTo);

  useEffect(() => {
    if (!isAuthenticated || !bookingIntent || role === "patient") return;
    setIsClearingNonPatientSession(true);
    logout();
  }, [bookingIntent, isAuthenticated, logout, role]);

  if (isClearingNonPatientSession && isAuthenticated) return null;
  if (isAuthenticated && !registerSuccess) return <Navigate to={redirectTo || roleDashboardPath(role)} replace />;

  const triggerShake = () => {
    if (!reducedMotion) setShakeCount((c) => c + 1);
  };

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setServerError("");
  };

  const handleGoogleSuccess = ({ user }) => {
    if (bookingIntent && user.role !== "patient") {
      logout();
      const message = t("p12.bookingGate.patientOnlyRegister");
      setServerError(message);
      toast.error(message);
      triggerShake();
      return;
    }
    setRegisterSuccess(true);
    navigate(redirectTo || roleDashboardPath(user.role), { replace: true });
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
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        termsAccepted: form.termsAccepted,
        role: bookingIntent ? "patient" : form.role,
      });
      if (bookingIntent && user.role !== "patient") {
        logout();
        const message = t("p12.bookingGate.patientOnlyRegister");
        setServerError(message);
        toast.error(message);
        triggerShake();
        return;
      }
      setRegisterSuccess(true);
      toast.success(t("auth.register.success"));
      navigate(`/verify-email?email=${encodeURIComponent(user.email)}`, { replace: true });
    } catch (error) {
      const message = getAuthErrorMessage(error, t, "register");
      setServerError(message);
      toast.error(message);
      triggerShake();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <SEOMeta title={t("p14.seo.registerTitle")} description={t("p14.seo.registerDescription")} canonical="/register" noIndex />
      <AuthShell mode="register" bookingIntent={bookingIntent}>
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[color:var(--mc-pulse-deep)]">
            {t("p14.register.eyebrow")}
          </p>
          <h2 className="mt-1.5 text-2xl font-black tracking-tight text-[#0a1220] sm:text-3xl">
            {t("p14.register.title")}
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">{t("p14.register.subtitle")}</p>
        </div>

        {bookingIntent && (
          <div className="mt-4 rounded-xl border border-[#3a5ba0]/25 bg-[#e8f0fb] px-4 py-3 text-xs font-semibold leading-5 text-[#0a1220]" role="status">
            {t("p14.register.patientBooking")}
          </div>
        )}

        <form
          key={`register-form-${shakeCount}`}
          className={`mt-5 grid gap-4 sm:grid-cols-2 ${shakeCount > 0 ? "mc-auth-shake" : ""}`}
          onSubmit={handleSubmit}
          noValidate
          aria-busy={isSubmitting}
          aria-describedby={serverError ? "auth-error" : undefined}
        >
          <Field
            icon={User}
            label={t("p14.register.nameLabel")}
            name="name"
            maxLength={100}
            autoComplete="name"
            placeholder={t("p14.register.namePlaceholder")}
            value={form.name}
            onChange={updateField}
            error={errors.name}
            required
          />

          <div className="space-y-1.5">
            <label htmlFor={bookingIntent ? undefined : "account-role"} className="block text-sm font-bold text-[#0a1220]">
              {t("p14.register.roleLabel")}
              <span className="ml-1 text-[#0c7875]" aria-hidden="true">*</span>
            </label>
            {bookingIntent ? (
              <div className="flex h-[54px] items-center gap-2 rounded-2xl border border-[#3a5ba0]/25 bg-[#e8f0fb] px-3 text-sm font-bold text-[#0a1220]">
                <ShieldCheck size={16} className="text-[#0c7875]" aria-hidden="true" />
                {t("p14.register.rolePatient")}
              </div>
            ) : (
              <div className="flex h-[54px] items-center rounded-2xl border border-[rgba(58,91,160,0.22)] bg-white/95 px-3 shadow-[0_2px_0_rgba(10,18,32,0.06)] focus-within:border-[#3a5ba0] focus-within:shadow-[0_0_0_4px_rgba(58,91,160,0.16)]">
                <select
                  id="account-role"
                  name="role"
                  value={form.role}
                  onChange={updateField}
                  autoComplete="off"
                  className="w-full bg-transparent text-sm font-semibold text-[#0a1220] outline-none"
                >
                  <option value="patient">{t("p14.register.rolePatient")}</option>
                  <option value="doctor">{t("p14.register.roleDoctor")}</option>
                </select>
              </div>
            )}
          </div>

          <div className="sm:col-span-2">
            <Field
              icon={Mail}
              label={t("p14.register.emailLabel")}
              name="email"
              type="email"
              maxLength={120}
              inputMode="email"
              autoComplete="email"
              placeholder={t("p14.register.emailPlaceholder")}
              value={form.email}
              onChange={updateField}
              error={errors.email}
              required
            />
          </div>

          <Field
            id={passwordId}
            icon={Lock}
            label={t("p14.register.passwordLabel")}
            name="password"
            type={showPassword ? "text" : "password"}
            maxLength={128}
            autoComplete="new-password"
            placeholder={t("p14.register.passwordPlaceholder")}
            value={form.password}
            onChange={updateField}
            error={errors.password}
            required
            trailing={
              <button
                type="button"
                aria-label={showPassword ? t("p14.register.hidePassword") : t("p14.register.showPassword")}
                aria-controls={passwordId}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((value) => !value)}
                className="rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-[#0a1220] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3a5ba0]"
              >
                {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
              </button>
            }
          />

          <Field
            id={confirmPasswordId}
            icon={Lock}
            label={t("p14.register.confirmPasswordLabel")}
            name="confirmPassword"
            type={showConfirmPassword ? "text" : "password"}
            maxLength={128}
            autoComplete="new-password"
            placeholder={t("p14.register.confirmPasswordPlaceholder")}
            value={form.confirmPassword}
            onChange={updateField}
            error={errors.confirmPassword}
            required
            trailing={
              <button
                type="button"
                aria-label={showConfirmPassword ? t("p14.register.hidePassword") : t("p14.register.showPassword")}
                aria-controls={confirmPasswordId}
                aria-pressed={showConfirmPassword}
                onClick={() => setShowConfirmPassword((value) => !value)}
                className="rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-[#0a1220] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3a5ba0]"
              >
                {showConfirmPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
              </button>
            }
          />

          <div className="sm:col-span-2">
            <label className="flex items-start gap-2.5 text-xs leading-5 text-slate-700">
              <input
                type="checkbox"
                name="termsAccepted"
                checked={form.termsAccepted}
                onChange={(e) => updateField({ target: { name: "termsAccepted", value: e.target.checked } })}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-[#0c7875]"
                aria-invalid={Boolean(errors.termsAccepted)}
              />
              <span>
                {t("p16.common.termsAcceptance")}{" "}
                <Link to="/terms" className="font-bold text-[color:var(--mc-royal)] underline-offset-4 hover:underline">
                  {t("p16.common.termsLink")}
                </Link>{" "}
                ·{" "}
                <Link to="/privacy-policy" className="font-bold text-[color:var(--mc-royal)] underline-offset-4 hover:underline">
                  {t("p16.common.privacyLink")}
                </Link>
                .
              </span>
            </label>
            {errors.termsAccepted && (
              <p className="mt-1.5 text-xs font-bold text-rose-800" role="alert" aria-live="polite">
                {errors.termsAccepted}
              </p>
            )}
          </div>

          {serverError && (
            <div
              id="auth-error"
              className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-bold leading-5 text-rose-800 sm:col-span-2"
              role="alert"
              aria-live="assertive"
            >
              {serverError}
            </div>
          )}

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={isSubmitting || registerSuccess}
              className="mc-btn-pulse inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-extrabold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#35c4c0]/40"
              aria-describedby={serverError ? "auth-error" : undefined}
            >
              {registerSuccess ? (
                <>
                  <Check size={18} aria-hidden="true" />
                  {t("auth.register.success")}
                </>
              ) : (
                <>
                  <UserPlus size={18} aria-hidden="true" />
                  {isSubmitting ? t("p14.register.submitting") : t("p14.register.submit")}
                </>
              )}
            </button>
          </div>
        </form>

        <div className="mt-4">
          <GoogleButton
            mode="register"
            disabled={isSubmitting || registerSuccess}
            onError={(msg) => {
              setServerError(msg);
              if (msg) triggerShake();
            }}
            onSuccess={handleGoogleSuccess}
          />
        </div>

        <div className="mt-5 border-t border-slate-200 pt-4 text-xs leading-5">
          <p className="font-medium text-slate-700">
            {t("p14.register.haveAccount")}{" "}
            <Link
              className="font-extrabold text-[color:var(--mc-royal)] underline-offset-4 hover:underline"
              to={`/login${location.search}`}
            >
              {t("p14.register.signIn")}
            </Link>
          </p>
          <p className="mt-2 text-slate-600">{t("p14.register.doctorNote")}</p>
        </div>
      </AuthShell>
    </>
  );
}

export default Register;
