(function() {
  const THEME_KEY = "tai-quiz-theme";
  const root = document.documentElement;
  const homeUrl = new URL("../../index.html", document.currentScript.src).href;
  let theme = "light";

  try {
    theme = localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
  } catch (error) {
    console.error("Could not read the saved theme preference.", error);
  }

  root.dataset.theme = theme;

  window.addEventListener("DOMContentLoaded", function() {
    const header = document.createElement("header");
    header.className = "site-navbar";

    const inner = document.createElement("div");
    inner.className = "site-navbar__inner";

    const brand = document.createElement("div");
    brand.className = "site-brand";
    brand.textContent = "TAI · Estudio";
    inner.append(brand);

    const nav = document.createElement("nav");
    nav.className = "site-navbar__actions";
    nav.setAttribute("aria-label", "Navegación principal");

    const homeLink = document.createElement("a");
    homeLink.className = "site-nav-link";
    homeLink.href = homeUrl;
    homeLink.textContent = "Inicio";
    nav.append(homeLink);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "theme-toggle";

    function updateButton() {
      button.setAttribute("aria-label", "Cambiar al tema " +
        (theme === "dark" ? "claro" : "oscuro"));
      button.setAttribute("aria-pressed", String(theme === "dark"));
      button.innerHTML = theme === "dark"
        ? '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"></path></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5a8.5 8.5 0 1 0 12 12Z"></path></svg>';
    }

    button.addEventListener("click", function() {
      theme = theme === "dark" ? "light" : "dark";
      root.dataset.theme = theme;
      updateButton();

      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch (error) {
        console.error("Could not save the theme preference.", error);
      }
    });

    const backToTop = document.createElement("button");
    backToTop.type = "button";
    backToTop.className = "back-to-top";
    backToTop.setAttribute("aria-label", "Volver arriba");
    backToTop.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m5 12 7-7 7 7M12 5v14"></path></svg>';
    backToTop.addEventListener("click", function() {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    function updateBackToTopVisibility() {
      backToTop.hidden = window.scrollY <= 0 ||
        window.scrollY + window.innerHeight < document.documentElement.scrollHeight - 1;
    }

    window.addEventListener("scroll", updateBackToTopVisibility, { passive: true });

    updateButton();
    nav.append(button);
    inner.append(nav);
    header.append(inner);
    document.body.prepend(header);
    document.body.append(backToTop);
    updateBackToTopVisibility();
  });
})();
