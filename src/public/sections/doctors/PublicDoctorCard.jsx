import { ArrowRight, BadgeCheck, Bookmark, BookmarkCheck, MapPin, Star } from "lucide-react";
import { Link } from "react-router-dom";
import GlassPanel from "../../ui/GlassPanel";

export default function PublicDoctorCard({ doctor, selected, saved, availability, onSave, onCompare, onBook, t, locale }) {
  const initials = (doctor.name || t("p13.home.doctor"))
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <GlassPanel strong interactive className="flex flex-col justify-between p-5">
      <div>
        <div className="relative flex items-start gap-4">
          {onSave && (
            <button
              type="button"
              onClick={() => onSave(doctor.id)}
              aria-label={saved ? t("p13.search.removeSaved") : t("p13.search.saveDoctor")}
              title={saved ? t("p13.search.removeSaved") : t("p13.search.saveDoctor")}
              className={`absolute right-0 top-0 flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                saved
                  ? "border-[#35c4c0] bg-[#e8f0fb] text-[#0c7875]"
                  : "border-[rgba(58,91,160,0.2)] bg-white text-slate-700 hover:text-[#0c7875]"
              }`}
            >
              {saved ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
            </button>
          )}

          <Link to={`/doctors/${doctor.id}`} className="shrink-0">
            {doctor.profilePhoto ? (
              <img
                src={doctor.profilePhoto}
                alt={doctor.name}
                className="h-16 w-16 rounded-2xl border border-[rgba(58,91,160,0.18)] object-cover"
              />
            ) : (
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0a1220] text-sm font-extrabold text-[#35c4c0]">
                {initials}
              </span>
            )}
          </Link>

          <div className="min-w-0 flex-1 pr-9">
            <div className="flex items-center gap-1.5">
              <Link to={`/doctors/${doctor.id}`} className="truncate text-base font-extrabold text-[#0a1220] hover:text-[#0c7875]">
                {doctor.name}
              </Link>
              {doctor.isVerified && <BadgeCheck size={15} className="shrink-0 text-[#0c7875]" aria-label="Verified" />}
            </div>
            <p className="mt-0.5 text-xs font-bold text-[#263e70]">{doctor.specialization}</p>
            <p className="mt-1 truncate text-xs text-slate-700">
              {doctor.qualification || t("p13.home.yearsExperience", { count: doctor.experience || 0 })}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {(doctor.consultationMode || []).map((m) => (
            <span key={m} className="rounded-lg bg-[#e8f0fb] px-2 py-1 text-[11px] font-bold text-[#263e70]">
              {m === "home_visit" ? t("p13.home.homeVisit") : m === "online" ? t("p13.home.online") : t("p13.home.offline")}
            </span>
          ))}
          {doctor.city && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700">
              <MapPin size={10} aria-hidden="true" />
              {[doctor.city, doctor.district, doctor.state].filter(Boolean).join(", ")}
            </span>
          )}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 border-y border-[rgba(58,91,160,0.12)] py-3 text-xs">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">{t("p11.doctor_search.auto1")}</p>
            <p className="mt-1 flex items-center gap-1 font-extrabold text-[#0a1220]">
              <Star size={11} className="fill-[#cba135] text-[#cba135]" aria-hidden="true" />
              {Number(doctor.rating || 0).toFixed(1)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">{t("p11.doctor_search.auto2")}</p>
            <p className="mt-1 font-extrabold text-[#0a1220]">
              {doctor.experience} {t("p13.search.yearsShort")}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">{t("p11.doctor_search.auto3")}</p>
            <p className="mt-1 font-extrabold text-[#0a1220]">₹{doctor.fees}</p>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-[rgba(58,91,160,0.12)] bg-[#f6f9fe] px-3 py-2 text-xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">{t("p12.availability.nextTitle")}</p>
          {availability?.nextSlot && availability?.date ? (
            <p className="mt-0.5 font-extrabold text-[#0a1220]">
              {new Date(`${availability.date}T00:00:00`).toLocaleDateString(locale === "hi" ? "hi-IN" : "en-IN", {
                day: "numeric",
                month: "short",
              })}{" "}
              · <span className="text-[#0c7875]">{availability.nextSlot}</span>
            </p>
          ) : (
            <p className="mt-0.5 font-semibold text-slate-700">{t("p12.availability.none")}</p>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() => onCompare(doctor.id)}
          className={`rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
            selected
              ? "border-[#35c4c0] bg-[#e8f0fb] text-[#0c7875]"
              : "border-[rgba(58,91,160,0.2)] text-[#0a1220] hover:bg-[#e8f0fb]"
          }`}
        >
          {selected ? t("p12.search.addedToCompare") : t("p12.search.compare")}
        </button>

        <div className="flex items-center gap-2">
          <Link
            to={`/doctors/${doctor.id}`}
            className="rounded-xl px-2.5 py-2 text-xs font-extrabold text-[#263e70] hover:bg-[#e8f0fb]"
          >
            {t("p11.doctor_search.auto4")}
          </Link>
          <button
            type="button"
            onClick={() => onBook(doctor)}
            className="mc-btn-pulse inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-extrabold"
          >
            {t("p11.doctor_search.auto5")} <ArrowRight size={12} aria-hidden="true" />
          </button>
        </div>
      </div>
    </GlassPanel>
  );
}
