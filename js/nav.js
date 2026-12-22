async function loadNav() {
  const placeholder = document.querySelector("nav");

  if (!placeholder) return;

  try {
    const response = await fetch("/components/navi.html");

    if (!response.ok) {
      throw new Error("Navigatsiooni laadimine ebaõnnestus");
    }

    const template = document.createElement("template");
    template.innerHTML = await response.text();

    const nav = template.content.querySelector("nav");

    if (!nav) return;

    placeholder.replaceWith(nav);

    // Mobiilimenüü
    const menuToggle = nav.querySelector(".menu-toggle");
    const navMenu = nav.querySelector(".nav-menu");

    menuToggle.addEventListener("click", () => {
      navMenu.classList.toggle("active");
    });

    // Matusepärgade rippmenüü
    nav.querySelectorAll(".submenu-toggle").forEach((button) => {
      button.addEventListener("click", () => {
        const dropdown = button.closest(".nav-dropdown");
        const isOpen = dropdown.classList.toggle("open");

        button.setAttribute("aria-expanded", isOpen);
      });
    });

    // Aktiivse lehe määramine
    nav.querySelectorAll(".nav-menu a").forEach((link) => {
      if (link.pathname === window.location.pathname) {
        link.setAttribute("aria-current", "page");
      }
    });
  } catch (error) {
    console.error(error);
  }
}

loadNav();
