/* Apricus Labs — site script (no dependencies). */
(function () {
  "use strict";

  /* ------------------------------------------------------------------
   * CONFIG — fill these in to switch the integrations on.
   * Leaving a value empty keeps that integration fully disabled.
   * ------------------------------------------------------------------ */
  var CONFIG = {
    // Web3Forms access key (free, from https://web3forms.com — sends to info@apricuslabs.in)
    WEB3FORMS_ACCESS_KEY: "",
    // Google Analytics 4 measurement ID, e.g. "G-XXXXXXXXXX"
    GA4_ID: "",
    // Microsoft Clarity project ID, e.g. "abcd1234ef"
    CLARITY_ID: "",
    CONTACT_EMAIL: "info@apricuslabs.in",
    THANK_YOU_URL: "/thank-you",
  };

  var doc = document.documentElement;
  doc.classList.add("js");

  // Legacy preloader markup (if any page still has it) is removed immediately.
  var legacyPreloader = document.getElementById("preloader");
  if (legacyPreloader) legacyPreloader.remove();

  /* ---------------- Analytics (opt-in by config) ---------------- */
  function track(name, params) {
    if (typeof window.gtag === "function") window.gtag("event", name, params || {});
    if (typeof window.clarity === "function") window.clarity("event", name);
  }
  window.apricusTrack = track;

  if (CONFIG.GA4_ID) {
    var ga = document.createElement("script");
    ga.async = true;
    ga.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(CONFIG.GA4_ID);
    document.head.appendChild(ga);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", CONFIG.GA4_ID, { anonymize_ip: true });
  }
  if (CONFIG.CLARITY_ID) {
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = "https://www.clarity.ms/tag/" + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, "clarity", "script", CONFIG.CLARITY_ID);
  }

  // Click tracking: explicit data-track="event_name", plus calls, emails and downloads.
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a, button") : null;
    if (!a) return;
    var href = a.getAttribute("href") || "";
    var label = (a.textContent || "").trim().slice(0, 80);
    if (a.dataset.track) track(a.dataset.track, { label: label, href: href });
    else if (href.indexOf("tel:") === 0) track("click_call", { href: href });
    else if (href.indexOf("mailto:") === 0) track("click_email", { href: href });
    else if (/\.pdf($|\?)/i.test(href)) track("file_download", { href: href, label: label });
    else if (/[?&]interest=/.test(href)) {
      var interest = decodeURIComponent((href.match(/[?&]interest=([^&#]*)/) || [])[1] || "").toLowerCase();
      var evt = /demo/.test(interest) ? "click_demo" : /deck/.test(interest) ? "click_deck" :
        /datasheet/.test(interest) ? "click_datasheet" : /partner/.test(interest) ? "click_partner" : "click_contact";
      track(evt, { href: href, label: label, interest: interest });
    }
  }, { passive: true });

  /* ---------------- Footer year ---------------- */
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------------- Active navigation state ---------------- */
  var here = location.pathname.replace(/\.html$/, "").replace(/\/index$/, "/").replace(/\/$/, "") || "/";
  document.querySelectorAll(".nav-links a[href], .site-footer a[href]").forEach(function (link) {
    var raw = link.getAttribute("href");
    if (!raw || raw.charAt(0) !== "/" || raw.indexOf("#") !== -1 || raw.indexOf("?") !== -1) return;
    var target = raw.replace(/\/$/, "") || "/";
    if (target === here) {
      link.setAttribute("aria-current", "page");
      link.classList.add("is-active");
      var parent = link.closest(".nav-dropdown");
      if (parent) {
        var t = parent.querySelector(".nav-dropdown-toggle");
        if (t) t.classList.add("is-active");
      }
    }
  });

  /* ---------------- Mobile menu ---------------- */
  var header = document.getElementById("site-header");
  var toggle = document.getElementById("menu-toggle");
  var nav = document.getElementById("nav-panel");
  var overlay = document.getElementById("nav-overlay");

  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 24);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function closeMenu() {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open menu");
    nav.classList.remove("is-open");
    if (overlay) overlay.classList.remove("is-visible");
    document.body.style.overflow = "";
  }
  function openMenu() {
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Close menu");
    nav.classList.add("is-open");
    if (overlay) overlay.classList.add("is-visible");
    document.body.style.overflow = "hidden";
  }
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      if (toggle.getAttribute("aria-expanded") === "true") closeMenu();
      else openMenu();
    });
    nav.querySelectorAll("a").forEach(function (l) { l.addEventListener("click", closeMenu); });
    if (overlay) overlay.addEventListener("click", closeMenu);
  }

  /* ---------------- Dropdowns ---------------- */
  var dropdowns = Array.prototype.slice.call(document.querySelectorAll(".nav-dropdown"));
  function closeDropdowns(except) {
    dropdowns.forEach(function (d) {
      if (d === except) return;
      d.classList.remove("is-open");
      var b = d.querySelector(".nav-dropdown-toggle");
      if (b) b.setAttribute("aria-expanded", "false");
    });
  }
  dropdowns.forEach(function (d) {
    var btn = d.querySelector(".nav-dropdown-toggle");
    if (!btn) return;
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = btn.getAttribute("aria-expanded") === "true";
      closeDropdowns(d);
      btn.setAttribute("aria-expanded", open ? "false" : "true");
      d.classList.toggle("is-open", !open);
    });
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest || !e.target.closest(".nav-dropdown")) closeDropdowns();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeDropdowns(); closeMenu(); }
  });

  /* ---------------- Scroll reveal ---------------- */
  var reveals = document.querySelectorAll(".reveal");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("is-in"); io.unobserve(entry.target); }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });
    reveals.forEach(function (el) {
      // Anything already on screen at load is shown straight away (no waiting to scroll).
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) el.classList.add("is-in");
      else io.observe(el);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------------- Contact form ---------------- */
  var form = document.getElementById("contact-form");
  var params = new URLSearchParams(location.search);

  if (form) {
    // Pre-select the enquiry type from ?interest=
    var interestField = form.querySelector("#interest");
    var wanted = params.get("interest");
    if (interestField && wanted) {
      var match = Array.prototype.find.call(interestField.options, function (o) {
        return o.value.toLowerCase() === wanted.toLowerCase() || o.textContent.trim().toLowerCase() === wanted.toLowerCase();
      });
      if (match) interestField.value = match.value;
    }

    var status = document.getElementById("form-status");
    var submitBtn = form.querySelector('button[type="submit"]');
    var startedAt = Date.now();

    function setError(field, msg) {
      var err = form.querySelector('[data-error-for="' + field.id + '"]');
      if (err) err.textContent = msg;
      if (msg) field.setAttribute("aria-invalid", "true");
      else field.removeAttribute("aria-invalid");
    }
    function validate(field) {
      var v = field.type === "checkbox" ? field.checked : field.value.trim();
      var msg = "";
      if (field.required && !v) msg = field.type === "checkbox" ? "Please confirm to continue." : "This field is required.";
      else if (field.type === "email" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = "Enter a valid email address.";
      else if (field.type === "tel" && v && !/^[+()\d\s-]{7,20}$/.test(v)) msg = "Enter a valid phone number.";
      setError(field, msg);
      return !msg;
    }
    var fields = Array.prototype.slice.call(form.querySelectorAll("input, select, textarea")).filter(function (f) {
      return f.id && f.type !== "hidden" && !f.closest(".hp-field");
    });
    fields.forEach(function (f) {
      f.addEventListener("blur", function () { if (f.value || f.type === "checkbox") validate(f); });
      f.addEventListener("input", function () { if (f.getAttribute("aria-invalid")) validate(f); });
    });

    function showStatus(html, isError) {
      if (!status) return;
      status.innerHTML = html;
      status.classList.add("is-visible");
      status.classList.toggle("is-error", !!isError);
      status.focus();
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true, firstBad = null;
      fields.forEach(function (f) { if (!validate(f)) { ok = false; firstBad = firstBad || f; } });
      if (!ok) { firstBad.focus(); return; }

      // Spam protection: honeypot + minimum fill time.
      var hp = form.querySelector('.hp-field input');
      var trapped = hp && (hp.type === "checkbox" ? hp.checked : !!hp.value);
      if (trapped || Date.now() - startedAt < 2500) {
        location.href = CONFIG.THANK_YOU_URL;
        return;
      }

      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = v; });
      var interest = data.interest || "Enquiry";

      if (!CONFIG.WEB3FORMS_ACCESS_KEY) {
        var body = Object.keys(data).filter(function (k) { return k !== "botcheck" && k !== "consent"; })
          .map(function (k) { return k + ": " + data[k]; }).join("\n");
        showStatus('Our online form is being connected. Please email us at <a href="mailto:' + CONFIG.CONTACT_EMAIL +
          "?subject=" + encodeURIComponent(interest + " — " + (data.organisation || "")) + "&body=" + encodeURIComponent(body) +
          '">' + CONFIG.CONTACT_EMAIL + "</a> — your details are pre-filled in the email.", true);
        return;
      }

      data.access_key = CONFIG.WEB3FORMS_ACCESS_KEY;
      data.subject = "Website enquiry: " + interest + " — " + (data.organisation || data.name || "");
      data.from_name = "Apricus Labs website";
      data.page = location.pathname;

      if (submitBtn) { submitBtn.disabled = true; submitBtn.dataset.label = submitBtn.textContent; submitBtn.textContent = "Sending…"; }

      fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(data),
      })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (!res || !res.success) throw new Error((res && res.message) || "Submission failed");
          track("generate_lead", { interest: interest });
          location.href = CONFIG.THANK_YOU_URL + "?interest=" + encodeURIComponent(interest);
        })
        .catch(function () {
          showStatus('Sorry — we couldn\'t send your message. Please try again or email <a href="mailto:' +
            CONFIG.CONTACT_EMAIL + '">' + CONFIG.CONTACT_EMAIL + "</a>.", true);
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = submitBtn.dataset.label; }
        });
    });
  }

  /* ---------------- Instant navigation: prefetch on hover ---------------- */
  var prefetched = {};
  document.querySelectorAll('a[href^="/"]').forEach(function (link) {
    link.addEventListener("mouseenter", function () {
      var href = link.getAttribute("href").split("#")[0];
      if (!href || prefetched[href] || /\.(pdf|png|jpg|svg|webp)$/i.test(href)) return;
      prefetched[href] = true;
      var l = document.createElement("link");
      l.rel = "prefetch";
      l.href = href;
      document.head.appendChild(l);
    }, { passive: true });
  });
})();
