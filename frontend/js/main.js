/* =====================================================
   FORMORA — MAIN JAVASCRIPT
   Homepage Interactions
===================================================== */


/* 1. Dynamic Copyright Year */

const currentYear = document.getElementById("currentYear");

if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
}


/* 2. Smooth Scrolling */

document.querySelectorAll('a[href^="#"]').forEach(link => {

    link.addEventListener("click", function (event) {

        const targetId = this.getAttribute("href");

        if (targetId === "#") return;

        const targetElement = document.querySelector(targetId);

        if (targetElement) {

            event.preventDefault();

            targetElement.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        }

    });

});


/* 3. Close Mobile Navbar After Clicking a Link */

const navbarCollapse = document.getElementById("navbarNav");

const navbarLinks = document.querySelectorAll(
    ".navbar-collapse .nav-link"
);

navbarLinks.forEach(link => {

    link.addEventListener("click", () => {

        if (
            navbarCollapse &&
            navbarCollapse.classList.contains("show")
        ) {

            const collapseInstance =
                bootstrap.Collapse.getOrCreateInstance(navbarCollapse);

            collapseInstance.hide();

        }

    });

});


/* 4. Navbar Scroll Effect */

const navbar = document.querySelector(".main-navbar");

function handleNavbarScroll() {

    if (!navbar) return;

    if (window.scrollY > 30) {

        navbar.classList.add("navbar-scrolled");

    } else {

        navbar.classList.remove("navbar-scrolled");

    }

}

window.addEventListener("scroll", handleNavbarScroll);

handleNavbarScroll();


/* 5. Reveal Sections When Scrolling */

const revealElements = document.querySelectorAll(
    ".feature-card, .workflow-card, .section-heading, .cta-box"
);

if ("IntersectionObserver" in window) {

    const revealObserver = new IntersectionObserver(

        (entries, observer) => {

            entries.forEach(entry => {

                if (entry.isIntersecting) {

                    entry.target.classList.add("revealed");

                    observer.unobserve(entry.target);

                }

            });

        },

        {
            threshold: 0.12
        }

    );

    revealElements.forEach(element => {

        element.classList.add("reveal");

        revealObserver.observe(element);

    });

}


/* 6. Console Welcome Message */

console.log(
    "%cWelcome to Formora!",
    "color: #6558e8; font-size: 22px; font-weight: bold;"
);

console.log(
    "%cTurn Questions Into Powerful Insights.",
    "color: #64748b; font-size: 13px;"
);