(() => {
  const initPortfolio = () => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = Boolean(navigator.connection && navigator.connection.saveData);
    const root = document.documentElement;
    const skipLink = document.querySelector(".skip-link");

    if (skipLink && document.body.firstElementChild !== skipLink) {
      document.body.prepend(skipLink);
    }

    root.classList.add("portfolio-ready");

    const homeTitle = document.querySelector("[data-home-title-write]");
    if (homeTitle && root.classList.contains("portfolio-motion") && !reduceMotion) {
      // Write the banner line once its handwriting face is ready, so the ink
      // wipe never reveals fallback glyphs.
      const fontsReady = document.fonts?.ready || Promise.resolve();
      fontsReady.then(() => {
        window.requestAnimationFrame(() => homeTitle.classList.add("is-writing"));
      });
    }

    // Only morph the chapter photograph between pages when it is on screen;
    // otherwise it would fly in from above the viewport.
    window.addEventListener("pageswap", (event) => {
      if (!event.viewTransition) return;
      const photo = document.querySelector(".home-hero__media, .chapter-visual");
      if (photo && photo.getBoundingClientRect().bottom <= 0) {
        photo.style.viewTransitionName = "none";
      }
    });

    const videos = [...document.querySelectorAll("[data-robot-video]")];
    // Offer a single muted preview on desktop. After it stops, the native
    // controls own playback, including after scrolling or switching tabs.
    const previewDevice = window.matchMedia("(min-width: 901px) and (hover: hover) and (pointer: fine)");
    const previewed = new WeakSet();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const video = entry.target;
        if (!entry.isIntersecting) {
          video.pause();
        } else if (entry.intersectionRatio >= 0.5 && !document.hidden && previewDevice.matches
                   && !reduceMotion && !saveData && !previewed.has(video)) {
          previewed.add(video);
          video.play().catch(() => {});
        }
      }
    }, { threshold: [0, 0.5] });

    for (const video of videos) {
      const card = video.closest(".demo-card");
      video.addEventListener("play", () => {
        previewed.add(video);
        card?.classList.add("is-playing");
      });
      video.addEventListener("pause", () => card?.classList.remove("is-playing"));
      video.addEventListener("ended", () => card?.classList.remove("is-playing"));
      observer.observe(video);
    }

    // Paper cards: Abstract and BibTeX open in place, one at a time per card.
    document.querySelectorAll(".publication-card").forEach((card) => {
      const toggles = [...card.querySelectorAll(".paper-toggle")];
      toggles.forEach((toggle) => {
        toggle.addEventListener("click", () => {
          const open = toggle.getAttribute("aria-expanded") === "true";
          toggles.forEach((other) => {
            const panel = document.getElementById(other.getAttribute("aria-controls"));
            const show = other === toggle && !open;
            other.setAttribute("aria-expanded", String(show));
            if (panel) panel.hidden = !show;
          });
        });
      });

      const copy = card.querySelector(".paper-copy");
      if (copy) {
        const label = copy.textContent;
        copy.addEventListener("click", async () => {
          const text = copy.parentElement.querySelector("code").textContent;
          try {
            await navigator.clipboard.writeText(text);
            copy.textContent = "Copied";
          } catch (error) {
            // Clipboard access can be refused; select the text so Cmd/Ctrl+C works.
            const range = document.createRange();
            range.selectNodeContents(copy.parentElement.querySelector("code"));
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            copy.textContent = "Selected — press Ctrl/Cmd+C";
          }
          window.setTimeout(() => { copy.textContent = label; }, 1800);
        });
      }
    });

    // Paper teasers play while the pointer is over the figure. The button
    // does the same for touch and keyboard, and is the only trigger when
    // the visitor prefers reduced motion or is saving data.
    const hoverPointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    document.querySelectorAll("[data-paper-teaser]").forEach((media) => {
      const teaser = media.querySelector("video");
      const button = media.querySelector(".paper-teaser__button");
      if (!teaser || !button) return;
      let pinned = false;
      const setPlaying = (playing) => {
        media.classList.toggle("is-playing", playing);
        button.setAttribute("aria-pressed", String(playing));
        button.textContent = playing ? "Pause preview" : "Play preview";
      };
      const start = () => teaser.play().then(() => setPlaying(true)).catch(() => {});
      const stop = () => { teaser.pause(); setPlaying(false); };
      button.addEventListener("click", () => {
        pinned = teaser.paused;
        if (teaser.paused) start(); else stop();
      });
      if (!reduceMotion && !saveData) {
        media.addEventListener("mouseenter", () => { if (hoverPointer.matches && !pinned) start(); });
        media.addEventListener("mouseleave", () => { if (hoverPointer.matches && !pinned) stop(); });
      }
    });

    // The Drill cover: its wall of clips plays only while it is on screen, and
    // the token crosses the wordmark once when the card arrives, then again
    // whenever the pointer enters. The button pauses the wall for good.
    document.querySelectorAll("[data-wall]").forEach((cover) => {
      const clips = cover.querySelector(".wall-video");
      const mark = cover.querySelector(".drill-mark");
      const toggle = cover.querySelector(".wall-toggle");
      if (!clips || !mark || !toggle) return;
      let paused = reduceMotion || saveData;
      let onScreen = false;
      const update = () => {
        if (onScreen && !paused) clips.play().catch(() => {}); else clips.pause();
        toggle.setAttribute("aria-pressed", String(paused));
        toggle.setAttribute("aria-label", paused ? "Play the video wall" : "Pause the video wall");
      };
      toggle.hidden = false;
      toggle.addEventListener("click", () => { paused = !paused; update(); });
      const hop = () => {
        if (reduceMotion) return;
        mark.classList.remove("is-waiting", "is-hopping");
        void mark.getBoundingClientRect();
        mark.classList.add("is-hopping");
      };
      if (!reduceMotion) mark.classList.add("is-waiting");
      let arrived = false;
      new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        update();
        if (onScreen && !arrived) { arrived = true; window.setTimeout(hop, 350); }
      }, { threshold: 0.35 }).observe(cover);
      cover.addEventListener("mouseenter", () => { if (arrived && hoverPointer.matches) hop(); });
      update();
    });

    // Photo wall: a pause control for the drift, and a native dialog that
    // shows each photograph full size. Esc closes it, arrow keys and the
    // buttons step through in colour order (left to right across the rows),
    // and a click on the dark area closes it.
    const wall = document.querySelector(".photo-wall");
    const lightbox = document.querySelector(".photo-lightbox");
    if (wall) {
      const pause = wall.querySelector(".photo-wall__pause");
      const setPaused = (paused) => {
        wall.classList.toggle("is-paused", paused);
        if (pause) {
          pause.setAttribute("aria-pressed", String(paused));
          pause.textContent = paused ? "Play motion" : "Pause motion";
        }
      };
      pause?.addEventListener("click", () => setPaused(!wall.classList.contains("is-paused")));

      // Colour order is the order round the ring, across all three rows.
      const originals = [...wall.querySelectorAll(".photo-wall__tile")]
        .sort((a, b) => Number(a.dataset.photoAngle) - Number(b.dataset.photoAngle));
      const order = new Map(originals.map((tile, index) => [tile, index]));

      // Loading. Every tile already shows an inlined preview; the real
      // thumbnails then load a few at a time, starting with the photos
      // facing the visitor and continuing in the order the drum will bring
      // them round. Downloading all 67 at once would split a slow connection
      // so thinly that even the visible ones would take tens of seconds.
      const tileImages = [...wall.querySelectorAll(".photo-wall__tile img[data-src]")];

      const frontAngle = () => {
        const spin = wall.querySelector(".photo-wall__ring")?.getAnimations?.()[0];
        if (!spin) return 0;
        const duration = Number(spin.effect.getTiming().duration) || 1;
        return ((Number(spin.currentTime) % duration) / duration) * 360;
      };
      const loadInOrder = () => {
        const front = frontAngle();
        // The drum turns right to left: a tile's screen angle is its own
        // angle minus the front angle, new photos enter on the right and
        // leave on the left. Load what is visible now (about ±50°) from left
        // to right, then the photos about to come in, and those that have
        // just left last.
        const queue = tileImages
          .map((img) => {
            const angle = Number(img.closest(".photo-wall__tile").dataset.photoAngle);
            return { img, key: (((angle - front + 50) % 360) + 360) % 360 };
          })
          .sort((a, b) => a.key - b.key)
          .map((item) => item.img);
        let active = 0;
        let started = 0;
        const next = () => {
          while (active < 4 && queue.length) {
            const img = queue.shift();
            active += 1;
            started += 1;
            const done = () => {
              img.classList.add("is-loaded");
              active -= 1;
              next();
            };
            img.addEventListener("load", done, { once: true });
            img.addEventListener("error", done, { once: true });
            if (started <= 8) img.fetchPriority = "high";
            img.sizes = img.getAttribute("sizes") || "";
            img.srcset = img.dataset.srcset;
            img.src = img.dataset.src;
          }
        };
        next();
      };
      // Start when the wall comes near, or shortly after the page has
      // loaded, whichever is first, so slow connections get a head start.
      let queueStarted = false;
      const startQueue = () => {
        if (queueStarted) return;
        queueStarted = true;
        loadInOrder();
      };
      new IntersectionObserver((entries, observer) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        startQueue();
      }, { rootMargin: "150% 0px" }).observe(wall);
      const startAfterLoad = () => window.setTimeout(startQueue, 1500);
      if (document.readyState === "complete") startAfterLoad();
      else window.addEventListener("load", startAfterLoad, { once: true });

      // Scrolling the page spins the drum faster (backwards when scrolling
      // up); the extra speed eases off once scrolling stops. Only the
      // animations' playback rate changes, so the turning stays in CSS.
      const rings = [...wall.querySelectorAll(".photo-wall__ring")];
      const spins = rings.flatMap((ring) => ring.getAnimations?.() ?? []);
      if (!reduceMotion && spins.length) {
        // Start far into the (infinite) animation so spinning backwards can
        // never run back past its start, where it would stop. Every ring
        // gets the same offset, so the colours stay aligned.
        spins.forEach((spin) => {
          const duration = Number(spin.effect.getTiming().duration) || 200000;
          spin.currentTime = duration * 1000;
        });

        let lastY = window.scrollY;
        let boost = 0;
        let frame = 0;
        let lastTime = 0;
        let visible = false;
        const step = (now) => {
          // Time-based decay, so the ease-off takes the same time at any
          // frame rate (about a second to settle).
          const dt = lastTime ? Math.min(now - lastTime, 1000) : 16;
          lastTime = now;
          boost *= Math.pow(0.94, dt / 16.7);
          if (Math.abs(boost) < 0.02) boost = 0;
          spins.forEach((spin) => { spin.playbackRate = 1 + boost; });
          if (boost !== 0 && visible) {
            frame = window.requestAnimationFrame(step);
          } else {
            frame = 0;
            lastTime = 0;
          }
        };
        window.addEventListener("scroll", () => {
          const y = window.scrollY;
          const delta = y - lastY;
          lastY = y;
          if (!visible) return;
          boost = Math.max(-12, Math.min(12, boost + delta * 0.08));
          spins.forEach((spin) => { spin.playbackRate = 1 + boost; });
          if (!frame) frame = window.requestAnimationFrame(step);
        }, { passive: true });
        new IntersectionObserver((entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
        }).observe(wall);
      }

      if (lightbox && originals.length && typeof lightbox.showModal === "function") {
        const image = lightbox.querySelector("img");
        const caption = lightbox.querySelector("figcaption");
        let current = 0;
        let opener = null;
        let wasPaused = false;
        const show = (index) => {
          current = (index + originals.length) % originals.length;
          const tile = originals[current];
          const thumb = tile.querySelector("img");
          const alt = thumb.alt;
          // Show the thumbnail straight away and swap in the full-size
          // photo when it arrives, so the viewer never opens empty.
          const fullSrc = tile.dataset.photoFull;
          const thumbSrc = thumb.currentSrc || thumb.getAttribute("src");
          if (thumbSrc) image.src = thumbSrc;
          else image.removeAttribute("src");
          const full = new Image();
          full.onload = () => {
            if (originals[current] === tile) image.src = fullSrc;
          };
          full.src = fullSrc;
          image.width = Number(tile.dataset.photoWidth);
          image.height = Number(tile.dataset.photoHeight);
          image.alt = alt || `Photograph ${current + 1}`;
          caption.textContent = `${alt ? `${alt} · ` : ""}${current + 1} / ${originals.length}`;
        };
        wall.querySelectorAll(".photo-wall__tile").forEach((tile) => {
          tile.addEventListener("click", () => {
            opener = tile;
            wasPaused = wall.classList.contains("is-paused");
            setPaused(true);
            show(order.get(tile) ?? 0);
            lightbox.showModal();
          });
        });
        lightbox.querySelector(".photo-lightbox__nav--prev").addEventListener("click", () => show(current - 1));
        lightbox.querySelector(".photo-lightbox__nav--next").addEventListener("click", () => show(current + 1));
        lightbox.querySelector(".photo-lightbox__close").addEventListener("click", () => lightbox.close());
        lightbox.addEventListener("click", (event) => {
          if (event.target === lightbox) lightbox.close();
        });
        lightbox.addEventListener("keydown", (event) => {
          if (event.key === "ArrowLeft") show(current - 1);
          if (event.key === "ArrowRight") show(current + 1);
        });
        lightbox.addEventListener("close", () => {
          setPaused(wasPaused);
          // preventScroll: focusing inside the clipped rows must not shift them.
          opener?.focus({ preventScroll: true });
        });
      }
    }

    // Paper figures are small on their cards; a click shows one full size
    // in a dialog. Esc, the close button or a click on the dark area closes it.
    const figureBox = document.querySelector(".figure-lightbox");
    if (figureBox && typeof figureBox.showModal === "function") {
      const image = figureBox.querySelector("img");
      const caption = figureBox.querySelector("figcaption");
      let opener = null;
      document.querySelectorAll("[data-figure-zoom]").forEach((button) => {
        button.addEventListener("click", () => {
          const thumb = button.querySelector("img");
          opener = button;
          image.src = button.dataset.full;
          image.width = Number(button.dataset.width);
          image.height = Number(button.dataset.height);
          image.alt = thumb?.alt || "";
          caption.textContent = thumb?.alt || "";
          figureBox.showModal();
        });
      });
      figureBox.querySelector(".photo-lightbox__close").addEventListener("click", () => figureBox.close());
      figureBox.addEventListener("click", (event) => {
        if (event.target === figureBox) figureBox.close();
      });
      figureBox.addEventListener("close", () => opener?.focus({ preventScroll: true }));
    }

    // Rows and cards below the fold rise in as they are reached. Anything
    // already on screen (or above it) is left alone, so nothing visible ever
    // blinks; rows that arrive together are staggered slightly.
    if (root.classList.contains("portfolio-motion") && !reduceMotion) {
      const revealTargets = [...document.querySelectorAll(
        ".research-area, .news-item, .journey-item, .honors-item, .publication-card, .demo-card, .hobby-entry",
      )].filter((element) => element.getBoundingClientRect().top > window.innerHeight);
      revealTargets.forEach((element) => element.classList.add("reveal-pending"));
      const revealObserver = new IntersectionObserver((entries, observer) => {
        let order = 0;
        for (const entry of entries) {
          const element = entry.target;
          const above = entry.boundingClientRect.bottom < 0;
          if (!entry.isIntersecting && !above) continue;
          observer.unobserve(element);
          element.classList.remove("reveal-pending");
          if (above) continue;
          element.style.setProperty("--reveal-delay", `${Math.min(order, 5) * 70}ms`);
          order += 1;
          element.classList.add("reveal-run");
          element.addEventListener("animationend", (event) => {
            if (event.target !== element) return;
            element.classList.remove("reveal-run");
            element.style.removeProperty("--reveal-delay");
          });
        }
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
      revealTargets.forEach((element) => revealObserver.observe(element));
    }

    // Experiences: each timeline's rail fills down to a line a little below
    // the middle of the window, and an entry's node lights once the rail
    // reaches it. Without motion the rail stays drawn in full.
    const rails = [...document.querySelectorAll("[data-journey-rail]")];
    if (rails.length && !reduceMotion) {
      const tracked = rails.map((rail) => ({
        rail,
        items: [...rail.querySelectorAll(".journey-item")].map((item) => ({
          item,
          node: item.querySelector(".journey-node"),
        })),
      }));
      rails.forEach((rail) => rail.classList.add("is-tracking"));
      let railFrame = 0;
      const drawRails = () => {
        railFrame = 0;
        const line = window.innerHeight * 0.62;
        for (const { rail, items } of tracked) {
          const box = rail.getBoundingClientRect();
          const fill = Math.max(0, Math.min(box.height, line - box.top));
          rail.style.setProperty("--journey-fill", `${fill.toFixed(1)}px`);
          for (const { item, node } of items) {
            if (!node) continue;
            const nodeBox = node.getBoundingClientRect();
            item.classList.toggle("is-reached", nodeBox.top + nodeBox.height / 2 - box.top <= fill);
          }
        }
      };
      const queueRails = () => {
        if (!railFrame) railFrame = window.requestAnimationFrame(drawRails);
      };
      drawRails();
      window.addEventListener("scroll", queueRails, { passive: true });
      window.addEventListener("resize", queueRails);
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) videos.forEach(video => video.pause());
    });

    document.addEventListener(
      "click",
      (event) => {
        const link = event.target.closest?.("a");
        const selection = window.getSelection();
        if (!link || !selection || selection.isCollapsed || !selection.toString().trim()) return;
        if (selection.containsNode(link, true)) event.preventDefault();
      },
      true,
    );

    const normalizedPath = (value) => value.replace(/\/+$/, "") || "/";
    const currentPath = normalizedPath(window.location.pathname);
    document.querySelectorAll("#nav-menu a").forEach((link) => {
      const linkUrl = new URL(link.href, window.location.href);
      const isCurrentPage = normalizedPath(linkUrl.pathname) === currentPath;
      link.classList.toggle("is-current", isCurrentPage);
      if (isCurrentPage) link.setAttribute("aria-current", "page");
      else if (!link.hash) link.removeAttribute("aria-current");
    });

    const navLinks = [...document.querySelectorAll('#nav-menu a[href*="#"]')];
    const navTargets = navLinks
      .map((link) => {
        const hash = new URL(link.href, window.location.href).hash;
        const section =
          hash === "#home"
            ? document.querySelector('[data-nav-section="home"]')
            : hash
              ? document.querySelector(hash)
              : null;
        return section ? { id: hash.slice(1), link, section } : null;
      })
      .filter(Boolean);

    if (navTargets.length) {
      const setCurrent = (id) => {
        navTargets.forEach(({ id: targetId, link }) => {
          const current = targetId === id;
          link.classList.toggle("is-current", current);
          if (current) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      };

      setCurrent("home");

      const navObserver = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
          if (!visible) return;
          const match = navTargets.find(({ section }) => section === visible.target);
          if (match) setCurrent(match.id);
        },
        {
          rootMargin: "-12% 0px -68% 0px",
          threshold: [0.01, 0.12, 0.3],
        },
      );

      navTargets.forEach(({ section }) => navObserver.observe(section));
    }

    const navToggle = document.querySelector("#nav-toggle");
    const navToggleLabel = document.querySelector('label[for="nav-toggle"]');

    const syncNavState = () => {
      if (!navToggle || !navToggleLabel) return;
      navToggleLabel.setAttribute("aria-expanded", String(navToggle.checked));
      navToggleLabel.setAttribute("aria-label", navToggle.checked ? "Close menu" : "Open menu");
    };

    if (navToggle && navToggleLabel) {
      navToggleLabel.setAttribute("role", "button");
      navToggleLabel.setAttribute("tabindex", "0");
      navToggleLabel.setAttribute("aria-controls", "nav-menu");
      syncNavState();

      navToggle.addEventListener("change", syncNavState);
      navToggleLabel.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        navToggle.checked = !navToggle.checked;
        navToggle.dispatchEvent(new Event("change"));
      });

      document.addEventListener("keydown", (event) => {
        if (event.key !== "Escape" || !navToggle.checked) return;
        navToggle.checked = false;
        syncNavState();
        navToggleLabel.focus();
      });
    }

    document.querySelectorAll("#nav-menu a").forEach((link) => {
      link.addEventListener("click", () => {
        if (!navToggle) return;
        navToggle.checked = false;
        syncNavState();
      });
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPortfolio, { once: true });
  } else {
    initPortfolio();
  }
})();
