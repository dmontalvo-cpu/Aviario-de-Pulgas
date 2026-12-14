(() => {
  const STORAGE_KEY = "aviario_de_pulgas_estado_v1";
  const FLIGHT_LEVEL = 5;

  const STAGES = [
    { level: 1, name: "Larva Curiosa", mealsToNext: 3, glyph: "🐛", sizePx: 20, canFly: false },
    { level: 2, name: "Pulga Saltarina", mealsToNext: 4, glyph: "🦗", sizePx: 24, canFly: false },
    { level: 3, name: "Pulga Acróbata", mealsToNext: 5, glyph: "🐞", sizePx: 28, canFly: false },
    { level: 4, name: "Pre-Alada", mealsToNext: 6, glyph: "🪲", sizePx: 32, canFly: false },
    { level: 5, name: "Pulga Alada", mealsToNext: 8, glyph: "🪲", sizePx: 36, canFly: true },
  ];

  const DEFAULT_NAMES = [
    "Pipón", "Chispita", "Brinco", "Nube", "Miga", "Zumbido",
    "Lulú", "Saltarín", "Piruleta", "Rayo", "Canela", "Brote"
  ];

  const FOOD_EMOJIS = ["🌾", "🍓", "🍯", "🫐"];

  // Referencias al DOM
  const stageEl = document.getElementById("aviaryStage");
  const entitiesLayer = document.getElementById("entitiesLayer");
  const evolutionBanner = document.getElementById("evolutionBanner");

  const statFleaCount = document.getElementById("statFleaCount");
  const statFlyingCount = document.getElementById("statFlyingCount");
  const statFoodPool = document.getElementById("statFoodPool");

  const btnAddFlea = document.getElementById("btnAddFlea");
  const btnDropFood = document.getElementById("btnDropFood");
  const btnFeedAll = document.getElementById("btnFeedAll");
  const btnRefillFood = document.getElementById("btnRefillFood");
  const btnResetAviary = document.getElementById("btnResetAviary");
  const btnSoundToggle = document.getElementById("btnSoundToggle");

  const interactionHint = document.getElementById("interactionHint");

  // Inspector lateral
  const inspectorEmpty = document.getElementById("inspectorEmpty");
  const inspectorCard = document.getElementById("inspectorCard");
  const inspStageBadge = document.getElementById("inspStageBadge");
  const inspName = document.getElementById("inspName");
  const inspProgressText = document.getElementById("inspProgressText");
  const inspProgressBarTrack = document.getElementById("inspProgressBarTrack");
  const inspProgressBarFill = document.getElementById("inspProgressBarFill");
  const inspLevel = document.getElementById("inspLevel");
  const inspFlightStatus = document.getElementById("inspFlightStatus");
  const inspMeals = document.getElementById("inspMeals");
  const inspEvolutions = document.getElementById("inspEvolutions");
  const inspFlightNote = document.getElementById("inspFlightNote");
  const btnInspFeed = document.getElementById("btnInspFeed");
  const btnRenameFlea = document.getElementById("btnRenameFlea");
  const btnReleaseFlea = document.getElementById("btnReleaseFlea");

  // Audio Web Audio API (sin archivos externos)
  let audioCtx = null;
  let soundEnabled = true;

  function playTone(type) {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === "eat") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.11);
      } else if (type === "evolve") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(587.33, now + 0.08);
        osc.frequency.setValueAtTime(783.99, now + 0.16);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.start(now);
        osc.stop(now + 0.29);
      } else if (type === "fly") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.35);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.start(now);
        osc.stop(now + 0.4);
      }
    } catch {
      // Ignorar si el navegador bloquea audio
    }
  }

  function getStageConfig(level) {
    if (level <= 1) return STAGES[0];
    if (level === 2) return STAGES[1];
    if (level === 3) return STAGES[2];
    if (level === 4) return STAGES[3];
    const extraLevels = level - 5;
    return {
      level,
      name: extraLevels > 0 ? `Pulga Celeste Nv.${level}` : STAGES[4].name,
      mealsToNext: 8 + extraLevels * 2,
      glyph: "🪲",
      sizePx: Math.min(44, 36 + extraLevels * 2),
      canFly: true,
    };
  }

  function getStageBounds() {
    const rect = stageEl.getBoundingClientRect();
    const width = Math.max(320, rect.width || 760);
    const height = Math.max(320, rect.height || 520);
    const groundMinY = height * 0.77;
    const groundMaxY = height - 26;
    const skyMinY = 36;
    const skyMaxY = height * 0.68;
    return { width, height, groundMinY, groundMaxY, skyMinY, skyMaxY };
  }

  function randomRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function createInitialState() {
    const bounds = getStageBounds();
    return {
      foodPool: 25,
      dropFoodMode: false,
      selectedFleaId: null,
      nextId: 4,
      fleas: [
        {
          id: 1,
          name: "Pipón",
          level: 1,
          progress: 0,
          totalMeals: 0,
          evolutions: 0,
          x: bounds.width * 0.25,
          y: randomRange(bounds.groundMinY, bounds.groundMaxY),
          vx: 0,
          vy: 0,
          hopTimer: 1.1,
          flightAngle: randomRange(0, Math.PI * 2),
          targetFoodId: null,
          el: null,
        },
        {
          id: 2,
          name: "Chispita",
          level: 4,
          progress: 5,
          totalMeals: 17,
          evolutions: 3,
          x: bounds.width * 0.55,
          y: randomRange(bounds.groundMinY, bounds.groundMaxY),
          vx: 0,
          vy: 0,
          hopTimer: 0.8,
          flightAngle: randomRange(0, Math.PI * 2),
          targetFoodId: null,
          el: null,
        },
        {
          id: 3,
          name: "Zumbido",
          level: 5,
          progress: 1,
          totalMeals: 23,
          evolutions: 4,
          x: bounds.width * 0.72,
          y: bounds.height * 0.34,
          vx: 0,
          vy: 0,
          hopTimer: 0.5,
          flightAngle: 0.6,
          targetFoodId: null,
          el: null,
        },
      ],
      foods: [],
    };
  }

  let state = loadState();
  let bannerTimeout = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.fleas) || parsed.fleas.length === 0) {
        return createInitialState();
      }
      return {
        foodPool: typeof parsed.foodPool === "number" ? parsed.foodPool : 25,
        dropFoodMode: false,
        selectedFleaId: parsed.selectedFleaId ?? parsed.fleas[0].id,
        nextId: typeof parsed.nextId === "number" ? parsed.nextId : parsed.fleas.length + 1,
        fleas: parsed.fleas.map((f) => ({
          ...f,
          targetFoodId: null,
          el: null,
        })),
        foods: [],
      };
    } catch {
      return createInitialState();
    }
  }

  function saveState() {
    try {
      const serializable = {
        foodPool: state.foodPool,
        selectedFleaId: state.selectedFleaId,
        nextId: state.nextId,
        fleas: state.fleas.map(({ el, targetFoodId, ...rest }) => rest),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }

  function showBanner(message, isFlight = false) {
    evolutionBanner.textContent = message;
    evolutionBanner.hidden = false;
    evolutionBanner.style.borderColor = isFlight ? "#38bdf8" : "#4ade80";
    if (bannerTimeout) clearTimeout(bannerTimeout);
    bannerTimeout = setTimeout(() => {
      evolutionBanner.hidden = true;
    }, 3200);
  }

  function spawnFloatingText(x, y, text, isFlight = false) {
    const fx = document.createElement("div");
    fx.className = `fx-float ${isFlight ? "fx-float--fly" : ""}`;
    fx.textContent = text;
    fx.style.left = `${x}px`;
    fx.style.top = `${y}px`;
    entitiesLayer.appendChild(fx);
    setTimeout(() => fx.remove(), 980);
  }

  function buildFleaElement(flea) {
    const el = document.createElement("div");
    el.className = "flea";
    el.dataset.fleaId = String(flea.id);

    const nameTag = document.createElement("span");
    nameTag.className = "flea-name-tag";
    nameTag.textContent = flea.name;

    const bodyWrap = document.createElement("div");
    bodyWrap.className = "flea-body-wrap";

    const wings = document.createElement("div");
    wings.className = "flea-wings";
    wings.innerHTML = "<span>🪽</span><span>🪽</span>";

    const glyph = document.createElement("span");
    glyph.className = "flea-glyph";

    bodyWrap.appendChild(wings);
    bodyWrap.appendChild(glyph);
    el.appendChild(nameTag);
    el.appendChild(bodyWrap);

    el.addEventListener("click", (ev) => {
      ev.stopPropagation();
      selectFlea(flea.id);
      feedFlea(flea.id);
    });

    entitiesLayer.appendChild(el);
    flea.el = el;
    syncFleaVisuals(flea);
  }

  function syncFleaVisuals(flea) {
    if (!flea.el) return;
    const cfg = getStageConfig(flea.level);
    const isFlying = flea.level >= FLIGHT_LEVEL;

    flea.el.classList.toggle("is-flying", isFlying);
    flea.el.classList.toggle("is-selected", state.selectedFleaId === flea.id);

    const nameTag = flea.el.querySelector(".flea-name-tag");
    if (nameTag) {
      nameTag.textContent = `${flea.name} · Nv.${flea.level}${isFlying ? " ✈️" : ""}`;
    }

    const glyph = flea.el.querySelector(".flea-glyph");
    if (glyph) {
      glyph.textContent = cfg.glyph;
      glyph.style.fontSize = `${cfg.sizePx}px`;
    }

    flea.el.style.left = `${flea.x}px`;
    flea.el.style.top = `${flea.y}px`;
  }

  function renderAllEntities() {
    entitiesLayer.innerHTML = "";
    for (const flea of state.fleas) {
      buildFleaElement(flea);
    }
    for (const food of state.foods) {
      const el = document.createElement("div");
      el.className = "food-crumb";
      el.textContent = food.emoji;
      el.style.left = `${food.x}px`;
      el.style.top = `${food.y}px`;
      food.el = el;
      entitiesLayer.appendChild(el);
    }
  }

  function selectFlea(id) {
    state.selectedFleaId = id;
    for (const f of state.fleas) {
      syncFleaVisuals(f);
    }
    renderInspector();
    saveState();
  }

  function renderInspector() {
    const flea = state.fleas.find((f) => f.id === state.selectedFleaId);
    if (!flea) {
      inspectorEmpty.hidden = false;
      inspectorCard.hidden = true;
      return;
    }

    inspectorEmpty.hidden = true;
    inspectorCard.hidden = false;

    const cfg = getStageConfig(flea.level);
    const isFlying = flea.level >= FLIGHT_LEVEL;
    const pct = Math.min(100, Math.round((flea.progress / cfg.mealsToNext) * 100));

    inspStageBadge.textContent = `Nivel ${flea.level} · ${cfg.name}`;
    inspStageBadge.classList.toggle("stage-badge--flying", isFlying);
    inspName.textContent = flea.name;

    inspProgressText.textContent = `${flea.progress} / ${cfg.mealsToNext} comidas`;
    inspProgressBarFill.style.width = `${pct}%`;
    inspProgressBarTrack.setAttribute("aria-valuenow", String(pct));

    inspLevel.textContent = `Nivel ${flea.level}`;
    inspFlightStatus.textContent = isFlying ? "¡Volando en el aire!" : `Faltan ${Math.max(0, FLIGHT_LEVEL - flea.level)} nv. para volar`;
    inspMeals.textContent = String(flea.totalMeals);
    inspEvolutions.textContent = String(flea.evolutions);

    if (isFlying) {
      inspFlightNote.className = "flight-note flight-note--unlocked";
      inspFlightNote.innerHTML = `✨ <strong>¡Vuelo activo!</strong> ${flea.name} ha alcanzado el Nivel 5 o superior y surca el aviario con sus alas.`;
    } else {
      inspFlightNote.className = "flight-note";
      inspFlightNote.innerHTML = `Al llegar al <strong>Nivel 5</strong>, le brotarán alas luminosas y volará libremente por todo el aviario.`;
    }
  }

  function updateStats() {
    statFleaCount.textContent = String(state.fleas.length);
    const flyingTotal = state.fleas.filter((f) => f.level >= FLIGHT_LEVEL).length;
    statFlyingCount.textContent = String(flyingTotal);
    statFoodPool.textContent = String(state.foodPool);
  }

  function feedFlea(fleaId) {
    const flea = state.fleas.find((f) => f.id === fleaId);
    if (!flea) return;

    if (state.foodPool <= 0) {
      showBanner("¡Te quedaste sin comida! Pulsa 'Reponer Despensa (+20)'.");
      return;
    }

    state.foodPool -= 1;
    flea.totalMeals += 1;
    flea.progress += 1;

    const wasFlying = flea.level >= FLIGHT_LEVEL;
    let evolved = false;
    let unlockedFlightNow = false;

    while (flea.progress >= getStageConfig(flea.level).mealsToNext) {
      flea.progress -= getStageConfig(flea.level).mealsToNext;
      flea.level += 1;
      flea.evolutions += 1;
      evolved = true;

      if (!wasFlying && flea.level >= FLIGHT_LEVEL) {
        unlockedFlightNow = true;
        const bounds = getStageBounds();
        flea.y = Math.min(flea.y, bounds.skyMaxY);
        flea.vy = -120;
      }
    }

    if (flea.el) {
      flea.el.classList.remove("is-evolving");
      void flea.el.offsetWidth;
      if (evolved) {
        flea.el.classList.add("is-evolving");
      }
    }

    if (unlockedFlightNow) {
      playTone("fly");
      spawnFloatingText(flea.x, flea.y - 18, `¡NIVEL 5! ${flea.name} ya vuela 🪽`, true);
      showBanner(`🎉 ¡${flea.name} llegó al Nivel 5, le salieron alas y ahora vuela por el aviario!`, true);
    } else if (evolved) {
      playTone("evolve");
      const newCfg = getStageConfig(flea.level);
      spawnFloatingText(flea.x, flea.y - 16, `¡Evolucionó a Nv. ${flea.level}!`, false);
      showBanner(`✨ ¡${flea.name} evolucionó a Nivel ${flea.level} (${newCfg.name})!`);
    } else {
      playTone("eat");
      spawnFloatingText(flea.x, flea.y - 12, "+1 comida", false);
    }

    syncFleaVisuals(flea);
    updateStats();
    renderInspector();
    saveState();
  }

  function addNewFlea() {
    const bounds = getStageBounds();
    const suggestedName = DEFAULT_NAMES[(state.nextId - 1) % DEFAULT_NAMES.length];
    const flea = {
      id: state.nextId++,
      name: `${suggestedName} #${state.nextId - 1}`,
      level: 1,
      progress: 0,
      totalMeals: 0,
      evolutions: 0,
      x: randomRange(50, bounds.width - 50),
      y: randomRange(bounds.groundMinY, bounds.groundMaxY),
      vx: 0,
      vy: 0,
      hopTimer: randomRange(0.4, 1.3),
      flightAngle: randomRange(0, Math.PI * 2),
      targetFoodId: null,
      el: null,
    };
    state.fleas.push(flea);
    buildFleaElement(flea);
    selectFlea(flea.id);
    updateStats();
    saveState();
    showBanner(`🐛 Nueva pulga "${flea.name}" añadida al aviario.`);
  }

  function dropFoodAt(x, y) {
    if (state.foodPool <= 0) {
      showBanner("Sin comida en la despensa. Pulsa 'Reponer Despensa (+20)'.");
      return;
    }
    const bounds = getStageBounds();
    const clampedX = Math.max(24, Math.min(bounds.width - 24, x));
    const clampedY = Math.max(36, Math.min(bounds.groundMaxY, y));

    state.foodPool -= 1;
    const emoji = FOOD_EMOJIS[Math.floor(Math.random() * FOOD_EMOJIS.length)];
    const food = {
      id: `food_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      x: clampedX,
      y: clampedY,
      emoji,
      el: null,
    };

    const el = document.createElement("div");
    el.className = "food-crumb";
    el.textContent = food.emoji;
    el.style.left = `${food.x}px`;
    el.style.top = `${food.y}px`;
    food.el = el;

    entitiesLayer.appendChild(el);
    state.foods.push(food);
    updateStats();
    saveState();
  }

  function feedAllFleas() {
    if (state.fleas.length === 0) return;
    if (state.foodPool <= 0) {
      showBanner("¡No queda comida! Pulsa 'Reponer Despensa (+20)'.");
      return;
    }
    // Alimentar en orden; si hay poca comida, alimenta hasta agotar la ronda
    for (const flea of [...state.fleas]) {
      if (state.foodPool <= 0) break;
      feedFlea(flea.id);
    }
  }

  function toggleDropFoodMode() {
    state.dropFoodMode = !state.dropFoodMode;
    btnDropFood.classList.toggle("is-active-mode", state.dropFoodMode);
    interactionHint.textContent = state.dropFoodMode
      ? "🌾 Modo comida activo: haz clic en cualquier parte del aviario para soltar comida."
      : "💡 Haz clic sobre una pulga para alimentarla, o haz clic en el suelo/aire para soltar comida.";
  }

  // Bucle de animación (saltos en tierra + vuelo libre en Nivel 5+)
  let lastTime = performance.now();

  function stepAnimation(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    const bounds = getStageBounds();

    for (const flea of state.fleas) {
      const isFlying = flea.level >= FLIGHT_LEVEL;

      // Buscar comida cercana si existe
      let nearestFood = null;
      let bestDist = Infinity;
      for (const food of state.foods) {
        const dx = food.x - flea.x;
        const dy = food.y - flea.y;
        const dist = Math.hypot(dx, dy);
        if (dist < bestDist) {
          bestDist = dist;
          nearestFood = food;
        }
      }

      if (nearestFood) {
        const dx = nearestFood.x - flea.x;
        const dy = nearestFood.y - flea.y;
        const dist = Math.hypot(dx, dy) || 1;
        const speed = isFlying ? 145 : 95;

        if (dist < 18) {
          // Consumir migaja y alimentar a la pulga
          const idx = state.foods.indexOf(nearestFood);
          if (idx !== -1) {
            if (nearestFood.el) nearestFood.el.remove();
            state.foods.splice(idx, 1);
          }
          selectFlea(flea.id);
          feedFlea(flea.id);
        } else {
          flea.x += (dx / dist) * speed * dt;
          flea.y += (dy / dist) * speed * dt;
        }
      } else if (isFlying) {
        // Vuelo suave y ondulante en el cielo del aviario (Nivel 5+)
        flea.flightAngle += dt * 1.45;
        const cruiseVx = Math.cos(flea.flightAngle) * 78;
        const cruiseVy = Math.sin(flea.flightAngle * 1.7) * 44;

        flea.x += cruiseVx * dt;
        flea.y += cruiseVy * dt;

        if (flea.x < 34) {
          flea.x = 34;
          flea.flightAngle = Math.PI - flea.flightAngle;
        } else if (flea.x > bounds.width - 34) {
          flea.x = bounds.width - 34;
          flea.flightAngle = Math.PI - flea.flightAngle;
        }

        if (flea.y < bounds.skyMinY) {
          flea.y = bounds.skyMinY;
          flea.flightAngle += 0.7;
        } else if (flea.y > bounds.skyMaxY) {
          flea.y = bounds.skyMaxY;
          flea.flightAngle -= 0.7;
        }
      } else {
        // Saltos en el suelo para niveles 1 a 4
        flea.hopTimer -= dt;
        if (flea.hopTimer <= 0) {
          flea.hopTimer = randomRange(0.75, 1.85);
          const jumpPower = 85 + flea.level * 24;
          const angle = randomRange(-Math.PI * 0.85, -Math.PI * 0.15);
          const dirSign = Math.random() < 0.5 ? -1 : 1;
          flea.vx = Math.cos(angle) * jumpPower * dirSign;
          flea.vy = Math.sin(angle) * jumpPower;
        }

        flea.x += flea.vx * dt;
        flea.y += flea.vy * dt;
        flea.vy += 290 * dt; // gravedad suave
        flea.vx *= 0.96;

        if (flea.y >= bounds.groundMaxY) {
          flea.y = randomRange(bounds.groundMinY, bounds.groundMaxY);
          flea.vy = 0;
          flea.vx = 0;
        }
        if (flea.y < bounds.groundMinY - 55 && flea.vy < 0) {
          flea.vy *= 0.5;
        }

        if (flea.x < 28) {
          flea.x = 28;
          flea.vx = Math.abs(flea.vx);
        } else if (flea.x > bounds.width - 28) {
          flea.x = bounds.width - 28;
          flea.vx = -Math.abs(flea.vx);
        }
      }

      syncFleaVisuals(flea);
    }

    requestAnimationFrame(stepAnimation);
  }

  // Eventos de interfaz
  stageEl.addEventListener("click", (ev) => {
    const rect = stageEl.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    dropFoodAt(x, y);
  });

  btnAddFlea.addEventListener("click", addNewFlea);
  btnDropFood.addEventListener("click", toggleDropFoodMode);
  btnFeedAll.addEventListener("click", feedAllFleas);

  btnRefillFood.addEventListener("click", () => {
    state.foodPool += 20;
    updateStats();
    saveState();
    playTone("eat");
    showBanner("🧺 Despensa repuesta: +20 raciones de comida.");
  });

  btnResetAviary.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    state = createInitialState();
    state.selectedFleaId = state.fleas[0]?.id ?? null;
    renderAllEntities();
    updateStats();
    renderInspector();
    saveState();
    showBanner("↺ Aviario reiniciado a su estado inicial.");
  });

  btnSoundToggle.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    btnSoundToggle.setAttribute("aria-pressed", String(soundEnabled));
    btnSoundToggle.textContent = soundEnabled ? "🔊 Sonido" : "🔇 Silencio";
  });

  btnInspFeed.addEventListener("click", () => {
    if (state.selectedFleaId != null) {
      feedFlea(state.selectedFleaId);
    }
  });

  btnRenameFlea.addEventListener("click", () => {
    const flea = state.fleas.find((f) => f.id === state.selectedFleaId);
    if (!flea) return;
    const nuevoNombre = prompt("Escribe un nuevo nombre para la pulga:", flea.name);
    if (nuevoNombre && nuevoNombre.trim()) {
      flea.name = nuevoNombre.trim().slice(0, 20);
      syncFleaVisuals(flea);
      renderInspector();
      saveState();
    }
  });

  btnReleaseFlea.addEventListener("click", () => {
    if (state.selectedFleaId == null) return;
    const idx = state.fleas.findIndex((f) => f.id === state.selectedFleaId);
    if (idx === -1) return;
    const [removed] = state.fleas.splice(idx, 1);
    if (removed.el) removed.el.remove();
    state.selectedFleaId = state.fleas[0]?.id ?? null;
    updateStats();
    renderInspector();
    saveState();
    showBanner(`🕊️ Liberaste a ${removed.name}.`);
  });

  // Inicialización
  if (!state.selectedFleaId && state.fleas.length > 0) {
    state.selectedFleaId = state.fleas[0].id;
  }
  renderAllEntities();
  updateStats();
  renderInspector();
  saveState();
  requestAnimationFrame(stepAnimation);
})();
