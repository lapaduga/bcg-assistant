export function PartnerFooter() {
  return (
    <footer className="app-footer" aria-label="Партнёры проекта">
      <span className="app-footer__label">Партнёры</span>
      <div className="app-footer__logos">
        <img
          className="app-footer__logo app-footer__logo--mknc"
          src={`${import.meta.env.BASE_URL}partners/mknc-full.svg`}
          alt="МКНЦ имени А. С. Логинова"
          loading="lazy"
        />
        <span className="app-footer__logo-wrap app-footer__logo-wrap--red">
          <img
            className="app-footer__logo app-footer__logo--mos"
            src={`${import.meta.env.BASE_URL}partners/mos-medicine-full-white.svg`}
            alt="Московская медицина"
            loading="lazy"
          />
        </span>
      </div>
    </footer>
  );
}
