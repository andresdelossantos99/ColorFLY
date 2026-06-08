/* ========================================
   PALETA GENERATOR — index.js
   ======================================== */

// ---- Estado global ----
let currentPalette = []; // Array de { hex, hsl, locked }
const STORAGE_KEY = "paleta_generator_saved";

// ---- Referencias al DOM ----
const paletteGrid = document.getElementById("palette-grid");
const btnGenerate = document.getElementById("btn-generate");
const btnSave = document.getElementById("btn-save");
const btnClearAll = document.getElementById("btn-clear-all");
const sizeSelect = document.getElementById("palette-size");
const savedList = document.getElementById("saved-list");
const emptyState = document.getElementById("empty-state");

// =========================================
//  UTILIDADES DE COLOR
// =========================================

/** Genera un número entero aleatorio entre min y max (inclusivo) */
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Genera un color HSL aleatorio y lo devuelve como { hex, hsl } */
function randomColor() {
  const h = randomInt(0, 360);
  const s = randomInt(45, 90);
  const l = randomInt(35, 70);
  const hex = hslToHex(h, s, l);
  return { hex, hsl: `hsl(${h}, ${s}%, ${l}%)` };
}

/** Convierte HSL a HEX */
function hslToHex(h, s, l) {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

// =========================================
//  TOASTS (Toastify)
// =========================================

/** Muestra un toast con el mensaje y color de acento dados */
function showToast(message, type = "default") {
  const backgrounds = {
    default: "linear-gradient(135deg, #1e1e24, #2a2a35)",
    success: "linear-gradient(135deg, #1a2a10, #2d4a18)",
    lock: "linear-gradient(135deg, #1a1a2e, #2d2a50)",
    danger: "linear-gradient(135deg, #2a1018, #401825)",
  };

  Toastify({
    text: message,
    duration: 2200,
    gravity: "bottom",
    position: "right",
    stopOnFocus: true,
    style: {
      background: backgrounds[type] || backgrounds.default,
      color: "#f0f0f5",
      fontFamily: "'DM Mono', monospace",
      fontSize: "0.82rem",
      borderRadius: "10px",
      border: "1px solid rgba(255,255,255,0.08)",
      boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
      padding: "0.65rem 1.2rem",
    },
  }).showToast();
}

// =========================================
//  GENERACIÓN DE PALETA
// =========================================

/** Genera una nueva paleta respetando los colores bloqueados */
function generatePalette() {
  const size = parseInt(sizeSelect.value, 10);

  // Crear nueva paleta conservando los bloqueados
  const newPalette = [];
  for (let i = 0; i < size; i++) {
    if (currentPalette[i] && currentPalette[i].locked) {
      // Conservar color bloqueado
      newPalette.push({ ...currentPalette[i] });
    } else {
      newPalette.push({ ...randomColor(), locked: false });
    }
  }

  currentPalette = newPalette;
  renderPalette();
  showToast("✦ Nueva paleta generada", "success");
}

// =========================================
//  RENDER DE TARJETAS
// =========================================

/** Renderiza todas las tarjetas de color en el grid */
function renderPalette() {
  paletteGrid.innerHTML = "";

  currentPalette.forEach((color, index) => {
    const card = createColorCard(color, index);

    // Escalonado de animación con delay inline
    card.style.animationDelay = `${index * 0.04}s`;

    paletteGrid.appendChild(card);
  });
}

/** Crea y devuelve una tarjeta de color (elemento DOM) */
function createColorCard(color, index) {
  const card = document.createElement("article");
  card.className = `color-card${color.locked ? " locked" : ""}`;
  card.setAttribute("role", "listitem");
  card.setAttribute("tabindex", "0");
  card.setAttribute(
    "aria-label",
    `Color ${color.hex}${color.locked ? ", bloqueado" : ""}`,
  );

  // El swatch hace el fondo del color
  const swatch = document.createElement("div");
  swatch.className = "color-swatch";
  swatch.style.backgroundColor = color.hsl;

  const overlay = document.createElement("span");
  overlay.className = "copy-overlay";
  overlay.textContent = "Copiar HEX";
  overlay.setAttribute("aria-hidden", "true");
  swatch.appendChild(overlay);

  // Info inferior
  const info = document.createElement("div");
  info.className = "color-info";

  const hexLabel = document.createElement("span");
  hexLabel.className = "color-hex";
  hexLabel.textContent = color.hex;

  const lockBtn = document.createElement("button");
  lockBtn.className = "btn-lock";
  lockBtn.setAttribute(
    "aria-label",
    color.locked ? "Desbloquear color" : "Bloquear color",
  );
  lockBtn.setAttribute("aria-pressed", color.locked ? "true" : "false");
  lockBtn.textContent = color.locked ? "🔒" : "🔓";

  info.appendChild(hexLabel);
  info.appendChild(lockBtn);

  card.appendChild(swatch);
  card.appendChild(info);

  // --- Eventos ---

  // Click en la tarjeta (swatch) → copiar HEX
  swatch.addEventListener("click", () => copyHex(color.hex));

  // Enter/Space sobre la tarjeta → copiar HEX (accesibilidad teclado)
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      copyHex(color.hex);
    }
  });

  // Click en botón lock → bloquear/desbloquear
  lockBtn.addEventListener("click", (e) => {
    e.stopPropagation(); // Evitar que dispare el copiado
    toggleLock(index);
  });

  return card;
}

// =========================================
//  COPIAR AL PORTAPAPELES
// =========================================

/** Copia el HEX al portapapeles y muestra feedback */
async function copyHex(hex) {
  try {
    await navigator.clipboard.writeText(hex);
    showToast(`📋 Copiado: ${hex}`, "default");
  } catch {
    // Fallback para navegadores que no soportan clipboard API
    const tmp = document.createElement("input");
    tmp.value = hex;
    document.body.appendChild(tmp);
    tmp.select();
    document.execCommand("copy");
    document.body.removeChild(tmp);
    showToast(`📋 Copiado: ${hex}`, "default");
  }
}

// =========================================
//  BLOQUEO DE COLORES
// =========================================

/** Alterna el estado de bloqueo de un color */
function toggleLock(index) {
  currentPalette[index].locked = !currentPalette[index].locked;
  const isLocked = currentPalette[index].locked;

  renderPalette();
  showToast(isLocked ? `🔒 Color bloqueado` : `🔓 Color desbloqueado`, "lock");
}

// =========================================
//  CAMBIO DE TAMAÑO DE PALETA
// =========================================

/** Cuando cambia el select, regenera la paleta al nuevo tamaño */
sizeSelect.addEventListener("change", () => {
  generatePalette();
});

// =========================================
//  GUARDAR Y CARGAR PALETAS (localStorage)
// =========================================

/** Lee las paletas guardadas del localStorage */
function getSavedPalettes() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

/** Guarda un array de paletas en localStorage */
function setSavedPalettes(palettes) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(palettes));
}

/** Guarda la paleta actual */
function savePalette() {
  if (currentPalette.length === 0) {
    showToast("⚠️ Generá una paleta primero", "danger");
    return;
  }

  const palettes = getSavedPalettes();
  const now = new Date();
  const timestamp = now.toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const dateStr = now.toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
  });

  // Guardamos los colores (sin el estado de bloqueo para mayor claridad)
  palettes.push({
    id: Date.now(),
    colors: currentPalette.map((c) => ({ hex: c.hex, hsl: c.hsl })),
    label: `${dateStr} · ${timestamp}`,
  });

  setSavedPalettes(palettes);
  renderSavedPalettes();
  showToast("✅ Paleta guardada", "success");
}

/** Carga una paleta guardada como paleta activa */
function loadPalette(id) {
  const palettes = getSavedPalettes();
  const found = palettes.find((p) => p.id === id);
  if (!found) return;

  currentPalette = found.colors.map((c) => ({ ...c, locked: false }));
  renderPalette();
  showToast("📂 Paleta cargada", "success");

  // Hacer scroll hacia arriba para ver la paleta
  paletteGrid.scrollIntoView({ behavior: "smooth", block: "start" });
}

/** Elimina una paleta guardada por su id */
function deleteSavedPalette(id) {
  let palettes = getSavedPalettes();
  palettes = palettes.filter((p) => p.id !== id);
  setSavedPalettes(palettes);
  renderSavedPalettes();
  showToast("🗑️ Paleta eliminada", "danger");
}

/** Borra TODAS las paletas guardadas */
function clearAllPalettes() {
  setSavedPalettes([]);
  renderSavedPalettes();
  showToast("🗑️ Todas las paletas borradas", "danger");
}

/** Renderiza la lista de paletas guardadas */
function renderSavedPalettes() {
  const palettes = getSavedPalettes();
  savedList.innerHTML = "";

  if (palettes.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.id = "empty-state";
    empty.textContent = "No hay paletas guardadas aún.";
    savedList.appendChild(empty);
    return;
  }

  // Mostrar las paletas más recientes primero
  [...palettes].reverse().forEach((palette) => {
    const item = document.createElement("div");
    item.className = "saved-item";
    item.setAttribute("role", "listitem");

    // Mini-swatches de los colores
    const swatchesDiv = document.createElement("div");
    swatchesDiv.className = "saved-swatches";
    palette.colors.forEach((c) => {
      const s = document.createElement("div");
      s.className = "saved-swatch";
      s.style.backgroundColor = c.hsl;
      s.setAttribute("title", c.hex);
      swatchesDiv.appendChild(s);
    });

    // Fecha/hora
    const meta = document.createElement("span");
    meta.className = "saved-meta";
    meta.textContent = palette.label;

    // Acciones
    const actions = document.createElement("div");
    actions.className = "saved-actions";

    const loadBtn = document.createElement("button");
    loadBtn.className = "btn-load";
    loadBtn.textContent = "Cargar";
    loadBtn.setAttribute("aria-label", `Cargar paleta del ${palette.label}`);
    loadBtn.addEventListener("click", () => loadPalette(palette.id));

    const delBtn = document.createElement("button");
    delBtn.className = "btn-delete-item";
    delBtn.textContent = "✕";
    delBtn.setAttribute("aria-label", `Eliminar paleta del ${palette.label}`);
    delBtn.addEventListener("click", () => deleteSavedPalette(palette.id));

    actions.appendChild(loadBtn);
    actions.appendChild(delBtn);

    item.appendChild(swatchesDiv);
    item.appendChild(meta);
    item.appendChild(actions);

    savedList.appendChild(item);
  });
}

// =========================================
//  EVENT LISTENERS PRINCIPALES
// =========================================

btnGenerate.addEventListener("click", generatePalette);
btnSave.addEventListener("click", savePalette);
btnClearAll.addEventListener("click", clearAllPalettes);

// =========================================
//  INICIALIZACIÓN
// =========================================

/** Arranca la app generando una paleta inicial y cargando las guardadas */
function init() {
  generatePalette();
  renderSavedPalettes();
}

init();
