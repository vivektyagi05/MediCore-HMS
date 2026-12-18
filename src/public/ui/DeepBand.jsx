export default function DeepBand({ children, className = "", id }) {
  return (
    <section id={id} className="public-shell py-8 sm:py-12">
      <div className={`mc-deep-band rounded-[2rem] border border-[rgba(232,240,251,0.14)] p-6 sm:p-10 lg:p-12 ${className}`}>
        {children}
      </div>
    </section>
  );
}
