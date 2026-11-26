(function () {
    "use strict";

    var PAGES = [
        { page: "home",         dir: "",              label: "Projects" },
        { page: "choreography", dir: "choreography/", label: "Choreography" },
        { page: "thumbnails",   dir: "thumbnails/",   label: "Thumbnails" }
    ];

    var self = document.body.getAttribute("data-page") || "home";
    var up   = self === "home" ? "" : "../";

    var nav = document.createElement("header");
    nav.className = "topnav";
    var list = document.createElement("ul");
    list.className = "topnav__list";

    PAGES.forEach(function (p) {
        var li = document.createElement("li");
        var a = document.createElement("a");
        a.className = "topnav__link";
        a.href = p.dir ? up + p.dir : (up || "./");
        a.textContent = p.label;
        if (p.page === self) a.setAttribute("aria-current", "page");
        li.appendChild(a);
        list.appendChild(li);
    });
    nav.appendChild(list);
    document.body.insertBefore(nav, document.body.firstChild);

    var openZone = 0, closeZone = 0, open = false, queued = false;

    function measure() {
        openZone = Math.max(56, window.innerHeight * 0.10);
        closeZone = openZone + nav.offsetHeight + 24;
    }
    function set(state) {
        if (state === open) return;
        open = state;
        nav.classList.toggle("is-open", open);
    }

    document.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;      
        if (queued) return;
        queued = true;
        var y = e.clientY;
        window.requestAnimationFrame(function () {
            queued = false;
            if (!open && y <= openZone) set(true);
            else if (open && y > closeZone) set(false);
        });
    }, { passive: true });

    nav.addEventListener("focusin", function () { set(true); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
    document.addEventListener("mouseleave", function () { set(false); });
    window.addEventListener("resize", measure);
    measure();

    var carousel = document.querySelector(".carousel");
    if (carousel) {
        var track = carousel.querySelector(".carousel__track");
        var cards = Array.prototype.slice.call(track.children);      
        var gap = parseFloat(window.getComputedStyle(track).columnGap) || 0;
        var drag = null, lastDrag = 0, period = 0;

        function firstGroup() { return track.querySelector(".carousel__group"); }

        function build() {
            if (!firstGroup()) {
                var group = document.createElement("div");
                group.className = "carousel__group";
                cards.forEach(function (card) { group.appendChild(card); });
                track.appendChild(group);
            }
            period = firstGroup().getBoundingClientRect().width + gap;
            if (period <= 0) return;
            while ((track.children.length - 1) * period - gap < carousel.clientWidth) {
                track.appendChild(firstGroup().cloneNode(true));      
            }
            carousel.scrollLeft = period;                              
        }

        function wrap() {
            if (!period) return;
            var s = carousel.scrollLeft;
            if (s <= 0) carousel.scrollLeft = s + period;
            else if (s >= carousel.scrollWidth - carousel.clientWidth - 1) carousel.scrollLeft = s - period;
        }

        function step(delta) {
            if (period) {
                var max = carousel.scrollWidth - carousel.clientWidth;
                if (delta > 0 && carousel.scrollLeft + delta > max) carousel.scrollLeft -= period;
                if (delta < 0 && carousel.scrollLeft + delta < 0) carousel.scrollLeft += period;
            }
            carousel.scrollLeft += delta;
            wrap();
        }

        var idle = 0;
        carousel.addEventListener("scroll", function () {
            wrap();
            carousel.classList.add("is-moving");
            window.clearTimeout(idle);
            idle = window.setTimeout(function () { carousel.classList.remove("is-moving"); }, 300);
        }, { passive: true });
        window.addEventListener("resize", build);
        build();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);

        carousel.addEventListener("pointerdown", function (e) {
            if (e.pointerType === "touch" || e.button !== 0) return;   
            drag = { id: e.pointerId, x: e.clientX, off: 0, on: false };
        });

        carousel.addEventListener("pointermove", function (e) {
            if (!drag) return;
            var dx = e.clientX - drag.x;
            drag.x = e.clientX;
            drag.off += dx;
            if (!drag.on && Math.abs(drag.off) > 4) {
                drag.on = true;
                carousel.classList.add("is-dragging");
                carousel.setPointerCapture(drag.id);
            }
            if (drag.on) step(-dx);
        });

        function endDrag() {
            if (!drag) return;
            var moved = drag.on;
            drag = null;
            carousel.classList.remove("is-dragging");
            if (moved) lastDrag = Date.now();                           
        }
        carousel.addEventListener("pointerup", endDrag);
        carousel.addEventListener("pointercancel", endDrag);

        carousel.addEventListener("click", function (e) {
            if (Date.now() - lastDrag < 250) { e.preventDefault(); e.stopPropagation(); }
        }, true);
        carousel.addEventListener("dragstart", function (e) { e.preventDefault(); });

        carousel.addEventListener("wheel", function (e) {
            if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;      
            e.preventDefault();
            step(e.deltaY);
        }, { passive: false });
    }
})();
