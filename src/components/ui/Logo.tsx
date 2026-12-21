interface LogoProps {
  className?: string;
  title?: string;
  monochrome?: boolean;
}

const LOGO_WORDMARK = '/images/logo-wordmark-silver.webp';
const LOGO_MARK = '/images/logo-wing-silver.webp';

/** Логотип 7 НЕБО: горизонтальный серебряный словесный знак «7 НЕБО» с крылом. */
export function Logo({ className = '', title = '7 НЕБО', monochrome = false }: LogoProps) {
  return (
    <span
      className={`logo-svg logo-lockup logo-lockup--wordmark ${monochrome ? 'logo-lockup--mono' : ''} ${className}`.trim()}
      role="img"
      aria-label={title}
    >
      <img className="logo-wordmark" src={LOGO_WORDMARK} alt="" aria-hidden="true" width={1637} height={446} />
    </span>
  );
}

/** Знак без надписи — для компактных мест. */
export function LogoMark({ className = '' }: { className?: string }) {
  return <img className={`logo-mark ${className}`.trim()} src={LOGO_MARK} alt="7 НЕБО" width={427} height={442} />;
}
