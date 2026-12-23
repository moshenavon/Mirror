import { LogoMark } from "@/components/logo-mark";
import { SPLASH_ID, SPLASH_INIT_SCRIPT } from "@/lib/splash";

/**
 * Launch screen shown on the first full load of a session: the logo is revealed
 * by a circle growing from its centre (the "iris") while the star blooms, then a
 * ripple spreads out once the iris is fully open. Pure CSS (see globals.css), so
 * it plays from the first paint, before hydration.
 */
export function SplashScreen() {
  return (
    <>
      <div id={SPLASH_ID} className="splash" aria-hidden="true" suppressHydrationWarning>
        <div className="splash-mark">
          {[0, 1, 2].map((i) => (
            <span key={i} className="splash-ripple" style={{ "--i": i } as React.CSSProperties} />
          ))}
          <LogoMark id="splash" className="splash-logo" irisClassName="splash-iris" starClassName="splash-star" />
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: SPLASH_INIT_SCRIPT }} />
    </>
  );
}
