/** A sheet on a peg, printed with an F. public/brand/logo-mark.svg is the same drawing. */
export function LogoMarkGraphic() {
  return (
    <svg viewBox="0 0 64 64" width="100%" height="100%">
      <rect width="64" height="64" rx="15" fill="#1d3fb5" />
      <g transform="rotate(-4 32 12)">
        <path fill="#fffdf9" d="M12 14h40v45H12z" />
        <path fill="#1d3fb5" d="M21.5 24.5h21.5v6.5H29v5h11.5V42.5H29V52h-7.5z" />
      </g>
      <rect x="27.5" y="5" width="9" height="16" rx="2" fill="#dcb977" />
    </svg>
  );
}
