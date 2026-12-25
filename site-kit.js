/*
 * AIOS site-kit — see site-kit.css for what this pairs with. Loaded as-is
 * on every generated site; never written or modified by the model. Fully
 * self-contained, degrades safely (skips straight to the end state) when
 * IntersectionObserver is unavailable or the visitor has requested reduced
 * motion.
 */
(function () {
  "use strict";

  var STAR_PATH = "M12 2.4l2.79 6.24 6.8.62-5.16 4.55 1.54 6.67L12 16.98l-6 3.5 1.54-6.67-5.16-4.55 6.8-.62L12 2.4z";

  function renderStars() {
    document.querySelectorAll(".stars[data-rating]").forEach(function (el) {
      var r = parseFloat(el.getAttribute("data-rating")) || 0;
      for (var i = 0; i < 5; i++) {
        var pct = Math.max(0, Math.min(1, r - i)) * 100;
        var s = document.createElement("span");
        s.style.cssText = "position:relative;display:inline-block;width:1.1em;height:1.1em";
        if (pct >= 99.5) {
          s.innerHTML = '<svg class="star-fill" viewBox="0 0 24 24" style="position:absolute;inset:0;width:100%;height:100%"><path d="' + STAR_PATH + '"/></svg>';
        } else if (pct <= 0.5) {
          s.innerHTML = '<svg class="star-empty" viewBox="0 0 24 24" style="position:absolute;inset:0;width:100%;height:100%"><path d="' + STAR_PATH + '"/></svg>';
        } else {
          // The fill layer MUST have its own position:absolute box (not an
          // inline/static span) — clip-path clips against the element's
          // OWN rendered box, and a span with no in-flow content otherwise
          // collapses to 0x0, clipping the whole star away instead of just
          // trimming it. Found and fixed 2026-08-26.
          s.innerHTML =
            '<svg class="star-empty" viewBox="0 0 24 24" style="position:absolute;inset:0;width:100%;height:100%"><path d="' + STAR_PATH + '"/></svg>' +
            '<span style="position:absolute;inset:0;overflow:hidden;clip-path:inset(0 ' + (100 - pct) + '% 0 0)"><svg class="star-fill" viewBox="0 0 24 24" style="position:absolute;inset:0;width:100%;height:100%"><path d="' + STAR_PATH + '"/></svg></span>';
        }
        el.appendChild(s);
      }
    });
  }

  function countUp(el) {
    var target = parseFloat(el.getAttribute("data-count-to"));
    var dec = parseInt(el.getAttribute("data-decimals") || "0", 10);
    var t0 = null;
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / 1000);
      el.textContent = (target * (1 - Math.pow(1 - p, 3))).toFixed(dec);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // Real bug found 2026-09-16: unlike wireReveal() right below, this never
  // checked prefers-reduced-motion — only whether IntersectionObserver
  // exists at all (true in every real browser), so the count-up animation
  // ran unconditionally for every visitor, accessibility preference or
  // not. Found because it made a screenshot taken with reduced-motion
  // forced show a nonsense mid-animation number instead of the real value.
  /**
   * Price list as a category side menu (2026-10-02, the operator's pick
   * "2C" from design-mockups/hero-inspo/maison-vera-priser-2.html). The model
   * keeps writing the plain .menu-groups/.menu-group/.price-item markup; this
   * turns it into a light menu of categories on the left (chosen one in the
   * accent with a small arrow, the rest muted, one hairline between menu and
   * list) and one category's rows at a time on the right. On phones the menu
   * becomes a row above the list. Each menu item shows "N behandlingar · från
   * X kr" counted/read from the real rows, so nothing is typed by the model.
   * Progressive enhancement: without JS, or with a single category, the plain
   * list stays as it is. Moving the groups keeps their Boka buttons' handlers.
   */
  /**
   * Broad service choices instead of long lists (2026-10-03, operator: "färre
   * alternativ direkt, klicka dig fram specifikare, som Voady"). The model
   * groups a category's real services into 2-4 broad `.service-group`s
   * (e.g. Klippning: Dam / Herr / Barn & ungdom), each holding the exact
   * services as ordinary `.price-item` rows. This shows ONE row per group
   * (name, a short line, "från X kr", Boka) and hides the variants; Boka
   * opens the booking popup on a "Välj behandling" step listing just that
   * group's variants, and the normal flow continues from the one picked.
   * A group with a single variant books it directly. Runs before
   * wirePriceMenu() (which then counts real services, not group rows) and
   * wireBookingFlow() (which reads each row's variants off the button).
   */
  function wireServiceGroups() {
    Array.prototype.forEach.call(document.querySelectorAll(".service-group"), function (group) {
      if (group.classList.contains("sg-built")) return;
      var rows = Array.prototype.filter.call(group.children, function (el) { return el.classList.contains("price-item"); });
      if (rows.length === 0) return;
      var nameEl = group.querySelector(".service-group-name");
      var descEl = group.querySelector(".service-group-desc");
      var groupName = (nameEl ? nameEl.textContent : group.getAttribute("data-service-group") || "").replace(/\s+/g, " ").trim();
      var variants = rows.map(function (row) {
        var btn = row.querySelector(".price-item-book-btn");
        var n = row.querySelector(".price-item-name");
        var amount = row.querySelector(".price-item-amount");
        var from = row.querySelector(".price-item-from");
        var duration = btn ? parseInt(btn.getAttribute("data-duration-minutes"), 10) || 30 : 30;
        return {
          name: (btn && btn.getAttribute("data-service-name")) || (n ? n.textContent.trim() : "Tjänst"),
          durationMinutes: duration,
          priceLabel: amount ? ((from ? "från " : "") + amount.textContent.trim()).trim() : "",
          amountText: amount ? amount.textContent : "",
        };
      });
      if (!groupName) groupName = variants[0].name;

      var min = null;
      variants.forEach(function (v) {
        var m = v.amountText.match(/\d[\d   ]*/);
        if (!m) return;
        var n = parseInt(m[0].replace(/[^\d]/g, ""), 10);
        if (!isNaN(n) && (min === null || n < min)) min = n;
      });

      var row = document.createElement("div");
      row.className = "price-item service-group-row";
      var info = document.createElement("div");
      info.className = "price-item-info";
      var title = document.createElement("span");
      title.className = "price-item-name";
      title.textContent = groupName;
      var meta = document.createElement("span");
      meta.className = "price-item-duration";
      meta.textContent = (descEl && descEl.textContent.trim()) || (variants.length > 1 ? variants.length + " alternativ" : variants[0].durationMinutes + " min");
      info.appendChild(title);
      info.appendChild(meta);
      var price = document.createElement("div");
      price.className = "price-item-price";
      if (min !== null) {
        // one service with a "från" price keeps it too (2026-12-23, Frisseboa: "från 1 690 kr" was shown as "1 690 kr")
        if (variants.length > 1 || /^från /i.test(variants[0].priceLabel)) {
          var fromEl = document.createElement("span");
          fromEl.className = "price-item-from";
          fromEl.textContent = "Från";
          price.appendChild(fromEl);
        }
        var amountEl = document.createElement("span");
        amountEl.className = "price-item-amount";
        amountEl.textContent = min.toLocaleString("sv-SE") + " kr";
        price.appendChild(amountEl);
      } else if (variants[0].amountText) {
        var placeholder = document.createElement("span");
        placeholder.className = "price-item-amount";
        placeholder.textContent = variants[0].amountText.trim();
        price.appendChild(placeholder);
      }
      var book = document.createElement("button");
      book.type = "button";
      book.className = "price-item-book-btn";
      book.textContent = "Boka";
      book.setAttribute("data-service-name", variants.length === 1 ? variants[0].name : groupName);
      book.setAttribute("data-duration-minutes", String(variants[0].durationMinutes));
      if (variants.length > 1) book._variants = variants;
      row.appendChild(info);
      row.appendChild(price);
      row.appendChild(book);

      rows.forEach(function (r) { r.hidden = true; r.classList.add("service-variant"); });
      if (nameEl) nameEl.hidden = true;
      if (descEl) descEl.hidden = true;
      group.insertBefore(row, group.firstChild);
      group.classList.add("sg-built");
    });
  }

  function wirePriceMenu() {
    var roots = document.querySelectorAll(".menu-groups");
    Array.prototype.forEach.call(roots, function (root, rootIdx) {
      if (root.classList.contains("pm-enhanced") || root.classList.contains("pm-open")) return;
      var groups = Array.prototype.filter.call(root.children, function (el) { return el.classList.contains("menu-group"); });
      if (groups.length < 2) return;
      // The design library's pick (config/designLibrary.ts). A side menu beside too few rows looks empty (Salong Storgatan
      // 50, 2026-11-02), so it becomes tabs, where the rows sit under the menu. The open "columns"/"stack" lists of
      // 2026-11-02 were rejected the next day (Salong Stella), so a site built with one shows tabs too.
      var layout = root.getAttribute("data-price-layout");
      var fewest = Math.min.apply(null, groups.map(function (g) { return g.querySelectorAll(".price-item:not(.service-variant)").length; }));
      if (layout === "columns" || layout === "stack" || (layout !== "tabs" && fewest < groups.length - 1)) layout = "tabs";
      var unit = (root.getAttribute("data-item-label") || "behandling|behandlingar").split("|");

      var menu = document.createElement("div");
      menu.className = "pm-menu";
      menu.setAttribute("role", "tablist");
      menu.setAttribute("aria-label", "Kategorier");
      var list = document.createElement("div");
      list.className = "pm-list";

      var tabs = groups.map(function (g, i) {
        var heading = g.querySelector("h2, h3, h4");
        var label = "";
        if (heading) {
          var clone = heading.cloneNode(true);
          Array.prototype.forEach.call(clone.querySelectorAll(".menu-group-count"), function (c) { c.parentNode.removeChild(c); });
          label = clone.textContent.replace(/\s+/g, " ").trim();
        }
        if (!label) label = "Kategori " + (i + 1);

        var items = g.querySelectorAll(".price-item:not(.service-group-row)");
        var min = null;
        Array.prototype.forEach.call(items, function (it) {
          var amount = it.querySelector(".price-item-amount");
          var m = amount ? amount.textContent.match(/\d[\d   ]*/) : null;
          if (!m) return;
          var n = parseInt(m[0].replace(/[^\d]/g, ""), 10);
          if (!isNaN(n) && (min === null || n < min)) min = n;
        });

        var id = g.id || "pm" + rootIdx + "-" + i;
        g.id = id;
        var tab = document.createElement("button");
        tab.type = "button";
        tab.className = "pm-item";
        tab.id = id + "-tab";
        tab.setAttribute("role", "tab");
        tab.setAttribute("aria-controls", id);
        tab.setAttribute("aria-selected", String(i === 0));
        tab.tabIndex = i === 0 ? 0 : -1;
        var b = document.createElement("b");
        b.textContent = label;
        var sub = document.createElement("span");
        sub.textContent = items.length + " " + (items.length === 1 ? unit[0] : unit[1] || unit[0]) +
          (min !== null ? " · från " + min.toLocaleString("sv-SE") + " kr" : "");
        tab.appendChild(b);
        tab.appendChild(sub);

        g.setAttribute("role", "tabpanel");
        g.setAttribute("aria-labelledby", tab.id);
        g.hidden = i !== 0;
        menu.appendChild(tab);
        list.appendChild(g);
        return tab;
      });

      root.appendChild(menu);
      root.appendChild(list);
      root.classList.add("pm-enhanced");
      // "tabs" (#1, a row of tabs above the list), "tint" (2B, side menu with a
      // soft tint behind the chosen category) or "list" (2C, the default).
      root.classList.add(layout === "tabs" ? "pm-tabs" : layout === "tint" ? "pm-tint" : "pm-plain");

      // Many headings (2026-11-07: the last AIOS run had more categories than fit, and the outermost headings ended up
      // off screen or cut). When the row doesn't fit on one line it wraps onto more lines instead, so every heading shows
      // in full on every screen. Measured, not counted: it depends on the font, the words and the screen width.
      function fitMenu() {
        root.classList.remove("pm-wrap");
        var vw = document.documentElement.clientWidth;
        var cut = menu.scrollWidth > menu.clientWidth + 1 || tabs.some(function (t) {
          var r = t.getBoundingClientRect(), bb = t.firstChild;
          return r.width > 0 && (r.left < -0.5 || r.right > vw + 0.5 || bb.scrollWidth > bb.clientWidth + 1);
        });
        if (cut) root.classList.add("pm-wrap");
      }
      fitMenu();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitMenu);
      var lastW = root.clientWidth;
      if (window.ResizeObserver) {
        new ResizeObserver(function () { if (root.clientWidth !== lastW) { lastW = root.clientWidth; fitMenu(); } }).observe(root);
      } else {
        window.addEventListener("resize", fitMenu);
      }

      function select(tab, focus) {
        tabs.forEach(function (t) {
          var on = t === tab;
          t.setAttribute("aria-selected", String(on));
          t.tabIndex = on ? 0 : -1;
          var panel = document.getElementById(t.getAttribute("aria-controls"));
          if (panel) panel.hidden = !on;
        });
        if (focus) tab.focus();
      }
      menu.addEventListener("click", function (e) {
        var tab = e.target.closest(".pm-item");
        if (tab) select(tab, false);
      });
      menu.addEventListener("keydown", function (e) {
        var i = tabs.indexOf(document.activeElement);
        if (i === -1) return;
        var next = null;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
        else if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === "Home") next = tabs[0];
        else if (e.key === "End") next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); select(next, true); }
      });
    });
  }

  /**
   * Opening hours (config/hoursLayout.ts): marks today's row in every
   * .hours-list (not on a placeholder list, whose times are examples).
   */
  var DAY_PREFIX = ["sön", "mån", "tis", "ons", "tor", "fre", "lör"];
  function wireHoursList() {
    var today = DAY_PREFIX[new Date().getDay()];
    Array.prototype.forEach.call(document.querySelectorAll(".hours-list"), function (list) {
      var rows = Array.prototype.slice.call(list.querySelectorAll("li"));
      var prefixOf = function (li) {
        var d = li.querySelector(".hd-day");
        return d ? d.textContent.trim().toLowerCase().slice(0, 3) : "";
      };
      if (!list.classList.contains("hours-placeholder")) {
        rows.forEach(function (li) {
          if (prefixOf(li) !== today || li.classList.contains("is-today")) return;
          li.classList.add("is-today");
          var tag = document.createElement("span");
          tag.className = "hd-today";
          tag.textContent = "Idag";
          li.querySelector(".hd-day").appendChild(tag);
        });
      }
    });
    wireSpecialDays();
  }

  /**
   * Avvikande öppettider (2026-11-30, config/specialDays.ts): the salon's own days ("Julafton 10:00–14:00", a Friday
   * closed) under the opening hours. A day that has been goes, at most six are shown, and on such a day today's row in
   * the week says today's hours. The block comes with the published page and from site-data (syncSpecialDom).
   */
  function localIso(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function syncSpecialDom(days) {
    Array.prototype.forEach.call(document.querySelectorAll(".hours-special"), function (b) { b.parentNode.removeChild(b); });
    if (!days || !days.length) return;
    Array.prototype.forEach.call(document.querySelectorAll(".hours-list"), function (list) {
      if (list.classList.contains("hours-placeholder")) return;
      var block = document.createElement("div");
      block.className = "hours-special";
      var title = document.createElement("p");
      title.className = "hs-title";
      title.textContent = "Avvikande öppettider";
      var ul = document.createElement("ul");
      ul.className = "hs-list";
      days.forEach(function (d) {
        var li = document.createElement("li");
        li.setAttribute("data-date", d.date);
        if (d.hours) { li.setAttribute("data-open", d.hours.open); li.setAttribute("data-close", d.hours.close); }
        var day = document.createElement("span");
        day.className = "hs-day";
        day.textContent = d.label || d.date;
        var time = document.createElement("span");
        time.className = "hs-time";
        time.textContent = d.hours ? d.hours.open + "–" + d.hours.close : "Stängt";
        li.appendChild(day);
        li.appendChild(time);
        ul.appendChild(li);
      });
      block.appendChild(title);
      block.appendChild(ul);
      list.parentNode.insertBefore(block, list.nextSibling);
    });
  }
  /** Lined up with the week above it, however the page places that (centred in a card, to the right, full width). */
  function alignSpecial(block) {
    var list = block.previousElementSibling;
    if (!list || !list.classList.contains("hours-list") || !window.getComputedStyle) return;
    var cs = getComputedStyle(list), l = parseFloat(cs.marginLeft) || 0, r = parseFloat(cs.marginRight) || 0;
    block.style.maxWidth = cs.maxWidth;
    // "auto" margins come back as numbers: equal on both sides is centred, only on the left is to the right
    block.style.marginLeft = l > 0.5 && Math.abs(l - r) < 1 ? "auto" : l > 0.5 && r < 0.5 ? "auto" : "";
    block.style.marginRight = l > 0.5 && Math.abs(l - r) < 1 ? "auto" : "";
  }
  function wireSpecialDays() {
    var today = localIso(new Date()), todays = null;
    Array.prototype.forEach.call(document.querySelectorAll(".hours-special"), function (block) {
      alignSpecial(block);
      var shown = 0;
      Array.prototype.forEach.call(block.querySelectorAll("li[data-date]"), function (li) {
        var date = li.getAttribute("data-date");
        if (date < today) { li.parentNode.removeChild(li); return; }
        li.hidden = ++shown > 6;
        if (date === today) {
          li.classList.add("is-today");
          todays = { open: li.getAttribute("data-open"), close: li.getAttribute("data-close") };
        }
      });
      if (!shown) block.hidden = true;
    });
    if (!todays) return;
    // today's row in the week shows today's real hours
    Array.prototype.forEach.call(document.querySelectorAll(".hours-list li.is-today .hd-time"), function (t) {
      var li = t.parentNode;
      if (li.classList.contains("is-special")) return;
      li.classList.add("is-special");
      var parts = t.querySelectorAll("span");
      if (todays.open && parts.length === 2) { parts[0].textContent = todays.open; parts[1].textContent = todays.close; }
      else t.textContent = todays.open ? todays.open + "–" + todays.close : "Stängt";
    });
  }

  /**
   * Reviews block (2026-10-02, config/reviewsSection.ts): long verbatim
   * quotes are clamped with a "Läs mer" toggle (the full text is always in
   * the page), and a site built with an old sideways row shows columns.
   */
  function wireReviewsBlock() {
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    Array.prototype.forEach.call(document.querySelectorAll(".reviews-block"), function (block) {
      // The rows that move sideways are gone from the library (Edwin 2026-11-02). A site already built with one
      // shows its first three quotes as columns, without waiting for a rebuild.
      var sideways = block.querySelector(".rv-marquee, .rv-track, .rv-roll");
      if (sideways) {
        var quotes = Array.prototype.slice.call(sideways.querySelectorAll(".rv-item")).slice(0, 3);
        var cols = document.createElement("div");
        cols.className = "rv-cols";
        cols.style.setProperty("--rv-cols", String(quotes.length));
        quotes.forEach(function (it) { cols.appendChild(it); });
        sideways.parentNode.replaceChild(cols, sideways);
        block.classList.remove("is-marquee", "is-scroll");
        block.classList.add("is-columns");
        var oldArrows = block.querySelector(".rv-arrows");
        if (oldArrows) oldArrows.parentNode.removeChild(oldArrows);
      }
      Array.prototype.forEach.call(block.querySelectorAll(".rv-item blockquote"), function (q) {
        if (q.scrollHeight - q.clientHeight <= 4 || q.nextElementSibling && q.nextElementSibling.classList.contains("rv-more")) return;
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "rv-more";
        btn.textContent = "Läs mer";
        btn.setAttribute("aria-expanded", "false");
        btn.addEventListener("click", function () {
          var open = q.classList.toggle("is-open");
          btn.textContent = open ? "Visa mindre" : "Läs mer";
          btn.setAttribute("aria-expanded", String(open));
        });
        q.parentNode.insertBefore(btn, q.nextSibling);
      });
    });
  }

  /**
   * FAQ "menu" layout (F5, design review 2026-10-04): the questions become a
   * menu and the chosen answer is shown large beside it. The <details>
   * accordion in the page stays as the no-JS fallback (and is hidden once
   * this has run).
   */
  function wireFaqMenu() {
    Array.prototype.forEach.call(document.querySelectorAll(".faq-block.is-menu"), function (block) {
      // once only: init() called this twice (2026-12-04), so every menu FAQ showed two menus and two answers
      if (block.classList.contains("is-ready")) return;
      var list = block.querySelector(".faq-list");
      var items = list ? Array.prototype.slice.call(list.querySelectorAll(".faq-item")) : [];
      if (items.length < 2) return;
      var body = document.createElement("div");
      body.className = "faq-body";
      var menu = document.createElement("div");
      menu.className = "faq-menu";
      menu.setAttribute("role", "tablist");
      var panel = document.createElement("div");
      panel.className = "faq-panel";
      panel.setAttribute("role", "tabpanel");
      var buttons = items.map(function (d, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.setAttribute("role", "tab");
        b.textContent = d.querySelector("summary").textContent;
        b.addEventListener("click", function () { select(i); });
        menu.appendChild(b);
        return b;
      });
      function select(i) {
        buttons.forEach(function (b, k) { b.setAttribute("aria-selected", String(k === i)); });
        panel.textContent = "";
        var h = document.createElement("h3");
        h.textContent = items[i].querySelector("summary").textContent;
        var p = document.createElement("p");
        p.textContent = items[i].querySelector("p").textContent;
        panel.appendChild(h);
        panel.appendChild(p);
      }
      body.appendChild(menu);
      body.appendChild(panel);
      block.appendChild(body);
      block.classList.add("is-ready");
      select(0);
    });
  }

  function wireCountUp() {
    var els = document.querySelectorAll("[data-count-to]");
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!("IntersectionObserver" in window) || reduceMotion) {
      els.forEach(function (el) {
        var dec = parseInt(el.getAttribute("data-decimals") || "0", 10);
        el.textContent = parseFloat(el.getAttribute("data-count-to")).toFixed(dec);
      });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { countUp(entry.target); io.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    els.forEach(function (el) { io.observe(el); });
  }

  function wireReveal() {
    var els = document.querySelectorAll(".reveal");
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!("IntersectionObserver" in window) || reduceMotion) {
      els.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("is-visible"); io.unobserve(entry.target); }
      });
    }, { threshold: 0.15 });
    els.forEach(function (el) { io.observe(el); });
  }

  /**
   * Flow lines — the site's ambient "something is alive here" element,
   * added 2026-09-16 to replace the old blurred-gradient hero background
   * (explicitly rejected as "mossy colors blending together" — see the
   * luxury-clean/sharp-edges design bar). Deliberately built as a
   * site-kit component, NOT hand-authored SVG paths in the model's own
   * output: a fixed, once-debugged path generator + parallax mechanic
   * that every site shares, with the actual SHAPE/COLOR/SPEED seeded per
   * company (from data-seed, typically the company id) so sites never
   * look identical to each other despite sharing the same underlying
   * code — same "shared mechanism, per-company variation" pattern as
   * websiteAgent.ts's accentHueNudge. Zero extra model/API cost: this is
   * a static asset shipped with every site, same as the fonts.
   *
   * Markup contract: an empty `<svg class="flow-lines" data-seed="...">`
   * placed INSIDE `.hero`/`.name-pin-inner` (not elsewhere on the page —
   * see websiteAgent.ts's siteKitBlock) — this function populates it
   * entirely; nothing else should touch it. Scoped to the hero on purpose
   * (2026-09-16): a full-page version used to sit behind every section's
   * body text and read as noise competing with copy that needs reading;
   * keeping it to the one deliberate hero moment (alongside the
   * name-write scroll-pin) both fixes that and concentrates the "alive"
   * feeling where the page already draws the eye.
   */
  function seededRandom(seedStr) {
    var h = 0;
    for (var i = 0; i < seedStr.length; i++) h = (h * 31 + seedStr.charCodeAt(i)) >>> 0;
    return function () {
      h = (h * 1664525 + 1013904223) >>> 0;
      return h / 4294967296;
    };
  }

  // Parses #rgb/#rrggbb (the only forms this codebase's palettes ever use)
  // and rotates hue by ~50° for a complementary-but-related second color —
  // only used when the model's own CSS never declared --accent-2 at all
  // (a real second verified brand color, when one exists, always wins;
  // see websiteAgent.ts's accentTwoBlock).
  function complementaryColor(hex, hueShiftDeg) {
    var m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((hex || "").trim());
    if (!m) return null;
    var h6 = m[1].length === 3 ? m[1].split("").map(function (c) { return c + c; }).join("") : m[1];
    var r = parseInt(h6.slice(0, 2), 16) / 255, g = parseInt(h6.slice(2, 4), 16) / 255, b = parseInt(h6.slice(4, 6), 16) / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min, hue = 0, s = 0;
    if (d !== 0) {
      s = d / (1 - Math.abs(2 * l - 1));
      if (max === r) hue = ((g - b) / d) % 6;
      else if (max === g) hue = (b - r) / d + 2;
      else hue = (r - g) / d + 4;
      hue *= 60;
      if (hue < 0) hue += 360;
    }
    hue = (hue + hueShiftDeg) % 360;
    var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((hue / 60) % 2 - 1)), m2 = l - c / 2, rr, gg, bb;
    if (hue < 60) { rr = c; gg = x; bb = 0; } else if (hue < 120) { rr = x; gg = c; bb = 0; }
    else if (hue < 180) { rr = 0; gg = c; bb = x; } else if (hue < 240) { rr = 0; gg = x; bb = c; }
    else if (hue < 300) { rr = x; gg = 0; bb = c; } else { rr = c; gg = 0; bb = x; }
    var toHex = function (v) { return Math.round((v + m2) * 255).toString(16).padStart(2, "0"); };
    return "#" + toHex(rr) + toHex(gg) + toHex(bb);
  }

  // Catmull-Rom -> cubic Bezier: the ONLY way to thread a smooth curve
  // through a list of points with continuous tangents at every joint. The
  // previous version used one Q (quadratic) segment per point-pair with
  // the control point pinned to the PREVIOUS point's y — that has no
  // continuity across joints at all, which is exactly what read as
  // "buggy"/kinked corners instead of one soft, calm flowing line. This
  // is what real "flowing" curves need — never go back to a naive
  // point-to-point Q/L chain for this.
  function smoothPathFromPoints(points) {
    if (points.length < 2) return "";
    var d = "M" + points[0][0].toFixed(1) + "," + points[0][1].toFixed(1);
    for (var i = 0; i < points.length - 1; i++) {
      var p0 = points[i - 1] || points[i];
      var p1 = points[i];
      var p2 = points[i + 1];
      var p3 = points[i + 2] || p2;
      var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += " C" + c1x.toFixed(1) + "," + c1y.toFixed(1) + " " + c2x.toFixed(1) + "," + c2y.toFixed(1) + " " + p2[0].toFixed(1) + "," + p2[1].toFixed(1);
    }
    return d;
  }

  // A small family of restrained motifs, not just one sine-ish wave — the
  // seed picks between them so the pipeline keeps producing genuinely
  // different compositions within the same calm, structured "flow lines"
  // category rather than the same shape with different numbers plugged
  // in. Every motif still resolves to a plain point list handed to
  // smoothPathFromPoints() above, so they're all equally smooth.
  var FLOW_MOTIFS = [
    // Gentle rolling wave — gradual, few undulations, generous spacing.
    function wave(rand, baseY, amp) {
      var pts = [], x = -150;
      while (x < 1430) {
        pts.push([x, baseY + (rand() - 0.5) * amp]);
        x += 340 + rand() * 200;
      }
      return pts;
    },
    // One long, single bow across the whole width — the calmest motif,
    // just three points, curves through a single gentle apex.
    function arc(rand, baseY, amp) {
      var dir = rand() < 0.5 ? 1 : -1;
      return [
        [-150, baseY + amp * 0.4 * dir],
        [300, baseY - amp * 0.5 * dir],
        [640, baseY],
        [980, baseY + amp * 0.5 * dir],
        [1430, baseY - amp * 0.4 * dir],
      ];
    },
    // Barely-there diagonal drift with one soft bulge — the most minimal
    // motif, reads almost as a straight line at a gentle angle.
    function drift(rand, baseY, amp) {
      var tilt = (rand() - 0.5) * 90;
      return [
        [-150, baseY - tilt],
        [500, baseY - tilt * 0.3 + (rand() - 0.5) * amp * 0.6],
        [1430, baseY + tilt],
      ];
    },
  ];

  function buildFlowLine(rand, baseY, amp) {
    var motif = FLOW_MOTIFS[Math.floor(rand() * FLOW_MOTIFS.length)];
    return smoothPathFromPoints(motif(rand, baseY, amp));
  }

  function wireFlowLines() {
    var svg = document.querySelector(".flow-lines");
    if (!svg) return;
    // The model's markup is deliberately just the bare empty tag (see
    // websiteAgent.ts's siteKitBlock) — this owns the coordinate space
    // buildWavePath()'s numbers (x from -100..1400, y from 0..800) assume.
    svg.setAttribute("viewBox", "0 0 1280 800");
    svg.setAttribute("preserveAspectRatio", "none");
    var rand = seededRandom(svg.getAttribute("data-seed") || document.title || "aios");
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // --accent-2 fallback: only computed/applied when the model's own CSS
    // never set it (a real second verified brand color always takes
    // priority — see the comment above complementaryColor()).
    var rootStyle = getComputedStyle(document.documentElement);
    if (!rootStyle.getPropertyValue("--accent-2").trim()) {
      var accentHex = rootStyle.getPropertyValue("--accent").trim();
      var computed = complementaryColor(accentHex, 130 + rand() * 40);
      if (computed) document.documentElement.style.setProperty("--accent-2", computed);
    }

    var lineCount = 2 + Math.round(rand()); // 2 or 3
    var palette = ["var(--accent)", "var(--accent-2)", "var(--ink)"];
    var baseOpacity = [0.55, 0.5, 0.12];
    var svgNS = "http://www.w3.org/2000/svg";
    // sway: a bounded, per-line { amplitude, wavelength, phase } — NOT a
    // rate multiplied by raw scrollY. A flat rate*scrollY accumulates
    // forever on a long page (found 2026-09-16: lines visibly drifted
    // further and further from their drawn position, looking "off" the
    // longer you scrolled). Feeding scrollY through sin() instead keeps
    // every line oscillating within +/-amplitude px, forever, no matter
    // how far down the page you go — a calm continuous sway driven BY
    // scrolling, never a cumulative drift.
    var sway = [];
    for (var i = 0; i < lineCount; i++) {
      var baseY = 120 + (i * 680) / Math.max(1, lineCount - 1) + (rand() - 0.5) * 120;
      var amp = 60 + rand() * 90;
      var path = document.createElementNS(svgNS, "path");
      path.setAttribute("class", "flow-line");
      path.setAttribute("d", buildFlowLine(rand, baseY, amp));
      path.style.stroke = palette[i % palette.length];
      path.style.opacity = String(baseOpacity[i % baseOpacity.length] * (0.85 + rand() * 0.3));
      path.style.strokeWidth = (2 + rand() * 1.2).toFixed(1);
      svg.appendChild(path);
      sway.push({
        amplitude: 8 + rand() * 10, // px — small and cozy, never a big shift
        wavelength: 900 + rand() * 700, // px of scroll per full back-and-forth cycle
        phase: rand() * Math.PI * 2,
      });
    }

    if (reduceMotion) return; // static lines only, no scroll/mouse-driven transforms
    var lines = svg.querySelectorAll(".flow-line");
    var ticking = false;
    function update() {
      var y = window.scrollY || 0;
      lines.forEach(function (el, i) {
        var s = sway[i];
        var offset = Math.sin((y / s.wavelength) * Math.PI * 2 + s.phase) * s.amplitude;
        el.style.transform = "translateY(" + offset.toFixed(1) + "px)";
      });
      ticking = false;
    }
    update(); // paint the resting sway position immediately, don't wait for the first scroll event
    window.addEventListener("scroll", function () {
      if (!ticking) { window.requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    document.addEventListener("mousemove", function (e) {
      var relX = (e.clientX / window.innerWidth - 0.5) * 10;
      lines.forEach(function (el, i) { el.style.marginLeft = (relX * (i % 2 === 0 ? 1 : -1)) + "px"; });
    });
  }

  /**
   * Signature mark — a small decorative squiggle for OTHER sections (first
   * use: under the star rating in social proof) that deliberately reuses
   * flow-lines' own smoothPathFromPoints() + a seed DERIVED FROM THE SAME
   * company seed (just a different suffix) rather than an independent
   * random source. That's the whole mechanism for "different sections
   * feel like they belong together without an AI judgment call": every
   * section pulls its shape/color from the same per-company seed family,
   * so they're never actually independent — same idea the user and Edwin
   * described (a library of per-section 'wow' moments that get puzzled
   * together to fit each other), done by shared seeding + a shared visual
   * vocabulary (thin crisp accent-colored lines) rather than by asking a
   * model to judge which combination matches.
   */
  function paintSignatureMark(svg, seedSuffix) {
    svg.setAttribute("viewBox", "0 0 200 30");
    svg.setAttribute("preserveAspectRatio", "none");
    var rand = seededRandom((svg.getAttribute("data-seed") || document.title || "aios") + seedSuffix);
    var pts = [
      [-10, 15 + (rand() - 0.5) * 4],
      [65, 15 + (rand() - 0.5) * 16],
      [135, 15 + (rand() - 0.5) * 16],
      [210, 15 + (rand() - 0.5) * 4],
    ];
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("class", "flow-line");
    path.setAttribute("d", smoothPathFromPoints(pts));
    path.style.stroke = "var(--accent)";
    path.style.opacity = "0.65";
    path.style.strokeWidth = "2.5";
    svg.appendChild(path);
  }

  /**
   * Monogram badge (2026-09-30, "elegant_signature" design archetype) —
   * markup contract: `<a class="mono-badge" href="#boka" data-label="BOKA
   * TID" aria-label="Boka tid"></a>`, optionally `data-seed="..."` (falls
   * back to pageSeed() below, same shared-seed idea as the signature mark)
   * — this draws the ring, the repeating textPath label and the arrow
   * entirely; nothing else should touch it. Genuinely optional in the
   * model's markup (see site-kit.css's comment) — this just does nothing
   * if no `.mono-badge` exists on the page. Direction/duration are seeded
   * per company so badges don't all spin identically everywhere the
   * archetype is used, same "shared mechanism, per-company variation"
   * pattern as flow-lines' sway and accentHueNudge.
   */
  function wireMonoBadge() {
    document.querySelectorAll(".mono-badge").forEach(function (el, i) {
      if (el.querySelector("svg")) return; // already drawn (e.g. a re-init)
      var rand = seededRandom((el.getAttribute("data-seed") || pageSeed()) + "-badge-" + i);
      var label = (el.getAttribute("data-label") || "BOKA TID").trim();
      var ringId = "monoRing" + i + "-" + Math.floor(rand() * 1e6);
      var repeated = (label + " • ").repeat(3);
      var svgNS = "http://www.w3.org/2000/svg";
      var svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("viewBox", "0 0 120 120");
      svg.setAttribute("aria-hidden", "true");
      var defs = document.createElementNS(svgNS, "defs");
      var ring = document.createElementNS(svgNS, "path");
      ring.setAttribute("id", ringId);
      ring.setAttribute("d", "M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0");
      defs.appendChild(ring);
      svg.appendChild(defs);
      var text = document.createElementNS(svgNS, "text");
      var textPath = document.createElementNS(svgNS, "textPath");
      textPath.setAttributeNS("http://www.w3.org/1999/xlink", "href", "#" + ringId);
      textPath.setAttribute("href", "#" + ringId);
      textPath.textContent = repeated;
      text.appendChild(textPath);
      svg.appendChild(text);
      // Seeded, not random-on-every-load: same company always spins the
      // same way, only which company differs.
      svg.style.animationDuration = (14 + rand() * 8).toFixed(1) + "s";
      if (rand() < 0.5) svg.style.animationDirection = "reverse";
      el.appendChild(svg);
      if (!el.querySelector(".mono-badge-arrow")) {
        var arrow = document.createElement("span");
        arrow.className = "mono-badge-arrow";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "→";
        el.appendChild(arrow);
      }
    });
  }

  // The seed every auto-injected mark below shares (so they read as the
  // same signature as the hero's flow-lines) — reads the SAME data-seed
  // the model already put on .flow-lines rather than needing its own.
  function pageSeed() {
    var flow = document.querySelector(".flow-lines[data-seed]");
    return (flow && flow.getAttribute("data-seed")) || document.title || "aios";
  }

  function makeSignatureMarkSvg(seedSuffix) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "signature-mark");
    svg.setAttribute("data-seed", pageSeed());
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    paintSignatureMark(svg, seedSuffix);
    return svg;
  }

  /**
   * Auto-injected signature marks (2026-09-17) — no markup change needed
   * anywhere, in the model's prompt OR on any already-generated site: this
   * runs on every page load and adds the same small squiggle used under
   * the star rating to two more "peak" moments, entirely from site-kit.js
   * itself. Applies retroactively to every existing site the instant this
   * file is redeployed — no rebuild, no AI edit, no per-company patch.
   *
   * 1. Under the booking confirmation checkmark (.bd-success) — the LAST
   *    thing a visitor who just booked sees. Peak-end rule: the ending of
   *    an experience weighs as heavily in memory as its peak (the hero),
   *    so a fully static checkmark there was leaving that moment
   *    unfinished relative to the rest of the site.
   * (It used to add one under each price-list category heading too; removed
   * 2026-10-03 at the operator's request: no decorative lines in the
   * booking part, and with the category menu the headings are hidden, so
   * the squiggle sat on its own above the rows.)
   */
  function wireSignatureMark() {
    document.querySelectorAll(".signature-mark").forEach(function (svg) {
      paintSignatureMark(svg, "-mark");
    });

    document.querySelectorAll(".bd-success").forEach(function (host, i) {
      if (host.querySelector(".signature-mark")) return;
      var check = host.querySelector(".check");
      var mark = makeSignatureMarkSvg("-confirm-" + i);
      mark.style.margin = "0 auto 0.6rem";
      if (check && check.parentNode) check.insertAdjacentElement("afterend", mark);
      else host.insertBefore(mark, host.firstChild);
    });

  }

  function wireNameWrite() {
    var pin = document.querySelector(".name-pin");
    if (!pin) return;
    // Text mode (.name-write) and image/logo mode (.name-write-img .color)
    // are mutually exclusive — a page uses one or the other. See
    // websiteAgent.ts's siteKitBlock() for when each applies.
    var text = document.querySelector(".name-write");
    var img = document.querySelector(".name-write-img .color");
    var target = text || img;
    if (!target) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (text) text.style.setProperty("--fill", "100%");
      else img.style.clipPath = "inset(0 0% 0 0)";
      return;
    }
    // Purely scroll-position-driven (not time-based) so it's scrubbable —
    // scroll back up and it un-writes itself — and stays perfectly in sync
    // with .name-pin's own CSS height (100svh + 180px): once scrollY
    // passes 180, the fill is done AND the sticky pin releases at the same
    // instant, so scrolling never continues into the next section before
    // the name has finished writing in.
    //
    // Eased (quadratic ease-out, not cubic), not linear: a linear mapping
    // makes the very first bit of scrolling produce a fill percentage too
    // small to be visibly different from 0%, which reads as a dead zone
    // before anything happens — front-loading the curve fixes that. But
    // cubic front-loads AGGRESSIVELY: it reads as ~97% filled by 70% of
    // the scroll budget, so the pin stays locked for a further stretch
    // that LOOKS finished but still refuses to scroll — a second, opposite
    // dead zone (real user report on Ellesse, 2026-09-09; a first attempt
    // at fixing this by shortening the budget alone — 480px to 300px —
    // wasn't enough on its own). Quadratic front-loads more gently (~91%
    // filled at 70% of budget) so "looks done" and "actually released"
    // stay closer together, and the shorter 180px budget shrinks whatever
    // gap remains to a distance under one normal scroll gesture.
    window.addEventListener(
      "scroll",
      function () {
        var linear = Math.min(1, window.scrollY / 180);
        var eased = 1 - Math.pow(1 - linear, 2);
        if (text) {
          text.style.setProperty("--fill", eased * 100 + "%");
        } else {
          img.style.clipPath = "inset(0 " + (100 - eased * 100) + "% 0 0)";
        }
      },
      { passive: true }
    );
  }

  // Booking calendar + third-party widget handoff mockup. Each
  // `.booking-day` block carries a `data-day-label` (e.g. "Tisdag 26/8")
  // and contains `.slot-btn` buttons for that day; clicking an enabled one
  // opens the single shared #bdBackdrop modal (see site-kit.css) with that
  // day+time filled in. Purely illustrative — no request is ever sent
  // anywhere, nothing persists past a reload.
  function wireBooking() {
    var backdrop = document.getElementById("bdBackdrop");
    // A page using a REAL booking flow (the legacy always-visible
    // #bookingCal, or the newer per-service #bookingWidget — see below) owns
    // the SAME #bdBackdrop modal for real — this mockup wiring must not
    // also attach to it, or a click on "Bekräfta bokning" would both
    // actually POST the booking AND get its success text overwritten by
    // this function's fake confirm handler.
    if (!backdrop || document.getElementById("bookingCal") || document.getElementById("bookingWidget")) return;
    var slotLine = document.getElementById("bdSlotLine");
    var nameInput = document.getElementById("bdName");
    var phoneInput = document.getElementById("bdPhone");
    var closeBtn = document.getElementById("bdClose");
    var confirmBtn = document.getElementById("bdConfirm");
    var successLine = document.getElementById("bdSuccessLine");
    var selectedBtn = null;
    var selectedLabel = null;

    function open(label) {
      backdrop.classList.remove("is-done");
      if (slotLine) slotLine.textContent = label;
      if (nameInput) nameInput.value = "";
      if (phoneInput) phoneInput.value = "";
      backdrop.classList.add("is-open");
    }
    function close() {
      backdrop.classList.remove("is-open");
      if (selectedBtn) { selectedBtn.classList.remove("is-selected"); selectedBtn = null; }
    }

    document.querySelectorAll(".booking-day").forEach(function (day) {
      var dayLabel = day.getAttribute("data-day-label") || "";
      day.querySelectorAll(".slot-btn:not(:disabled)").forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (selectedBtn) selectedBtn.classList.remove("is-selected");
          btn.classList.add("is-selected");
          selectedBtn = btn;
          selectedLabel = (dayLabel + " kl. " + btn.textContent).trim();
          open(selectedLabel);
        });
      });
    });

    if (closeBtn) closeBtn.addEventListener("click", close);
    closeOnOutsideClick(backdrop, close);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && backdrop.classList.contains("is-open")) close();
    });
    if (confirmBtn) {
      // This flow only ever pretends, whatever the page says.
      markModalAsDemo(backdrop, confirmBtn);
      confirmBtn.addEventListener("click", function () {
        if (successLine) successLine.textContent = demoDoneLine();
        backdrop.classList.add("is-done");
      });
    }
  }

  // Toggles .is-scrolled on the page's own `.site-header` once the visitor
  // has scrolled past a small threshold — this is what lets the header be
  // `position: fixed` + transparent at the very top (required for
  // .name-pin, see site-kit.css) while still becoming a solid, readable
  // bar once real content has scrolled underneath it. No-ops if the page
  // has no `.site-header`.
  function wireHeaderScrollState() {
    var header = document.querySelector(".site-header");
    if (!header) return;
    function update() {
      header.classList.toggle("is-scrolled", window.scrollY > 40);
    }
    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  // ============================================================
  // Shared date/week helpers used by BOTH booking UIs below (the legacy
  // always-visible calendar and the newer per-service popup) — kept in one
  // place so a fix to "how a week range is computed" can't accidentally
  // apply to one and not the other.
  // ============================================================
  var WEEKDAY_SHORT = ["Sön", "Mån", "Tis", "Ons", "Tor", "Fre", "Lör"];
  var MONTHS_SHORT = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
  var MONTHS_LONG = ["Januari", "Februari", "Mars", "April", "Maj", "Juni", "Juli", "Augusti", "September", "Oktober", "November", "December"];

  function pad2(n) { return n < 10 ? "0" + n : "" + n; }
  function isoDate(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }

  function startOfWeek(offset) {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    var day = d.getDay();
    var mondayDiff = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + mondayDiff + offset * 7);
    return d;
  }

  function fmtRange(monday) {
    var sunday = new Date(monday);
    sunday.setDate(sunday.getDate() + 6);
    if (monday.getMonth() === sunday.getMonth()) {
      return monday.getDate() + "–" + sunday.getDate() + " " + MONTHS_SHORT[monday.getMonth()];
    }
    return monday.getDate() + " " + MONTHS_SHORT[monday.getMonth()] + " – " + sunday.getDate() + " " + MONTHS_SHORT[sunday.getMonth()];
  }

  function isoWeekNumber(date) {
    var d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  }

  /** "Vecka 40" as the headline with the date range under it; the year is
   * added once the week reaches into next year. */
  function setRangeLabel(el, monday) {
    if (!el) return;
    el.innerHTML = "";
    var num = document.createElement("span");
    num.className = "wk-num";
    num.textContent = "Vecka " + isoWeekNumber(monday);
    var sub = document.createElement("span");
    sub.className = "wk-sub";
    var sunday = new Date(monday);
    sunday.setDate(sunday.getDate() + 6);
    sub.textContent = fmtRange(monday) + (sunday.getFullYear() !== new Date().getFullYear() ? " " + sunday.getFullYear() : "");
    el.appendChild(num);
    el.appendChild(sub);
  }

  /**
   * Demo mode (2026-09-17) — the booking UI's default state, and the whole
   * reason it is: a generated site is shown to a PROSPECT (or just previewed
   * by the agency) long before it's the business's real, live, "actually
   * bookable" website — at that stage there is no publicly-reachable
   * backend for a real visitor's browser to hit (see the bookingApiBase()
   * comment in websiteAgent.ts), and more importantly there SHOULDN'T be
   * one yet: nothing should actually get booked from a demo. Real feedback:
   * a prospect clicking "Boka" on the public demo link just hit a dead
   * network call and got nowhere, looking completely broken — and even
   * once the network problem is fixed, a demo silently creating REAL
   * booking rows would be its own bug.
   *
   * So every generated site defaults to demo mode (nothing sent, nothing
   * persisted) UNLESS the booking root element
   * carries `data-live="true"` — a deliberate, human, later flip (set once
   * the business is actually operating for real, e.g. via the portal) that
   * this file otherwise never sets on its own. Demo mode is not a
   * degraded/error state — it's the same interaction, same choreography,
   * same two example staff (Anna, Sebastian — the same pair
   * tutorialVideo.ts already uses, so the tutorial and the live demo site
   * always tell the same story) — just answered locally instead of over
   * the network.
   *
   * Since 2026-12-23 the popup's demo READS the salon's own people, hours,
   * free times and lengths from the server, like the live one (Edwin, on a
   * demo with Anna, Sebastian and five times a day: "tiderna stämmer inte,
   * jag vill ändå att de ska visa ganska korrekt"). It still sends nothing.
   * The example below is what is left when there is nothing to read: no
   * answer, no staff, no open day, or the sales film (#film).
   */
  var DEMO_STAFF = [
    { id: "demo-staff-anna", name: "Anna", title: "Personal" },
    { id: "demo-staff-sebastian", name: "Sebastian", title: "Personal" },
  ];

  // A handful of plausible, always-available weekday slots — deterministic,
  // never fabricated as "verified real availability" (the UI around this
  // never claims otherwise while in demo mode), just enough to make the
  // flow feel real. Closed Sundays (matches the vast majority of the
  // businesses this system serves) so the grid still shows a realistic
  // shape, not "open every day forever".
  // Demo bookings, kept per browser tab so a booked time and every slot
  // overlapping its duration disappear from the grid like real ones would
  // (the grid re-renders every 8s and on reopen, so disabling the clicked
  // button alone is lost). Same half-open [start, start+duration) overlap
  // rule as the server's computeAvailableSlots.
  var DEMO_BOOKED_KEY = "aiosDemoBookings";
  var demoBookings = [];
  try { demoBookings = JSON.parse(sessionStorage.getItem(DEMO_BOOKED_KEY) || "[]") || []; } catch (e) { demoBookings = []; }
  function hmToMin(hm) { var p = hm.split(":"); return parseInt(p[0], 10) * 60 + parseInt(p[1], 10); }
  function markDemoBooked(dateStr, time, staffId, durationMinutes) {
    demoBookings.push({ date: dateStr, start: hmToMin(time), minutes: durationMinutes || 30, staff: staffId || "" });
    try { sessionStorage.setItem(DEMO_BOOKED_KEY, JSON.stringify(demoBookings)); } catch (e) {}
  }
  function overlapsDemoBooking(dateStr, startMin, durationMinutes, staffId) {
    var endMin = startMin + (durationMinutes || 30);
    return demoBookings.some(function (b) {
      return b.date === dateStr && b.staff === (staffId || "") && startMin < b.start + b.minutes && b.start < endMin;
    });
  }

  function demoSlotsForDate(dateStr, staffId, durationMinutes) {
    var d = new Date(dateStr + "T00:00:00");
    if (d.getDay() === 0) return [];
    var all = ["10:00", "11:30", "13:00", "14:30", "16:00"].filter(function (t) {
      return !overlapsDemoBooking(dateStr, hmToMin(t), durationMinutes, staffId);
    });
    if (dateStr !== isoDate(new Date())) return all;
    var now = new Date();
    var nowMinutes = now.getHours() * 60 + now.getMinutes();
    return all.filter(function (t) {
      var hm = t.split(":");
      return parseInt(hm[0], 10) * 60 + parseInt(hm[1], 10) > nowMinutes + 30;
    });
  }

  /**
   * Renders 7 day-columns of slot buttons into `grid`, given a `perDay`
   * map ({dateStr: [times]}, already duration-aware from the availability
   * API — see config/availability.ts's computeAvailableSlots). `onPick(dateStr,
   * time, btn)` fires when an enabled slot is clicked. Shared by the legacy
   * calendar and the popup so a fix to how "today"/"fullbokat"/disabled
   * slots render only has to happen in one place.
   */
  function renderAvailabilityGrid(grid, days, perDay, onPick, closedDays) {
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var totalOpenSlots = 0;

    grid.innerHTML = "";
    days.forEach(function (d) {
      var dateStr = isoDate(d);
      var col = document.createElement("div");
      col.className = "booking-cal-day" + (dateStr === isoDate(today) ? " is-today" : "");

      var head = document.createElement("div");
      head.className = "booking-cal-day-head";
      head.innerHTML = "<span class=\"wd\">" + WEEKDAY_SHORT[d.getDay()] + "</span><span class=\"dt\">" + d.getDate() + "</span>";
      col.appendChild(head);

      var slotsWrap = document.createElement("div");
      slotsWrap.className = "booking-cal-slots";
      var slots = perDay[dateStr] || [];
      var isPast = d < today;

      if (slots.length === 0) {
        var full = document.createElement("span");
        full.className = "booking-cal-closed";
        var closedLabel = closedDays && closedDays[dateStr];
        full.textContent = closedLabel ? (typeof closedLabel === "string" ? closedLabel : "Stängt") : "Fullbokat";
        slotsWrap.appendChild(full);
      } else {
        slots.forEach(function (time) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "slot-btn";
          btn.textContent = time;
          if (isPast) {
            btn.disabled = true;
          } else {
            totalOpenSlots++;
            btn.addEventListener("click", function () { onPick(dateStr, time, btn); });
          }
          slotsWrap.appendChild(btn);
        });
      }
      col.appendChild(slotsWrap);
      grid.appendChild(col);
    });
    return totalOpenSlots;
  }

  /**
   * The single shared #bdBackdrop confirmation modal (name/phone + submit)
   * — used by whichever booking UI is present on the page. Created once in
   * init() and handed to both, so there is exactly one click handler on
   * #bdConfirm ever, regardless of which booking UI(s) exist on a given
   * page. Returns null if the page has no #bdBackdrop at all.
   */
  /** Closes an overlay only when the press both started and ended on the
   * backdrop itself; a press that starts inside the dialog and is released
   * outside it (e.g. a slightly dragged click) no longer closes it. */
  function closeOnOutsideClick(backdropEl, close) {
    var pressedOnBackdrop = false;
    backdropEl.addEventListener("pointerdown", function (e) { pressedOnBackdrop = e.target === backdropEl; });
    backdropEl.addEventListener("click", function (e) {
      if (e.target === backdropEl && pressedOnBackdrop) close();
      pressedOnBackdrop = false;
    });
  }

  /** Swedish numbers (07x…, 08…, +46…/0046…) or any international +number.
   * Same rule as the server's check in bookings.ts. */
  function isValidPhone(raw) {
    var s = String(raw || "").replace(/[\s\-().\/]/g, "");
    if (/^\+46/.test(s)) s = "0" + s.slice(3).replace(/^0/, "");
    else if (/^0046/.test(s)) s = "0" + s.slice(4).replace(/^0/, "");
    return /^0\d{7,9}$/.test(s) || /^\+\d{7,15}$/.test(s);
  }

  /**
   * Phone field with a fixed "+46" in front: the visitor types the rest and
   * it's grouped as they go (70 123 45 67, or 8 658 33 08 for Stockholm).
   * A typed/pasted leading 0, +46 or 0046 is absorbed. Starting with "+"
   * and another country code switches to a plain international field.
   */
  function wirePhoneInput(input) {
    var wrap = document.createElement("div");
    wrap.className = "bd-phone-wrap";
    var prefix = document.createElement("span");
    prefix.className = "bd-phone-prefix";
    prefix.textContent = "+46";
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(prefix);
    wrap.appendChild(input);
    input.setAttribute("autocomplete", "tel");
    input.setAttribute("inputmode", "tel");
    input.placeholder = "70 123 45 67";

    function national(v) {
      var s = v.replace(/[^\d+]/g, "");
      if (s.indexOf("+46") === 0) s = s.slice(3);
      else if (s.indexOf("0046") === 0) s = s.slice(4);
      return s.replace(/\D/g, "").replace(/^0+/, "").slice(0, 9);
    }
    function group(d) {
      var parts = d.charAt(0) === "8"
        ? [d.slice(0, 1), d.slice(1, 4), d.slice(4, 6), d.slice(6, 9)]
        : [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)];
      return parts.filter(Boolean).join(" ");
    }

    input.addEventListener("input", function () {
      var v = input.value;
      var t = v.trim();
      if (t === "+" || t === "+4") { wrap.classList.remove("is-intl"); return; }
      if (t.charAt(0) === "+" && t.indexOf("+46") !== 0) { wrap.classList.add("is-intl"); return; }
      wrap.classList.remove("is-intl");
      var caret = input.selectionStart == null ? v.length : input.selectionStart;
      var digitsBefore = national(v.slice(0, caret)).length;
      var formatted = group(national(v));
      input.value = formatted;
      var pos = 0, seen = 0;
      while (pos < formatted.length && seen < digitsBefore) { if (/\d/.test(formatted.charAt(pos))) seen++; pos++; }
      try { input.setSelectionRange(pos, pos); } catch (e) {}
    });

    return {
      value: function () {
        return wrap.classList.contains("is-intl") ? input.value.replace(/[^\d+]/g, "") : "+46" + national(input.value);
      },
      reset: function () { input.value = ""; wrap.classList.remove("is-intl"); },
    };
  }

  // A demo must never read like a real booking (2026-11-07): a real customer on a demo site saw "Din tid är bokad"
  // though nothing was saved anywhere, and the salon never heard of it.
  var DEMO_NOTE = "Exempel: det här är en demo av hemsidan. Ingen tid bokas och inget skickas.";
  var DEMO_CONFIRM_LABEL = "Visa exempel på bekräftelse";
  function salonPhone() {
    var tel = document.querySelector('a[href^="tel:"]');
    return tel ? (tel.textContent || "").trim() : "";
  }
  function demoContactLine() {
    var number = salonPhone();
    return number ? "Vill du boka? Ring salongen på " + number + "." : "Vill du boka? Kontakta salongen direkt.";
  }

  // The booking system being slow or down must show up as exactly that (2026-11-07). A failed or hanging request used
  // to look like "Inga lediga tider" (or a calendar that offered every time), or load for ever, and the customer left
  // without ringing the salon.
  var API_TIMEOUT_MS = 7000;
  var QUICK_TIMEOUT_MS = 3000; // "first free week" only decides which week to open on, so it never holds the calendar back long
  var BOOKING_TIMEOUT_MS = 20000;
  // The salon's subscription has ended (backend config/subscription.ts, 2026-12-08): the page stays, but every way to
  // book becomes the salon's phone number. Set from site-data's phoneOnly before the booking is wired.
  var bookingByPhoneOnly = false;
  function phoneOnlyText() {
    var number = salonPhone();
    return number ? "Ring salongen på " + number + " så bokar de en tid åt dig." : "Kontakta salongen direkt så bokar de en tid åt dig.";
  }
  function bookingDownText() {
    if (bookingByPhoneOnly) return phoneOnlyText();
    var number = salonPhone();
    return "Bokningen fungerar inte just nu. " + (number ? "Ring salongen på " + number + " så hjälper de dig." : "Kontakta salongen direkt så hjälper de dig.");
  }
  // After a booking request that got no answer the booking may still have gone through: a second try would then look
  // like "taken by someone else", so the customer is told to check before trying again.
  function bookingUnconfirmedText() {
    var number = salonPhone();
    return "Vi kunde inte bekräfta bokningen. Den kan ändå ha gått igenom, så titta efter ett bekräftelsemejl innan du försöker igen" + (number ? " eller ring salongen på " + number + "." : ".");
  }
  // fetch that gives up after `ms`. An answer of any kind resolves; callers decide what a bad status means.
  function apiFetch(url, options, ms) {
    return new Promise(function (resolve, reject) {
      var finished = false;
      var ctl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () {
        if (finished) return;
        finished = true;
        if (ctl) { try { ctl.abort(); } catch (e) {} }
        reject(new Error("timeout"));
      }, ms || API_TIMEOUT_MS);
      var opts = {};
      Object.keys(options || {}).forEach(function (k) { opts[k] = options[k]; });
      if (ctl) opts.signal = ctl.signal;
      fetch(url, opts).then(
        function (r) { if (finished) return; finished = true; clearTimeout(timer); resolve(r); },
        function (e) { if (finished) return; finished = true; clearTimeout(timer); reject(e); }
      );
    });
  }
  // A read: anything but a good answer is a failure, never an empty list.
  function apiJson(url, ms) {
    return apiFetch(url, undefined, ms).then(function (r) {
      if (!r.ok) throw new Error("http " + r.status);
      return r.json();
    });
  }
  function downNote(retry) {
    var box = document.createElement("div");
    box.className = "bf-down";
    box.setAttribute("role", "alert");
    var text = document.createElement("p");
    text.textContent = bookingDownText();
    box.appendChild(text);
    var again = document.createElement("button");
    again.type = "button";
    again.className = "chip-link-btn";
    again.textContent = "Försök igen";
    again.addEventListener("click", retry);
    box.appendChild(again);
    return box;
  }
  function demoDoneLine() {
    return "Ingen tid har bokats: det här var ett exempel. " + demoContactLine();
  }
  // The older #bdBackdrop modal: its check mark and "Vi ser fram emot ditt besök" are in the page's own HTML.
  function markModalAsDemo(backdrop, confirmBtn) {
    var note = document.createElement("p");
    note.className = "bf-demo-note";
    note.textContent = DEMO_NOTE;
    if (confirmBtn.parentNode) confirmBtn.parentNode.insertBefore(note, confirmBtn);
    confirmBtn.textContent = DEMO_CONFIRM_LABEL;
    backdrop.querySelectorAll(".bd-success .check, .bd-success .fine").forEach(function (n) { n.hidden = true; n.style.display = "none"; });
  }

  function createConfirmModal(apiBase, companyId, isLive) {
    var backdrop = document.getElementById("bdBackdrop");
    if (!backdrop) return null;
    var slotLine = document.getElementById("bdSlotLine");
    var nameInput = document.getElementById("bdName");
    var phoneInput = document.getElementById("bdPhone");
    var closeBtn = document.getElementById("bdClose");
    var confirmBtn = document.getElementById("bdConfirm");
    var successLine = document.getElementById("bdSuccessLine");
    var pending = null; // { label, dateStr, timeLabel, staffId, serviceIds, serviceLabel, durationMinutes, btn, onDone }
    var confirmLabel = isLive ? "Bekräfta bokning" : DEMO_CONFIRM_LABEL;
    if (!isLive && confirmBtn) markModalAsDemo(backdrop, confirmBtn);

    // Sites built before first/last name were split only have one "Namn"
    // field (#bdName): relabel it Förnamn and add Efternamn right after it.
    var lastNameInput = document.getElementById("bdLastName");
    if (nameInput && !lastNameInput) {
      var nameLabel = document.querySelector('label[for="bdName"]');
      if (nameLabel) nameLabel.textContent = "Förnamn";
      var lastField = document.createElement("div");
      lastField.className = "bd-field";
      var lastLabel = document.createElement("label");
      lastLabel.setAttribute("for", "bdLastName");
      lastLabel.textContent = "Efternamn";
      lastNameInput = document.createElement("input");
      lastNameInput.id = "bdLastName";
      lastNameInput.type = "text";
      lastField.appendChild(lastLabel);
      lastField.appendChild(lastNameInput);
      var nameField = nameInput.closest(".bd-field") || nameInput;
      nameField.parentNode.insertBefore(lastField, nameField.nextSibling);
    }
    if (nameInput) nameInput.setAttribute("autocomplete", "given-name");
    if (lastNameInput) lastNameInput.setAttribute("autocomplete", "family-name");
    var phone = phoneInput ? wirePhoneInput(phoneInput) : null;
    var formError = document.getElementById("bdError");
    if (!formError && confirmBtn) {
      formError = document.createElement("p");
      formError.id = "bdError";
      formError.className = "bd-error";
      formError.setAttribute("role", "alert");
      formError.hidden = true;
      confirmBtn.parentNode.insertBefore(formError, confirmBtn);
    }

    function showFormError(message, input) {
      [nameInput, lastNameInput, phoneInput].forEach(function (i) { if (i) i.removeAttribute("aria-invalid"); });
      if (!formError) return;
      formError.textContent = message || "";
      formError.hidden = !message;
      if (input) { input.setAttribute("aria-invalid", "true"); input.focus(); }
    }

    function validateForm() {
      var first = nameInput ? nameInput.value.trim() : "";
      var last = lastNameInput ? lastNameInput.value.trim() : "";
      if (!/\p{L}/u.test(first)) return { message: "Fyll i ditt förnamn.", input: nameInput };
      if (!/\p{L}/u.test(last)) return { message: "Fyll i ditt efternamn.", input: lastNameInput };
      if (!isValidPhone(phone ? phone.value() : "")) return { message: "Fyll i ett giltigt telefonnummer, t.ex. 70 123 45 67.", input: phoneInput };
      return null;
    }

    function isOpen() { return backdrop.classList.contains("is-open"); }

    function open(details) {
      pending = details;
      backdrop.classList.remove("is-done");
      if (slotLine) slotLine.textContent = details.label;
      if (nameInput) nameInput.value = "";
      if (lastNameInput) lastNameInput.value = "";
      if (phone) phone.reset();
      showFormError("");
      if (confirmBtn) { confirmBtn.disabled = false; confirmBtn.textContent = confirmLabel; }
      backdrop.classList.add("is-open");
    }
    function close() { backdrop.classList.remove("is-open"); }

    if (closeBtn) closeBtn.addEventListener("click", close);
    closeOnOutsideClick(backdrop, close);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen()) close(); });

    if (confirmBtn) {
      confirmBtn.addEventListener("click", function () {
        if (!pending) return;
        var invalid = validateForm();
        if (invalid) { showFormError(invalid.message, invalid.input); return; }
        showFormError("");
        confirmBtn.disabled = true;
        confirmBtn.textContent = "Bokar…";
        if (!isLive) {
          // Demo mode — see the comment above demoSlotsForDate(). Same
          // pacing as the real path (a brief "Bokar…" beat) but nothing is
          // ever sent anywhere or persisted.
          setTimeout(function () {
            markDemoBooked(pending.dateStr, pending.timeLabel, pending.staffId, pending.durationMinutes);
            backdrop.classList.add("is-done");
            if (successLine) successLine.textContent = demoDoneLine();
            if (pending.btn) pending.btn.disabled = true;
            if (pending.onDone) pending.onDone(true);
          }, 500);
          return;
        }
        apiFetch(apiBase + "/bookings/" + companyId, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bookingDate: pending.dateStr,
            timeLabel: pending.timeLabel,
            staffId: pending.staffId || undefined,
            serviceIds: pending.serviceIds && pending.serviceIds.length ? pending.serviceIds : undefined,
            serviceLabel: pending.serviceLabel || undefined,
            durationMinutes: pending.durationMinutes || undefined,
            customerName: (nameInput ? nameInput.value.trim() : "") + " " + (lastNameInput ? lastNameInput.value.trim() : ""),
            customerPhone: phone ? phone.value() : "",
          }),
        }, BOOKING_TIMEOUT_MS)
          .then(function (r) { return r.json().then(function (body) { return { ok: r.ok, status: r.status, body: body }; }); })
          .then(function (res) {
            if (res.status >= 500) {
              confirmBtn.disabled = false;
              confirmBtn.textContent = confirmLabel;
              showFormError(bookingUnconfirmedText());
              return;
            }
            if (res.status === 400) {
              confirmBtn.disabled = false;
              confirmBtn.textContent = "Bekräfta bokning";
              showFormError(res.body.error || "Kontrollera uppgifterna och försök igen.");
              return;
            }
            backdrop.classList.add("is-done");
            if (res.ok) {
              if (successLine) successLine.textContent = "Bokat: " + pending.label;
              if (pending.btn) pending.btn.disabled = true;
            } else {
              if (successLine) successLine.textContent = res.body.error || "Kunde inte boka den tiden.";
            }
            if (pending.onDone) pending.onDone(res.ok);
          })
          .catch(function () {
            confirmBtn.disabled = false;
            confirmBtn.textContent = confirmLabel;
            showFormError(bookingUnconfirmedText());
          });
      });
    }

    return { open: open, isOpen: isOpen };
  }

  // ============================================================
  // Rolling booking calendar (2026-09-09) — replaces the old per-site
  // hardcoded BOOKING_DAYS approach (specific dates written once by the
  // model at generation time, which silently go stale and once caused a
  // real weekday-mislabeling bug). This version is driven by a RECURRING
  // WEEKLY schedule (which weekdays/hours the business is open — real,
  // verified data, never fabricated) and computes actual calendar dates
  // itself, every time the page loads — so it never goes out of date, and
  // "next/previous week" is just a small offset, not new fictional data.
  //
  // LEGACY as of 2026-09-10 — a newly generated site uses the per-service
  // #bookingWidget below instead (opened from a "Boka" button on each price-
  // list item, not an always-visible week grid). This function is kept
  // only so an already-generated site with the old always-visible
  // #bookingCal markup keeps working unmodified until it's regenerated.
  //
  // Expected markup (see websiteAgent.ts's siteKitBlock()):
  //   <section id="bookingCal" data-company-id="..." data-api-base="...">
  //     <script type="application/json" id="bookingSchedule">
  //       {"slotMinutes":30,"weekly":{"1":{"open":"10:00","close":"18:00"},...,"0":null}}
  //     </script>
  //     <div class="booking-cal-head">
  //       <button class="booking-cal-nav" data-dir="-1">‹</button>
  //       <span class="booking-cal-range" id="bookingCalRange"></span>
  //       <button class="booking-cal-nav" data-dir="1">›</button>
  //     </div>
  //     <div class="booking-cal-grid" id="bookingCalGrid"></div>
  //   </section>
  //   ...plus the same #bdBackdrop confirmation modal (bdSlotLine/bdName/
  //   bdPhone/bdConfirm/bdClose/bdSuccessLine).
  //
  // `weekly` keys are JS's own getDay() convention: 0=Sön ... 6=Lör, value
  // either null (closed) or {open,close} in "HH:MM".
  function wireBookingCalendar(confirmModal) {
    var root = document.getElementById("bookingCal");
    if (!root || !confirmModal) return;
    var scheduleEl = document.getElementById("bookingSchedule");
    if (!scheduleEl) return;

    var schedule;
    try { schedule = JSON.parse(scheduleEl.textContent); } catch (e) { return; }
    var companyId = root.getAttribute("data-company-id");
    var apiBase = root.getAttribute("data-api-base") || "";
    var slotMinutes = schedule.slotMinutes || 30;
    var weekly = schedule.weekly || {};

    var grid = document.getElementById("bookingCalGrid");
    var rangeLabel = document.getElementById("bookingCalRange");
    var navBtns = root.querySelectorAll(".booking-cal-nav");
    var weekOffset = 0;

    // Staff/service pickers — OPTIONAL markup. A page built before multi-
    // staff/duration-aware scheduling existed (or one that only ever needs
    // a single default resource) simply won't have these elements, and
    // everything below falls back to the original fixed-slotMinutes grid
    // exactly as before.
    var serviceSelect = document.getElementById("bookingServiceSelect");
    var staffSelect = document.getElementById("bookingStaffSelect");
    var nextAvailEl = document.getElementById("bookingCalNextAvail");
    var services = [];
    var selectedStaffId = null;

    function selectedDurationMinutes() {
      if (!serviceSelect || !serviceSelect.value) return slotMinutes;
      var svc = services.filter(function (s) { return s.id === serviceSelect.value; })[0];
      return svc ? svc.duration_minutes : slotMinutes;
    }
    function selectedServiceIds() {
      return serviceSelect && serviceSelect.value ? [serviceSelect.value] : [];
    }

    function loadStaffAndServices() {
      var tasks = [];
      if (staffSelect) {
        tasks.push(
          fetch(apiBase + "/bookings/" + companyId + "/staff")
            .then(function (r) { return r.json(); })
            .then(function (rows) {
              staffSelect.innerHTML = "";
              (rows || []).forEach(function (s) {
                var opt = document.createElement("option");
                opt.value = s.id;
                opt.textContent = s.name + (s.title ? " — " + s.title : "");
                staffSelect.appendChild(opt);
              });
              selectedStaffId = rows && rows[0] ? rows[0].id : null;
              staffSelect.style.display = rows && rows.length > 1 ? "" : "none";
              staffSelect.addEventListener("change", function () { selectedStaffId = staffSelect.value; render(); });
            })
            .catch(function () {})
        );
      }
      if (serviceSelect) {
        tasks.push(
          fetch(apiBase + "/bookings/" + companyId + "/services")
            .then(function (r) { return r.json(); })
            .then(function (rows) {
              services = rows || [];
              serviceSelect.innerHTML = "";
              services.forEach(function (s) {
                var opt = document.createElement("option");
                opt.value = s.id;
                opt.textContent = s.name + " (" + s.duration_minutes + " min, " + s.price_label + ")";
                serviceSelect.appendChild(opt);
              });
              serviceSelect.style.display = services.length > 0 ? "" : "none";
              serviceSelect.addEventListener("change", render);
            })
            .catch(function () {})
        );
      }
      return Promise.all(tasks);
    }

    function slotsForDay(dayOfWeek) {
      var hours = weekly[String(dayOfWeek)];
      if (!hours) return [];
      var openParts = hours.open.split(":").map(Number);
      var closeParts = hours.close.split(":").map(Number);
      var startMin = openParts[0] * 60 + openParts[1];
      var endMin = closeParts[0] * 60 + closeParts[1];
      var out = [];
      for (var t = startMin; t + slotMinutes <= endMin; t += slotMinutes) {
        out.push(pad2(Math.floor(t / 60)) + ":" + pad2(t % 60));
      }
      return out;
    }

    function onPick(dateStr, timeLabel, btn) {
      var d = new Date(dateStr + "T00:00:00");
      confirmModal.open({
        label: WEEKDAY_SHORT[d.getDay()] + " " + d.getDate() + " " + MONTHS_SHORT[d.getMonth()] + ", kl. " + timeLabel,
        dateStr: dateStr,
        timeLabel: timeLabel,
        staffId: selectedStaffId,
        serviceIds: selectedServiceIds(),
        btn: btn,
        onDone: function (ok) { if (!ok) render(); }, // someone else just took it — refresh so the grid reflects reality
      });
    }

    function renderGridLegacy(days, taken) {
      var today = new Date();
      today.setHours(0, 0, 0, 0);
      grid.innerHTML = "";
      days.forEach(function (d) {
        var dateStr = isoDate(d);
        var col = document.createElement("div");
        col.className = "booking-cal-day" + (dateStr === isoDate(today) ? " is-today" : "");
        var head = document.createElement("div");
        head.className = "booking-cal-day-head";
        head.innerHTML = "<span class=\"wd\">" + WEEKDAY_SHORT[d.getDay()] + "</span><span class=\"dt\">" + d.getDate() + "</span>";
        col.appendChild(head);
        var slotsWrap = document.createElement("div");
        slotsWrap.className = "booking-cal-slots";
        var slots = slotsForDay(d.getDay());
        var isPast = d < today;
        var dayIsOpen = !!weekly[String(d.getDay())];
        if (slots.length === 0 && !dayIsOpen) {
          var closed = document.createElement("span");
          closed.className = "booking-cal-closed";
          closed.textContent = "Stängt";
          slotsWrap.appendChild(closed);
        } else {
          slots.forEach(function (time) {
            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = "slot-btn";
            btn.textContent = time;
            if (isPast || (taken && taken[dateStr + "|" + time])) {
              btn.disabled = true;
            } else {
              btn.addEventListener("click", function () { onPick(dateStr, time, btn); });
            }
            slotsWrap.appendChild(btn);
          });
        }
        col.appendChild(slotsWrap);
        grid.appendChild(col);
      });
    }

    function showNextAvailable(fromDateStr) {
      if (!nextAvailEl) return;
      nextAvailEl.style.display = "";
      nextAvailEl.innerHTML = "";
      var link = document.createElement("button");
      link.type = "button";
      link.className = "chip-link-btn";
      link.textContent = "Visa nästa lediga tid";
      link.addEventListener("click", function () {
        var staffParam = selectedStaffId ? "&staffId=" + selectedStaffId : "";
        apiJson(apiBase + "/bookings/" + companyId + "/next-available?durationMinutes=" + selectedDurationMinutes() + "&from=" + fromDateStr + staffParam)
          .catch(function () { return "down"; })
          .then(function (next) {
            if (next === "down") { nextAvailEl.textContent = bookingDownText(); return; }
            if (!next) { nextAvailEl.textContent = "Ingen ledig tid hittades den närmaste tiden."; return; }
            var target = new Date(next.date + "T00:00:00");
            var monday = startOfWeek(0);
            weekOffset = Math.round((target - monday) / (7 * 24 * 60 * 60 * 1000));
            render();
          });
      });
      nextAvailEl.appendChild(link);
    }

    function render() {
      var monday = startOfWeek(weekOffset);
      setRangeLabel(rangeLabel, monday);
      var days = [];
      for (var i = 0; i < 7; i++) {
        var d = new Date(monday);
        d.setDate(d.getDate() + i);
        days.push(d);
      }
      if (nextAvailEl) nextAvailEl.style.display = "none";
      var staleDown = grid.parentNode.querySelector(".bf-down");
      if (staleDown) staleDown.parentNode.removeChild(staleDown);
      grid.classList.add("is-loading");

      if (staffSelect && selectedStaffId) {
        var duration = selectedDurationMinutes();
        Promise.all(
          days.map(function (d) {
            var dateStr = isoDate(d);
            return apiJson(apiBase + "/bookings/" + companyId + "/availability?staffId=" + selectedStaffId + "&date=" + dateStr + "&durationMinutes=" + duration)
              .then(function (res) { return { dateStr: dateStr, slots: res.slots || [], closed: !!res.closed }; })
              .catch(function () { return { dateStr: dateStr, slots: [], failed: true }; });
          })
        ).then(function (results) {
          if (results.some(function (r) { return r.failed; }) && !results.some(function (r) { return r.slots.length > 0; })) { showCalendarDown(); return; }
          var perDay = {};
          var closedDays = {};
          results.forEach(function (r) { perDay[r.dateStr] = r.slots; if (r.closed) closedDays[r.dateStr] = true; });
          var openCount = renderAvailabilityGrid(grid, days, perDay, onPick, closedDays);
          grid.classList.remove("is-loading");
          if (openCount === 0) showNextAvailable(isoDate(days[6]));
        });
        return;
      }

      // Legacy mode — unchanged from before multi-staff/services existed.
      apiJson(apiBase + "/bookings/" + companyId + "?from=" + isoDate(days[0]) + "&to=" + isoDate(days[6]))
        .then(function (existing) {
          var taken = {};
          (existing || []).forEach(function (b) { taken[b.booking_date + "|" + b.time_label] = true; });
          renderGridLegacy(days, taken);
        })
        // Not "every time is free": the customer would pick one and only then find the booking system is down.
        .catch(showCalendarDown)
        .then(function () { grid.classList.remove("is-loading"); });
    }
    function showCalendarDown() {
      grid.classList.remove("is-loading");
      grid.innerHTML = "";
      var old = grid.parentNode.querySelector(".bf-down");
      if (old) old.parentNode.removeChild(old);
      grid.parentNode.insertBefore(downNote(render), grid.nextSibling);
    }

    navBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        weekOffset += parseInt(btn.getAttribute("data-dir"), 10) || 0;
        if (weekOffset < 0) weekOffset = 0; // never navigate into the past
        render();
      });
    });

    // Auto-refresh: a booking made/moved elsewhere (the portal's "boka
    // om"/manual-entry, or another visitor) never pushes to an already-open
    // page — without this, a slot that just became taken stays clickable-
    // looking here until someone reloads. Paused while the confirmation
    // modal is open so a mid-booking visitor's screen doesn't shift under
    // them. `focus` alongside `visibilitychange` — visibilitychange only
    // fires when the tab is actually hidden/minimized, not when switching
    // between two side-by-side windows that stay technically "visible".
    setInterval(function () { if (!confirmModal.isOpen()) render(); }, 8000);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible" && !confirmModal.isOpen()) render();
    });
    window.addEventListener("focus", function () { if (!confirmModal.isOpen()) render(); });

    loadStaffAndServices().then(render);
  }

  // ============================================================
  // Step-by-step booking flow (2026-09-27), modeled on Voady: the site's
  // price list stays as it is, and "Boka" on a service opens this popup,
  // which asks one question per step (hair length/type, stylist, time,
  // contact details) with a back arrow, a progress bar and a summary that
  // follows along. It builds its own markup inside #bookingWidget's
  // .booking-widget-modal, so already-generated sites pick it up on their
  // next publish without their HTML changing.
  //
  // #bookingWidget attributes: data-company-id, data-api-base,
  // data-live="true" (real bookings; otherwise demo mode, see DEMO_STAFF),
  // data-hair-step="false" (no hair questions, e.g. massage or nails).
  // Which questions a service gets is decided by SERVICE_PROFILES below.
  // Price-list buttons: <button class="price-item-book-btn"
  //   data-service-name="Herrklippning" data-duration-minutes="30">Boka</button>
  // (the price is read from the nearest .price-item's .price-item-amount).
  // ============================================================
  // Same limit as the server's BOOKING_HORIZON_DAYS (config/availability.ts), about 6 months.
  var BOOKING_HORIZON_DAYS = 183;
  var HAIR_LENGTHS = ["Kort", "Mellan", "Långt", "Extra långt"];
  var HAIR_TYPES = ["Tunt", "Normalt", "Tjockt"];
  // The ponytail rule of thumb stylists use; shown under each thickness.
  var HAIR_TYPE_UNSURE = "Vet inte";
  // Two self-tests a visitor can do right away: the hair-tie test stylists
  // use (wraps around a ponytail), and scalp visibility for short hair.
  var HAIR_TYPE_HELP = [
    ["Snodden går 3 varv eller fler", "Hårbotten syns lätt"],
    ["Snodden går 2 varv", "Hårbotten syns lite i benan"],
    ["Snodden går 1 varv", "Hårbotten syns knappt"],
  ];

  /** A ponytail held by a hair tie wrapped 3 (thin), 2 or 1 (thick) times;
   * the bundle widens with thickness. */
  function thicknessIcon(level) {
    var wraps = [3, 2, 1][level];
    var count = [3, 6, 10][level];
    var top = [1.6, 2.8, 4.2][level];
    var bottom = [4.5, 9, 14][level];
    var tieTop = 5;
    var bandH = 2.2;
    var gap = 0.9;
    var strandTop = tieTop + wraps * (bandH + gap);
    var bands = "";
    for (var w = 0; w < wraps; w++) {
      bands += '<rect x="' + (20 - top - 1.6).toFixed(1) + '" y="' + (tieTop + w * (bandH + gap)).toFixed(1) +
        '" width="' + (2 * top + 3.2).toFixed(1) + '" height="' + bandH + '" rx="1.1"/>';
    }
    var strands = "";
    for (var i = 0; i < count; i++) {
      var t = count === 1 ? 0.5 : i / (count - 1);
      var x1 = (20 - top + 2 * top * t).toFixed(1);
      var x2 = (20 - bottom + 2 * bottom * t).toFixed(1);
      strands += '<path d="M' + x1 + " " + strandTop + "C" + x1 + " " + (strandTop + 9) + " " + x2 + " 25 " + x2 + ' 36"/>';
    }
    return '<svg viewBox="0 0 40 40" width="40" height="40" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true">' +
      '<g stroke-width="1.25">' + strands + '</g><g fill="currentColor" stroke="none">' + bands + "</g></svg>";
  }

  // What each length means on the body, shown under the figure.
  var HAIR_LENGTH_HELP = ["Ovanför axlarna", "Nuddar axlarna", "Nedanför axlarna, till bröstet", "Till mitten av ryggen eller längre"];

  /** Front view of head, neck, shoulders and torso with the hair filled in:
   * a short crop that stays on the head (0), hair ending just above the
   * shoulders (1), a little below them (2) or at mid-back (3). A dashed line
   * beside the body marks where the hair ends so the four compare at a
   * glance. */
  function hairIcon(lengthIndex) {
    function n(v) { return (Math.round(v * 10) / 10).toString(); }
    var endY, hair, lOut, rOut;
    if (lengthIndex === 0) {
      // Short crop: a cap on top of the head down to the temples, nothing hanging.
      endY = 23; lOut = 23.2; rOut = 40.8;
      hair = "M23.2 23C21.8 5.5 42.2 5.5 40.8 23L39.6 23C39.6 17.5 36 16.5 32 16.5C28 16.5 24.4 17.5 24.4 23Z";
    } else {
      endY = [0, 37, 52, 80][lengthIndex];
      var flare = [0, 1.5, 3, 5][lengthIndex];
      var width = [0, 4.5, 6, 7][lengthIndex];
      rOut = 41.5 + flare; lOut = 22.5 - flare;
      var rIn = rOut - width, lIn = lOut + width;
      var midY = n((25 + endY) / 2);
      // Outer edges bow out slightly so the lengths read as hair, not stripes.
      hair = "M22.5 25C21.5 5 42.5 5 41.5 25" +
        "Q" + n(rOut + 1.2) + " " + midY + " " + n(rOut) + " " + endY + "Q" + n(rOut - width / 2) + " " + (endY + 2.5) + " " + n(rIn) + " " + endY +
        "L39.5 25C38 16 26 16 24.5 25" +
        "L" + n(lIn) + " " + endY + "Q" + n(lOut + width / 2) + " " + (endY + 2.5) + " " + n(lOut) + " " + endY +
        "Q" + n(lOut - 1.2) + " " + midY + " 22.5 25Z";
    }
    return '<svg viewBox="0 0 64 96" width="52" height="78" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<g class="bf-body-outline" stroke="currentColor" stroke-width="1.3">' +
      '<ellipse cx="32" cy="22" rx="8.5" ry="10.5"/><path d="M28.5 31.5V37M35.5 31.5V37"/>' +
      '<path d="M28.5 37C20 38 11 39.5 9.5 47V72M35.5 37C44 38 53 39.5 54.5 47V72"/>' +
      // The torso fades out downwards so the eye stays on head and shoulders.
      '<path d="M9.5 72V84M54.5 72V84" stroke-opacity="0.55"/><path d="M9.5 84V95M54.5 84V95" stroke-opacity="0.22"/></g>' +
      '<path class="bf-hair" d="' + hair + '"/>' +
      '<path class="bf-hair-guide" d="M2 ' + endY + "H" + n(lOut - 2) + "M" + n(rOut + 2) + " " + endY + 'H62" stroke-width="1.3" stroke-dasharray="2 2.5"/>' +
      "</svg>";
  }
  // Questions the booking flow can ask before the stylist step. `label` is
  // the heading, `note` the short label saved on the booking for the stylist.
  // Each question gets its own step; `title` (or else `label`) heads it.
  var QUESTIONS = {
    hairLength: { label: "Hårlängd", title: "Hur långt är ditt hår?", note: "Hårlängd" },
    hairThickness: { label: "Hårets tjocklek", title: "Hur tjockt är ditt hår?", note: "Tjocklek" },
    colorHistory: {
      label: "Har håret färgats de senaste 6 månaderna?", note: "Färgat senaste 6 mån",
      options: ["Nej", "Ja, hemma", "Ja, i salong"],
      hint: "Tidigare färg påverkar vilken behandling och hur lång tid som behövs.",
    },
    firstColor: {
      label: "Är det första gången du färgar håret hos oss?", note: "Första färgningen hos oss",
      options: ["Ja", "Nej"],
      hint: "Första gången kan vi behöva göra ett allergitest några dagar innan.",
    },
    currentExtensions: {
      label: "Har du extensions i håret idag?", note: "Har extensions idag",
      options: ["Nej", "Ja"],
    },
    wantedLength: {
      label: "Hur långt vill du ha håret?", note: "Önskad längd",
      options: ["Axellångt", "Bröstlångt", "Midjelångt"],
    },
    occasion: {
      label: "Vad är tillfället?", note: "Tillfälle", optional: true,
      options: ["Bröllop", "Fest", "Annat"],
    },
  };
  // Which questions a service gets, matched on its name (first match wins).
  // Quick men's/kids'/beard/fringe services skip the questions entirely.
  var SERVICE_PROFILES = [
    { match: /färg|farg|slinga|slingor|balayage|toning|blekning|highlight|ombre|nyans/i,
      questions: ["hairLength", "hairThickness", "colorHistory", "firstColor"],
      message: "T.ex. vilken färg eller nyans du vill ha" },
    { match: /extension|löshår|loshar|hårförläng|harforlang/i,
      questions: ["hairLength", "hairThickness", "currentExtensions", "wantedLength"],
      message: "T.ex. vilken färg eller sorts extensions du tänkt dig" },
    { match: /uppsättning|uppsattning|bröllop|brollop|brud|fest|styling|föning|foning|locka/i,
      questions: ["hairLength", "occasion"],
      message: "T.ex. tid för vigseln eller en bild på frisyren du vill ha" },
    { match: /herr|barn|maskin|skägg|skagg|rakning|lugg|snagg|fade|barber|trimning/i,
      questions: [] },
    { match: /./, questions: ["hairLength", "hairThickness"] },
  ];
  function profileFor(serviceName) {
    for (var i = 0; i < SERVICE_PROFILES.length; i++) {
      if (SERVICE_PROFILES[i].match.test(serviceName)) return SERVICE_PROFILES[i];
    }
    return { questions: [] };
  }

  var ANYONE_ICON = '<svg viewBox="0 0 40 40" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">' +
    '<circle cx="20" cy="14" r="5"/><path d="M11 31c1-5.5 4.5-8 9-8s8 2.5 9 8"/><circle cx="9" cy="17" r="3.5"/><path d="M3 30c.6-3.8 2.8-5.6 6-5.8"/>' +
    '<circle cx="31" cy="17" r="3.5"/><path d="M37 30c-.6-3.8-2.8-5.6-6-5.8"/></svg>';
  var BACK_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';

  function mk(tag, className, text) {
    var e = document.createElement(tag);
    if (className) e.className = className;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function initials(name) {
    var parts = String(name || "").trim().split(/\s+/);
    if (parts.length > 1) return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
    var one = parts[0] || "?";
    return one.charAt(0).toUpperCase() + one.charAt(1).toLowerCase();
  }
  function fmtSlot(dateStr, time) {
    var d = new Date(dateStr + "T00:00:00");
    return WEEKDAY_SHORT[d.getDay()] + " " + d.getDate() + " " + MONTHS_SHORT[d.getMonth()] + " kl. " + time;
  }

  function wireBookingFlow() {
    var popup = document.getElementById("bookingWidget");
    var modal = popup ? popup.querySelector(".booking-widget-modal") : null;
    var bookBtns = document.querySelectorAll(".price-item-book-btn");
    // Team section "Boka <namn>" links (config/teamSection.ts): booking always
    // starts from a treatment, so the link scrolls to the price list and the
    // popup then opens with that person already picked in its staff step.
    // Without a working popup there is nothing to book into, so the links
    // are hidden rather than left as dead ends.
    var teamLinks = document.querySelectorAll("[data-book-staff]");
    if (!popup || !modal || bookBtns.length === 0) {
      teamLinks.forEach(function (a) { a.style.display = "none"; });
      return;
    }
    var preferredStaffName = null;
    var preferredDay = null; // #boka=...&dag=YYYY-MM-DD from Väntelistan's mail: the time step opens on that day
    teamLinks.forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        preferredStaffName = a.getAttribute("data-book-staff");
        var target = bookBtns[0].closest("section") || bookBtns[0];
        var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      });
    });

    var companyId = popup.getAttribute("data-company-id");
    var apiBase = popup.getAttribute("data-api-base") || "";
    var isLive = popup.getAttribute("data-live") === "true";
    // The sales film (backend tutorialVideo.ts, 2026-12-05): a demo site played inside the film's own frame with #film
    // shows the booking as the salon's customers will see it once it is live ("Din tid är bokad"). Still nothing is
    // sent: every call stays the demo's. Never on a page opened on its own, so a real visitor never gets this.
    var filmMode = !isLive && window.top !== window && /(^|[#&])film(&|$)/.test(location.hash);
    var looksLive = isLive || filmMode;
    var useHairStep = popup.getAttribute("data-hair-step") !== "false";

    // ---- static frame ----
    modal.innerHTML = "";
    modal.classList.add("bf");
    var head = mk("div", "bf-head");
    var backBtn = mk("button", "bf-back");
    backBtn.type = "button";
    backBtn.setAttribute("aria-label", "Tillbaka");
    backBtn.innerHTML = BACK_ICON;
    var title = mk("h2", "bf-title");
    title.tabIndex = -1;
    var closeBtn = mk("button", "bf-close", "×");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Stäng");
    head.appendChild(backBtn);
    head.appendChild(title);
    head.appendChild(closeBtn);
    var progress = mk("div", "bf-progress");
    var progressFill = mk("span");
    progress.appendChild(progressFill);
    var summary = mk("div", "bf-summary");
    var body = mk("div", "bf-body");
    var foot = mk("div", "bf-foot");
    var nextBtn = mk("button", "bf-next");
    nextBtn.type = "button";
    foot.appendChild(nextBtn);
    var demoNote = looksLive ? null : mk("p", "bf-demo-note", DEMO_NOTE);
    [head, demoNote, progress, summary, body, foot].forEach(function (n) { if (n) modal.appendChild(n); });

    // Whether people and times are the salon's own, from the server: always when live, in a demo once it has answered
    // (see loadStaff); false = the example (DEMO_STAFF).
    var ownTimes = isLive;

    // ---- state ----
    var state = null;
    var steps = [];
    var stepIndex = 0;
    var staffList = null; // null = not loaded yet
    var refreshTimer = null;
    var dismissPicker = null; // set while the time step's week picker is open

    function loadStaff() {
      if (staffList) return Promise.resolve(staffList);
      if (filmMode) { staffList = DEMO_STAFF; return Promise.resolve(staffList); }
      if (!isLive) {
        // a demo never gets stuck on the network: no quick answer, nobody there or no open day ahead = the example
        return Promise.all([
          apiJson(apiBase + "/bookings/" + companyId + "/staff", QUICK_TIMEOUT_MS),
          apiJson(apiBase + "/bookings/" + companyId + "/next-available?durationMinutes=" + state.service.durationMinutes + serviceParam(), QUICK_TIMEOUT_MS),
        ]).then(function (got) { return Array.isArray(got[0]) && got[0].length && got[1] && got[1].date ? got[0] : null; }, function () { return null; })
          .then(function (rows) { ownTimes = !!rows; staffList = rows || DEMO_STAFF; return staffList; });
      }
      return apiJson(apiBase + "/bookings/" + companyId + "/staff")
        .then(function (rows) { staffList = Array.isArray(rows) ? rows : []; return staffList; })
        .catch(function () { return null; });
    }

    // The company's own service catalog (durations from its booking page or
    // set by the owner in the portal). Fetched once, up front, so a duration
    // changed in the portal after the site was built is what the popup
    // shows and asks availability for; the server looks the same name up
    // again (serviceName) so slots and the stored booking always agree.
    var catalogDurations = null;
    function catalogKey(name) {
      return String(name || "").toLowerCase().replace(/[‐-―]/g, "-").replace(/\s+/g, " ").replace(/^[\s.,:;·-]+|[\s.,:;·-]+$/g, "").trim();
    }
    if (!filmMode) {
      fetch(apiBase + "/bookings/" + companyId + "/services")
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (rows) {
          var map = {};
          (Array.isArray(rows) ? rows : []).forEach(function (row) { if (row.duration_minutes > 0) map[catalogKey(row.name)] = row.duration_minutes; });
          catalogDurations = map;
        })
        .catch(function () {});
    }
    function withCatalogDuration(svc) {
      var minutes = catalogDurations && svc && svc.name ? catalogDurations[catalogKey(svc.name)] : null;
      return minutes ? Object.assign({}, svc, { durationMinutes: minutes }) : svc;
    }
    function serviceParam() {
      return state.service && state.service.name ? "&serviceName=" + encodeURIComponent(state.service.name) : "";
    }

    // A salon whose people aren't known has one person with the salon's own name: that is not a hairdresser's name
    var salonName = ((document.querySelector('meta[property="og:site_name"]') || {}).content || "").trim().toLowerCase();
    function staffName(id) {
      var s = (staffList || []).filter(function (x) { return x.id === id; })[0];
      return s && String(s.name).trim().toLowerCase() !== salonName ? s.name : "";
    }

    function renderSummary() {
      summary.innerHTML = "";
      var svc = mk("div", "bf-summary-service");
      svc.appendChild(mk("strong", null, state.service.name));
      var meta = state.service.durationMinutes ? [state.service.durationMinutes + " min"] : [state.group ? state.group.variants.length + " alternativ" : ""];
      if (state.service.priceLabel) meta.push(state.service.priceLabel);
      svc.appendChild(mk("span", null, meta.join(" · ")));
      summary.appendChild(svc);
      var picks = [];
      var a = state.answers;
      if (a.hairLength) picks.push("Hår: " + a.hairLength.toLowerCase() + (a.hairThickness ? ", " + (a.hairThickness === HAIR_TYPE_UNSURE ? "tjocklek okänd" : a.hairThickness.toLowerCase()) : ""));
      if (picks.length) summary.appendChild(mk("div", "bf-summary-picks", picks.join(" · ")));
    }

    function setFooter(label, enabled, onClick) {
      foot.hidden = !label;
      if (!label) return;
      nextBtn.textContent = label;
      nextBtn.disabled = !enabled;
      nextBtn.onclick = onClick;
    }

    function goTo(index) {
      stepIndex = Math.max(0, Math.min(index, steps.length - 1));
      var step = steps[stepIndex];
      backBtn.style.visibility = stepIndex === 0 || step === "done" ? "hidden" : "visible";
      progressFill.style.width = Math.round(((stepIndex + 1) / steps.length) * 100) + "%";
      body.innerHTML = "";
      body.scrollTop = 0;
      dismissPicker = null;
      body.classList.remove("is-loading");
      modal.setAttribute("data-step", step.indexOf("q:") === 0 ? "question" : step);
      renderSummary();
      // the summary line is for the steps before the details; there the card says it all, once
      summary.hidden = step === "details" || step === "done";
      if (step === "variant") renderVariantStep();
      else if (step.indexOf("q:") === 0) renderQuestionStep(step.slice(2));
      else if (step === "time") renderTimeStep();
      else if (step === "details") renderDetailsStep();
      else renderDoneStep();
      try { title.focus({ preventScroll: true }); } catch (e) {}
    }
    function next() { goTo(stepIndex + 1); }

    // ---- step: pick the exact treatment within a broad group ----
    function renderVariantStep() {
      title.textContent = "Välj behandling";
      setFooter(null);
      var variants = state.group.variants;
      var holder = mk("div", "bf-tiles bf-tiles-" + Math.min(variants.length, 4) + " bf-with-desc bf-tiles-plain bf-variants");
      variants.forEach(function (v) {
        var tile = mk("button", "bf-tile");
        tile.type = "button";
        tile.setAttribute("aria-pressed", String(state.variantPicked && state.service.name === v.name));
        var text = mk("span", "bf-tile-text");
        text.appendChild(mk("span", "bf-tile-label", v.name));
        text.appendChild(mk("span", "bf-tile-desc", [v.durationMinutes + " min", v.priceLabel].filter(Boolean).join(" · ")));
        tile.appendChild(text);
        tile.addEventListener("click", function () {
          state.service = { name: v.name, durationMinutes: v.durationMinutes, priceLabel: v.priceLabel };
          state.variantPicked = true;
          state.profile = useHairStep ? profileFor(v.name) : { questions: [] };
          state.answers = {};
          state.slot = null;
          steps = stepsFor(state.profile, true);
          holder.querySelectorAll("button[aria-pressed]").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
          tile.setAttribute("aria-pressed", "true");
          renderSummary();
          var at = stepIndex;
          setTimeout(function () { if (stepIndex === at && steps[at] === "variant") next(); }, 280);
        });
        holder.appendChild(tile);
      });
      body.appendChild(holder);
    }

    // ---- steps: one question per step for this service ----
    // Picking an answer marks it and moves on to the next step by itself;
    // the back arrow returns with the earlier choice still marked.
    function tileGroup(qid, hint, options, iconFor, descriptions, extraClass) {
      var group = mk("section", "bf-group");
      if (hint) group.appendChild(mk("p", "bf-hint", hint));
      var tiles = mk("div", "bf-tiles bf-tiles-" + options.length + (descriptions ? " bf-with-desc" : "") +
        (iconFor ? "" : " bf-tiles-plain") + (extraClass ? " " + extraClass : ""));
      options.forEach(function (opt, i) {
        var tile = mk("button", "bf-tile");
        tile.type = "button";
        if (iconFor) {
          var icon = mk("span", "bf-tile-icon");
          icon.innerHTML = iconFor(i);
          tile.appendChild(icon);
        }
        var text = mk("span", "bf-tile-text");
        text.appendChild(mk("span", "bf-tile-label", opt));
        if (descriptions) {
          [].concat(descriptions[i]).forEach(function (line) { text.appendChild(mk("span", "bf-tile-desc", line)); });
        }
        tile.appendChild(text);
        answerButton(group, tile, qid, opt);
        tiles.appendChild(tile);
      });
      group.appendChild(tiles);
      return group;
    }
    function answerButton(group, btn, qid, value) {
      btn.setAttribute("aria-pressed", String(state.answers[qid] === value));
      btn.addEventListener("click", function () {
        state.answers[qid] = value;
        group.querySelectorAll("button[aria-pressed]").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
        btn.setAttribute("aria-pressed", "true");
        renderSummary();
        updateQuestionFooter(qid);
        // A short pause so the visitor sees what they picked before the next step.
        var at = stepIndex;
        setTimeout(function () { if (stepIndex === at && steps[at] === "q:" + qid) next(); }, 280);
      });
    }
    function updateQuestionFooter(qid) {
      var answered = !!state.answers[qid];
      var optional = !!QUESTIONS[qid].optional;
      setFooter(answered || !optional ? "Gå vidare" : "Hoppa över", answered || optional, next);
    }

    function renderQuestionStep(qid) {
      var q = QUESTIONS[qid];
      var qs = state.profile.questions;
      title.textContent = (q.title || q.label) + (q.optional ? " (valfritt)" : "");
      if (qs.length > 1) body.appendChild(mk("p", "bf-step-count", "Fråga " + (qs.indexOf(qid) + 1) + " av " + qs.length));
      if (qid === "hairLength") {
        body.appendChild(tileGroup(qid, "Tvekar du mellan två längder? Välj den längre.", HAIR_LENGTHS,
          hairIcon, HAIR_LENGTH_HELP, "bf-tiles-length"));
      } else if (qid === "hairThickness") {
        var group = tileGroup(qid,
          "Testa så här: sätt upp håret i en hästsvans och räkna hur många varv en vanlig hårsnodd går runt. Har du kort hår, titta på hur mycket av hårbotten som syns.",
          HAIR_TYPES, thicknessIcon, HAIR_TYPE_HELP);
        var unsure = mk("button", "bf-unsure", "Jag vet inte, frisören kollar när jag kommer");
        unsure.type = "button";
        answerButton(group, unsure, qid, HAIR_TYPE_UNSURE);
        group.appendChild(unsure);
        body.appendChild(group);
      } else if (qid === "wantedLength") {
        // Axellångt / Bröstlångt / Midjelångt use the same figures as lengths 1-3.
        body.appendChild(tileGroup(qid, q.hint, q.options, function (i) { return hairIcon(i + 1); }, null, "bf-tiles-length"));
      } else {
        body.appendChild(tileGroup(qid, q.hint, q.options, null, null));
      }
      updateQuestionFooter(qid);
    }

    // ---- step: time ----
    function candidateStaff() {
      return state.staff === "any" ? (staffList || []) : [state.staff];
    }
    function weekOffsetOf(dateStr) {
      return Math.max(0, Math.round((new Date(dateStr + "T00:00:00") - startOfWeek(0)) / (7 * 24 * 60 * 60 * 1000)));
    }
    function firstFreeWeek() {
      var duration = state.service.durationMinutes;
      if (!ownTimes) {
        var d = new Date();
        for (var i = 0; i < 14; i++) {
          var dateStr = isoDate(d);
          if (candidateStaff().some(function (p) { return demoSlotsForDate(dateStr, p.id, duration).length > 0; })) return Promise.resolve(weekOffsetOf(dateStr));
          d.setDate(d.getDate() + 1);
        }
        return Promise.resolve(0);
      }
      var staffParam = state.staff === "any" ? "" : "&staffId=" + state.staff.id;
      return apiJson(apiBase + "/bookings/" + companyId + "/next-available?durationMinutes=" + duration + staffParam + serviceParam(), QUICK_TIMEOUT_MS)
        .then(function (n) { return n && n.date ? weekOffsetOf(n.date) : 0; })
        .catch(function () { return 0; });
    }

    function renderTimeStep() {
      // 2026-11-14 (Edwin: the booking should be simpler and better looking, above all on a phone). One step for
      // "with whom and when": the stylists as a row of choices on top ("Vem som helst" already chosen), the week as
      // seven day buttons that say how many times each has, and the chosen day's times as large buttons. The first
      // day with a free time is already open, so the next free time is on screen without a tap. The old step with
      // one stylist per tile and the seven narrow columns of small times are gone.
      title.textContent = "Välj tid";
      setFooter(null);
      var wait = mk("p", "bf-hint", "Hämtar lediga tider…");
      body.appendChild(wait);
      loadStaff().then(function (list) {
        if (steps[stepIndex] !== "time") return;
        body.innerHTML = "";
        if (!list) { body.appendChild(downNote(function () { goTo(stepIndex); })); return; }
        if (list.length === 0) { body.appendChild(mk("p", "bf-hint", "Onlinebokningen öppnar inom kort. Hör av dig direkt till oss så hjälper vi dig hitta en tid.")); return; }
        if (!state.staff) state.staff = list.length === 1 ? list[0] : "any";
        buildTimeStep(list);
      });
    }
    function buildTimeStep(list) {
      // ---- with whom ----
      if (list.length > 1) {
        var who = mk("div", "bf-who");
        who.setAttribute("role", "group");
        who.setAttribute("aria-label", "Välj frisör");
        var whoBtn = function (label, value, avatar) {
          var b = mk("button", "bf-who-btn");
          b.type = "button";
          b.setAttribute("aria-pressed", String(state.staff === value || (state.staff && value && state.staff.id && state.staff.id === value.id)));
          b.appendChild(avatar);
          b.appendChild(mk("span", null, label));
          b.addEventListener("click", function () {
            state.staff = value; state.slot = null; state.dayStr = null; state.weekPicked = false; state.notice = "";
            goTo(stepIndex);
          });
          return b;
        };
        var anyAvatar = mk("span", "bf-avatar is-any");
        anyAvatar.innerHTML = ANYONE_ICON;
        who.appendChild(whoBtn("Vem som helst", "any", anyAvatar));
        list.forEach(function (p) { who.appendChild(whoBtn(p.name, p, mk("span", "bf-avatar", initials(p.name)))); });
        body.appendChild(who);
      }

      // ---- which week ----
      var calHead = mk("div", "booking-cal-head");
      var prev = mk("button", "booking-cal-nav", "‹");
      prev.type = "button";
      prev.setAttribute("aria-label", "Föregående vecka");
      // The week label is a button that opens a month/week picker below it.
      var range = mk("button", "booking-cal-range bf-range-btn");
      range.type = "button";
      range.setAttribute("aria-haspopup", "true");
      range.setAttribute("aria-expanded", "false");
      range.title = "Välj vecka";
      var nxt = mk("button", "booking-cal-nav", "›");
      nxt.type = "button";
      nxt.setAttribute("aria-label", "Nästa vecka");
      calHead.appendChild(prev);
      calHead.appendChild(range);
      calHead.appendChild(nxt);
      // Floats over the calendar (positioned from the head) instead of pushing it down.
      var picker = mk("div", "bf-weekpick");
      picker.hidden = true;
      picker.setAttribute("role", "dialog");
      picker.setAttribute("aria-label", "Välj vecka");
      calHead.appendChild(picker);
      var note = mk("p", "booking-cal-next-available");
      note.hidden = true;
      var daysRow = mk("div", "bf-days");
      daysRow.setAttribute("role", "group");
      daysRow.setAttribute("aria-label", "Välj dag");
      var slotsBox = mk("div", "bf-slots");
      slotsBox.setAttribute("aria-live", "polite");
      body.appendChild(calHead);
      body.appendChild(note);
      body.appendChild(daysRow);
      body.appendChild(slotsBox);
      prev.addEventListener("click", function () { if (state.weekOffset > 0) { state.weekOffset--; state.dayStr = null; closePicker(); loadWeek(); } });
      nxt.addEventListener("click", function () { state.weekOffset++; state.dayStr = null; closePicker(); loadWeek(); });
      range.addEventListener("click", function () {
        if (!picker.hidden) { closePicker(); return; }
        var monday = startOfWeek(state.weekOffset);
        renderPicker(new Date(monday.getFullYear(), monday.getMonth(), 1));
        picker.hidden = false;
        range.setAttribute("aria-expanded", "true");
        dismissPicker = closePicker;
      });

      function lastBookableDate() {
        var d = new Date();
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() + BOOKING_HORIZON_DAYS);
        return d;
      }
      function closePicker() {
        picker.hidden = true;
        range.setAttribute("aria-expanded", "false");
        dismissPicker = null;
      }
      // Month chips (this month up to the booking limit) above a calendar
      // where each row is one week: pick a month, then a week.
      function renderPicker(viewMonth) {
        picker.innerHTML = "";
        var thisWeek = startOfWeek(0);
        var selected = startOfWeek(state.weekOffset);
        var last = lastBookableDate();
        var months = mk("div", "bf-wp-months");
        var m = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
        while (m <= last) {
          (function (month) {
            var chip = mk("button", "bf-wp-month", MONTHS_LONG[month.getMonth()].slice(0, 3));
            chip.type = "button";
            chip.setAttribute("aria-pressed", String(month.getTime() === viewMonth.getTime()));
            chip.setAttribute("aria-label", MONTHS_LONG[month.getMonth()] + " " + month.getFullYear());
            if (month.getFullYear() !== new Date().getFullYear()) chip.appendChild(mk("small", null, String(month.getFullYear())));
            chip.addEventListener("click", function () { renderPicker(month); });
            months.appendChild(chip);
          })(new Date(m));
          m.setMonth(m.getMonth() + 1);
        }
        picker.appendChild(months);
        picker.appendChild(mk("p", "bf-wp-title", MONTHS_LONG[viewMonth.getMonth()] + " " + viewMonth.getFullYear()));
        var head = mk("div", "bf-wp-row bf-wp-row-head");
        ["v.", "Må", "Ti", "On", "To", "Fr", "Lö", "Sö"].forEach(function (t) { head.appendChild(mk("span", null, t)); });
        picker.appendChild(head);
        var lastOfMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0);
        var start = new Date(viewMonth);
        start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
        while (start <= lastOfMonth) {
          (function (monday) {
            var offset = Math.round((monday - thisWeek) / (7 * 24 * 60 * 60 * 1000));
            var row = mk("button", "bf-wp-row" + (monday.getTime() === selected.getTime() ? " is-selected" : ""));
            row.type = "button";
            row.disabled = offset < 0 || monday > last;
            row.setAttribute("aria-label", "Vecka " + isoWeekNumber(monday) + ", " + fmtRange(monday));
            row.appendChild(mk("span", "bf-wp-wk", String(isoWeekNumber(monday))));
            for (var i = 0; i < 7; i++) {
              var day = new Date(monday);
              day.setDate(day.getDate() + i);
              row.appendChild(mk("span", day.getMonth() !== viewMonth.getMonth() ? "is-out" : null, String(day.getDate())));
            }
            row.addEventListener("click", function () {
              state.weekOffset = offset;
              state.dayStr = null;
              closePicker();
              loadWeek();
            });
            picker.appendChild(row);
          })(new Date(start));
          start.setDate(start.getDate() + 7);
        }
      }

      // What the week holds, kept so a tap on another day only redraws the times.
      var week = null;
      function drawDays() {
        var todayStr = isoDate(new Date());
        daysRow.innerHTML = "";
        week.days.forEach(function (d) {
          var dateStr = isoDate(d), n = (week.perDay[dateStr] || []).length, closed = week.closedDays[dateStr];
          var b = mk("button", "bf-day" + (dateStr === todayStr ? " is-today" : "") + (n ? "" : " is-empty"));
          b.type = "button";
          b.setAttribute("aria-pressed", String(dateStr === state.dayStr));
          var why = n ? n + (n === 1 ? " tid" : " tider") : dateStr < todayStr ? "" : closed ? (typeof closed === "string" ? closed : "Stängt") : "Fullt";
          b.setAttribute("aria-label", WEEKDAY_SHORT[d.getDay()] + " " + d.getDate() + " " + MONTHS_SHORT[d.getMonth()] + (why ? ", " + why : ""));
          b.appendChild(mk("span", "bf-day-wd", dateStr === todayStr ? "Idag" : WEEKDAY_SHORT[d.getDay()]));
          b.appendChild(mk("span", "bf-day-dt", String(d.getDate())));
          b.appendChild(mk("span", "bf-day-n", why || " "));
          b.addEventListener("click", function () { state.dayStr = dateStr; drawDays(); drawSlots(); });
          daysRow.appendChild(b);
        });
      }
      /**
       * Väntelistan (2026-12-24, backend config/waitlist.ts): a full day on a live site offers "Meddela mig". The
       * address is kept until the day has passed; when a time with this person (or anyone) for this length frees up,
       * one mail goes out with a link back to this day. Never on a demo: nobody would ever be mailed.
       */
      function waitForm(dateStr) {
        var box = mk("form", "bf-wait");
        box.noValidate = true;
        box.appendChild(mk("p", "bf-wait-lead", "Vill du få ett mejl om en tid blir ledig den här dagen?"));
        var row = mk("div", "bf-wait-row");
        var input = document.createElement("input");
        input.type = "email";
        input.className = "bf-wait-input";
        input.autocomplete = "email";
        input.inputMode = "email";
        input.placeholder = "din@mejl.se";
        input.setAttribute("aria-label", "Din e-postadress");
        if (state.contact && state.contact.email) input.value = state.contact.email;
        var send = mk("button", "bf-wait-btn", "Meddela mig");
        send.type = "submit";
        row.appendChild(input);
        row.appendChild(send);
        box.appendChild(row);
        var msg = mk("p", "bf-wait-msg", "");
        msg.setAttribute("role", "status");
        box.appendChild(msg);
        var phoneLine = function () { var n = salonPhone(); return n ? " Du kan också ringa salongen på " + n + "." : ""; };
        box.addEventListener("submit", function (e) {
          e.preventDefault();
          var email = input.value.trim();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = "Skriv en giltig e-postadress."; input.focus(); return; }
          send.disabled = true;
          send.textContent = "Skickar …";
          msg.textContent = "";
          apiFetch(apiBase + "/bookings/" + companyId + "/waitlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              date: dateStr,
              staffId: state.staff && state.staff !== "any" && state.staff.id ? state.staff.id : null,
              service: state.service.name,
              durationMinutes: state.service.durationMinutes || 30,
              email: email,
            }),
          }, API_TIMEOUT_MS)
            .then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) { return { ok: r.ok, status: r.status, body: b }; }); })
            .then(function (res) {
              if (res.ok) {
                box.innerHTML = "";
                box.classList.add("is-done");
                box.appendChild(mk("p", "bf-wait-lead", "Klart! Blir en tid ledig den här dagen får du ett mejl till " + email + "."));
                return;
              }
              send.disabled = false;
              send.textContent = "Meddela mig";
              if (res.status === 409) { state.notice = "En tid har just blivit ledig."; loadWeek(); return; }
              msg.textContent = res.status >= 500 ? "Det gick inte att spara just nu." + phoneLine() : (res.body && res.body.error) || "Det gick inte att spara.";
            })
            .catch(function () {
              send.disabled = false;
              send.textContent = "Meddela mig";
              msg.textContent = "Det gick inte att spara just nu." + phoneLine();
            });
        });
        return box;
      }
      function drawSlots() {
        slotsBox.innerHTML = "";
        var dateStr = state.dayStr, slots = (week.perDay[dateStr] || []).slice();
        var d = new Date(dateStr + "T00:00:00");
        slotsBox.appendChild(mk("h3", "bf-slots-day", WEEKDAY_LONG[d.getDay()] + " " + d.getDate() + " " + MONTHS_LONG[d.getMonth()].toLowerCase()));
        if (!slots.length) {
          var closed = week.closedDays[dateStr];
          slotsBox.appendChild(mk("p", "bf-slots-none", closed === true ? "Stängt den här dagen." : typeof closed === "string" ? closed + "." : "Inga lediga tider den här dagen."));
          if (isLive && !closed && dateStr >= isoDate(new Date())) {
            var waitBox = waitForm(dateStr);
            slotsBox.appendChild(waitBox);
            // turned off for this salon in AIOS
            extras().then(function (e) { if (!e.waitlist) waitBox.remove(); });
          }
          return;
        }
        [["Förmiddag", 0, 720], ["Eftermiddag", 720, 1020], ["Kväll", 1020, 1441]].forEach(function (part) {
          var inPart = slots.filter(function (t) { var m = hmToMin(t); return m >= part[1] && m < part[2]; });
          if (!inPart.length) return;
          slotsBox.appendChild(mk("p", "bf-slots-part", part[0]));
          var grid = mk("div", "bf-slot-grid");
          inPart.forEach(function (time) {
            var b = mk("button", "slot-btn bf-slot", time);
            b.type = "button";
            b.addEventListener("click", function () {
              state.slot = { dateStr: dateStr, time: time, staffId: week.whoHas[dateStr + "|" + time][0] };
              state.notice = "";
              next();
            });
            grid.appendChild(b);
          });
          slotsBox.appendChild(grid);
        });
      }

      // `auto`: the 15 second refresh. If that one fails the customer keeps the times already on screen.
      function loadWeek(auto) {
        var monday = startOfWeek(state.weekOffset);
        setRangeLabel(range, monday);
        prev.disabled = state.weekOffset <= 0;
        var lastBookable = isoDate(lastBookableDate());
        var nextMonday = new Date(monday);
        nextMonday.setDate(nextMonday.getDate() + 7);
        nxt.disabled = isoDate(nextMonday) > lastBookable;
        var days = [];
        for (var i = 0; i < 7; i++) { var d = new Date(monday); d.setDate(d.getDate() + i); days.push(d); }
        body.classList.add("is-loading");
        var people = candidateStaff();
        var duration = state.service.durationMinutes;
        var asked = state.staff, askedWeek = state.weekOffset;
        var jobs = [];
        days.forEach(function (d) {
          people.forEach(function (p) {
            var dateStr = isoDate(d);
            if (dateStr > lastBookable) {
              jobs.push(Promise.resolve({ dateStr: dateStr, staffId: p.id, slots: [], closed: false, tooFarAhead: true }));
              return;
            }
            if (!ownTimes) {
              jobs.push(Promise.resolve({ dateStr: dateStr, staffId: p.id, slots: demoSlotsForDate(dateStr, p.id, duration), closed: d.getDay() === 0 }));
              return;
            }
            jobs.push(apiJson(apiBase + "/bookings/" + companyId + "/availability?staffId=" + p.id + "&date=" + dateStr + "&durationMinutes=" + duration + serviceParam())
              .then(function (res) {
                var slots = res.slots || [];
                // a time "booked" in this demo is gone from it, like a real one would be
                if (!isLive) slots = slots.filter(function (t) { return !overlapsDemoBooking(dateStr, hmToMin(t), duration, p.id); });
                return { dateStr: dateStr, staffId: p.id, slots: slots, closed: !!res.closed, timeOff: !!res.timeOff };
              })
              .catch(function () { return { dateStr: dateStr, staffId: p.id, slots: [], closed: false, failed: true }; }));
          });
        });
        Promise.all(jobs).then(function (results) {
          if (steps[stepIndex] !== "time" || state.staff !== asked || state.weekOffset !== askedWeek || !daysRow.isConnected) return;
          // The booking system being down must show as that (Axel 2026-11-07), never a week of "Fullt" or "Inga lediga tider".
          var failed = results.filter(function (r) { return r.failed; }).length;
          var askedN = results.filter(function (r) { return !r.tooFarAhead; }).length;
          var anySlot = results.some(function (r) { return r.slots.length > 0; });
          if (failed > 0 && (failed === askedN || !anySlot)) {
            body.classList.remove("is-loading");
            if (auto) return;
            week = null;
            daysRow.innerHTML = "";
            slotsBox.innerHTML = "";
            note.hidden = false;
            note.textContent = "";
            note.appendChild(downNote(function () { loadWeek(); }));
            return;
          }
          var perDay = {};
          var whoHas = {};
          var closedCount = {};
          var offCount = {};
          var tooFar = {};
          var todayStr = isoDate(new Date());
          results.forEach(function (r) {
            perDay[r.dateStr] = perDay[r.dateStr] || [];
            if (r.closed) closedCount[r.dateStr] = (closedCount[r.dateStr] || 0) + 1;
            if (r.timeOff) offCount[r.dateStr] = (offCount[r.dateStr] || 0) + 1;
            if (r.tooFarAhead) tooFar[r.dateStr] = true;
            if (r.dateStr < todayStr) return; // a day that has been is never bookable
            r.slots.forEach(function (t) {
              var key = r.dateStr + "|" + t;
              if (!whoHas[key]) { whoHas[key] = []; perDay[r.dateStr].push(t); }
              whoHas[key].push(r.staffId);
            });
          });
          var closedDays = {};
          var open = 0;
          Object.keys(perDay).forEach(function (k) {
            perDay[k].sort();
            open += perDay[k].length;
            // Everyone closed: "Stängt". Nobody available because someone is
            // on time off (sick, vacation): "Ej tillgänglig", never "Fullbokat".
            var closedN = closedCount[k] || 0;
            var offN = offCount[k] || 0;
            if (closedN === people.length) closedDays[k] = true;
            else if (offN > 0 && closedN + offN === people.length) closedDays[k] = "Ej tillgänglig";
            if (tooFar[k]) closedDays[k] = "Ej bokningsbar än";
          });
          week = { days: days, perDay: perDay, whoHas: whoHas, closedDays: closedDays };
          // The day already chosen stays when it is in this week; else the first day with a free time (or just
          // the first day that hasn't been, when the week is full).
          var inWeek = days.some(function (d) { return isoDate(d) === state.dayStr; });
          if ((!inWeek || !(perDay[state.dayStr] || []).length) && !(inWeek && state.keepDay === state.dayStr)) {
            var firstOpen = days.filter(function (d) { return (perDay[isoDate(d)] || []).length; })[0];
            if (firstOpen) state.dayStr = isoDate(firstOpen);
            else if (!inWeek) state.dayStr = isoDate(days.filter(function (d) { return isoDate(d) >= todayStr; })[0] || days[0]);
          }
          drawDays();
          drawSlots();
          body.classList.remove("is-loading");
          note.hidden = true;
          note.textContent = "";
          if (failed > 0 && !auto) {
            note.hidden = false;
            note.textContent = "Några dagar kunde inte hämtas och kan se tomma ut. ";
            var reload = mk("button", "chip-link-btn", "Försök igen");
            reload.type = "button";
            reload.addEventListener("click", function () { loadWeek(); });
            note.appendChild(reload);
          } else if (state.notice) { note.hidden = false; note.textContent = state.notice; }
          else if (open === 0) {
            note.hidden = false;
            // Past the booking limit there is no next week to offer.
            if (nxt.disabled) {
              note.textContent = "Inga lediga tider den här veckan. Det går att boka upp till " + Math.round(BOOKING_HORIZON_DAYS / 30) + " månader fram.";
            } else {
              note.textContent = "Inga lediga tider den här veckan. ";
              var jump = mk("button", "chip-link-btn", "Visa nästa vecka");
              jump.type = "button";
              jump.addEventListener("click", function () { state.weekOffset++; state.dayStr = null; loadWeek(); });
              note.appendChild(jump);
            }
          }
        });
      }
      // A link with &dag= (Väntelistan's "Boka tiden") opens on that day's week with the day chosen, even when the
      // time has been taken again since, so the form to wait for that same day is right there.
      if (preferredDay && !state.weekPicked) {
        var wantDay = new Date(preferredDay + "T00:00:00");
        var weeksAhead = Math.floor(Math.round((wantDay - startOfWeek(0)) / 864e5) / 7);
        if (weeksAhead >= 0 && isoDate(wantDay) === preferredDay) {
          state.weekPicked = true;
          state.weekOffset = weeksAhead;
          state.dayStr = preferredDay;
          state.keepDay = preferredDay;
        }
        preferredDay = null;
      }
      // Open on the week with the first free time, not an empty current week.
      if (state.weekPicked) loadWeek();
      else {
        state.weekPicked = true;
        var askedFor = state.staff;
        firstFreeWeek().then(function (offset) { if (steps[stepIndex] !== "time" || state.staff !== askedFor) return; state.weekOffset = offset; loadWeek(); });
      }
      clearInterval(refreshTimer);
      // nobody else books in a demo: nothing to look for again
      if (isLive) refreshTimer = setInterval(function () {
        // not while someone is typing their address into the waitlist form (the redraw would take it away)
        if (slotsBox.contains(document.activeElement)) return;
        if (popup.classList.contains("is-open") && steps[stepIndex] === "time" && document.visibilityState === "visible" && daysRow.isConnected) loadWeek(true);
      }, 15000);
    }

    // ---- step: contact details ----
    /**
     * Inspirationsbilder (2026-11-23, Edwin: "de ska kunna skicka in inspobild också, men det måste vara en begränsning.
     * de ska inte kunna skicka videor"): up to PHOTO_MAX photos with the booking. The picker offers only pictures; each
     * one is drawn again here as a JPEG of at most 1600 px (a few hundred kB instead of a phone's 3 to 10 MB, and
     * without what the phone wrote into the file, such as where it was taken). A video, a document or a picture the
     * browser can't open is turned away here; the server checks it all again (config/bookingPhotos.ts).
     */
    var PHOTO_MAX = 3, PHOTO_OUT_MAX = 1000000, optionsAsked = null;
    /** What this business's popup may offer (GET /bookings/:id/booking-options), asked once per page; {} without an answer. */
    function popupOptions() {
      if (!optionsAsked) {
        optionsAsked = !apiBase || !companyId || !window.fetch ? Promise.resolve({})
          : apiFetch(apiBase + "/bookings/" + encodeURIComponent(companyId) + "/booking-options", {}, API_TIMEOUT_MS)
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (o) { return o || {}; }, function () { return {}; });
      }
      return optionsAsked;
    }
    /** Photos only when the server says so; no answer = no. */
    function photosAllowed() {
      return popupOptions().then(function (o) { return o.photos === true; });
    }
    /**
     * The salon's own choices from AIOS (config/bookingExtras.ts, 2026-12-25). Without an answer: everything but a
     * series of visits, which is off until the salon turns it on.
     */
    function extras() {
      return popupOptions().then(function (o) {
        var e = o.extras || {};
        return { waitlist: e.vantelista !== false, next: e.nasta !== false, tip: e.tipsa !== false, series: e.serie === true };
      });
    }
    function photoFromFile(file) {
      return new Promise(function (resolve, reject) {
        var type = file.type || "";
        if (/^video\//i.test(type)) return reject("Videor går inte att skicka, bara bilder.");
        if (type && !/^image\//i.test(type)) return reject("Bara bilder går att skicka med.");
        if (file.size > 40 * 1024 * 1024) return reject("Bilden är för stor. Välj en annan bild.");
        var src = URL.createObjectURL(file), img = new Image();
        img.onload = function () {
          URL.revokeObjectURL(src);
          var w = img.naturalWidth, h = img.naturalHeight;
          if (!w || !h) return reject("Bilden kunde inte läsas. Välj en annan bild.");
          // smaller and a little more compressed until it is under PHOTO_OUT_MAX (a busy 1600 px photo seldom needs it)
          var tries = [[1600, 0.82], [1280, 0.75], [1000, 0.7]];
          for (var i = 0; i < tries.length; i++) {
            var k = Math.min(1, tries[i][0] / Math.max(w, h)), c = document.createElement("canvas");
            c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
            var ctx = c.getContext("2d");
            ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height); // a see-through PNG gets white, not black
            ctx.drawImage(img, 0, 0, c.width, c.height);
            var url = c.toDataURL("image/jpeg", tries[i][1]), b64 = url.slice(url.indexOf(",") + 1);
            if (url.indexOf("data:image/jpeg") !== 0) return reject("Bilden kunde inte läsas. Välj en annan bild.");
            if (b64.length * 0.75 <= PHOTO_OUT_MAX) return resolve({ b64: b64, url: url });
          }
          reject("Bilden är för stor. Välj en annan bild.");
        };
        img.onerror = function () { URL.revokeObjectURL(src); reject("Bilden kunde inte läsas. Välj en vanlig bild, till exempel JPG eller PNG."); };
        img.src = src;
      });
    }
    /** "+ Lägg till inspirationsbild", then the photos as small squares with a cross each, and a square to add one more. */
    function photoPicker() {
      var wrap = mk("div", "bf-photos");
      var input = mk("input");
      input.type = "file"; input.accept = "image/*"; input.multiple = true; input.hidden = true; input.tabIndex = -1;
      input.setAttribute("aria-hidden", "true");
      var open = mk("button", "bf-photo-open", "+ Lägg till inspirationsbild");
      open.type = "button";
      var label = mk("p", "bf-photo-label");
      var row = mk("div", "bf-photo-row");
      var hint = mk("p", "bf-photo-hint", "Högst " + PHOTO_MAX + " bilder, inga videor. Bara salongen ser dem.");
      var perr = mk("p", "bf-photo-err");
      perr.setAttribute("role", "alert");
      var busy = false;
      function pick() { if (!busy && state.photos.length < PHOTO_MAX) { perr.textContent = ""; perr.hidden = true; input.click(); } }
      function draw() {
        var n = state.photos.length;
        open.hidden = n > 0 || busy;
        row.hidden = hint.hidden = label.hidden = n === 0 && !busy;
        label.textContent = n > 1 ? "Inspirationsbilder" : "Inspirationsbild";
        perr.hidden = !perr.textContent;
        row.innerHTML = "";
        state.photos.forEach(function (p, i) {
          var tile = mk("div", "bf-photo");
          var im = mk("img"); im.src = p.url; im.alt = "Inspirationsbild " + (i + 1);
          var x = mk("button", "bf-photo-x", "×");
          x.type = "button"; x.setAttribute("aria-label", "Ta bort bild " + (i + 1));
          x.addEventListener("click", function () { state.photos.splice(i, 1); perr.textContent = ""; draw(); (row.querySelector(".bf-photo-x") || open).focus(); });
          tile.appendChild(im); tile.appendChild(x); row.appendChild(tile);
        });
        if (busy) row.appendChild(mk("div", "bf-photo is-busy", "…"));
        else if (n > 0 && n < PHOTO_MAX) {
          var add = mk("button", "bf-photo bf-photo-add", "+");
          add.type = "button"; add.setAttribute("aria-label", "Lägg till en bild till");
          add.addEventListener("click", pick);
          row.appendChild(add);
        }
      }
      open.addEventListener("click", pick);
      input.addEventListener("change", function () {
        var files = Array.prototype.slice.call(input.files || []);
        input.value = "";
        if (!files.length) return;
        var room = PHOTO_MAX - state.photos.length;
        perr.textContent = files.length > room ? "Högst " + PHOTO_MAX + " bilder, så bara " + (room === 1 ? "den första" : "de " + room + " första") + " togs med." : "";
        files = files.slice(0, Math.max(0, room));
        busy = true; draw();
        var mine = state;
        files.reduce(function (p, f) {
          return p.then(function () {
            return photoFromFile(f).then(function (photo) { if (state === mine && state.photos.length < PHOTO_MAX) state.photos.push(photo); },
              function (msg) { perr.textContent = typeof msg === "string" ? msg : "Bilden kunde inte läsas. Välj en annan bild."; });
          });
        }, Promise.resolve()).then(function () { busy = false; if (state === mine) draw(); });
      });
      wrap.appendChild(input); wrap.appendChild(open); wrap.appendChild(label); wrap.appendChild(row); wrap.appendChild(hint); wrap.appendChild(perr);
      draw();
      return wrap;
    }
    function field(label, input) {
      var f = mk("div", "bd-field");
      var l = mk("label", null, label);
      input.id = "bf-" + label.toLowerCase().replace(/[^a-zåäö]/g, "");
      l.setAttribute("for", input.id);
      f.appendChild(l);
      f.appendChild(input);
      return f;
    }
    function renderDetailsStep() {
      title.textContent = "Dina uppgifter";
      // 2026-11-14: one name field instead of two, the phone's own autofill on every field, the message behind a
      // link, and the summary only here (the line under the heading is hidden on this step, see goTo).
      var staffLabel = state.slot && state.slot.staffId ? staffName(state.slot.staffId) : "";
      var card = mk("dl", "bf-recap");
      [
        ["Tjänst", state.service.name + " · " + state.service.durationMinutes + " min" + (state.service.priceLabel ? " · " + state.service.priceLabel : "")],
        ["Tid", fmtSlot(state.slot.dateStr, state.slot.time)],
        ["Frisör", staffLabel],
      ].concat(state.profile.questions.map(function (qid) {
        var v = state.answers[qid] || "";
        if (qid === "hairThickness" && v === HAIR_TYPE_UNSURE) v = "Vet inte, frisören kollar på plats";
        return [QUESTIONS[qid].note, v];
      })).forEach(function (row) {
        if (!row[1]) return;
        card.appendChild(mk("dt", null, row[0]));
        card.appendChild(mk("dd", null, row[1]));
      });
      body.appendChild(card);

      var first = mk("input"); first.type = "text"; first.autocomplete = "name"; first.name = "name"; first.placeholder = "För- och efternamn"; first.setAttribute("autocapitalize", "words");
      var tel = mk("input"); tel.type = "tel"; tel.name = "tel";
      var mail = mk("input"); mail.type = "email"; mail.name = "email"; mail.autocomplete = "email"; mail.placeholder = "namn@exempel.se"; mail.setAttribute("inputmode", "email"); mail.setAttribute("autocapitalize", "off");
      var msg = mk("textarea"); msg.rows = 2; msg.maxLength = 300; msg.placeholder = state.profile.message || "T.ex. önskemål eller allergier";
      var form = mk("form", "bf-form");
      form.setAttribute("novalidate", "");
      form.setAttribute("autocomplete", "on");
      form.addEventListener("submit", function (e) { e.preventDefault(); nextBtn.click(); });
      form.appendChild(field("Namn", first));
      form.appendChild(field("Telefonnummer", tel));
      form.appendChild(field("E-post", mail));
      var msgField = field("Meddelande (valfritt)", msg);
      var msgOpen = mk("button", "bf-msg-open", "+ Lägg till ett meddelande till salongen");
      msgOpen.type = "button";
      msgOpen.addEventListener("click", function () { msgField.hidden = false; msgOpen.hidden = true; msg.focus(); });
      msgField.hidden = !(state.contact && state.contact.msg);
      msgOpen.hidden = !msgField.hidden;
      form.appendChild(msgOpen);
      form.appendChild(msgField);
      // Inspirationsbilder only where the server says so: hairdressers and salons (2026-11-23)
      var photoSlot = mk("div", "bf-photo-slot");
      form.appendChild(photoSlot);
      photosAllowed().then(function (ok) { if (ok && photoSlot.isConnected && !photoSlot.firstChild) photoSlot.appendChild(photoPicker()); });
      // Enter in a field books, like the button (a hidden submit button makes the phone's keyboard offer "Klar/Gå")
      var hiddenSubmit = mk("button"); hiddenSubmit.type = "submit"; hiddenSubmit.hidden = true; form.appendChild(hiddenSubmit);
      var err = mk("p", "bd-error");
      err.setAttribute("role", "alert");
      err.hidden = true;
      form.appendChild(err);
      body.appendChild(form);
      // Told where the details are asked for (GDPR, 2026-11-02). A plain line, not a box to tick: they're needed to book.
      if (apiBase) {
        var privacy = mk("p", "bf-privacy", "Salongen sparar dina uppgifter för att hantera bokningen. ");
        var privacyLink = mk("a", null, "Så hanteras dina uppgifter");
        privacyLink.href = apiBase.replace(/\/$/, "") + "/bookings/" + encodeURIComponent(companyId) + "/integritet";
        privacyLink.target = "_blank";
        privacyLink.rel = "noopener";
        privacy.appendChild(privacyLink);
        body.appendChild(privacy);
      }
      var phone = wirePhoneInput(tel);
      [first, mail, tel].forEach(function (i) { i.addEventListener("input", function () { if (i.hasAttribute("aria-invalid")) showErr(""); }); });
      if (state.contact) { first.value = state.contact.name; mail.value = state.contact.email || ""; msg.value = state.contact.msg; if (state.contact.tel) { tel.value = state.contact.tel; tel.dispatchEvent(new Event("input")); } }

      function showErr(text, input) {
        [first, mail, tel].forEach(function (i) { i.removeAttribute("aria-invalid"); });
        err.textContent = text || "";
        err.hidden = !text;
        if (input) { input.setAttribute("aria-invalid", "true"); input.focus(); }
      }
      setFooter(looksLive ? "Bekräfta bokning" : DEMO_CONFIRM_LABEL, true, function () {
        if (!/\p{L}{2,}/u.test(first.value)) return showErr("Fyll i ditt namn.", first);
        if (!isValidPhone(phone.value())) return showErr("Fyll i ett giltigt telefonnummer, t.ex. 70 123 45 67.", tel);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail.value.trim())) return showErr("Fyll i din e-post, så skickar vi en bekräftelse.", mail);
        showErr("");
        state.contact = { name: first.value.replace(/\s+/g, " ").trim(), tel: tel.value, email: mail.value.trim(), msg: msg.value.trim() };
        // One "Label: answer" per line, hair length + thickness together on
        // the first; the free-text message always last (it may span lines).
        var noteParts = [];
        var hairBits = ["hairLength", "hairThickness"].filter(function (qid) { return state.answers[qid]; })
          .map(function (qid) { return QUESTIONS[qid].note + ": " + state.answers[qid]; });
        if (hairBits.length) noteParts.push(hairBits.join(" · "));
        state.profile.questions.forEach(function (qid) {
          if (qid === "hairLength" || qid === "hairThickness" || !state.answers[qid]) return;
          noteParts.push(QUESTIONS[qid].note + ": " + state.answers[qid]);
        });
        if (state.contact.msg) noteParts.push("Meddelande: " + state.contact.msg);
        nextBtn.disabled = true;
        nextBtn.textContent = "Bokar…";
        if (!isLive) {
          setTimeout(function () {
            markDemoBooked(state.slot.dateStr, state.slot.time, state.slot.staffId, state.service.durationMinutes);
            next();
          }, 500);
          return;
        }
        apiFetch(apiBase + "/bookings/" + companyId, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bookingDate: state.slot.dateStr,
            timeLabel: state.slot.time,
            staffId: state.slot.staffId || undefined,
            serviceLabel: state.service.name,
            durationMinutes: state.service.durationMinutes,
            customerName: state.contact.name,
            customerPhone: phone.value(),
            customerEmail: state.contact.email,
            customerNote: noteParts.join("\n") || undefined,
            photos: state.photos.length ? state.photos.map(function (p) { return p.b64; }) : undefined,
          }),
        }, BOOKING_TIMEOUT_MS)
          .then(function (r) { return r.json().then(function (b) { return { ok: r.ok, status: r.status, body: b }; }); })
          .then(function (res) {
            if (res.ok) {
              state.confirmationEmailSent = !!(res.body && res.body.confirmationEmailSent);
              state.bookingId = (res.body && res.body.id) || null;
              return next();
            }
            nextBtn.disabled = false;
            nextBtn.textContent = "Bekräfta bokning";
            if (res.status >= 500) { showErr(bookingUnconfirmedText()); return; }
            if (res.status === 409) {
              state.slot = null;
              state.notice = "Tiden hann bokas av någon annan. Välj en ny tid.";
              goTo(steps.indexOf("time"));
              return;
            }
            showErr(res.body.error || "Kunde inte boka den tiden.");
          })
          .catch(function () {
            nextBtn.disabled = false;
            nextBtn.textContent = "Bekräfta bokning";
            showErr(bookingUnconfirmedText());
          });
      });
      // a computer starts in the name field; on a phone the keyboard would cover the summary before it is read
      if (!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches)) first.focus();
    }

    // ---- step: done ----
    /** A calendar entry for the booked visit as a data: link (.ics, local time, no time zone needed). */
    function calendarFile(serviceName, dateStr, time, minutes, staff) {
      try {
        var start = new Date(dateStr + "T" + time + ":00"), end = new Date(start.getTime() + (minutes || 30) * 60000);
        var stamp = function (d) { return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + "T" + pad2(d.getHours()) + pad2(d.getMinutes()) + "00"; };
        var esc = function (t) { return String(t || "").replace(/\\/g, "\\\\").replace(/[,;]/g, "\\$&").replace(/\s+/g, " ").trim(); };
        var siteName = (document.querySelector('meta[property="og:site_name"]') || {}).content || document.title.split(/\s[|–-]\s/)[0] || "";
        var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Skyltfonstret//Bokning//SV", "BEGIN:VEVENT",
          "UID:" + stamp(start) + "-" + Math.random().toString(36).slice(2) + "@bokning",
          "DTSTAMP:" + stamp(new Date()), "DTSTART:" + stamp(start), "DTEND:" + stamp(end),
          "SUMMARY:" + esc(serviceName + (siteName ? " hos " + siteName : "")),
          staff ? "DESCRIPTION:" + esc("Hos " + staff) : "", "URL:" + location.origin + location.pathname, "END:VEVENT", "END:VCALENDAR"].filter(Boolean);
        return "data:text/calendar;charset=utf-8," + encodeURIComponent(lines.join("\r\n"));
      } catch (e) { return ""; }
    }
    /**
     * Tipsa en vän (2026-12-25): the phone's own share sheet with a link that opens this salon's booking; on a computer
     * without one the link is copied, and if even that is refused it is shown to copy by hand. Nothing is sent by us.
     */
    function tipButton() {
      var wrap = mk("div", "bf-tip");
      var b = mk("button", "bf-tip-btn", "Tipsa en vän");
      b.type = "button";
      var said = mk("p", "bf-tip-said");
      said.setAttribute("role", "status");
      var url = location.href.split("#")[0].split("?")[0] + "#boka";
      var salon = ((document.querySelector('meta[property="og:site_name"]') || {}).content || document.title.split(/\s[|–-]\s/)[0] || "").trim();
      function show() {
        said.textContent = "";
        var input = mk("input", "bf-tip-link");
        input.type = "text"; input.readOnly = true; input.value = url;
        input.setAttribute("aria-label", "Länk att skicka till en vän");
        input.addEventListener("focus", function () { input.select(); });
        said.appendChild(input);
      }
      function copy() {
        if (!navigator.clipboard || !navigator.clipboard.writeText) return show();
        navigator.clipboard.writeText(url).then(function () { said.textContent = "Länken är kopierad. Klistra in den i ett meddelande."; }, show);
      }
      b.addEventListener("click", function () {
        var data = { title: salon, text: salon ? "Boka tid hos " + salon : "Boka tid", url: url };
        // the share sheet is for phones and tablets; a computer's is slower to use than a copied link
        var touch = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
        if (!touch || !navigator.share) return copy();
        navigator.share(data).catch(function (err) { if (!err || err.name !== "AbortError") copy(); });
      });
      wrap.appendChild(b);
      wrap.appendChild(said);
      return wrap;
    }

    /**
     * Bokningsserien (2026-12-25, backend config/bookingSeries.ts): the following visits in one go. The customer picks
     * how often, sees which days have their usual time (or the nearest free one), unticks what doesn't suit and books
     * them all. The booking just made is the key; the details already given are read from it on the server.
     */
    function seriesPanel(box, booked) {
      var base = apiBase + "/bookings/" + encodeURIComponent(companyId) + "/series/" + encodeURIComponent(booked.id);
      var asked = 0;
      var noTimes = "Det gick inte att hämta tider just nu. Din tid är bokad, de nästa kan du boka som vanligt.";
      box.innerHTML = "";
      box.appendChild(mk("p", "bf-again-lead", "Hur ofta vill du komma?"));
      var row = mk("div", "bf-again-row");
      var out = mk("div", "bf-series");
      out.setAttribute("aria-live", "polite");
      [4, 6, 8].forEach(function (weeks) {
        var b = mk("button", "bf-again-btn", "Var " + weeks + ":e vecka");
        b.type = "button";
        b.setAttribute("aria-pressed", "false");
        b.addEventListener("click", function () {
          Array.prototype.forEach.call(row.children, function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
          look(weeks, "");
        });
        row.appendChild(b);
      });
      box.appendChild(row);
      box.appendChild(out);
      row.firstChild.focus({ preventScroll: true });

      // on a phone the days would open below the edge: the panel moves to the top of the popup's own scroll area
      function toTop() {
        var s = box.parentElement;
        while (s && s !== popup && !(s.scrollHeight > s.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement;
        if (s && s !== popup) s.scrollTop += box.getBoundingClientRect().top - s.getBoundingClientRect().top;
      }
      function problem(text) {
        out.innerHTML = "";
        out.appendChild(mk("p", "bf-series-msg", text));
      }
      function look(weeks, notice) {
        var mine = ++asked;
        problem("Letar tider…");
        apiFetch(base + "?weeks=" + weeks, {}, API_TIMEOUT_MS)
          .then(function (r) { return r.json().then(function (b) { return { ok: r.ok, status: r.status, body: b }; }); })
          .then(function (res) {
            if (mine !== asked || !box.isConnected) return;
            if (!res.ok) return problem(res.status < 500 && res.body.error ? res.body.error : noTimes);
            list(weeks, res.body.visits || [], notice);
          })
          .catch(function () { if (mine === asked && box.isConnected) problem(noTimes); });
      }
      function list(weeks, visits, notice) {
        out.innerHTML = "";
        if (notice) out.appendChild(mk("p", "bf-series-msg", notice));
        if (!visits.length) return problem("Det går inte att boka så långt fram än.");
        var ul = mk("ul", "bf-series-list"), boxes = [];
        visits.forEach(function (v) {
          var li = mk("li"), l = mk("label", v.time ? null : "is-off"), c = mk("input");
          c.type = "checkbox";
          c.checked = !!v.time;
          c.disabled = !v.time;
          l.appendChild(c);
          var t = mk("span");
          t.appendChild(mk("strong", null, v.time ? fmtSlot(v.date, v.time) : fmtSlot(v.date, "").replace(/ kl\. $/, "")));
          if (!v.time) t.appendChild(mk("em", null, v.reason === "stängt" ? "Stängt" : "Fullt"));
          else if (!v.same) t.appendChild(mk("em", null, "Närmaste lediga tid"));
          l.appendChild(t);
          li.appendChild(l);
          ul.appendChild(li);
          if (v.time) boxes.push({ c: c, v: v });
        });
        out.appendChild(ul);
        if (!boxes.length) { out.appendChild(mk("p", "bf-series-msg", "Inga lediga tider då. Prova ett annat intervall.")); return; }
        var go = mk("button", "bf-series-go");
        go.type = "button";
        var said = mk("p", "bf-series-msg");
        said.setAttribute("role", "alert");
        function chosen() { return boxes.filter(function (x) { return x.c.checked; }).map(function (x) { return { date: x.v.date, time: x.v.time }; }); }
        function count() { var n = chosen().length; go.disabled = !n; go.textContent = n === 1 ? "Boka 1 besök till" : n ? "Boka " + n + " besök till" : "Välj minst ett besök"; }
        boxes.forEach(function (x) { x.c.addEventListener("change", count); });
        count();
        go.addEventListener("click", function () {
          said.textContent = "";
          go.disabled = true;
          go.textContent = "Bokar…";
          Array.prototype.forEach.call(box.querySelectorAll(".bf-again-btn, .bf-series-list input"), function (x) { x.disabled = true; });
          function open() {
            Array.prototype.forEach.call(row.children, function (x) { x.disabled = false; });
            boxes.forEach(function (x) { x.c.disabled = false; });
            count();
          }
          apiFetch(base, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ visits: chosen() }) }, BOOKING_TIMEOUT_MS)
            .then(function (r) { return r.json().then(function (b) { return { ok: r.ok, status: r.status, body: b }; }); })
            .then(function (res) {
              if (!box.isConnected) return;
              if (res.ok) return finished(res.body);
              open();
              if (res.status >= 500) { said.textContent = bookingUnconfirmedText(); return; }
              if (res.body.taken) return look(weeks, res.body.error);
              said.textContent = res.body.error || "Det gick inte att boka.";
            })
            .catch(function () { if (box.isConnected) { open(); said.textContent = bookingUnconfirmedText(); } });
        });
        out.appendChild(go);
        out.appendChild(said);
        toTop();
      }
      function finished(r) {
        box.innerHTML = "";
        var n = r.booked.length;
        var lead = mk("p", "bf-again-lead", n === 1 ? "Ett besök till är bokat" : n + " besök till är bokade");
        lead.setAttribute("role", "status");
        box.appendChild(lead);
        var ul = mk("ul", "bf-series-list is-done");
        r.booked.forEach(function (v) { ul.appendChild(mk("li", null, fmtSlot(v.date, v.time))); });
        box.appendChild(ul);
        (r.taken || []).forEach(function (v) { box.appendChild(mk("p", "bf-series-msg", fmtSlot(v.date, v.time) + " hann bokas av någon annan.")); });
        if (r.confirmationEmailSent && booked.email) box.appendChild(mk("p", "bf-done-fine", "Alla tider står i mejlet till " + booked.email + ". Där kan du avboka dem en och en."));
      }
    }

    function renderDoneStep() {
      if (!looksLive) {
        title.textContent = "Exempel";
        var example = mk("div", "bf-done");
        example.appendChild(mk("p", "bf-done-title", "Ingen tid har bokats"));
        example.appendChild(mk("p", "bf-done-line", "Det här var ett exempel på hur bokningen fungerar."));
        example.appendChild(mk("p", "bf-done-fine", demoContactLine()));
        body.appendChild(example);
        setFooter("Stäng", true, close);
        return;
      }
      title.textContent = "Klart!";
      var done = mk("div", "bf-done");
      var check = mk("div", "bf-done-check", "✓");
      done.appendChild(check);
      done.appendChild(mk("p", "bf-done-title", "Din tid är bokad"));
      done.appendChild(mk("p", "bf-done-line", state.service.name + ", " + fmtSlot(state.slot.dateStr, state.slot.time)));
      var who = staffName(state.slot.staffId);
      if (who) done.appendChild(mk("p", "bf-done-line", "Hos " + who));
      if (state.confirmationEmailSent && state.contact && state.contact.email) {
        done.appendChild(mk("p", "bf-done-fine", "Vi har skickat en bekräftelse till " + state.contact.email + ". Där kan du också avboka."));
      }
      // The visit into the visitor's own calendar (2026-11-14): a small .ics file made here, nothing is sent anywhere.
      var ics = calendarFile(state.service.name, state.slot.dateStr, state.slot.time, state.service.durationMinutes, who);
      if (ics) {
        var cal = mk("a", "bf-done-cal", "Lägg till i kalendern");
        cal.href = ics;
        cal.setAttribute("download", "bokning.ics");
        done.appendChild(cal);
      }
      // Boka nästa besök direkt (2026-12-24): the next visit booked while this one is fresh, the way a salon asks at the
      // till. Same service and person, the same weekday N weeks on; the time step opens on that day (Väntelistan's
      // &dag= logic), full or not. Nothing is booked until the visitor picks a time and confirms again.
      var again = mk("div", "bf-again");
      again.hidden = true;
      var next = mk("div", "bf-again-one");
      next.appendChild(mk("p", "bf-again-lead", "Vill du boka nästa besök redan nu?"));
      var nextRow = mk("div", "bf-again-row");
      [4, 6, 8].forEach(function (weeks) {
        var b = mk("button", "bf-again-btn", "Om " + weeks + " veckor");
        b.type = "button";
        b.addEventListener("click", function () {
          var d = new Date(state.slot.dateStr + "T12:00:00");
          d.setDate(d.getDate() + weeks * 7);
          var bookedName = state.service.name;
          close();
          openBooking(bookedName, who, isoDate(d));
        });
        nextRow.appendChild(b);
      });
      next.appendChild(nextRow);
      again.appendChild(next);
      done.appendChild(again);
      done.appendChild(mk("p", "bf-done-fine", "Vi ser fram emot ditt besök."));
      body.appendChild(done);
      var booked = { id: state.bookingId, email: state.contact && state.contact.email };
      extras().then(function (e) {
        if (!done.isConnected) return;
        next.hidden = !e.next;
        if (e.series && booked.id) {
          var many = mk("button", "bf-again-many", e.next ? "Eller boka flera besök på en gång" : "Boka flera besök på en gång");
          many.type = "button";
          many.addEventListener("click", function () { seriesPanel(again, booked); });
          again.appendChild(many);
        }
        again.hidden = !e.next && !again.querySelector(".bf-again-many");
        if (e.tip) done.appendChild(tipButton());
      });
      setFooter("Stäng", true, close);
    }

    // ---- open / close ----
    // No hair questions any more (operator decision 2026-10-04): the exact
    // service the visitor picks (e.g. "Highlights + Haircut - tjockt hår")
    // already sets the real time and price, and the answers only ever became
    // a note. Fewer steps, like Voady. The optional message to the stylist
    // stays in the details step (its hint still comes from the profile).
    function stepsFor(profile, withVariant) {
      return (withVariant ? ["variant"] : []).concat(["time", "details", "done"]);
    }
    // No online booking any more: the popup only says how to book, with the number to tap.
    function openPhoneOnly() {
      state = null;
      steps = ["done"];
      stepIndex = 0;
      popup.classList.add("is-open");
      backBtn.style.visibility = "hidden";
      progressFill.style.width = "100%";
      summary.hidden = true;
      modal.setAttribute("data-step", "done");
      title.textContent = "Boka tid";
      setFooter(null);
      body.innerHTML = "";
      var box = mk("div", "bf-down bf-phone-only");
      box.appendChild(mk("p", null, phoneOnlyText()));
      var tel = document.querySelector('a[href^="tel:"]');
      if (tel && salonPhone()) {
        var call = mk("a", "chip-link-btn", "Ring " + salonPhone());
        call.href = tel.getAttribute("href");
        box.appendChild(call);
      }
      body.appendChild(box);
      try { title.focus({ preventScroll: true }); } catch (e) {}
    }
    function open(service) {
      if (bookingByPhoneOnly) { openPhoneOnly(); return; }
      photosAllowed(); // asked now, answered before Dina uppgifter
      // A broad service group (wireServiceGroups): pick the exact variant first.
      if (service.variants) service = Object.assign({}, service, { variants: service.variants.map(withCatalogDuration) });
      service = withCatalogDuration(service);
      var group = service.variants && service.variants.length > 1 ? service : null;
      var first = group ? group.variants[0] : service;
      var profile = useHairStep ? profileFor(first.name) : { questions: [] };
      state = { group: group, service: group ? { name: group.name, durationMinutes: null, priceLabel: group.priceLabel || "" } : service, variantPicked: !group, profile: profile, answers: {}, staff: null, slot: null, dayStr: null, notice: "", weekOffset: 0, weekPicked: false, contact: state && state.contact ? state.contact : null, photos: [] };
      steps = stepsFor(profile, !!group);
      popup.classList.add("is-open");
      var opened = state;
      loadStaff().then(function (list) {
        // Pre-pick the person whose "Boka <namn>" link brought the visitor here.
        if (!preferredStaffName || !list || state !== opened || state.staff) return;
        var want = preferredStaffName.trim().toLowerCase();
        var match = list.filter(function (s) { return (s.name || "").trim().toLowerCase() === want; })[0];
        if (match) state.staff = match;
      });
      goTo(0);
    }
    function close() {
      popup.classList.remove("is-open");
      clearInterval(refreshTimer);
    }
    backBtn.addEventListener("click", function () {
      var step = steps[stepIndex];
      if (step === "details") state.slot = null;
      goTo(stepIndex - 1);
    });
    closeBtn.addEventListener("click", close);
    closeOnOutsideClick(popup, close);
    // Escape and clicks elsewhere in the popup close an open week picker
    // first; only a second Escape closes the whole popup.
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || !popup.classList.contains("is-open")) return;
      if (dismissPicker) { dismissPicker(); return; }
      close();
    });
    modal.addEventListener("mousedown", function (e) {
      if (dismissPicker && !e.target.closest(".bf-weekpick, .bf-range-btn")) dismissPicker();
    });

    bookBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var item = btn.closest(".price-item");
        var priceEl = item ? item.querySelector(".price-item-amount") : null;
        if (btn._variants) {
          open({ name: btn.getAttribute("data-service-name") || "Behandling", variants: btn._variants, priceLabel: priceEl ? "från " + priceEl.textContent.trim() : "" });
          return;
        }
        open({
          name: btn.getAttribute("data-service-name") || "Tjänst",
          durationMinutes: parseInt(btn.getAttribute("data-duration-minutes"), 10) || 30,
          priceLabel: priceEl ? (item.querySelector(".price-item-from") ? "från " : "") + priceEl.textContent.trim() : "",
        });
      });
    });

    // A link to the site ending in #boka=<tjänst>&hos=<namn> opens the booking with that service and that person
    // already picked (2026-12-24: the "Boka igen" button in Efter besöket's mails, backend config/afterVisit.ts).
    // The service is matched on its name as the price list has it, a variant inside a group included; with no such
    // service any more (renamed, removed) or a bare #boka the page goes to the price list instead, the person still
    // picked. The hash is taken away once used, so a reload or a shared address doesn't open it again.
    function openFromHash() {
      var m = /^#boka(?:=([^&]*))?(?:&hos=([^&]*))?(?:&dag=(\d{4}-\d{2}-\d{2}))?$/.exec(location.hash || "");
      if (!m) return;
      var dec = function (v) { try { return decodeURIComponent((v || "").replace(/\+/g, " ")).trim(); } catch (e) { return ""; } };
      if (window.history && history.replaceState) history.replaceState(history.state, "", location.pathname + location.search);
      openBooking(dec(m[1]), dec(m[2]), m[3] || null);
    }
    /** The booking for a service by its price-list name, a person and a day already picked (each optional). */
    function openBooking(serviceName, staffName, day) {
      var norm = function (v) { return String(v || "").replace(/\s+/g, " ").trim().toLowerCase(); };
      var want = norm(serviceName);
      var who = staffName || "";
      if (day) preferredDay = day;
      if (who) preferredStaffName = who;
      var btn = null;
      if (want) {
        Array.prototype.some.call(bookBtns, function (b) {
          if (norm(b.getAttribute("data-service-name")) !== want) return false;
          btn = b;
          return !b._variants; // the exact service beats a group that happens to share its name
        });
      }
      if (btn) { btn.click(); return; }
      var target = bookBtns[0].closest("section") || bookBtns[0];
      target.scrollIntoView({ behavior: "auto", block: "start" });
    }
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
  }

  var WEEKDAY_SHORT = ["Sön", "Mån", "Tis", "Ons", "Tors", "Fre", "Lör"];
  var WEEKDAY_LONG = ["Söndag", "Måndag", "Tisdag", "Onsdag", "Torsdag", "Fredag", "Lördag"];

  // Hero intro (2026-10-01): builds the standard name-driven hero animation
  // from ONE bare tag — `<h1 class="hero-intro" data-effect="lockup"
  // data-above="Hårsalong · Östermalm" data-below="Sedan 2011">Namn</h1>` —
  // so the model never writes this markup/CSS itself. See the long comment
  // above `.hero-intro` in site-kit.css for the why. All visible text is set
  // with textContent (never innerHTML), so data-above/data-below/the name
  // can't inject markup. The original h1 text stays in a visually hidden
  // span for screen readers/SEO; the animated copy is aria-hidden.
  var HERO_EFFECTS = ["lockup", "horizon", "tapet", "watermark", "initial", "redaktion", "monogram"];

  function heroSplitLines(str, max) {
    var out = [];
    var cur = "";
    str.split(" ").forEach(function (w) {
      if (!w) return;
      if (cur && (cur + " " + w).length > max) {
        out.push(cur);
        cur = w;
      } else {
        cur = cur ? cur + " " + w : w;
      }
    });
    if (cur) out.push(cur);
    // Same number of lines, but evened out: "ANNIKAS KLIPPERIA / AB" reads as "ANNIKAS / KLIPPERIA AB".
    var words = str.split(" ").filter(Boolean);
    var n = out.length;
    if (n < 2 || n > 3 || words.length < n + 1) return out;
    var join = function (from, to) { return words.slice(from, to).join(" "); };
    var best = null;
    var bestLongest = Infinity;
    for (var i = 1; i < words.length; i++) {
      var parts = n === 2 ? [[0, i], [i, words.length]] : null;
      if (n === 3) {
        for (var j = i + 1; j < words.length; j++) {
          var p3 = [[0, i], [i, j], [j, words.length]];
          var l3 = p3.map(function (r) { return join(r[0], r[1]); });
          var m3 = Math.max.apply(null, l3.map(function (l) { return l.length; }));
          if (m3 <= max && m3 < bestLongest) { bestLongest = m3; best = l3; }
        }
        continue;
      }
      var l2 = parts.map(function (r) { return join(r[0], r[1]); });
      var m2 = Math.max(l2[0].length, l2[1].length);
      if (m2 <= max && m2 < bestLongest) { bestLongest = m2; best = l2; }
    }
    return best || out;
  }

  function heroEl(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  function wireHeroIntro() {
    var host = document.querySelector(".hero-intro");
    if (!host || host.classList.contains("is-built")) return;
    var name = (host.textContent || "").replace(/\s+/g, " ").trim();
    if (!name) return;
    var effect = host.getAttribute("data-effect");
    if (HERO_EFFECTS.indexOf(effect) < 0) effect = "lockup";
    // A grown initial next to a very long name ends up tiny (the whole row has
    // to fit the width), so long names always get the lockup instead.
    if (effect === "initial" && name.length > 18) effect = "lockup";
    var above = (host.getAttribute("data-above") || "").replace(/\s+/g, " ").trim().slice(0, 60);
    var below = (host.getAttribute("data-below") || "").replace(/\s+/g, " ").trim().slice(0, 60);
    var up = name.toLocaleUpperCase("sv-SE");
    var lines = heroSplitLines(up, 13);
    var longest = lines.reduce(function (m, l) { return Math.max(m, l.length); }, 1);

    var sr = heroEl("span", "hi-sr", name);
    var vis = heroEl("span", "hi-vis");
    vis.setAttribute("aria-hidden", "true");
    function small(cls, text, delay) {
      var el = heroEl("span", "hi-small " + cls, text);
      el.style.setProperty("--d", delay);
      return el;
    }
    function nameBlock() {
      var n = heroEl("span", "hi-name");
      lines.forEach(function (l) { n.appendChild(heroEl("span", "", l)); });
      return n;
    }
    var w = longest * 0.95 + 0.4; // widest line, in em (Italiana-like caps + .3em tracking)

    if (effect === "lockup") {
      if (above) vis.appendChild(small("hi-above", above, "0.6s"));
      var row = heroEl("span", "hi-row");
      row.appendChild(heroEl("i", "hi-rule l"));
      row.appendChild(nameBlock());
      row.appendChild(heroEl("i", "hi-rule r"));
      vis.appendChild(row);
      if (below) vis.appendChild(small("hi-below", below, "2.4s"));
    } else if (effect === "horizon") {
      w = longest * 0.95 + 0.8;
      if (above) vis.appendChild(small("hi-above", above, "0.6s"));
      var rise = heroEl("span", "hi-rise");
      rise.appendChild(nameBlock());
      vis.appendChild(rise);
      vis.appendChild(heroEl("span", "hi-hline"));
      vis.appendChild(heroEl("span", "hi-glow"));
      if (below) vis.appendChild(small("hi-below", below, "2.8s"));
    } else if (effect === "tapet") {
      w = up.length * 1.0 + 0.6; // the wallpaper rows carry the whole name on one line
      if (above) vis.appendChild(small("hi-above", above, "0.4s"));
      var tapet = heroEl("span", "hi-tapet");
      var dist = [2, 1, 0, 1, 2];
      for (var r = 0; r < 5; r++) {
        var trow = heroEl("span", "hi-trow" + (r === 2 ? " c" : ""));
        trow.style.setProperty("--dx", (r % 2 ? 1 : -1) * 260 + "px");
        trow.style.setProperty("--d", (0.2 + dist[r] * 0.18).toFixed(2) + "s");
        for (var c = 0; c < 7; c++) {
          trow.appendChild(heroEl("span", r === 2 && c === 3 ? "mid" : "", up));
        }
        tapet.appendChild(trow);
      }
      vis.appendChild(tapet);
      if (below) vis.appendChild(small("hi-below", below, "3.6s"));
    } else if (effect === "watermark") {
      w = longest * 0.8 + 0.4;
      var wm = heroEl("span", "hi-wm");
      wm.appendChild(heroEl("span", "hi-wm-ini", up.charAt(0)));
      if (above) wm.appendChild(small("hi-above", above, "0.8s"));
      wm.appendChild(nameBlock());
      if (below) wm.appendChild(small("hi-below", below, "2.4s"));
      vis.appendChild(wm);
    } else if (effect === "initial") {
      var rest = up.slice(1);
      w = 4.5 + rest.length * 0.95 + 0.4;
      if (above) vis.appendChild(small("hi-above", above, "0.6s"));
      var irow = heroEl("span", "hi-ini-row");
      irow.appendChild(heroEl("span", "hi-ini-big", up.charAt(0)));
      irow.appendChild(heroEl("span", "hi-ini-rest", rest));
      vis.appendChild(irow);
      if (below) vis.appendChild(small("hi-below", below, "3.2s"));
    } else if (effect === "monogram") {
      // Monogrammet (favourite #3 in design-mockups/hero-effects/favoriter):
      // a ring is drawn, the initials light up inside it, the name settles
      // underneath with its letter-spacing tightening, then the small lines.
      // The name is small here, so it may run up to 18 characters per line
      // (one calm line for most names, as in the lab).
      lines = heroSplitLines(up, 18);
      longest = lines.reduce(function (m, l) { return Math.max(m, l.length); }, 1);
      w = longest * 1.3 + 0.5; // .5em tracking
      var words = up.split(" ").filter(function (x) { return /\p{L}/u.test(x); });
      var initials = words.slice(0, 2).map(function (x) { return x.match(/\p{L}/u)[0]; }).join("") || up.charAt(0);
      var mg = heroEl("span", "hi-mono");
      var ring = heroEl("span", "hi-ring");
      ring.appendChild(heroEl("span", "hi-mono-ini", initials));
      mg.appendChild(ring);
      mg.appendChild(nameBlock());
      if (above) mg.appendChild(small("hi-above", above, "3.4s"));
      if (below) mg.appendChild(small("hi-below", below, "3.8s"));
      vis.appendChild(mg);
    } else {
      // redaktion: the full name lives in the header at the very top, so the
      // hero itself shows the initial in two halves plus the small lines.
      var ed = heroEl("span", "hi-ed");
      if (above) ed.appendChild(small("hi-above", above, "1.2s"));
      var mono = heroEl("span", "hi-ed-mono");
      mono.appendChild(heroEl("span", "t", up.charAt(0)));
      mono.appendChild(heroEl("span", "b", up.charAt(0)));
      ed.appendChild(mono);
      if (below) ed.appendChild(small("hi-below", below, "2.4s"));
      vis.appendChild(ed);
    }

    // Reservlösningar: the prompt asks for --font-head/--paper/--ink/--accent on
    // :root, but if a generated site left one out, derive it from what the page
    // really uses instead of falling back to a generic font or color.
    var rootStyle = getComputedStyle(document.documentElement);
    function missing(prop) { return !rootStyle.getPropertyValue(prop).trim(); }
    if (missing("--font-head")) {
      var headingEl = document.querySelector("h2, h3");
      if (headingEl) host.style.setProperty("--font-head", getComputedStyle(headingEl).fontFamily);
    }
    if (missing("--paper")) host.style.setProperty("--paper", getComputedStyle(document.body).backgroundColor);
    if (missing("--ink")) host.style.setProperty("--ink", getComputedStyle(document.body).color);
    if (missing("--accent")) {
      var cta = document.querySelector(".hero a, .hero button, a.btn, a.cta");
      if (cta) {
        var ccs = getComputedStyle(cta);
        var transparent = /rgba?\(\s*0\s*,\s*0\s*,\s*0\s*(,\s*0\s*)?\)|transparent/i;
        host.style.setProperty("--accent", transparent.test(ccs.backgroundColor) ? ccs.color : ccs.backgroundColor);
      }
    }

    host.style.setProperty("--hi-w", w.toFixed(2));
    host.textContent = "";
    host.appendChild(sr);
    host.appendChild(vis);
    host.setAttribute("data-effect", effect);
    host.classList.add("is-built");
    // Lets site-kit.css react to the chosen effect from outside the h1
    // (e.g. hiding the header logo under the horizon effect).
    document.body.setAttribute("data-hero-effect", effect);
  }

  /**
   * The site follows Bokningar (2026-10-13, config/siteDataSync.ts): the price
   * list, the opening hours and the team come from the same records the
   * booking uses. The server already writes them into the page on every
   * publish; this asks for today's values (GET /bookings/:id/site-data) and
   * updates the same blocks before they are wired, so a change in Bokningar
   * shows at once. Same rules as syncPriceList() there: rows matched by name
   * get the catalog's name, time and price, missing services get a row in
   * their category, rows the catalog doesn't have go, empty groups go. No
   * answer within 1.5 s = the page as published.
   */
  // Reading prices, hours and staff books nothing, so it runs in demo mode
  // too (data-live only decides whether bookings are real, see DEMO_STAFF).
  function siteDataSource() {
    var el = document.getElementById("bookingWidget") || document.querySelector("[data-company-id][data-api-base]");
    if (!el || !el.getAttribute("data-company-id") || !el.getAttribute("data-api-base")) return null;
    return { companyId: el.getAttribute("data-company-id"), apiBase: el.getAttribute("data-api-base"), live: el.getAttribute("data-live") === "true" };
  }
  function loadSiteData(done) {
    // Inside Skyltfönstret's editor (marketing-site/editor.js): its data, drafts included.
    try {
      var editor = window.parent !== window && window.parent.SkyltEditor;
      if (editor && editor.siteData) { var drafted = editor.siteData(); if (drafted) { done(drafted); return; } }
    } catch (e) {}
    var src = siteDataSource();
    if (!src || !window.fetch || !document.querySelector(".menu-groups, .hours-list, .team-block, #besok")) { done(null); return; }
    var finished = false;
    var finish = function (data) { if (finished) return; finished = true; clearTimeout(timer); done(data); };
    var timer = setTimeout(function () { finish(null); }, 1500);
    fetch(src.apiBase + "/bookings/" + src.companyId + "/site-data")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(finish, function () { finish(null); });
  }
  /**
   * Visit counter (2026-10-15): one beacon per page view of the PUBLISHED site,
   * counted per salon and day by POST /bookings/:id/visit. Nothing about the
   * visitor is sent (no cookie, no id). Not counted: any page shown inside a
   * frame (Skyltfönstret's editor, AIOS, the tutorial), anything served from
   * our own server (/preview), automated browsers (the screenshot review), and
   * sites that aren't a customer's yet: only with data-live="true", set when the
   * agency turns real bookings on in AIOS (the server checks that too).
   */
  function countVisit() {
    try {
      var src = siteDataSource();
      if (!src || src.live !== true || window.parent !== window || navigator.webdriver) return;
      var api = new URL(src.apiBase, location.href);
      if (api.origin === location.origin) return;
      var url = api.href.replace(/\/$/, "") + "/bookings/" + encodeURIComponent(src.companyId) + "/visit";
      if (navigator.sendBeacon) navigator.sendBeacon(url);
      else if (window.fetch) fetch(url, { method: "POST", mode: "no-cors", keepalive: true });
    } catch (e) {}
  }
  /**
   * Has the salon seen its demo? (2026-12-02, backend config/demoViews.ts). The demo link in the sales mail
   * carries ?d=<token>. Opened with it, the page pings POST /bookings/:id/demo-view at once and every 20 s while
   * it is in view, with how far down it has been and whether the booking was opened, so AIOS can show "sett
   * sidan" and "inne just nu". The token is taken out of the address bar (a shared or bookmarked address isn't
   * counted as them) and kept for this tab only, so a reload continues the same visit. Nothing is stored on the
   * visitor's device beyond that tab, no cookie. Not inside a frame, not in automated browsers.
   */
  function wireDemoView() {
    try {
      var src = siteDataSource();
      if (!src || window.parent !== window || navigator.webdriver) return;
      var token = null, visit = null;
      var m = /[?&]d=([A-Za-z0-9_-]{8,32})(?:&|$)/.exec(location.search);
      try { var saved = JSON.parse(sessionStorage.getItem("aiosDemoView") || "null"); if (saved && saved.t && saved.v) { token = saved.t; visit = saved.v; } } catch (e) {}
      if (m && m[1] !== token) {
        token = m[1];
        visit = (Date.now().toString(36) + Math.random().toString(36).slice(2, 12)).replace(/[^a-z0-9]/g, "");
      }
      if (!token) return;
      try { sessionStorage.setItem("aiosDemoView", JSON.stringify({ t: token, v: visit })); } catch (e) {}
      if (m && window.history && history.replaceState) {
        var rest = location.search.replace(/([?&])d=[^&]*(&|$)/, function (_, a, b) { return b ? a : ""; }).replace(/[?&]$/, "");
        history.replaceState(history.state, "", location.pathname + rest + location.hash);
      }
      var url = src.apiBase.replace(/\/$/, "") + "/bookings/" + encodeURIComponent(src.companyId) + "/demo-view";
      var maxScroll = 0, booking = false;
      function measure() {
        var doc = document.documentElement;
        var h = Math.max(doc.scrollHeight - window.innerHeight, 1);
        maxScroll = Math.max(maxScroll, Math.min(100, Math.round(((window.scrollY || doc.scrollTop || 0) / h) * 100)));
        if (!booking && document.querySelector("#bookingWidget.is-open, .booking-widget-backdrop.is-open, [id^='bd'].is-open")) booking = true;
      }
      function ping() {
        measure();
        var body = JSON.stringify({ t: token, v: visit, s: maxScroll, b: booking });
        try {
          if (navigator.sendBeacon && navigator.sendBeacon(url, body)) return;
        } catch (e) {}
        if (window.fetch) fetch(url, { method: "POST", mode: "no-cors", keepalive: true, body: body }).catch(function () {});
      }
      window.addEventListener("scroll", measure, { passive: true });
      document.addEventListener("click", function () { setTimeout(measure, 300); }, true);
      ping();
      setInterval(function () { if (document.visibilityState === "visible") ping(); }, 20000);
      document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") ping(); });
      window.addEventListener("pagehide", ping);
    } catch (e) {}
  }
  var DAY_ROWS = [["1", "Måndag"], ["2", "Tisdag"], ["3", "Onsdag"], ["4", "Torsdag"], ["5", "Fredag"], ["6", "Lördag"], ["0", "Söndag"]];
  function syncHoursDom(weekly) {
    Array.prototype.forEach.call(document.querySelectorAll(".hours-list"), function (list) {
      list.textContent = "";
      DAY_ROWS.forEach(function (d) {
        var h = weekly[d[0]];
        var li = document.createElement("li");
        var day = document.createElement("span");
        day.className = "hd-day";
        day.textContent = d[1];
        var time = document.createElement("span");
        time.className = "hd-time";
        time.textContent = h ? h.open + "–" + h.close : "Stängt";
        li.appendChild(day);
        li.appendChild(time);
        list.appendChild(li);
      });
      list.classList.remove("hours-placeholder");
    });
    Array.prototype.forEach.call(document.querySelectorAll(".hours-placeholder-note"), function (p) { p.parentNode.removeChild(p); });
  }
  function normService(name) {
    return String(name || "").normalize("NFC").toLowerCase().replace(/[‐-―]/g, "-").replace(/\s+/g, " ").replace(/^[\s.,:;·-]+|[\s.,:;·-]+$/g, "").trim();
  }
  function priceParts(label) {
    var t = String(label || "").replace(/\s+/g, " ").trim();
    var m = /^från\s+(.*)$/i.exec(t);
    var amount = (m ? m[1] : t).trim();
    return { from: !!m && !!amount, amount: amount || "Pris på förfrågan" };
  }
  function priceItemEl(s) {
    var p = priceParts(s.price_label);
    var item = document.createElement("div");
    item.className = "price-item";
    item.innerHTML = '<div class="price-item-info"><span class="price-item-name"></span><span class="price-item-duration"></span></div><div class="price-item-price">' + (p.from ? '<span class="price-item-from">Från</span>' : "") + '<span class="price-item-amount"></span></div><button class="price-item-book-btn" type="button">Boka</button>';
    item.querySelector(".price-item-name").textContent = s.name;
    item.querySelector(".price-item-duration").textContent = s.duration_minutes + " min";
    item.querySelector(".price-item-amount").textContent = p.amount;
    var btn = item.querySelector(".price-item-book-btn");
    btn.setAttribute("data-service-name", s.name);
    btn.setAttribute("data-duration-minutes", String(s.duration_minutes));
    return item;
  }
  function groupLabel(group) {
    var h = group.querySelector("h2, h3, h4");
    if (!h) return "";
    var c = h.cloneNode(true);
    Array.prototype.forEach.call(c.querySelectorAll(".menu-group-count"), function (x) { x.parentNode.removeChild(x); });
    return c.textContent.replace(/\s+/g, " ").trim();
  }
  /**
   * Back to the page's plain markup before the rows are compared with Bokningar. wireServiceGroups and wirePriceMenu ran
   * on load, and a group's own row ("Klippning", "Herr") is no service, so the comparison removed it and the group's
   * services stayed hidden: most of the price list vanished (Salong Storgatan 50, 2026-11-02). Both are wired again after.
   */
  function unwirePrices(root) {
    Array.prototype.forEach.call(root.querySelectorAll(".service-group-row"), function (r) { r.parentNode.removeChild(r); });
    Array.prototype.forEach.call(root.querySelectorAll(".service-group.sg-built"), function (g) {
      g.classList.remove("sg-built");
      Array.prototype.forEach.call(g.children, function (c) { c.hidden = false; c.classList.remove("service-variant"); });
    });
    Array.prototype.forEach.call(root.querySelectorAll(".menu-group"), function (g) {
      g.hidden = false;
      g.removeAttribute("role");
      g.removeAttribute("aria-labelledby");
      root.appendChild(g);
    });
    Array.prototype.forEach.call(root.querySelectorAll(".pm-menu, .pm-list"), function (el) { el.parentNode.removeChild(el); });
    root.classList.remove("pm-enhanced", "pm-tabs", "pm-tint", "pm-plain", "pm-open", "pm-columns", "pm-stack");
  }
  /** The order set in Bokningar > Tjänster (2026-11-04), same rule as reorderNodes() in siteDataSync.ts: every level is
   *  sorted by the first catalog service it holds, headings and notes stay where they are. */
  function orderPricesDom(container, rankOf) {
    var kids = Array.prototype.filter.call(container.children, function (el) { return rankOf(el) !== null; });
    var sorted = kids.map(function (el, i) { return { el: el, r: rankOf(el), i: i }; }).sort(function (a, b) { return a.r - b.r || a.i - b.i; });
    if (sorted.some(function (x, i) { return x.el !== kids[i]; })) {
      var marks = kids.map(function (el) { var m = document.createComment(""); container.insertBefore(m, el); return m; });
      kids.forEach(function (el) { container.removeChild(el); });
      marks.forEach(function (m, i) { container.replaceChild(sorted[i].el, m); });
    }
    Array.prototype.forEach.call(container.children, function (el) { if (el.querySelectorAll(".price-item").length > 1) orderPricesDom(el, rankOf); });
  }
  /**
   * The price list built from Bokningar > Tjänster (2026-11-07, Edwin: salons make their own undergrupper, like
   * Balayage's Färg > Balayage > the balayage services). Same rule as regroupPriceList() in siteDataSync.ts: every
   * category holds exactly its services in the catalog's order, each undergrupp as one .service-group (name, short
   * line, its services) where its first service is, every other service a choice of its own; headings and notes stay.
   */
  function isChoice(el) { return el.classList.contains("service-group") || el.classList.contains("price-item"); }
  function regroupPricesDom(root, services, groups) {
    var byId = {};
    groups.forEach(function (g) { byId[g.id] = g; });
    var existing = Array.prototype.filter.call(root.children, function (el) { return el.classList.contains("menu-group"); });
    var cats = [], byCat = {};
    services.forEach(function (s) {
      // a service in a group is listed in the group's own category, wherever the service itself belongs
      var home = s.group_id && byId[s.group_id] ? String(byId[s.group_id].category || "").trim() : "";
      var cat = home || String(s.category || "").trim() || (existing.length === 1 ? groupLabel(existing[0]) : "Övrigt");
      var k = cat.toLowerCase();
      if (!byCat[k]) { byCat[k] = []; cats.push(cat); }
      byCat[k].push(s);
    });
    var anchor = document.createComment("");
    root.insertBefore(anchor, existing[0] || null);
    existing.forEach(function (g) { root.removeChild(g); });
    cats.forEach(function (cat) {
      var el = existing.filter(function (g) { return groupLabel(g).toLowerCase() === cat.toLowerCase(); })[0];
      if (!el) {
        el = document.createElement("div");
        el.className = "menu-group";
        var h = document.createElement("h3");
        h.textContent = cat;
        el.appendChild(h);
      }
      var kids = Array.prototype.slice.call(el.children);
      var mark = document.createComment("");
      el.insertBefore(mark, kids.filter(isChoice)[0] || null);
      kids.forEach(function (k) { if (isChoice(k)) el.removeChild(k); });
      var open = {};
      byCat[cat.toLowerCase()].forEach(function (s) {
        var g = s.group_id ? byId[s.group_id] : null;
        if (g && open[g.id]) { open[g.id].appendChild(priceItemEl(s)); return; }
        var sg = document.createElement("div");
        sg.className = "service-group";
        var nm = document.createElement("span");
        nm.className = "service-group-name";
        nm.textContent = g ? g.name : s.name;
        sg.appendChild(nm);
        if (g && g.description) {
          var d = document.createElement("span");
          d.className = "service-group-desc";
          d.textContent = g.description;
          sg.appendChild(d);
        }
        sg.appendChild(priceItemEl(s));
        el.insertBefore(sg, mark);
        if (g) open[g.id] = sg;
      });
      el.removeChild(mark);
      root.insertBefore(el, anchor);
    });
    root.removeChild(anchor);
  }
  function syncPricesDom(services, ordered, serviceGroups) {
    var root = document.querySelector(".menu-groups");
    if (!root) return;
    unwirePrices(root);
    var byKey = {};
    services.forEach(function (s) { var k = normService(s.name); if (!byKey[k]) byKey[k] = s; });
    var seen = {};
    Array.prototype.forEach.call(root.querySelectorAll(".price-item"), function (item) {
      var nameEl = item.querySelector(".price-item-name");
      var key = normService(nameEl ? nameEl.textContent : "");
      var s = byKey[key];
      if (!s || seen[key]) { item.parentNode.removeChild(item); return; }
      seen[key] = true;
      var amount = item.querySelector(".price-item-amount");
      var btn = item.querySelector("[data-duration-minutes]");
      var p = priceParts(s.price_label);
      var same = nameEl.textContent.trim() === s.name && amount && amount.textContent.trim() === p.amount &&
        !!item.querySelector(".price-item-from") === p.from && (!btn || btn.getAttribute("data-duration-minutes") === String(s.duration_minutes));
      if (!same) item.parentNode.replaceChild(priceItemEl(s), item);
    });
    Array.prototype.forEach.call(root.querySelectorAll(".service-group"), function (g) { if (!g.querySelector(".price-item")) g.parentNode.removeChild(g); });
    var groups = Array.prototype.filter.call(root.children, function (el) { return el.classList.contains("menu-group"); });
    groups = groups.filter(function (g) { if (g.querySelector(".price-item")) return true; g.parentNode.removeChild(g); return false; });
    services.forEach(function (s) {
      var key = normService(s.name);
      if (seen[key]) return;
      seen[key] = true;
      var cat = String(s.category || "").trim() || (groups.length === 1 ? groupLabel(groups[0]) : "Övrigt");
      var target = groups.filter(function (g) { return groupLabel(g).toLowerCase() === cat.toLowerCase(); })[0];
      if (!target) {
        target = document.createElement("div");
        target.className = "menu-group";
        var h = document.createElement("h3");
        h.textContent = cat;
        target.appendChild(h);
        root.appendChild(target);
        groups.push(target);
      }
      var sg = document.createElement("div");
      sg.className = "service-group";
      var sgName = document.createElement("span");
      sgName.className = "service-group-name";
      sgName.textContent = s.name;
      sg.appendChild(sgName);
      sg.appendChild(priceItemEl(s));
      target.appendChild(sg);
    });
    if (serviceGroups) {
      regroupPricesDom(root, services, serviceGroups);
      groups = Array.prototype.filter.call(root.children, function (el) { return el.classList.contains("menu-group"); });
    }
    groups.forEach(function (g) {
      var badge = g.querySelector(".menu-group-count");
      if (badge) badge.textContent = String(g.querySelectorAll(".price-item").length);
    });
    var note = root.previousElementSibling;
    if (note && note.classList.contains("price-example-note")) note.parentNode.removeChild(note);
    if (ordered && !serviceGroups) {
      var at = {};
      services.forEach(function (s, i) { var k = normService(s.name); if (!(k in at)) at[k] = i; });
      orderPricesDom(root, function (el) {
        var best = null, names = el.classList.contains("price-item-name") ? [el] : el.querySelectorAll(".price-item-name");
        Array.prototype.forEach.call(names, function (n) { var i = at[normService(n.textContent)]; if (i !== undefined && (best === null || i < best)) best = i; });
        return best;
      });
    }
  }
  function syncTeamDom(team) {
    var block = document.querySelector(".team-block");
    if (!team || team.count < 2 || !team.html) {
      if (block) { var sec = block.closest("section"); (sec || block).hidden = true; }
      return;
    }
    var tmp = document.createElement("div");
    tmp.innerHTML = team.html;
    var fresh = tmp.firstElementChild;
    if (!fresh) return;
    if (block) {
      if (block.outerHTML !== fresh.outerHTML) block.parentNode.replaceChild(fresh, block);
      return;
    }
    var anchor = document.getElementById("besok") || document.querySelector("footer");
    if (!anchor || !anchor.parentNode) return;
    var section = document.createElement("section");
    section.className = "section";
    section.id = "teamet";
    section.appendChild(fresh);
    anchor.parentNode.insertBefore(section, anchor);
  }
  function applySiteData(data) {
    try { if (data.hours) syncHoursDom(data.hours); } catch (e) {}
    try { if (data.specialDays) syncSpecialDom(data.specialDays); } catch (e) {}
    try { if (data.services && data.services.length) syncPricesDom(data.services, !!data.servicesOrdered, data.groups || null); } catch (e) {}
    try { if (data.team) syncTeamDom(data.team); } catch (e) {}
  }

  /** "Tillfälligt stängt" (config/directEdit.ts): the banner goes away by itself after its last day. */
  function wireClosure() {
    var d = new Date();
    var today = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    Array.prototype.forEach.call(document.querySelectorAll(".sk-closure"), function (el) {
      var to = el.getAttribute("data-to");
      if (to && today > to) el.hidden = true;
    });
  }

  /**
   * A part the salon hid (Ändringar > Delar av sidan, config/pageSections.ts): site-kit.css hides the part, this hides
   * the menu's links to it (and a list item holding only that link), so the menu never points at nothing.
   */
  function wireHiddenSections() {
    Array.prototype.forEach.call(document.querySelectorAll('a[href^="#"]'), function (a) {
      var id = a.getAttribute("href").slice(1);
      var to = id && document.getElementById(id);
      if (!to || !to.closest("[data-sk-hidden]")) return;
      var li = a.parentNode && a.parentNode.tagName === "LI" && a.parentNode.children.length === 1 ? a.parentNode : null;
      (li || a).style.display = "none";
    });
  }

  // Google's map only after a click (2026-12-23, visitSection.ts deferMapEmbeds): an embedded Google map sets Google's
  // cookies and sends the visitor's IP address to Google as soon as it loads, which needs the visitor's yes. The map
  // waits in a <template> (never loaded by the browser) until the button in its place is clicked.
  function wireMapDefer() {
    var slots = document.querySelectorAll(".map-defer");
    for (var i = 0; i < slots.length; i++) {
      (function (slot) {
        var btn = slot.querySelector(".map-defer-btn");
        var tpl = slot.querySelector("template");
        if (!btn || !tpl || !tpl.content || slot.getAttribute("data-wired")) return;
        slot.setAttribute("data-wired", "1");
        btn.addEventListener("click", function () {
          var map = tpl.content.cloneNode(true);
          var frame = map.querySelector("iframe");
          if (frame) frame.removeAttribute("loading");
          if (slot.parentNode) slot.parentNode.replaceChild(map, slot);
        });
      })(slots[i]);
    }
  }

  function init() {
    wireMapDefer();
    wireClosure();
    wireHiddenSections();
    renderStars();
    wireServiceGroups();
    wirePriceMenu();
    wireHoursList();
    wireFaqMenu();
    wireReviewsBlock();
    wireCountUp();
    wireReveal();
    wireHeroIntro();
    wireNameWrite();
    wireFlowLines();
    wireSignatureMark();
    wireMonoBadge();
    wireHeaderScrollState();
    countVisit();
    wireDemoView();

    // Prices, hours, team and everything booking reads from them are wired
    // after today's values from Bokningar are in (loadSiteData above).
    loadSiteData(function (data) {
      if (data) applySiteData(data);
      if (data && data.phoneOnly) bookingByPhoneOnly = true;
      wireServiceGroups();
      wirePriceMenu();
      wireHoursList();
      wireBooking();

      // The legacy always-visible calendar uses the shared #bdBackdrop confirm
      // modal; the per-service popup has its own details step (wireBookingFlow).
      var calRoot = document.getElementById("bookingCal");
      if (calRoot) {
        var confirmModal = createConfirmModal(
          calRoot.getAttribute("data-api-base") || "",
          calRoot.getAttribute("data-company-id"),
          calRoot.getAttribute("data-live") === "true"
        );
        wireBookingCalendar(confirmModal);
      }
      wireBookingFlow();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
