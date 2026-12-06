// Split layout for login and signup: food photo beside the form on large
// screens, form only on phones.
export default function AuthLayout({ title, intro, children }) {
  return (
    <div className="auth">
      <div className="auth-media" aria-hidden>
        <img src="/images/spread.avif" alt="" width="626" height="351" />
        <p className="auth-media-caption">Enchanté Bistro &amp; Eclat</p>
      </div>
      <div className="auth-panel">
        <div className="auth-form">
          <h1 className="h2 mb-2">{title}</h1>
          {intro && <p className="text-muted-ink mb-4">{intro}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}
