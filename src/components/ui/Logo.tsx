interface LogoProps {
  className?: string;
  title?: string;
  monochrome?: boolean;
}

const LOGO_MARK = '/images/logo-wing.webp';

/** Логотип 7 НЕБО: предоставленный знак «7 с крылом» и фирменная надпись. */
export function Logo({ className = '', title = '7 НЕБО', monochrome = false }: LogoProps) {
  return (
    <span
      className={`logo-svg logo-lockup ${monochrome ? 'logo-lockup--mono' : ''} ${className}`.trim()}
      role="img"
      aria-label={title}
    >
      <img className="logo-mark" src={LOGO_MARK} alt="" aria-hidden="true" width={729} height={800} />
      <span className="logo-word" aria-hidden="true">НЕБО</span>
    </span>
  );
}

/** Знак без надписи — для компактных мест. */
export function LogoMark({ className = '' }: { className?: string }) {
  return <img className={`logo-mark ${className}`.trim()} src={LOGO_MARK} alt="7 НЕБО" width={729} height={800} />;
}
