(() => {
  "use strict";

  const lore = {
    bakery: ["The Gingerbread Bakery", "Fresh gingerbread stars come out of the oven just in time for the village feast."],
    cocoa: ["The Cocoa House", "Neighbors gather for cocoa and marshmallows after a snowy walk."],
    clocktower: ["The Clock Tower", "At midnight, its gentle chime invites everyone to make a holiday wish."],
    cottage: ["The Cozy Cottage", "A candle glows in the window, and a fresh batch of cookies awaits visitors."],
    station: ["The Sleigh Station", "Sleighs wait by the peppermint platform to carry friends across the hills."],
  };

  function initialize() {
    const snowButton = document.getElementById("snow-toggle");
    const themeButton = document.getElementById("theme-toggle");
    const soundButton = document.getElementById("sound-toggle");
    const motionButton = document.getElementById("motion-toggle");
    const canvas = document.getElementById("snowfall");
    const scene = document.getElementById("village-scene");
    const tooltip = document.getElementById("lore-tooltip");
    const title = document.getElementById("lore-title");
    const text = document.getElementById("lore-text");
    const closeButton = document.getElementById("lore-close");
    const status = document.getElementById("village-status");
    const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const announce = (message) => { if (status) status.textContent = message; };

    document.body.dataset.theme = "night";
    const updateTheme = () => {
      const day = document.body.dataset.theme === "day";
      themeButton?.setAttribute("aria-pressed", String(day));
      themeButton?.setAttribute("aria-label", day ? "Day mode. Switch to night mode" : "Night mode. Switch to day mode");
      const label = themeButton?.querySelector(".control-label");
      if (label) label.textContent = day ? "Day" : "Night";
      const icon = themeButton?.querySelector(".control-icon");
      if (icon) icon.textContent = day ? "☀" : "☾";
    };
    updateTheme();
    themeButton?.addEventListener("click", () => {
      document.body.dataset.theme = document.body.dataset.theme === "night" ? "day" : "night";
      updateTheme();
      announce(`${document.body.dataset.theme} mode on.`);
    });

    document.body.dataset.motion = motion?.matches ? "paused" : "running";
    const updateMotion = () => {
      const paused = document.body.dataset.motion === "paused";
      const label = paused ? "Resume train" : "Pause train";
      motionButton?.setAttribute("aria-pressed", String(paused));
      motionButton?.setAttribute("aria-label", label);
      const visible = motionButton?.querySelector(".control-label");
      if (visible) visible.textContent = label;
    };
    updateMotion();
    motionButton?.addEventListener("click", () => {
      document.body.dataset.motion = document.body.dataset.motion === "paused" ? "running" : "paused";
      updateMotion();
      announce(document.body.dataset.motion === "paused" ? "Train paused." : "Train running.");
    });

    let activeBuilding = null;
    if (scene && tooltip && title && text && closeButton) {
      tooltip.hidden = true;
      tooltip.setAttribute("role", "dialog");
      tooltip.setAttribute("aria-modal", "false");
      tooltip.setAttribute("aria-labelledby", title.id);
      tooltip.setAttribute("aria-describedby", text.id);
      const nameFor = (building) => lore[building.dataset.building]?.[0] ||
        (building.dataset.building || "Village building").replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
      scene.querySelectorAll("[data-building]").forEach((building) => {
        if (!building.hasAttribute("tabindex")) building.setAttribute("tabindex", "0");
        if (!building.hasAttribute("role")) building.setAttribute("role", "button");
        if (!building.hasAttribute("aria-label")) building.setAttribute("aria-label", `Visit ${nameFor(building)}`);
        building.setAttribute("aria-haspopup", "dialog");
        building.setAttribute("aria-controls", tooltip.id);
        building.setAttribute("aria-expanded", "false");
      });
      const positionTooltip = () => {
        if (!activeBuilding || tooltip.hidden) return;
        const margin = 12;
        const { innerWidth: width, innerHeight: height } = window;
        tooltip.style.position = "fixed";
        tooltip.style.maxWidth = `${Math.max(0, width - margin * 2)}px`;
        tooltip.style.maxHeight = `${Math.max(0, height - margin * 2)}px`;
        tooltip.style.overflowY = "auto";
        const anchor = activeBuilding.getBoundingClientRect();
        const popup = tooltip.getBoundingClientRect();
        tooltip.style.left = `${Math.max(margin, Math.min(anchor.left + anchor.width / 2 - popup.width / 2, width - popup.width - margin))}px`;
        const above = anchor.top - popup.height - margin;
        const below = anchor.bottom + margin;
        tooltip.style.top = `${above >= margin ? above : below + popup.height <= height - margin ? below : Math.max(margin, Math.min(below, height - popup.height - margin))}px`;
      };
      const closeTooltip = (restoreFocus = true) => {
        if (!activeBuilding) return;
        const previous = activeBuilding;
        activeBuilding = null;
        previous.setAttribute("aria-expanded", "false");
        tooltip.hidden = true;
        if (restoreFocus && previous.isConnected) previous.focus();
      };
      const openTooltip = (building) => {
        activeBuilding?.setAttribute("aria-expanded", "false");
        activeBuilding = building;
        const entry = lore[building.dataset.building];
        title.textContent = entry?.[0] || nameFor(building);
        text.textContent = entry?.[1] || "There is always another sweet story to discover in the village.";
        building.setAttribute("aria-expanded", "true");
        tooltip.hidden = false;
        positionTooltip();
        closeButton.focus();
        announce(`${title.textContent} story opened.`);
      };
      scene.addEventListener("click", (event) => {
        const building = event.target.closest?.("[data-building]");
        if (building && scene.contains(building)) openTooltip(building);
      });
      scene.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        const building = event.target.closest?.("[data-building]");
        if (!building || !scene.contains(building)) return;
        event.preventDefault();
        openTooltip(building);
      });
      closeButton.addEventListener("click", () => closeTooltip());
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && activeBuilding) {
          event.preventDefault();
          closeTooltip();
        }
      });
      document.addEventListener("click", (event) => {
        if (activeBuilding && !tooltip.contains(event.target) && !scene.contains(event.target)) closeTooltip(false);
      });
      window.addEventListener("resize", positionTooltip);
      window.addEventListener("scroll", positionTooltip, { passive: true, capture: true });
    }

    let snowMode = motion?.matches ? "off" : "soft";
    const context = canvas?.getContext?.("2d");
    let width = 0, height = 0, pixelRatio = 1, flakes = [], frame = 0, lastFrame = 0;
    // Keep the backing buffer below eight million pixels even on large HiDPI screens.
    const canvasRatio = () => Math.min(2, window.devicePixelRatio || 1,
      Math.sqrt(8_000_000 / (Math.max(1, window.innerWidth) * Math.max(1, window.innerHeight))));
    const updateSnow = () => {
      document.body.dataset.snow = snowMode;
      if (!snowButton) return;
      snowButton.dataset.snow = snowMode;
      snowButton.setAttribute("aria-pressed", String(snowMode !== "off"));
      const next = snowMode === "soft" ? "flurry" : snowMode === "flurry" ? "off" : "soft";
      const label = snowButton.querySelector(".control-label");
      const visible = snowMode === "flurry" ? "Flurry" : snowMode === "off" ? "Snow off" : "Snow";
      if (label) label.textContent = visible;
      const state = snowMode === "soft" ? "soft snowfall" : snowMode === "flurry" ? "heavy snowfall" : "no snowfall";
      const action = next === "off" ? "turn snow off" : `switch to ${next} snowfall`;
      snowButton.setAttribute("aria-label", `${visible}: ${state}. Activate to ${action}.`);
    };
    const newFlake = (above = false) => ({
      x: Math.random() * width, y: above ? -Math.random() * 25 : Math.random() * height,
      radius: 0.7 + Math.random() * 1.9, speed: 18 + Math.random() * 37,
      drift: 5 + Math.random() * 18, phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.7 + Math.random() * 1.4, opacity: 0.35 + Math.random() * 0.5,
    });
    const resizeCanvas = () => {
      if (!canvas || !context) return;
      const oldWidth = width, oldHeight = height;
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      pixelRatio = canvasRatio();
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      if (oldWidth && oldHeight) flakes.forEach((flake) => {
        flake.x *= width / oldWidth;
        flake.y *= height / oldHeight;
      });
      const area = width * height;
      const count = snowMode === "flurry"
        ? Math.min(240, Math.max(70, Math.round(area / 8500)))
        : Math.min(115, Math.max(28, Math.round(area / 16000)));
      while (flakes.length < count) flakes.push(newFlake());
      flakes.length = count;
    };
    const drawSnow = (timestamp) => {
      frame = 0;
      if (!context || snowMode === "off" || document.hidden) return;
      if (Math.abs(canvasRatio() - pixelRatio) > 0.01) resizeCanvas();
      const seconds = lastFrame ? Math.min((timestamp - lastFrame) / 1000, 0.04) : 0;
      lastFrame = timestamp;
      context.clearRect(0, 0, width, height);
      context.fillStyle = "#ffffff";
      for (const flake of flakes) {
        flake.phase += flake.phaseSpeed * seconds;
        flake.x += Math.sin(flake.phase) * flake.drift * seconds;
        flake.y += flake.speed * (snowMode === "flurry" ? 1.65 : 1) * seconds;
        if (flake.y > height + flake.radius) Object.assign(flake, newFlake(true));
        if (flake.x > width + flake.radius) flake.x = -flake.radius;
        if (flake.x < -flake.radius) flake.x = width + flake.radius;
        context.globalAlpha = flake.opacity;
        context.beginPath();
        context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
      frame = window.requestAnimationFrame(drawSnow);
    };
    const syncSnow = () => {
      updateSnow();
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = 0;
      if (!context) return;
      if (snowMode === "off" || document.hidden) context.clearRect(0, 0, width, height);
      else {
        resizeCanvas();
        frame = window.requestAnimationFrame(drawSnow);
      }
    };
    if (canvas && context) {
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.pointerEvents = "none";
      canvas.style.position = "fixed";
      canvas.style.inset = "0";
      window.addEventListener("resize", () => {
        resizeCanvas();
        if (snowMode === "off") context.clearRect(0, 0, width, height);
      });
      resizeCanvas();
    } else {
      snowMode = "off";
      if (snowButton) snowButton.disabled = true;
    }
    syncSnow();
    snowButton?.addEventListener("click", () => {
      snowMode = snowMode === "soft" ? "flurry" : snowMode === "flurry" ? "off" : "soft";
      syncSnow();
      announce(`Snowfall ${snowMode}.`);
    });
    const onMotionChange = (event) => {
      if (event.matches) {
        document.body.dataset.motion = "paused";
        updateMotion();
        snowMode = "off";
        syncSnow();
        announce("Snowfall off and train paused for reduced motion.");
      }
    };
    if (motion?.addEventListener) motion.addEventListener("change", onMotionChange);
    else motion?.addListener?.(onMotionChange);

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    let audioEnabled = false, audioContext = null, masterGain = null, bellTimer = 0;
    const activeVoices = new Set();
    const updateSound = () => {
      soundButton?.setAttribute("aria-pressed", String(audioEnabled));
      soundButton?.setAttribute("aria-label", audioEnabled ? "Sound on. Turn sleigh bells off" : "Sound off. Turn sleigh bells on");
      const label = soundButton?.querySelector(".control-label");
      if (label) label.textContent = audioEnabled ? "Sound on" : "Sound off";
    };
    const stopBells = () => {
      window.clearTimeout(bellTimer);
      bellTimer = 0;
      activeVoices.forEach((oscillator) => {
        try { oscillator.stop(); } catch (_) { /* Already stopped. */ }
      });
      activeVoices.clear();
    };
    const ring = (when, pitch) => {
      if (!audioContext || !masterGain) return;
      [1, 1.48, 2.12].forEach((harmonic, index) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = "sine";
        oscillator.frequency.value = pitch * harmonic;
        gain.gain.setValueAtTime(0.0001, when);
        gain.gain.exponentialRampToValueAtTime(index === 0 ? 0.18 : 0.09, when + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.2 + index * 0.04);
        oscillator.connect(gain);
        gain.connect(masterGain);
        oscillator.onended = () => {
          oscillator.disconnect();
          gain.disconnect();
          activeVoices.delete(oscillator);
        };
        activeVoices.add(oscillator);
        oscillator.start(when);
        oscillator.stop(when + 0.32);
      });
    };
    const playAndSchedule = () => {
      if (bellTimer || !audioEnabled || !audioContext || audioContext.state !== "running" || document.hidden) return;
      const now = audioContext.currentTime + 0.03;
      [0, 0.13, 0.26, 0.5, 0.63, 0.76].forEach((offset, index) => ring(now + offset, index % 2 ? 1010 : 1260));
      bellTimer = window.setTimeout(() => { bellTimer = 0; playAndSchedule(); }, 6000);
    };
    const disableSound = () => {
      audioEnabled = false;
      updateSound();
      stopBells();
      const old = audioContext;
      audioContext = null;
      masterGain?.disconnect();
      masterGain = null;
      if (old && old.state !== "closed") old.close().catch(() => {});
      announce("Sleigh bells off.");
    };
    const enableSound = async () => {
      let current = null;
      try {
        current = new AudioContextClass();
        audioContext = current;
        masterGain = current.createGain();
        masterGain.gain.value = 0.1;
        masterGain.connect(current.destination);
        audioEnabled = true;
        updateSound();
        await current.resume();
        if (!audioEnabled || audioContext !== current) return;
        if (document.hidden) await current.suspend();
        else playAndSchedule();
        announce("Sleigh bells on.");
      } catch (_) {
        if (audioContext === current) {
          disableSound();
          announce("Sleigh bells are unavailable in this browser.");
        }
      }
    };
    if (soundButton) {
      if (!AudioContextClass) soundButton.disabled = true;
      updateSound();
      soundButton.addEventListener("click", () => {
        if (!AudioContextClass) return;
        if (audioEnabled) disableSound();
        else enableSound();
      });
    }
    document.addEventListener("visibilitychange", () => {
      syncSnow();
      if (!audioEnabled || !audioContext) return;
      if (document.hidden) {
        stopBells();
        audioContext.suspend().catch(() => {});
      } else {
        const current = audioContext;
        current.resume().then(() => {
          if (audioEnabled && audioContext === current && !document.hidden) playAndSchedule();
          else if (document.hidden) current.suspend().catch(() => {});
        }).catch(() => {});
      }
    });
    window.addEventListener("pagehide", disableSound);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize, { once: true });
  else initialize();
})();
