import { CheckCircle2, Mail, MailCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import SEOMeta from "../../components/shared/SEOMeta";
import AuthShell from "../../public/auth/AuthShell";
import Field from "../../public/ui/Field";
import { authApi } from "../../api/authApi";
import { getApiErrorMessage } from "../../api/axios";
import { useToast } from "../../context/ToastContext";
import { useI18n } from "../../i18n/I18nContext";

function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const { t } = useI18n();
  const initialEmail = useMemo(() => searchParams.get("email") || "", [searchParams]);
  const [email, setEmail] = useState(initialEmail);
  const [status, setStatus] = useState("checking");
  const [message, setMessage] = useState("");
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (!token) {
      setStatus("waiting");
      return;
    }

    authApi
      .verifyEmail(token)
      .then((response) => {
        setStatus("verified");
        setMessage(response.message || t("pub.auth.verifyEmailVerifiedFallback"));
        window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
      })
      .catch((error) => {
        setStatus("error");
        setMessage(getApiErrorMessage(error));
      });
  }, [t]);

  useEffect(() => {
    if (!cooldown) return undefined;
    const timer = window.setInterval(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const resend = async (event) => {
    event.preventDefault();
    if (!email || cooldown || resending) return;
    setResending(true);
    try {
      const response = await authApi.resendVerification(email.trim());
      setMessage(response.message || t("pub.auth.verifyEmailSubtitle"));
      toast.success(t("pub.auth.verifyEmailResendDone"));
      setCooldown(60);
    } catch (error) {
      setMessage(getApiErrorMessage(error));
    } finally {
      setResending(false);
    }
  };

  const verified = status === "verified";

  return (
    <>
      <SEOMeta title={t("pub.auth.verifyEmailTitle")} description={t("pub.auth.verifyEmailSubtitle")} canonical="/verify-email" noIndex />
      <AuthShell mode="login">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e8f0fb] text-[color:var(--mc-royal)]">
            {verified ? <CheckCircle2 size={28} aria-hidden="true" /> : <MailCheck size={28} aria-hidden="true" />}
          </div>
          <h2 className="mt-4 text-2xl font-black text-[#0a1220] sm:text-3xl">
            {verified ? t("pub.auth.verifyEmailVerifiedTitle") : t("pub.auth.verifyEmailTitle")}
          </h2>
          <p className="mt-2.5 text-sm leading-6 text-slate-700">
            {verified ? message : t("pub.auth.verifyEmailSubtitle")}
          </p>
        </div>

        {status !== "verified" && (
          <form className="mt-6 space-y-4" onSubmit={resend} noValidate aria-busy={resending}>
            <Field
              icon={Mail}
              label={t("pub.auth.verifyEmailLabel")}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={t("pub.auth.verifyEmailPlaceholder")}
              autoComplete="email"
            />
            {message && (
              <p className="text-xs font-semibold text-slate-700" role="status" aria-live="polite">
                {message}
              </p>
            )}
            <button
              type="submit"
              disabled={!email || Boolean(cooldown) || resending}
              className="mc-btn-pulse inline-flex w-full items-center justify-center rounded-2xl px-5 py-3 text-sm font-extrabold"
            >
              {cooldown
                ? t("pub.auth.verifyEmailResendWait", { seconds: cooldown })
                : t("pub.auth.verifyEmailResend")}
            </button>
          </form>
        )}

        {verified && (
          <div className="mt-6">
            <Link
              to="/login"
              className="mc-btn-pulse inline-flex w-full items-center justify-center rounded-2xl px-5 py-3 text-sm font-extrabold"
            >
              {t("pub.auth.verifyEmailContinue")}
            </Link>
          </div>
        )}

        <p className="mt-5 border-t border-slate-200 pt-4 text-center text-xs text-slate-600">
          <Link className="font-extrabold text-[color:var(--mc-royal)] underline-offset-4 hover:underline" to="/login">
            {t("pub.auth.verifyEmailBack")}
          </Link>
        </p>
      </AuthShell>
    </>
  );
}

export default VerifyEmail;
