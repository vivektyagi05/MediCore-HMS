/**
 * Responsive architectural photography wrapper for public & facility surfaces.
 * Uses WebP srcset (640w/1280w) with JPEG fallback and obsidian surface fallback background.
 */
export default function HospitalVisual({
  name = "medicore-campus-hero",
  alt = "MediCore flagship hospital architecture",
  className = "",
  imgClassName = "",
  sizes = "(max-width: 768px) 100vw, 50vw",
  priority = false,
}) {
  return (
    <picture className={`block overflow-hidden bg-navy-950 ${className}`}>
      <source
        type="image/webp"
        srcSet={`/images/${name}-640.webp 640w, /images/${name}.webp 1280w`}
        sizes={sizes}
      />
      <img
        src={`/images/${name}.jpg`}
        alt={alt}
        width={1280}
        height={720}
        loading={priority ? "eager" : "lazy"}
        decoding={priority ? "sync" : "async"}
        fetchPriority={priority ? "high" : "auto"}
        className={`h-full w-full object-cover ${imgClassName}`}
      />
    </picture>
  );
}
