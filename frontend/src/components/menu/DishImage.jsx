const FALLBACK_IMG = "/placeholder-dish.svg";

// Menu photo with lazy loading and a placeholder when the link is broken
export default function DishImage({ src, alt = "", className, ...rest }) {
  return (
    <img
      src={src || FALLBACK_IMG}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={className}
      onError={(event) => {
        if (!event.currentTarget.src.endsWith(FALLBACK_IMG)) event.currentTarget.src = FALLBACK_IMG;
      }}
      {...rest}
    />
  );
}
