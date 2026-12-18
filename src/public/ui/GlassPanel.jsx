export default function GlassPanel({ children, className = "", strong = false, interactive = false, as = "div", ...props }) {
  const Tag = as;
  const surface = strong
    ? "bg-white/94 border border-[rgba(58,91,160,0.16)] shadow-[0_18px_46px_-22px_rgba(10,18,32,0.2)] backdrop-blur-md"
    : "mc-glass-surface";
  const hover = interactive
    ? "transition duration-200 hover:-translate-y-0.5 hover:border-[rgba(53,196,192,0.5)] hover:shadow-[0_24px_54px_-24px_rgba(10,18,32,0.28)]"
    : "";

  return (
    <Tag className={`rounded-[1.25rem] ${surface} ${hover} ${className}`} {...props}>
      {children}
    </Tag>
  );
}
