const NAVY = "#0A1A44";
const SKY = "#7CC8FF";
const STAR = "M128 20C128 95 70 128 5 128C70 128 128 161 128 236C128 161 186 128 251 128C186 128 128 95 128 20Z";

type Props = {
  /** Prefix for the clip-path ids; must be unique on the page. */
  id: string;
  className?: string;
  /** Class of the circle that reveals the logo from its centre. */
  irisClassName?: string;
  /** Class of both halves of the star (they always move together). */
  starClassName?: string;
  /** Drawn on top of the logo, inside the iris. */
  children?: React.ReactNode;
};

/** The logo as an SVG with parts that CSS can animate. For a still logo use `Logo`. */
export function LogoMark({ id, className, irisClassName, starClassName, children }: Props) {
  return (
    <svg className={className} viewBox="0 0 256 256" aria-hidden="true">
      <defs>
        <clipPath id={`${id}-iris`}>
          <circle className={irisClassName} cx="128" cy="128" r="182" />
        </clipPath>
        <clipPath id={`${id}-round`}>
          <rect width="256" height="256" rx="56" />
        </clipPath>
        <clipPath id={`${id}-left`}>
          <rect width="130" height="256" />
        </clipPath>
        <clipPath id={`${id}-right`}>
          <rect x="128" width="128" height="256" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-iris)`}>
        <g clipPath={`url(#${id}-round)`}>
          <rect width="130" height="256" fill={NAVY} />
          <rect x="128" width="128" height="256" fill={SKY} />
          <g clipPath={`url(#${id}-left)`}>
            <path className={starClassName} d={STAR} fill={SKY} />
          </g>
          <g clipPath={`url(#${id}-right)`}>
            <path className={starClassName} d={STAR} fill={NAVY} />
          </g>
        </g>
        {children}
      </g>
    </svg>
  );
}
