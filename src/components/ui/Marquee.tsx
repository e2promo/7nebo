const ITEMS = ['Караоке', 'Шоу-клуб', 'Театр', 'Лаунж-бар', 'Go-Go', 'Приватные комнаты', 'Флирт-фактор', 'Авторский бар', 'Крейзи-меню'];

/** Бегущая строка направлений — связывает hero с повествованием сайта. */
export function Marquee() {
  const row = [...ITEMS, ...ITEMS];
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee-track">
        {row.map((item, i) => (
          <span key={i} className="marquee-item">
            {item}
            <i>✦</i>
          </span>
        ))}
      </div>
    </div>
  );
}
