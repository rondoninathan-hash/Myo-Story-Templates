/* ============================================================
   Myo Family Health — Story Template Generator
   Vanilla JS · renders 1080×1920 story graphics to <canvas>
   ============================================================ */

const W = 1080;
const H = 1920;
const M = 96; // safe margin

/* ---------- Color themes ---------- */
const THEMES = [
  { id: "teal",   name: "Brand Teal", bg: "#2D6E6E", bg2: "#235757", text: "#FFFFFF", soft: "#CFE7E3", accent: "#E8F4F2", chipText: "#235757", swatch: "linear-gradient(135deg,#3E8585,#235757)" },
  { id: "mint",   name: "Soft Mint",  bg: "#E8F4F2", bg2: "#D6EBE7", text: "#235757", soft: "#3E8585", accent: "#2D6E6E", chipText: "#FFFFFF", swatch: "linear-gradient(135deg,#E8F4F2,#D6EBE7)" },
  { id: "sand",   name: "Warm Sand",  bg: "#F3ECDE", bg2: "#E7DAC3", text: "#3D4F5C", soft: "#8A7C5E", accent: "#2D6E6E", chipText: "#FFFFFF", swatch: "linear-gradient(135deg,#F3ECDE,#E7DAC3)" },
  { id: "sage",   name: "Sage",       bg: "#B7CDB6", bg2: "#9DBA9C", text: "#27402B", soft: "#4A6B4D", accent: "#27402B", chipText: "#E8F4F2", swatch: "linear-gradient(135deg,#B7CDB6,#8FAE90)" },
  { id: "night",  name: "Deep Night", bg: "#15302F", bg2: "#0C201F", text: "#E8F4F2", soft: "#7FB0AC", accent: "#3E8585", chipText: "#0C201F", swatch: "linear-gradient(135deg,#1D403E,#0C201F)" },
  { id: "blush",  name: "Calm Blush", bg: "#F4E7E4", bg2: "#EAD3CD", text: "#5A4039", soft: "#A77A6E", accent: "#2D6E6E", chipText: "#FFFFFF", swatch: "linear-gradient(135deg,#F4E7E4,#EAD3CD)" },
];

/* ---------- Field definitions per template ---------- */
const FIELD_DEFS = {
  eyebrow:  { label: "Eyebrow / label", type: "text",     max: 40 },
  headline: { label: "Headline",        type: "textarea", max: 120 },
  body:     { label: "Body text",       type: "textarea", max: 260 },
  cta:      { label: "Call to action",  type: "text",     max: 40 },
  quote:    { label: "Quote",           type: "textarea", max: 220 },
  author:   { label: "Attribution",     type: "text",     max: 50 },
  question: { label: "Question",        type: "textarea", max: 140 },
  answer:   { label: "Answer",          type: "textarea", max: 280 },
  badge:    { label: "Badge text",      type: "text",     max: 30 },
  detail:   { label: "Detail line",     type: "text",     max: 60 },
};

/* ---------- Templates ---------- */
const TEMPLATES = [
  {
    id: "tip",
    name: "Tip",
    fields: ["eyebrow", "headline", "body", "cta"],
    sample: { eyebrow: "MYO TIP", headline: "Nose breathing starts at night", body: "Mouth taping isn't for everyone — but training your tongue to rest on the palate helps you breathe through your nose while you sleep.", cta: "Save this →" },
    render: renderTip,
  },
  {
    id: "quote",
    name: "Quote",
    fields: ["quote", "author"],
    sample: { quote: "The way you breathe is the way you live.", author: "— Myo Family Health" },
    render: renderQuote,
  },
  {
    id: "fact",
    name: "Did You Know",
    fields: ["eyebrow", "headline", "body"],
    sample: { eyebrow: "DID YOU KNOW?", headline: "Mouth breathing can reshape a growing face", body: "Chronic mouth breathing in children affects jaw development, dental alignment, and sleep quality.", cta: "" },
    render: renderFact,
  },
  {
    id: "faq",
    name: "FAQ",
    fields: ["question", "answer", "cta"],
    sample: { question: "Is myofunctional therapy only for kids?", answer: "Not at all. Adults benefit too — better sleep, less snoring, improved breathing, and relief from jaw tension at any age.", cta: "Ask us anything" },
    render: renderFaq,
  },
  {
    id: "promo",
    name: "Offer",
    fields: ["badge", "headline", "detail", "cta"],
    sample: { badge: "NEW PATIENTS", headline: "Free 15-minute discovery call", detail: "In-person & online — ages 3 and up", cta: "Book your call" },
    render: renderPromo,
  },
  {
    id: "checklist",
    name: "Checklist",
    fields: ["eyebrow", "headline", "body"],
    sample: { eyebrow: "SIGNS TO WATCH FOR", headline: "5 signs of an airway issue", body: "Snoring\nMouth breathing\nGrinding teeth\nRestless sleep\nDaytime fatigue", cta: "" },
    render: renderChecklist,
  },
];

/* ---------- State ---------- */
const state = {
  templateId: "tip",
  themeId: "teal",
  content: {},
  showLogo: true,
  handle: "@myofamilyhealth",
  bgImage: null,       // HTMLImageElement
  overlay: 0.55,
};

/* seed content with each template's sample copy */
TEMPLATES.forEach(t => { state.content[t.id] = { ...t.sample }; });

const canvas = document.getElementById("storyCanvas");
const ctx = canvas.getContext("2d");

/* ============================================================
   Canvas text helpers
   ============================================================ */
function setFont(weight, size, family) {
  ctx.font = `${weight} ${size}px ${family || '"DM Sans", sans-serif'}`;
}

function wrapLines(text, maxWidth) {
  const lines = [];
  text.split("\n").forEach(paragraph => {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (!words.length) { lines.push(""); return; }
    let line = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = line + " " + words[i];
      if (ctx.measureText(test).width > maxWidth) {
        lines.push(line);
        line = words[i];
      } else {
        line = test;
      }
    }
    lines.push(line);
  });
  return lines;
}

/* Draw wrapped text, returns the y after the last line */
function drawWrapped(text, x, y, maxWidth, lineHeight, align) {
  ctx.textAlign = align || "left";
  const lines = wrapLines(text, maxWidth);
  lines.forEach((line, i) => ctx.fillText(line, x, y + i * lineHeight));
  return y + lines.length * lineHeight;
}

/* Auto-size a headline so it fits within maxWidth & a line budget */
function fitFont(text, maxWidth, startSize, minSize, weight, family) {
  let size = startSize;
  while (size > minSize) {
    setFont(weight, size, family);
    const longest = Math.max(...wrapLines(text, maxWidth).map(l => ctx.measureText(l).width));
    if (longest <= maxWidth) break;
    size -= 4;
  }
  return size;
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* ============================================================
   Shared scene pieces
   ============================================================ */
function paintBackground(theme) {
  // base gradient
  const g = ctx.createLinearGradient(0, 0, W * 0.4, H);
  g.addColorStop(0, theme.bg);
  g.addColorStop(1, theme.bg2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // optional photo + darkening overlay
  if (state.bgImage) {
    drawImageCover(state.bgImage, 0, 0, W, H);
    ctx.fillStyle = `rgba(10,28,27,${state.overlay})`;
    ctx.fillRect(0, 0, W, H);
  } else {
    // subtle decorative blobs when no photo
    ctx.save();
    ctx.globalAlpha = 0.10;
    ctx.fillStyle = theme.accent;
    ctx.beginPath(); ctx.arc(W * 0.92, H * 0.12, 240, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(W * 0.06, H * 0.82, 300, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawImageCover(img, dx, dy, dw, dh) {
  const ir = img.width / img.height;
  const tr = dw / dh;
  let sx, sy, sw, sh;
  if (ir > tr) { sh = img.height; sw = sh * tr; sx = (img.width - sw) / 2; sy = 0; }
  else { sw = img.width; sh = sw / tr; sx = 0; sy = (img.height - sh) / 2; }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

/* leaf/tree brand mark drawn with paths */
function drawMark(cx, cy, size, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.bezierCurveTo(cx + size * 0.85, cy - size * 0.3, cx + size * 0.85, cy + size * 0.55, cx, cy + size * 0.85);
  ctx.bezierCurveTo(cx - size * 0.85, cy + size * 0.55, cx - size * 0.85, cy - size * 0.3, cx, cy - size);
  ctx.closePath();
  ctx.fill();
  // stem vein
  ctx.strokeStyle = "rgba(0,0,0,0.18)";
  ctx.lineWidth = size * 0.08;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size * 0.6);
  ctx.lineTo(cx, cy + size * 0.7);
  ctx.stroke();
  ctx.restore();
}

function drawFooter(theme) {
  if (!state.showLogo && !state.handle) return;
  const y = H - 110;
  ctx.save();
  if (state.showLogo) {
    drawMark(M + 18, y, 22, theme.text);
    setFont(700, 30, '"DM Sans", sans-serif');
    ctx.fillStyle = theme.text;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("Myo Family Health", M + 52, y + 1);
  }
  if (state.handle) {
    setFont(500, 28, '"DM Sans", sans-serif');
    ctx.fillStyle = theme.soft;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(state.handle, W - M, y + 1);
  }
  ctx.restore();
  ctx.textBaseline = "alphabetic";
}

function drawEyebrow(text, theme, y) {
  if (!text) return y;
  ctx.save();
  setFont(700, 30, '"DM Sans", sans-serif');
  const upper = text.toUpperCase();
  const tracking = 2;
  const textW = ctx.measureText(upper).width + tracking * upper.length;
  const w = textW + 56;
  ctx.fillStyle = withAlpha(theme.accent, state.bgImage ? 0.92 : 1);
  roundRect(M, y, w, 60, 30);
  ctx.fill();
  ctx.fillStyle = theme.chipText;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  // letter spacing
  drawTracked(upper, M + 28, y + 31, tracking);
  ctx.restore();
  ctx.textBaseline = "alphabetic";
  return y + 60;
}

function drawTracked(text, x, y, spacing) {
  let cx = x;
  for (const ch of text) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + spacing;
  }
}

function withAlpha(hex, a) {
  const c = hex.replace("#", "");
  const r = parseInt(c.substring(0, 2), 16);
  const g = parseInt(c.substring(2, 4), 16);
  const b = parseInt(c.substring(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

function drawCTA(text, theme, y) {
  if (!text) return;
  ctx.save();
  setFont(700, 36, '"DM Sans", sans-serif');
  const w = ctx.measureText(text).width + 80;
  ctx.fillStyle = theme.accent;
  roundRect(M, y, w, 84, 42);
  ctx.fill();
  ctx.fillStyle = theme.chipText;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, M + 40, y + 44);
  ctx.restore();
  ctx.textBaseline = "alphabetic";
}

/* ============================================================
   Template renderers
   ============================================================ */
function renderTip(c, theme) {
  paintBackground(theme);
  let y = 300;
  y = drawEyebrow(c.eyebrow, theme, y);
  y += 80;
  ctx.fillStyle = theme.text;
  ctx.textAlign = "left";
  const hSize = fitFont(c.headline, W - 2 * M, 96, 56, 700);
  setFont(700, hSize, '"DM Sans", sans-serif');
  y = drawWrapped(c.headline, M, y + hSize * 0.2, W - 2 * M, hSize * 1.08, "left");
  y += 60;
  ctx.fillStyle = theme.soft;
  setFont(400, 42, '"Newsreader", serif');
  y = drawWrapped(c.body, M, y, W - 2 * M, 58, "left");
  drawCTA(c.cta, theme, Math.min(y + 70, H - 320));
  drawFooter(theme);
}

function renderQuote(c, theme) {
  paintBackground(theme);
  ctx.fillStyle = withAlpha(theme.accent, 0.5);
  setFont(600, 320, '"Newsreader", serif');
  ctx.textAlign = "left";
  ctx.fillText("“", M - 20, 420);

  ctx.fillStyle = theme.text;
  const qSize = fitFont(c.quote, W - 2 * M, 92, 52, 500, '"Newsreader", serif');
  setFont(500, qSize, '"Newsreader", serif');
  ctx.textAlign = "center";
  const lines = wrapLines(c.quote, W - 2 * M);
  const blockH = lines.length * qSize * 1.18;
  let y = (H - blockH) / 2;
  lines.forEach((l, i) => ctx.fillText(l, W / 2, y + i * qSize * 1.18 + qSize));

  ctx.fillStyle = theme.soft;
  setFont(600, 38, '"DM Sans", sans-serif');
  ctx.fillText(c.author, W / 2, y + blockH + 90);
  drawFooter(theme);
}

function renderFact(c, theme) {
  paintBackground(theme);
  // big circular accent with "?"
  ctx.save();
  ctx.fillStyle = withAlpha(theme.accent, state.bgImage ? 0.9 : 1);
  ctx.beginPath(); ctx.arc(W / 2, 360, 120, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = theme.chipText;
  setFont(700, 150, '"DM Sans", sans-serif');
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("?", W / 2, 372);
  ctx.restore();
  ctx.textBaseline = "alphabetic";

  let y = 600;
  if (c.eyebrow) {
    ctx.fillStyle = theme.soft;
    setFont(700, 32, '"DM Sans", sans-serif');
    ctx.textAlign = "center";
    drawCenteredTracked(c.eyebrow.toUpperCase(), W / 2, y, 3);
    y += 80;
  }
  ctx.fillStyle = theme.text;
  const hSize = fitFont(c.headline, W - 2 * M, 92, 52, 700);
  setFont(700, hSize, '"DM Sans", sans-serif');
  ctx.textAlign = "center";
  const hLines = wrapLines(c.headline, W - 2 * M);
  hLines.forEach((l, i) => ctx.fillText(l, W / 2, y + i * hSize * 1.1 + hSize));
  y += hLines.length * hSize * 1.1 + 60;

  ctx.fillStyle = theme.soft;
  setFont(400, 40, '"Newsreader", serif');
  const bLines = wrapLines(c.body, W - 2 * M - 60);
  bLines.forEach((l, i) => ctx.fillText(l, W / 2, y + i * 56 + 40));
  drawFooter(theme);
}

function drawCenteredTracked(text, cx, y, spacing) {
  let total = 0;
  for (const ch of text) total += ctx.measureText(ch).width + spacing;
  let x = cx - total / 2;
  ctx.textAlign = "left";
  for (const ch of text) { ctx.fillText(ch, x, y); x += ctx.measureText(ch).width + spacing; }
  ctx.textAlign = "center";
}

function renderFaq(c, theme) {
  paintBackground(theme);
  let y = 320;
  // Q badge
  ctx.fillStyle = theme.accent;
  roundRect(M, y, 90, 90, 24); ctx.fill();
  ctx.fillStyle = theme.chipText;
  setFont(700, 56, '"DM Sans", sans-serif');
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("Q", M + 45, y + 47);
  ctx.textBaseline = "alphabetic";

  ctx.fillStyle = theme.text;
  ctx.textAlign = "left";
  const qSize = fitFont(c.question, W - 2 * M - 130, 64, 44, 700);
  setFont(700, qSize, '"DM Sans", sans-serif');
  y = drawWrapped(c.question, M + 130, y + qSize * 0.4, W - 2 * M - 130, qSize * 1.12, "left");
  y += 90;

  // A badge
  ctx.fillStyle = withAlpha(theme.soft, state.bgImage ? 0.95 : 0.55);
  roundRect(M, y, 90, 90, 24); ctx.fill();
  ctx.fillStyle = theme.text;
  setFont(700, 56, '"DM Sans", sans-serif');
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("A", M + 45, y + 47);
  ctx.textBaseline = "alphabetic";

  ctx.fillStyle = theme.soft;
  ctx.textAlign = "left";
  setFont(400, 42, '"Newsreader", serif');
  drawWrapped(c.answer, M + 130, y + 50, W - 2 * M - 130, 58, "left");

  if (c.cta) drawCTA(c.cta, theme, H - 320);
  drawFooter(theme);
}

function renderPromo(c, theme) {
  paintBackground(theme);
  let y = 420;
  if (c.badge) {
    ctx.fillStyle = theme.accent;
    setFont(700, 34, '"DM Sans", sans-serif');
    const w = ctx.measureText(c.badge.toUpperCase()).width + 64;
    roundRect((W - w) / 2, y, w, 64, 32); ctx.fill();
    ctx.fillStyle = theme.chipText;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    drawCenteredTracked(c.badge.toUpperCase(), W / 2, y + 33, 2);
    ctx.textBaseline = "alphabetic";
    y += 130;
  }
  ctx.fillStyle = theme.text;
  const hSize = fitFont(c.headline, W - 2 * M, 104, 56, 700);
  setFont(700, hSize, '"DM Sans", sans-serif');
  ctx.textAlign = "center";
  const hLines = wrapLines(c.headline, W - 2 * M);
  hLines.forEach((l, i) => ctx.fillText(l, W / 2, y + i * hSize * 1.08 + hSize));
  y += hLines.length * hSize * 1.08 + 60;

  if (c.detail) {
    ctx.fillStyle = theme.soft;
    setFont(500, 44, '"Newsreader", serif');
    ctx.textAlign = "center";
    ctx.fillText(c.detail, W / 2, y);
    y += 100;
  }
  // centered CTA
  if (c.cta) {
    setFont(700, 40, '"DM Sans", sans-serif');
    const w = ctx.measureText(c.cta).width + 100;
    ctx.fillStyle = theme.accent;
    roundRect((W - w) / 2, y + 20, w, 96, 48); ctx.fill();
    ctx.fillStyle = theme.chipText;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(c.cta, W / 2, y + 70);
    ctx.textBaseline = "alphabetic";
  }
  drawFooter(theme);
}

function renderChecklist(c, theme) {
  paintBackground(theme);
  let y = 300;
  y = drawEyebrow(c.eyebrow, theme, y);
  y += 70;
  ctx.fillStyle = theme.text;
  ctx.textAlign = "left";
  const hSize = fitFont(c.headline, W - 2 * M, 88, 52, 700);
  setFont(700, hSize, '"DM Sans", sans-serif');
  y = drawWrapped(c.headline, M, y + hSize * 0.2, W - 2 * M, hSize * 1.08, "left");
  y += 80;

  const items = c.body.split("\n").map(s => s.trim()).filter(Boolean);
  setFont(500, 46, '"DM Sans", sans-serif');
  items.forEach(item => {
    // check circle
    ctx.fillStyle = theme.accent;
    ctx.beginPath(); ctx.arc(M + 28, y - 14, 28, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = theme.chipText;
    ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(M + 16, y - 14);
    ctx.lineTo(M + 25, y - 5);
    ctx.lineTo(M + 42, y - 24);
    ctx.stroke();

    ctx.fillStyle = theme.text;
    ctx.textAlign = "left";
    ctx.fillText(item, M + 86, y);
    y += 96;
  });
  drawFooter(theme);
}

/* ============================================================
   Render dispatch
   ============================================================ */
function render() {
  const theme = THEMES.find(t => t.id === state.themeId);
  const tpl = TEMPLATES.find(t => t.id === state.templateId);
  ctx.clearRect(0, 0, W, H);
  ctx.textBaseline = "alphabetic";
  tpl.render(state.content[tpl.id], theme);
}

/* ============================================================
   UI building
   ============================================================ */
function thumbSVG(theme) {
  return `<svg viewBox="0 0 90 160" preserveAspectRatio="none">
    <rect width="90" height="160" fill="${theme.bg}"/>
    <rect x="14" y="36" width="44" height="10" rx="5" fill="${theme.accent}"/>
    <rect x="14" y="58" width="62" height="9" rx="4" fill="${theme.text}"/>
    <rect x="14" y="71" width="50" height="9" rx="4" fill="${theme.text}"/>
    <rect x="14" y="92" width="62" height="6" rx="3" fill="${theme.soft}"/>
    <rect x="14" y="102" width="56" height="6" rx="3" fill="${theme.soft}"/>
    <rect x="14" y="124" width="38" height="12" rx="6" fill="${theme.accent}"/>
  </svg>`;
}

function buildTemplateGrid() {
  const grid = document.getElementById("templateGrid");
  const theme = THEMES.find(t => t.id === state.themeId);
  grid.innerHTML = "";
  TEMPLATES.forEach(t => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "template-card" + (t.id === state.templateId ? " active" : "");
    card.setAttribute("role", "radio");
    card.setAttribute("aria-checked", t.id === state.templateId);
    card.innerHTML = `<span class="thumb">${thumbSVG(theme)}</span><span class="t-name">${t.name}</span>`;
    card.addEventListener("click", () => {
      state.templateId = t.id;
      buildTemplateGrid();
      buildContentFields();
      render();
    });
    grid.appendChild(card);
  });
}

function buildThemeRow() {
  const row = document.getElementById("themeRow");
  row.innerHTML = "";
  THEMES.forEach(t => {
    const sw = document.createElement("button");
    sw.type = "button";
    sw.className = "theme-swatch" + (t.id === state.themeId ? " active" : "");
    sw.style.background = t.swatch;
    sw.title = t.name;
    sw.setAttribute("role", "radio");
    sw.setAttribute("aria-checked", t.id === state.themeId);
    sw.setAttribute("aria-label", t.name);
    sw.addEventListener("click", () => {
      state.themeId = t.id;
      buildThemeRow();
      buildTemplateGrid(); // refresh thumbnails
      render();
    });
    row.appendChild(sw);
  });
}

function buildContentFields() {
  const wrap = document.getElementById("contentFields");
  const tpl = TEMPLATES.find(t => t.id === state.templateId);
  const content = state.content[tpl.id];
  wrap.innerHTML = "";
  tpl.fields.forEach(key => {
    const def = FIELD_DEFS[key];
    const label = document.createElement("label");
    label.className = "field";
    const span = document.createElement("span");
    span.className = "field-label";
    span.textContent = def.label;
    label.appendChild(span);

    let input;
    if (def.type === "textarea") {
      input = document.createElement("textarea");
    } else {
      input = document.createElement("input");
      input.type = "text";
    }
    input.value = content[key] || "";
    input.maxLength = def.max;
    input.addEventListener("input", () => {
      content[key] = input.value;
      render();
    });
    label.appendChild(input);
    wrap.appendChild(label);
  });
}

/* ============================================================
   Background image + controls wiring
   ============================================================ */
const bgInput = document.getElementById("bgImage");
const clearBg = document.getElementById("clearBg");
bgInput.addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => { state.bgImage = img; clearBg.hidden = false; render(); };
  img.src = URL.createObjectURL(file);
});
clearBg.addEventListener("click", () => {
  state.bgImage = null;
  bgInput.value = "";
  clearBg.hidden = true;
  render();
});

const overlay = document.getElementById("overlay");
const overlayVal = document.getElementById("overlayVal");
overlay.addEventListener("input", () => {
  state.overlay = overlay.value / 100;
  overlayVal.textContent = overlay.value + "%";
  render();
});

document.getElementById("showLogo").addEventListener("change", e => {
  state.showLogo = e.target.checked;
  render();
});

document.getElementById("handleField").addEventListener("input", e => {
  state.handle = e.target.value;
  render();
});

document.getElementById("downloadBtn").addEventListener("click", () => {
  const tpl = TEMPLATES.find(t => t.id === state.templateId);
  const link = document.createElement("a");
  link.download = `myo-story-${tpl.id}-${state.themeId}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
});

document.getElementById("randomBtn").addEventListener("click", () => {
  const tpl = TEMPLATES.find(t => t.id === state.templateId);
  // pick a different theme
  let next;
  do { next = THEMES[Math.floor(Math.random() * THEMES.length)]; }
  while (next.id === state.themeId && THEMES.length > 1);
  state.themeId = next.id;
  // reset to sample copy for this template
  state.content[tpl.id] = { ...tpl.sample };
  buildThemeRow();
  buildTemplateGrid();
  buildContentFields();
  render();
});

/* ============================================================
   Init (wait for fonts so first paint is correct)
   ============================================================ */
function init() {
  buildTemplateGrid();
  buildThemeRow();
  buildContentFields();
  render();
}

if (document.fonts && document.fonts.ready) {
  document.fonts.load('700 96px "DM Sans"');
  document.fonts.load('500 92px "Newsreader"');
  document.fonts.ready.then(render);
}
init();
