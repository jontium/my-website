// Highlight the nav link for the section currently in view.

document.addEventListener("DOMContentLoaded", function () {
    var links = document.querySelectorAll(".nav-links a");
    var sections = [];

    links.forEach(function (link) {
        var href = link.getAttribute("href");
        if (!href || href.charAt(0) !== "#") {
            return;
        }
        var target = document.querySelector(link.getAttribute("href"));
        if (target) {
            sections.push({ link: link, target: target });
        }
    });

    if (!("IntersectionObserver" in window) || sections.length === 0) {
        return;
    }

    function setCurrent(activeLink) {
        links.forEach(function (link) {
            if (link === activeLink) {
                link.setAttribute("aria-current", "true");
            } else {
                link.removeAttribute("aria-current");
            }
        });
    }

    var observer = new IntersectionObserver(
        function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) {
                    return;
                }
                var match = sections.find(function (s) {
                    return s.target === entry.target;
                });
                if (match) {
                    setCurrent(match.link);
                }
            });
        },
        // A section counts as "current" when it crosses the middle band of the screen.
        { rootMargin: "-40% 0px -55% 0px" }
    );

    sections.forEach(function (s) {
        observer.observe(s.target);
    });

    // At the very top of the page (hero), no section link is current.
    window.addEventListener(
        "scroll",
        function () {
            if (window.scrollY < 120) {
                setCurrent(null);
            }
        },
        { passive: true }
    );
});