import { Eye, EyeOff, KeyRound, Lock } from "lucide-react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useId, useState } from "react";
import SEOMeta from "../../components/shared/SEOMeta";
import AuthShell from "../../public/auth/AuthShell";
import Field from "../../public/ui/Field";
import { useAuth } from "../../context/AuthContext";
import { authApi } from "../../api/authApi";
import { useI18n } from "../../i18n/I18nContext";
import { useToast } from "../../context/ToastContext";

function validateForm(form, t) {
  const errors = {};
  if (form.newPassword.length < 8) errors.newPassword = t("p15.resetPassword.passwordShort");
  else if (form.newPassword.length > 128) errors.newPassword = t("p15.resetPassword.passwordShort");
  else if (!/\S/.test(form.newPassword)) errors.newPassword = t("p15.resetPassword.passwordShort");
  if (form.confirmPassword !== form.newPassword) errors.confirmPassword = t("p15.resetPassword.passwordMismatch");
  return errors;
}

function ResetPassword() {
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const { t } = useI18n();
  const passwordId = useId();
  const confirmPasswordId = useId();

  const resetToken = location.state?.resetToken || "";
  const returnSearch = location.state?.returnSearch || "";
  const [form, setForm] = useState({ newPassword: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  if (isAuthenticated) return <Navigate to="/" replace />;
  if (!resetToken) return <Navigate to="/forgot-password" replace />;

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setServerError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    const validationErrors = validateForm(form, t);
    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      return;
    }
    setIsSubmitting(true);
    setServerError("");
    try {
      await authApi.resetPassword({ resetToken, newPassword: form.newPassword });
      setIsDone(true);
      toast.success(t("p15.resetPassword.success"));
    } catch {
      setServerError(t("p15.resetPassword.invalidSession"));
      toast.error(t("p15.resetPassword.invalidSession"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <SEOMeta title={t("p15.seo.resetPasswordTitle")} description={t("p15.seo.resetPasswordDescription")} canonical="/reset-password" noIndex />
      <AuthShell mode="recovery">
        {isDone ? (
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#35c4c0]/15 text-[color:var(--mc-pulse-deep)]">
              <KeyRound size={22} aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-2xl font-black tracking-tight text-[#0a1220]">
              {t("p15.resetPassword.doneTitle")}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-700">{t("p15.resetPassword.doneSubtitle")}</p>
            <Link
              to={`/login${returnSearch}`}
              className="mc-btn-pulse mt-6 inline-flex w-full items-center justify-center rounded-2xl px-5 py-3 text-sm font-extrabold"
            >
              {t("p15.resetPassword.returnToLogin")}
            </Link>
          </div>
        ) : (
          <>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[color:var(--mc-pulse-deep)]">
                {t("p15.resetPassword.eyebrow")}
              </p>
              <h2 className="mt-1.5 text-2xl font-black tracking-tight text-[#0a1220] sm:text-3xl">
                {t("p15.resetPassword.title")}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-700">{t("p15.resetPassword.subtitle")}</p>
            </div>

            <form
              className="mt-5 grid gap-4"
              onSubmit={handleSubmit}
              noValidate
              aria-busy={isSubmitting}
              aria-describedby={serverError ? "reset-error" : undefined}
            >
              <Field
                id={passwordId}
                icon={Lock}
                label={t("p15.resetPassword.newPasswordLabel")}
                name="newPassword"
                type={showPassword ? "text" : "password"}
                maxLength={128}
                autoComplete="new-password"
                placeholder={t("p15.resetPassword.newPasswordPlaceholder")}
                value={form.newPassword}
                onChange={updateField}
                error={errors.newPassword}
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

              <Field
                id={confirmPasswordId}
                icon={Lock}
                label={t("p15.resetPassword.confirmPasswordLabel")}
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                maxLength={128}
                autoComplete="new-password"
                placeholder={t("p15.resetPassword.confirmPasswordPlaceholder")}
                value={form.confirmPassword}
                onChange={updateField}
                error={errors.confirmPassword}
                required
                trailing={
                  <button
                    type="button"
                    aria-label={showConfirmPassword ? t("p14.login.hidePassword") : t("p14.login.showPassword")}
                    aria-controls={confirmPasswordId}
                    aria-pressed={showConfirmPassword}
                    onClick={() => setShowConfirmPassword((value) => !value)}
                    className="rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-[#0a1220] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3a5ba0]"
                  >
                    {showConfirmPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                  </button>
                }
              />

              <p className="text-xs leading-5 text-slate-600">{t("p15.resetPassword.requirements")}</p>

              {serverError && (
                <div
                  id="reset-error"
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
                <KeyRound size={18} aria-hidden="true" />
                {isSubmitting ? t("p15.resetPassword.submitting") : t("p15.resetPassword.submit")}
              </button>
            </form>

            <div className="mt-5 border-t border-slate-200 pt-4 text-xs">
              <Link
                to={`/login${returnSearch}`}
                className="font-extrabold text-[color:var(--mc-royal)] underline-offset-4 hover:underline"
              >
                {t("p15.resetPassword.backToLogin")}
              </Link>
            </div>
          </>
        )}
      </AuthShell>
    </>
  );
}

export default ResetPassword;
