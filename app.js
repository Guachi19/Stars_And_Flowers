import {
  GIFEncoder,
  quantize,
  applyPalette,
} from "https://cdn.jsdelivr.net/npm/gifenc@1.0.3/dist/gifenc.esm.js";

const canvas = document.querySelector("#cosmos");
const ctx = canvas.getContext("2d", { alpha: false });
const recordButton = document.querySelector("#recordButton");
const screenReaderStatus = document.querySelector("#screenReaderStatus");
const unlockScreen = document.querySelector("#unlockScreen");
const unlockCountdown = document.querySelector("#unlockCountdown");

const unlockAt = new Date(2026, 11, 23, 0, 0, 0);
let unlockTimer;
let experienceInitialized = false;

function updateUnlockScreen() {
  const remaining = unlockAt.getTime() - Date.now();

  if (remaining <= 0) {
    unlockScreen.classList.add("is-unlocked");
    unlockScreen.setAttribute("aria-hidden", "true");
    clearInterval(unlockTimer);
    initializeExperience();
    return true;
  }

  const totalSeconds = Math.ceil(remaining / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  unlockCountdown.textContent =
    `Faltan ${days}d ${hours.toString().padStart(2, "0")}h ` +
    `${minutes.toString().padStart(2, "0")}m ${seconds.toString().padStart(2, "0")}s`;
  return false;
}

const state = {
  width: 0,
  height: 0,
  dpr: 1,
  time: 0,
  nasaImages: [],
  stars: [],
  constellations: [],
  flowers: [],
  flowerPhotos: [],
  imageRevealStart: 0,
  isRecording: false,
};

const nasaQueries = [
  "Hubble deep field",
  "Hubble nebula",
  "James Webb nebula",
  "James Webb galaxy",
  "Hubble galaxy",
  "Chandra supernova",
];

const flowerPhotoUrls = [
  "https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=900&q=82",
  "https://images.unsplash.com/photo-1495231916356-a86217efff12?auto=format&fit=crop&w=900&q=82",
  "https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=900&q=82",
];

const rejectedTitleWords = [
  "spectrum",
  "chart",
  "graph",
  "diagram",
  "data",
  "instrument",
  "mission",
  "timeline",
  "engineering",
  "logo",
  "caption",
  "technical",
  "calibration",
  "test",
  "simulation",
  "person",
  "people",
  "woman",
  "women",
  "man",
  "men",
  "speaker",
  "speaks",
  "moderates",
  "panel",
  "conference",
  "event",
  "ceremony",
  "portrait",
  "astronaut",
  "scientist",
  "director",
  "professor",
];

const allowedCenters = ["STScI", "JPL", "Chandra", "GSFC", "KSC"];

function random(min, max) {
  return min + Math.random() * (max - min);
}

function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function smoothStep(value) {
  const x = clamp(value);
  return x * x * (3 - 2 * x);
}

function resize() {
  state.dpr = Math.min(window.devicePixelRatio || 1, 2);
  state.width = window.innerWidth;
  state.height = window.innerHeight;
  canvas.width = Math.floor(state.width * state.dpr);
  canvas.height = Math.floor(state.height * state.dpr);
  canvas.style.width = `${state.width}px`;
  canvas.style.height = `${state.height}px`;
  ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  buildScene();
}

function buildScene() {
  const starCount = Math.min(420, Math.floor((state.width * state.height) / 3500));
  state.stars = Array.from({ length: starCount }, () => ({
    x: Math.random() * state.width,
    y: Math.random() * state.height,
    size: random(0.35, 2),
    alpha: random(0.18, 0.92),
    pulse: random(0, Math.PI * 2),
  }));

  state.constellations = Array.from({ length: 5 }, (_, index) => {
    const pointCount = 4 + (index % 3);
    const edge = index % 4;
    const points = Array.from({ length: pointCount }, (_, pointIndex) => ({
      x:
        edge === 0
          ? random(state.width * 0.04, state.width * 0.34)
          : edge === 1
            ? random(state.width * 0.66, state.width * 0.96)
            : random(state.width * 0.12, state.width * 0.88),
      y:
        edge === 2
          ? random(state.height * 0.04, state.height * 0.28)
          : edge === 3
            ? random(state.height * 0.72, state.height * 0.96)
            : random(state.height * 0.1, state.height * 0.9),
    }));

    return {
      points,
      phase: random(0, Math.PI * 2),
      drift: random(-0.04, 0.04),
      alpha: random(0.07, 0.16),
    };
  });

  state.flowers = Array.from({ length: 12 }, (_, index) => {
    const side = index % 4;
    return {
      x:
        side === 0
          ? random(state.width * 0.04, state.width * 0.22)
          : side === 1
            ? random(state.width * 0.78, state.width * 0.96)
            : random(state.width * 0.08, state.width * 0.92),
      y:
        side === 2
          ? random(state.height * 0.04, state.height * 0.23)
          : side === 3
            ? random(state.height * 0.77, state.height * 0.96)
            : random(state.height * 0.12, state.height * 0.88),
      size: random(20, 58),
      petals: Math.floor(random(6, 12)),
      hue: random(325, 390) % 360,
      phase: random(0, Math.PI * 2),
      speed: random(0.12, 0.35),
      twist: random(-0.16, 0.16),
      photo: index % 4 === 0,
    };
  });
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}

function isBeautifulItem(item) {
  const data = item.data?.[0] || {};
  const title = data.title || "";
  const description = data.description || "";
  const normalized = title.toLowerCase();
  const fullText = `${title} ${description}`.toLowerCase();
  const center = data.center || "";
  const allowedCenter = allowedCenters.some((name) =>
    center.toLowerCase().includes(name.toLowerCase()),
  );
  const hasRejectedWord = rejectedTitleWords.some((word) =>
    fullText.includes(word),
  );
  return allowedCenter && !hasRejectedWord;
}

async function fetchNasaImages() {
  const collected = [];

  await Promise.all(
    nasaQueries.map(async (query) => {
      try {
        const response = await fetch(
          `https://images-api.nasa.gov/search?q=${encodeURIComponent(query)}&media_type=image&page_size=12`,
        );
        if (!response.ok) throw new Error(`NASA API ${response.status}`);
        const payload = await response.json();
        const items = payload.collection?.items || [];

        for (const item of items) {
          const href = item.links?.[0]?.href;
          if (href && isBeautifulItem(item)) collected.push(href);
        }

      } catch (error) {
        console.warn("NASA image query skipped:", error);
      }
    }),
  );

  const unique = [...new Set(collected)].slice(0, 18);
  const loaded = await Promise.allSettled(unique.map(loadImage));
  state.nasaImages = loaded
    .filter((result) => result.status === "fulfilled")
    .map((result) => result.value);

  if (state.nasaImages.length) {
    state.imageRevealStart = state.time;
  }
}

async function fetchFlowerPhotos() {
  const loaded = await Promise.allSettled(flowerPhotoUrls.map(loadImage));
  state.flowerPhotos = loaded
    .filter((result) => result.status === "fulfilled")
    .map((result) => result.value);
}

function drawCover(image, x, y, width, height, zoom = 1) {
  const scale = Math.max(width / image.width, height / image.height) * zoom;
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  ctx.drawImage(
    image,
    x + (width - drawWidth) / 2,
    y + (height - drawHeight) / 2,
    drawWidth,
    drawHeight,
  );
}

function drawImageLayer(image, alpha, pan, zoom) {
  ctx.save();
  ctx.globalAlpha = alpha;
  drawCover(image, pan, 0, state.width, state.height, zoom);
  ctx.restore();
}

function drawNasaBase() {
  const { width, height, time } = state;
  const base = ctx.createRadialGradient(
    width * 0.68,
    height * 0.42,
    12,
    width * 0.68,
    height * 0.42,
    Math.max(width, height),
  );
  base.addColorStop(0, "#25163e");
  base.addColorStop(0.42, "#120d24");
  base.addColorStop(1, "#030309");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  if (!state.nasaImages.length) return;

  const cycleDuration = 18;
  const transitionDuration = 4;
  const cycleTime = time % cycleDuration;
  const currentIndex = Math.floor(time / cycleDuration) % state.nasaImages.length;
  const nextIndex = (currentIndex + 1) % state.nasaImages.length;
  const transition = smoothStep(
    (cycleTime - (cycleDuration - transitionDuration)) / transitionDuration,
  );
  const reveal = smoothStep((time - state.imageRevealStart) / 2.4);
  const currentPan = Math.sin(time * 0.022) * 22;
  const nextPan = Math.sin((time + cycleDuration) * 0.022) * 22;

  drawImageLayer(
    state.nasaImages[currentIndex],
    (1 - transition) * reveal * 0.92,
    currentPan,
    1.08,
  );

  if (state.nasaImages.length > 1) {
    drawImageLayer(
      state.nasaImages[nextIndex],
      transition * reveal * 0.92,
      nextPan,
      1.08,
    );
  }
}

function drawNebula() {
  const { width, height, time } = state;
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const x = width * 0.68 + Math.sin(time * 0.055) * 38;
  const y = height * 0.42 + Math.cos(time * 0.045) * 24;
  const nebula = ctx.createRadialGradient(x, y, 0, x, y, width * 0.42);
  nebula.addColorStop(0, "rgba(235,126,180,.11)");
  nebula.addColorStop(0.34, "rgba(92,67,162,.08)");
  nebula.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = nebula;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function drawStars() {
  const { width, time } = state;
  ctx.save();

  for (const star of state.stars) {
    const twinkle = 0.55 + Math.sin(time * 1.7 + star.pulse) * 0.45;
    const x = (star.x + time * 0.32) % (width + 8);
    const y = star.y + Math.sin(time * 0.12 + star.pulse) * 2;
    ctx.globalAlpha = star.alpha * twinkle;
    ctx.fillStyle = star.size > 1.4 ? "#f5ddca" : "#ffffff";
    ctx.beginPath();
    ctx.arc(x, y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawConstellations() {
  const { time } = state;
  ctx.save();
  ctx.lineWidth = 0.38;

  for (const constellation of state.constellations) {
    const shift = Math.sin(time * constellation.drift + constellation.phase) * 7;
    ctx.globalAlpha = constellation.alpha;
    ctx.strokeStyle = "#d9d5ff";
    ctx.beginPath();

    constellation.points.forEach((point, index) => {
      const x = point.x + shift;
      const y = point.y + Math.cos(time * 0.035 + index) * 3;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    constellation.points.forEach((point, index) => {
      const x = point.x + shift;
      const y = point.y + Math.cos(time * 0.035 + index) * 3;
      ctx.globalAlpha = constellation.alpha * 1.35;
      ctx.fillStyle = "#faf7ef";
      ctx.beginPath();
      ctx.arc(x, y, 1.35, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  ctx.restore();
}

function drawPetal(flower, index, pulse) {
    const angle = (index / flower.petals) * Math.PI * 2;
    const length = flower.size * (0.84 + Math.cos(angle * 3 + pulse) * 0.1);
    const width = flower.size * 0.22;
    const gradient = ctx.createLinearGradient(0, 0, length, 0);
    gradient.addColorStop(0, `hsla(${flower.hue}, 68%, 72%, .9)`);
    gradient.addColorStop(0.55, `hsla(${flower.hue + 18}, 82%, 83%, .92)`);
    gradient.addColorStop(1, `hsla(${flower.hue + 36}, 58%, 54%, .25)`);

    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(length * 0.28, -width, length * 0.82, -width * 0.5, length, 0);
    ctx.bezierCurveTo(length * 0.82, width * 0.5, length * 0.28, width, 0, 0);
    ctx.fill();
    ctx.restore();
  }

function drawProceduralFlower(flower, time) {
    const pulse = Math.sin(time * flower.speed + flower.phase);
    ctx.save();
    ctx.translate(flower.x, flower.y);
    ctx.rotate(Math.sin(time * 0.08 + flower.phase) * flower.twist);
    ctx.scale(0.86 + pulse * 0.06, 0.86 + pulse * 0.06);
    ctx.globalAlpha = 0.68;

    for (let i = 0; i < flower.petals; i += 1) {
      drawPetal(flower, i, pulse);
    }

    const center = ctx.createRadialGradient(0, 0, 0, 0, 0, flower.size * 0.24);
    center.addColorStop(0, "#fff6ce");
    center.addColorStop(0.4, "#f4c06c");
    center.addColorStop(1, "#754329");
    ctx.fillStyle = center;
    ctx.beginPath();
    ctx.arc(0, 0, flower.size * 0.23, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

function drawPhotoFlower(flower, time, photo) {
    const size = flower.size * 1.35;
    const x = flower.x + Math.sin(time * 0.1 + flower.phase) * 5;
    const y = flower.y + Math.cos(time * 0.08 + flower.phase) * 4;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.clip();
    const scale = Math.max((size * 2) / photo.width, (size * 2) / photo.height);
    ctx.drawImage(
      photo,
      x - (photo.width * scale) / 2,
      y - (photo.height * scale) / 2,
      photo.width * scale,
      photo.height * scale,
    );
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = "#f7dce5";
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

function drawFlowers() {
    for (let index = 0; index < state.flowers.length; index += 1) {
      const flower = state.flowers[index];
      if (flower.photo && state.flowerPhotos.length) {
        drawPhotoFlower(
          flower,
          state.time,
          state.flowerPhotos[index % state.flowerPhotos.length],
        );
      } else {
        drawProceduralFlower(flower, state.time);
      }
    }
}

function render(timestamp = 0) {
  state.time = timestamp / 1000;
  ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  ctx.clearRect(0, 0, state.width, state.height);
  drawNasaBase();
  drawNebula();
  drawStars();
  drawConstellations();
  drawFlowers();

  if (!state.isRecording) requestAnimationFrame(render);
}

function waitFrame() {
  return new Promise((resolve) => requestAnimationFrame(resolve));
}

function gifFileName() {
  return `flowers-and-stars-${new Date().toISOString().replace(/[:.]/g, "-")}.gif`;
}

async function requestSaveHandle() {
  if (!("showSaveFilePicker" in window)) return null;

  try {
    return await window.showSaveFilePicker({
      suggestedName: gifFileName(),
      types: [
        {
          description: "GIF animado",
          accept: { "image/gif": [".gif"] },
        },
      ],
    });
  } catch (error) {
    if (error?.name === "AbortError") return "cancelled";
    console.warn("Save picker unavailable, using browser download:", error);
    return null;
  }
}

async function saveBlob(blob, fileHandle) {
  if (fileHandle) {
    const writable = await fileHandle.createWritable();
    await writable.write(blob);
    await writable.close();
    return;
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = gifFileName();
  anchor.style.display = "none";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function recordGif() {
  if (state.isRecording) return;

  const fileHandle = await requestSaveHandle();
  if (fileHandle === "cancelled") return;

  state.isRecording = true;
  recordButton.disabled = true;
  recordButton.classList.add("is-recording");
  recordButton.style.setProperty("--progress", "0deg");
  screenReaderStatus.textContent = "Creando GIF";

  try {
    const gif = GIFEncoder();
    const output = document.createElement("canvas");
    output.width = 480;
    output.height = 270;
    const outputCtx = output.getContext("2d", { willReadFrequently: true });
    const frameCount = 24;

    for (let frame = 0; frame < frameCount; frame += 1) {
      const timestamp = await waitFrame();
      render(timestamp);
      outputCtx.drawImage(canvas, 0, 0, output.width, output.height);
      const rgba = outputCtx.getImageData(0, 0, output.width, output.height).data;
      const palette = quantize(rgba, 256);
      const index = applyPalette(rgba, palette);
      gif.writeFrame(index, output.width, output.height, {
        palette,
        delay: 166,
      });
      recordButton.style.setProperty(
        "--progress",
        `${Math.round(((frame + 1) / frameCount) * 360)}deg`,
      );
    }

    gif.finish();
    await saveBlob(new Blob([gif.bytes()], { type: "image/gif" }), fileHandle);
    screenReaderStatus.textContent = "GIF guardado";
  } catch (error) {
    console.error("GIF export failed:", error);
    screenReaderStatus.textContent = "No se pudo guardar el GIF";
  } finally {
    state.isRecording = false;
    recordButton.disabled = false;
    recordButton.classList.remove("is-recording");
    recordButton.style.setProperty("--progress", "0deg");
    requestAnimationFrame(render);
  }
}

function initializeExperience() {
  if (experienceInitialized) return;
  experienceInitialized = true;
  recordButton.addEventListener("click", recordGif);
  window.addEventListener("resize", resize);

  resize();
  requestAnimationFrame(render);
  fetchNasaImages();
  fetchFlowerPhotos();
}

if (!updateUnlockScreen()) {
  unlockTimer = setInterval(updateUnlockScreen, 1000);
} else {
  initializeExperience();
}
