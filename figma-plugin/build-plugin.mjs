import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const logoPath = path.join(rootDir, 'pcmaternal-app', 'assets', 'logo-no-bg.png');
const logoBase64 = fs.readFileSync(logoPath).toString('base64');

const codeJs = `// Auto-generated PCMaternal Figma Plugin (One-Page 10-Screen Importer)
figma.showUI(__html__, { width: 380, height: 320 });

const LOGO_BASE64 = ${JSON.stringify(logoBase64)};

function decodeBase64ToBytes(b64) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const lookup = new Uint8Array(256);
  for (let i = 0; i < chars.length; i++) lookup[chars.charCodeAt(i)] = i;
  let len = b64.length;
  let padding = 0;
  if (b64.endsWith("==")) padding = 2;
  else if (b64.endsWith("=")) padding = 1;
  const out = new Uint8Array((len * 3) / 4 - padding);
  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const a = lookup[b64.charCodeAt(i)];
    const b = lookup[b64.charCodeAt(i + 1)];
    const c = lookup[b64.charCodeAt(i + 2)];
    const d = lookup[b64.charCodeAt(i + 3)];
    out[p++] = (a << 2) | (b >> 4);
    if (p < out.length) out[p++] = ((b & 15) << 4) | (c >> 2);
    if (p < out.length) out[p++] = ((c & 3) << 6) | d;
  }
  return out;
}

function hex(h) {
  const clean = h.replace("#", "");
  return {
    r: parseInt(clean.slice(0, 2), 16) / 255,
    g: parseInt(clean.slice(2, 4), 16) / 255,
    b: parseInt(clean.slice(4, 6), 16) / 255,
  };
}

function solid(h, opacity = 1) {
  return [{ type: "SOLID", color: hex(h), opacity }];
}

const C = {
  primary: "#17224d",
  secondary: "#4b7c94",
  chromeBg: "#f6f8fe",
  chromeBorder: "#e5e9f5",
  chromeDivider: "#d8dfee",
  surfaceBg: "#f4f6fd",
  badgeBg: "#eef1fa",
  cardBg: "#ffffff",
  inputBorder: "#d5dceb",
  muted: "#66718e",
  subtle: "#6b7694",
  placeholder: "#8c96b0",
  amberBg: "#fffbeb",
  amberBorder: "#fcd34d",
  amberText: "#92400e",
  amberBtn: "#d97706",
  emeraldBg: "#ecfdf5",
  emeraldBorder: "#a7f3d0",
  emeraldText: "#065f46",
};

const FONTS = {
  regular: { family: "Inter", style: "Regular" },
  medium: { family: "Inter", style: "Medium" },
  semibold: { family: "Inter", style: "Semi Bold" },
  bold: { family: "Inter", style: "Bold" },
};

async function loadAllFonts() {
  const candidates = [
    ["Inter", "Regular", "regular"],
    ["Inter", "Medium", "medium"],
    ["Inter", "Semi Bold", "semibold"],
    ["Inter", "Bold", "bold"],
  ];
  for (const [family, style, key] of candidates) {
    try {
      await figma.loadFontAsync({ family, style });
      FONTS[key] = { family, style };
    } catch {
      try {
        const fallbackStyle = key === "bold" ? "Bold" : "Regular";
        await figma.loadFontAsync({ family: "Roboto", style: fallbackStyle });
        FONTS[key] = { family: "Roboto", style: fallbackStyle };
      } catch {
        await figma.loadFontAsync({ family: "Inter", style: "Regular" });
        FONTS[key] = { family: "Inter", style: "Regular" };
      }
    }
  }
}

function makeText(content, size = 13, weight = "regular", color = C.primary, width = null) {
  const t = figma.createText();
  t.fontName = FONTS[weight] || FONTS.regular;
  t.fontSize = size;
  t.fills = solid(color);
  t.characters = String(content);
  if (width !== null) {
    t.resize(width, t.height);
    t.textAutoResize = "HEIGHT";
  }
  return t;
}

function makeAutoFrame(name, dir = "VERTICAL", gap = 12, pad = 0) {
  const f = figma.createFrame();
  f.name = name;
  f.layoutMode = dir;
  f.itemSpacing = gap;
  f.paddingTop = typeof pad === "number" ? pad : pad.t || 0;
  f.paddingBottom = typeof pad === "number" ? pad : pad.b || 0;
  f.paddingLeft = typeof pad === "number" ? pad : pad.l || 0;
  f.paddingRight = typeof pad === "number" ? pad : pad.r || 0;
  f.primaryAxisSizingMode = "AUTO";
  f.counterAxisSizingMode = "AUTO";
  f.fills = [];
  return f;
}

function fillW(node) {
  node.setPluginData("fillW", "1");
  return node;
}

function applyFillSizing(node) {
  if (node.getPluginData && node.getPluginData("fillW") === "1") {
    if (node.parent && "layoutMode" in node.parent && node.parent.layoutMode !== "NONE") {
      node.layoutSizingHorizontal = "FILL";
    }
    node.setPluginData("fillW", "");
  }
  if ("children" in node) {
    for (const child of node.children) {
      applyFillSizing(child);
    }
  }
}

function makeBadge(label, bg = C.badgeBg, color = C.primary, borderColor = null) {
  const f = makeAutoFrame("Badge: " + label, "HORIZONTAL", 4, { t: 4, b: 4, l: 10, r: 10 });
  f.cornerRadius = 6;
  f.fills = bg ? solid(bg) : [];
  if (borderColor) {
    f.strokes = solid(borderColor);
    f.strokeWeight = 1;
  }
  f.appendChild(makeText(label, 10, "bold", color));
  return f;
}

function makeButton(label, bg = C.primary, textColor = "#ffffff", borderColor = null, h = 42) {
  const f = makeAutoFrame("Button: " + label, "HORIZONTAL", 6, { t: 0, b: 0, l: 16, r: 16 });
  f.primaryAxisAlignItems = "CENTER";
  f.counterAxisAlignItems = "CENTER";
  f.primaryAxisSizingMode = "AUTO";
  f.counterAxisSizingMode = "FIXED";
  f.resize(120, h);
  f.cornerRadius = 8;
  f.fills = bg ? solid(bg) : [];
  if (borderColor) {
    f.strokes = solid(borderColor);
    f.strokeWeight = 1;
  }
  f.appendChild(makeText(label, 12, "semibold", textColor));
  return f;
}

function makeInput(label, placeholder, transparent = false, rightText = null) {
  const wrap = makeAutoFrame("Field: " + label, "VERTICAL", 6, 0);
  wrap.appendChild(makeText(label, 13, "medium", C.primary));

  const box = makeAutoFrame("Input Box", "HORIZONTAL", 8, { t: 0, b: 0, l: 14, r: 14 });
  box.counterAxisAlignItems = "CENTER";
  box.primaryAxisAlignItems = "SPACE_BETWEEN";
  box.counterAxisSizingMode = "FIXED";
  box.resize(360, 44);
  box.cornerRadius = 8;
  box.fills = transparent ? [] : solid(C.cardBg);
  box.strokes = solid(transparent ? C.primary : C.inputBorder);
  box.strokeWeight = 1;

  const ph = makeText(placeholder, 13, "regular", transparent ? C.muted : C.placeholder);
  box.appendChild(ph);
  if (rightText) {
    box.appendChild(makeText(rightText, 12, "semibold", C.primary));
  }
  wrap.appendChild(fillW(box));
  return wrap;
}

function addLogo(size, logoHash) {
  const rect = figma.createRectangle();
  rect.name = "PCMaternal Logo";
  rect.resize(size, size);
  rect.fills = [{ type: "IMAGE", scaleMode: "FIT", imageHash: logoHash }];
  return rect;
}

function addMeshBackground(screen) {
  screen.fills = [
    {
      type: "GRADIENT_LINEAR",
      gradientTransform: [
        [0.85, 0.52, 0.05],
        [-0.52, 0.85, 0.3],
      ],
      gradientStops: [
        { position: 0, color: { ...hex("#2e4869"), a: 1 } },
        { position: 0.45, color: { ...hex("#8fb1c4"), a: 1 } },
        { position: 0.82, color: { ...hex("#c7e4e7"), a: 1 } },
        { position: 1, color: { ...hex("#8ec7d7"), a: 1 } },
      ],
    },
  ];
  // Soft bright glow upper-right (matching Patient login.png)
  const glow = figma.createEllipse();
  glow.name = "Mesh Glow Top-Right";
  glow.resize(900, 620);
  glow.x = 580;
  glow.y = -120;
  glow.fills = [
    {
      type: "GRADIENT_RADIAL",
      gradientTransform: [
        [1, 0, 0],
        [0, 1, 0],
      ],
      gradientStops: [
        { position: 0, color: { ...hex("#edeff4"), a: 0.92 } },
        { position: 1, color: { ...hex("#edeff4"), a: 0 } },
      ],
    },
  ];
  screen.appendChild(glow);
}

function makePortalHeader(portalLabel, rightNodes = null) {
  const header = makeAutoFrame("Portal Header", "HORIZONTAL", 12, { t: 14, b: 14, l: 48, r: 48 });
  header.primaryAxisAlignItems = "SPACE_BETWEEN";
  header.counterAxisAlignItems = "CENTER";
  header.fills = solid(C.chromeBg);
  header.strokes = solid(C.chromeBorder);
  header.strokeBottomWeight = 1;
  header.strokeTopWeight = 0;
  header.strokeLeftWeight = 0;
  header.strokeRightWeight = 0;

  const left = makeAutoFrame("Brand", "HORIZONTAL", 12, 0);
  left.counterAxisAlignItems = "CENTER";
  left.appendChild(makeText("PCMaternal", 21, "bold", C.primary));
  const div = figma.createRectangle();
  div.resize(1, 16);
  div.fills = solid(C.chromeDivider);
  left.appendChild(div);
  left.appendChild(makeText(portalLabel, 12, "regular", C.subtle));

  header.appendChild(left);

  if (rightNodes) {
    header.appendChild(rightNodes);
  } else {
    header.appendChild(makeText("Navigating maternity your way.", 12, "regular", C.subtle));
  }
  return header;
}

function makePortalFooter() {
  const footer = makeAutoFrame("Portal Footer", "HORIZONTAL", 12, { t: 14, b: 14, l: 48, r: 48 });
  footer.primaryAxisAlignItems = "SPACE_BETWEEN";
  footer.counterAxisAlignItems = "CENTER";
  footer.fills = solid(C.chromeBg);
  footer.strokes = solid(C.chromeBorder);
  footer.strokeTopWeight = 1;
  footer.strokeBottomWeight = 0;
  footer.strokeLeftWeight = 0;
  footer.strokeRightWeight = 0;

  footer.appendChild(makeText("© 2026 PCMaternal. All rights reserved.", 12, "regular", C.subtle));
  const links = makeAutoFrame("Footer Links", "HORIZONTAL", 20, 0);
  links.appendChild(makeText("Privacy policy", 12, "regular", C.subtle));
  links.appendChild(makeText("Terms of use", 12, "regular", C.subtle));
  footer.appendChild(links);
  return footer;
}

function makeScreenShell(title, width = 1440, height = 960, isMesh = false) {
  const screen = figma.createFrame();
  screen.name = title;
  screen.resize(width, height);
  screen.clipsContent = true;
  if (isMesh) {
    addMeshBackground(screen);
  } else {
    screen.fills = solid(C.surfaceBg);
  }

  const col = makeAutoFrame("Page Layout", "VERTICAL", 0, 0);
  col.resize(width, height);
  col.primaryAxisSizingMode = "FIXED";
  col.counterAxisSizingMode = "FIXED";
  col.primaryAxisAlignItems = "SPACE_BETWEEN";
  screen.appendChild(col);
  return { screen, col };
}

function makeClinicianChrome(activeTab) {
  const wrap = makeAutoFrame("Clinician Chrome", "VERTICAL", 0, 0);

  const tabs = makeAutoFrame("Clinician Tabs", "HORIZONTAL", 8, 0);
  tabs.counterAxisAlignItems = "CENTER";
  const tabDefs = [
    ["inbox", "Submitted Check-Ins (2 New)"],
    ["chart", "Patient Charts"],
    ["setup", "Clinic Forms & Resources"],
  ];
  for (const [key, label] of tabDefs) {
    const active = key === activeTab;
    tabs.appendChild(
      makeButton(label, active ? C.primary : C.cardBg, active ? "#ffffff" : C.primary, active ? null : C.inputBorder, 32)
    );
  }
  tabs.appendChild(makeText("Sign out", 12, "semibold", C.primary));

  const hdr = makePortalHeader("Clinician portal • Sarah Jenkins, RN", tabs);
  wrap.appendChild(fillW(hdr));

  const strip = makeAutoFrame("Shift Overview Strip", "HORIZONTAL", 12, { t: 10, b: 10, l: 48, r: 48 });
  strip.primaryAxisAlignItems = "SPACE_BETWEEN";
  strip.counterAxisAlignItems = "CENTER";
  strip.fills = solid(C.badgeBg);
  strip.strokes = solid(C.chromeBorder);
  strip.strokeBottomWeight = 1;
  strip.strokeTopWeight = 0;
  strip.strokeLeftWeight = 0;
  strip.strokeRightWeight = 0;

  strip.appendChild(makeText("Grand River Postpartum Clinic: 4 Active Postpartum Mothers", 12, "semibold", C.primary));
  const stats = makeAutoFrame("Shift Stats", "HORIZONTAL", 8, 0);
  stats.appendChild(makeBadge("2 Needs Review", C.amberBg, C.amberText, C.amberBorder));
  stats.appendChild(makeBadge("0 Call Requested", C.cardBg, C.primary, C.inputBorder));
  stats.appendChild(makeBadge("3 Reviewed", C.emeraldBg, C.emeraldText, C.emeraldBorder));
  strip.appendChild(stats);

  wrap.appendChild(fillW(strip));
  return wrap;
}

function buildAuthScreen(opts, logoHash) {
  const { screen, col } = makeScreenShell(opts.title, 1440, 960, opts.isPatient);
  col.appendChild(fillW(makePortalHeader(opts.isPatient ? "Patient portal" : "Clinician portal")));

  const center = makeAutoFrame("Center Area", "VERTICAL", 16, { t: 40, b: 40, l: 24, r: 24 });
  center.primaryAxisAlignItems = "CENTER";
  center.counterAxisAlignItems = "CENTER";
  center.layoutGrow = 1;

  const card = makeAutoFrame("Auth Card", "VERTICAL", 16, 36);
  card.resize(448, 400);
  card.counterAxisSizingMode = "FIXED";
  card.cornerRadius = 20;
  card.fills = opts.isPatient ? [] : solid(C.cardBg);
  card.strokes = solid(opts.isPatient ? C.primary : C.chromeBorder);
  card.strokeWeight = 1;

  const top = makeAutoFrame("Card Header", "HORIZONTAL", 12, 0);
  top.primaryAxisAlignItems = "SPACE_BETWEEN";
  top.counterAxisAlignItems = "MIN";

  const topLeft = makeAutoFrame("Title Stack", "VERTICAL", 8, 0);
  topLeft.layoutGrow = 1;
  if (opts.isPatient && opts.isSignup) {
    topLeft.appendChild(makeBadge("PATIENT PORTAL", "#ffffff", C.primary));
  } else if (opts.isPatient) {
    topLeft.appendChild(makeBadge("PATIENT PORTAL", null, C.primary, C.primary));
  } else {
    topLeft.appendChild(makeBadge("CLINICIAN PORTAL", C.badgeBg, C.primary));
  }
  topLeft.appendChild(makeText(opts.isSignup ? "Welcome" : "Welcome back", 28, "bold", C.primary));
  topLeft.appendChild(
    makeText(
      opts.isSignup
        ? "Create your account to manage your care, your way."
        : "Sign in to manage your care, your way.",
      13,
      "regular",
      C.muted,
      270
    )
  );
  top.appendChild(topLeft);
  top.appendChild(addLogo(76, logoHash));
  card.appendChild(fillW(top));

  card.appendChild(fillW(makeInput("Email address", "you@example.com", opts.isPatient)));
  card.appendChild(fillW(makeInput("Password", "Enter your password", opts.isPatient, "Show")));
  if (opts.isSignup && opts.isPatient) {
    card.appendChild(fillW(makeInput("Re-enter your Password", "Enter your password", true, "Show")));
  } else {
    const row = makeAutoFrame("Options Row", "HORIZONTAL", 8, 0);
    row.primaryAxisAlignItems = "SPACE_BETWEEN";
    row.counterAxisAlignItems = "CENTER";
    const rem = makeAutoFrame("Remember", "HORIZONTAL", 8, 0);
    rem.counterAxisAlignItems = "CENTER";
    const cb = figma.createRectangle();
    cb.resize(16, 16);
    cb.cornerRadius = 4;
    cb.fills = solid("#ffffff");
    cb.strokes = solid(opts.isPatient ? C.primary : C.inputBorder);
    rem.appendChild(cb);
    rem.appendChild(makeText("Remember me", 12, "regular", C.muted));
    row.appendChild(rem);
    row.appendChild(makeText("Forgot password?", 12, "semibold", C.primary));
    card.appendChild(fillW(row));
  }

  const cta = makeButton(opts.isSignup ? "Create Account" : "Sign in", C.primary, "#ffffff", null, 46);
  card.appendChild(fillW(cta));

  const switchRow = makeAutoFrame("Switch Auth", "HORIZONTAL", 4, 0);
  switchRow.primaryAxisAlignItems = "CENTER";
  switchRow.appendChild(
    makeText(opts.isSignup ? "Already an User?" : "New to PCMaternal?", 12, "regular", C.muted)
  );
  switchRow.appendChild(
    makeText(opts.isSignup ? "Sign In" : "Create an account", 12, "bold", C.primary)
  );
  card.appendChild(fillW(switchRow));

  center.appendChild(card);
  center.appendChild(makeText("Trouble signing in? Contact support", 12, "regular", C.muted));

  col.appendChild(fillW(center));
  col.appendChild(fillW(makePortalFooter()));
  return screen;
}

function buildRegistrationScreen(logoHash) {
  const { screen, col } = makeScreenShell("03 — Patient One-Time Registration", 1440, 960, true);
  col.appendChild(fillW(makePortalHeader("Patient portal")));

  const center = makeAutoFrame("Center", "VERTICAL", 16, 32);
  center.primaryAxisAlignItems = "CENTER";
  center.counterAxisAlignItems = "CENTER";
  center.layoutGrow = 1;

  const card = makeAutoFrame("Registration Card", "VERTICAL", 14, 30);
  card.resize(520, 620);
  card.counterAxisSizingMode = "FIXED";
  card.cornerRadius = 20;
  card.fills = solid("#ffffff", 0.94);
  card.strokes = solid(C.primary, 0.25);

  const hdr = makeAutoFrame("Header", "HORIZONTAL", 12, 0);
  hdr.primaryAxisAlignItems = "SPACE_BETWEEN";
  const hdrL = makeAutoFrame("Text", "VERTICAL", 6, 0);
  hdrL.layoutGrow = 1;
  hdrL.appendChild(makeBadge("ONE-TIME REGISTRATION"));
  hdrL.appendChild(makeText("Complete Your Profile", 25, "bold", C.primary));
  hdrL.appendChild(makeText("Fill this in once so your care team has your delivery details ready.", 13, "regular", C.muted, 340));
  hdr.appendChild(hdrL);
  hdr.appendChild(addLogo(60, logoHash));
  card.appendChild(fillW(hdr));

  card.appendChild(fillW(makeInput("Full Name", "e.g., Hannah Brooks", false)));

  const two = makeAutoFrame("Dates Row", "HORIZONTAL", 12, 0);
  const d1 = makeInput("Delivery Date", "2026-11-22", false);
  d1.layoutGrow = 1;
  const d2 = makeInput("Date of Birth", "1997-08-22", false);
  d2.layoutGrow = 1;
  two.appendChild(d1);
  two.appendChild(d2);
  card.appendChild(fillW(two));

  const segWrap = makeAutoFrame("Delivery Type", "VERTICAL", 6, 0);
  segWrap.appendChild(makeText("Delivery Type", 13, "medium", C.primary));
  const seg = makeAutoFrame("Seg Buttons", "HORIZONTAL", 10, 0);
  const b1 = makeButton("Vaginal Delivery", C.cardBg, C.muted, C.inputBorder, 42);
  b1.layoutGrow = 1;
  const b2 = makeButton("C-Section", C.primary, "#ffffff", null, 42);
  b2.layoutGrow = 1;
  seg.appendChild(b1);
  seg.appendChild(b2);
  segWrap.appendChild(fillW(seg));
  card.appendChild(fillW(segWrap));

  card.appendChild(fillW(makeInput("Phone Number (for checkup calls)", "(519) 555-0192", false)));

  const consent = makeAutoFrame("PHIPA Consent", "HORIZONTAL", 10, 13);
  consent.cornerRadius = 10;
  consent.fills = solid(C.surfaceBg);
  consent.strokes = solid(C.chromeBorder);
  const cb = makeAutoFrame("Check", "HORIZONTAL", 0, 0);
  cb.resize(18, 18);
  cb.primaryAxisSizingMode = "FIXED";
  cb.counterAxisSizingMode = "FIXED";
  cb.primaryAxisAlignItems = "CENTER";
  cb.counterAxisAlignItems = "CENTER";
  cb.cornerRadius = 4;
  cb.fills = solid(C.primary);
  cb.appendChild(makeText("✓", 11, "bold", "#ffffff"));
  consent.appendChild(cb);
  consent.appendChild(
    makeText(
      "I agree to share my check-in responses with my care team at Grand River Postpartum Clinic. I understand this portal is not monitored 24/7 for emergencies.",
      12,
      "regular",
      C.muted,
      400
    )
  );
  card.appendChild(fillW(consent));
  card.appendChild(fillW(makeButton("Continue to My Portal", C.primary, "#ffffff", null, 46)));

  center.appendChild(card);
  col.appendChild(fillW(center));
  col.appendChild(fillW(makePortalFooter()));
  return screen;
}

function buildMotherHomeScreen(logoHash) {
  const { screen, col } = makeScreenShell("04 — Mother Portal Home", 1440, 1020, false);

  const right = makeAutoFrame("Header Right", "HORIZONTAL", 12, 0);
  right.counterAxisAlignItems = "CENTER";
  right.appendChild(makeBadge("DAY 14 • VAGINAL DELIVERY"));
  right.appendChild(makeText("Sign out", 12, "semibold", C.primary));
  col.appendChild(fillW(makePortalHeader("Patient portal", right)));

  const main = makeAutoFrame("Main Grid", "HORIZONTAL", 24, { t: 28, b: 28, l: 120, r: 120 });
  main.layoutGrow = 1;

  // Left Col
  const left = makeAutoFrame("Left Column", "VERTICAL", 18, 0);
  left.layoutGrow = 7;

  const welcome = makeAutoFrame("Welcome Card", "VERTICAL", 14, 24);
  welcome.cornerRadius = 20;
  welcome.fills = solid(C.cardBg);
  welcome.strokes = solid(C.chromeBorder);

  const wTop = makeAutoFrame("Welcome Top", "HORIZONTAL", 12, 0);
  wTop.primaryAxisAlignItems = "SPACE_BETWEEN";
  const wText = makeAutoFrame("Text", "VERTICAL", 6, 0);
  wText.layoutGrow = 1;
  wText.appendChild(makeBadge("PATIENT PORTAL • WEEK 2 OF 6"));
  wText.appendChild(makeText("Good morning, Maya", 26, "bold", C.primary));
  wText.appendChild(makeText("Your care team at Grand River Postpartum Clinic is connected whenever you need support.", 13, "regular", C.muted, 480));
  wTop.appendChild(wText);
  wTop.appendChild(addLogo(64, logoHash));
  welcome.appendChild(fillW(wTop));

  const strip = makeAutoFrame("Milestones", "HORIZONTAL", 10, { t: 14, b: 0, l: 0, r: 0 });
  const mData = [
    ["DAY 3", "✓ Completed", C.chromeBg, C.chromeBorder],
    ["DAY 14", "● Ready Now", C.badgeBg, C.primary],
    ["WEEK 5", "Upcoming", C.chromeBg, C.chromeBorder],
  ];
  for (const [d, v, bg, br] of mData) {
    const tile = makeAutoFrame("Milestone " + d, "VERTICAL", 4, 12);
    tile.layoutGrow = 1;
    tile.cornerRadius = 10;
    tile.fills = solid(bg);
    tile.strokes = solid(br);
    tile.appendChild(makeText(d, 10, "bold", C.muted));
    tile.appendChild(makeText(v, 12, "semibold", C.primary));
    strip.appendChild(tile);
  }
  welcome.appendChild(fillW(strip));
  left.appendChild(fillW(welcome));

  // Scheduled Ping Card
  const ping = makeAutoFrame("Scheduled Check-In Banner", "HORIZONTAL", 12, 18);
  ping.cornerRadius = 16;
  ping.fills = solid(C.cardBg);
  ping.strokes = solid(C.primary, 0.35);
  ping.primaryAxisAlignItems = "SPACE_BETWEEN";
  ping.counterAxisAlignItems = "CENTER";
  const pingTxt = makeAutoFrame("Ping Copy", "VERTICAL", 3, 0);
  pingTxt.layoutGrow = 1;
  pingTxt.appendChild(makeText("SCHEDULED CHECK-IN READY", 10, "bold", C.primary));
  pingTxt.appendChild(makeText("Sarah Jenkins, RN invited you to complete your Day 14 check-in", 13, "semibold", C.primary));
  ping.appendChild(pingTxt);
  ping.appendChild(makeButton("Start Check-In →", C.primary, "#ffffff", null, 38));
  left.appendChild(fillW(ping));

  // Share a New Concern Composer
  const comp = makeAutoFrame("New Concern Composer", "VERTICAL", 14, 22);
  comp.cornerRadius = 20;
  comp.fills = solid(C.cardBg);
  comp.strokes = solid(C.chromeBorder);
  const compTop = makeAutoFrame("Header", "HORIZONTAL", 8, 0);
  compTop.primaryAxisAlignItems = "SPACE_BETWEEN";
  compTop.appendChild(makeText("SHARE A NEW CONCERN ANYTIME", 11, "bold", C.muted));
  compTop.appendChild(makeText("Open full check-in form ↗", 12, "semibold", C.primary));
  comp.appendChild(fillW(compTop));

  const ta = makeAutoFrame("Text Area", "VERTICAL", 0, 14);
  ta.resize(500, 92);
  ta.counterAxisSizingMode = "FIXED";
  ta.cornerRadius = 10;
  ta.fills = solid(C.chromeBg);
  ta.strokes = solid(C.inputBorder);
  ta.appendChild(makeText("What's on your mind today? Describe any symptoms or questions...", 13, "regular", C.placeholder));
  comp.appendChild(fillW(ta));

  const tagsRow = makeAutoFrame("Topic Tags", "HORIZONTAL", 8, 0);
  for (const tg of ["+ Physical & Pain", "+ Headache / BP", "+ Mood & Rest", "+ Feeding"]) {
    tagsRow.appendChild(makeBadge(tg, C.chromeBg, C.primary, C.inputBorder));
  }
  tagsRow.appendChild(makeBadge("Urgent Signs", C.amberBg, C.amberText, C.amberBorder));
  comp.appendChild(fillW(tagsRow));

  const compFoot = makeAutoFrame("Composer Footer", "HORIZONTAL", 10, { t: 10, b: 0, l: 0, r: 0 });
  compFoot.primaryAxisAlignItems = "SPACE_BETWEEN";
  compFoot.appendChild(makeButton("Request a call", C.cardBg, C.muted, C.inputBorder, 36));
  compFoot.appendChild(makeButton("Send concern ↑", C.primary, "#ffffff", null, 38));
  comp.appendChild(fillW(compFoot));
  left.appendChild(fillW(comp));

  // Safety note
  const safe = makeAutoFrame("Safety Card", "HORIZONTAL", 10, 15);
  safe.cornerRadius = 14;
  safe.fills = solid(C.cardBg);
  safe.strokes = solid(C.chromeBorder);
  safe.primaryAxisAlignItems = "SPACE_BETWEEN";
  safe.appendChild(makeText("Need immediate urgent care? This portal is not monitored 24/7. Call 911 or visit Emergency.", 12, "regular", C.muted));
  safe.appendChild(makeText("Ontario Health811 ↗", 12, "semibold", C.primary));
  left.appendChild(fillW(safe));

  // Right Col
  const rightCol = makeAutoFrame("Right Column", "VERTICAL", 16, 0);
  rightCol.layoutGrow = 5;

  const nurse = makeAutoFrame("Care Team Card", "HORIZONTAL", 12, 16);
  nurse.cornerRadius = 16;
  nurse.fills = solid(C.cardBg);
  nurse.strokes = solid(C.chromeBorder);
  nurse.primaryAxisAlignItems = "SPACE_BETWEEN";
  nurse.counterAxisAlignItems = "CENTER";
  const nInfo = makeAutoFrame("Nurse", "VERTICAL", 2, 0);
  nInfo.appendChild(makeText("Sarah Jenkins, RN", 13, "bold", C.primary));
  nInfo.appendChild(makeText("Postpartum Care Nurse • Grand River Postpartum Clinic", 11, "regular", C.muted));
  nurse.appendChild(nInfo);
  nurse.appendChild(makeBadge("CONNECTED"));
  rightCol.appendChild(fillW(nurse));

  const visits = makeAutoFrame("Previous Visits Accordion", "VERTICAL", 10, 18);
  visits.cornerRadius = 16;
  visits.fills = solid(C.cardBg);
  visits.strokes = solid(C.chromeBorder);
  const vTop = makeAutoFrame("Visit Row", "HORIZONTAL", 8, 0);
  vTop.primaryAxisAlignItems = "SPACE_BETWEEN";
  vTop.appendChild(makeText("Day 3 Check-In • Nov 18", 13, "bold", C.primary));
  vTop.appendChild(makeBadge("Reviewed", C.emeraldBg, C.emeraldText, C.emeraldBorder));
  visits.appendChild(fillW(vTop));

  const vBody = makeAutoFrame("Expanded Body", "VERTICAL", 8, 12);
  vBody.cornerRadius = 10;
  vBody.fills = solid(C.chromeBg);
  vBody.appendChild(makeText('What you shared: "Mild cramping when nursing and a bit sore latching on the left side."', 12, "regular", C.primary, 360));
  vBody.appendChild(makeText("Nurse Note • Sarah Jenkins, RN: Hi Maya! Mild uterine cramping while nursing is normal in week 1. I've shared our lactation guide below.", 12, "regular", C.muted, 360));
  visits.appendChild(fillW(vBody));
  rightCol.appendChild(fillW(visits));

  const guides = makeAutoFrame("Your Assigned Guides", "VERTICAL", 10, 18);
  guides.cornerRadius = 16;
  guides.fills = solid(C.cardBg);
  guides.strokes = solid(C.chromeBorder);
  guides.appendChild(makeText("Your Assigned Guides", 14, "bold", C.primary));
  for (const [cat, ttl] of [
    ["PHYSICAL RECOVERY", "Postpartum Physical Recovery & Pain Guide (PHAC) ↗"],
    ["FEEDING & LACTATION", "Ontario Health811 & Lactation Support Directory ↗"],
  ]) {
    const gItem = makeAutoFrame("Guide", "VERTICAL", 3, 12);
    gItem.cornerRadius = 10;
    gItem.fills = solid(C.chromeBg);
    gItem.strokes = solid(C.chromeBorder);
    gItem.appendChild(makeText(cat, 10, "bold", C.muted));
    gItem.appendChild(makeText(ttl, 12, "semibold", C.primary, 360));
    guides.appendChild(fillW(gItem));
  }
  rightCol.appendChild(fillW(guides));

  main.appendChild(left);
  main.appendChild(rightCol);
  col.appendChild(fillW(main));
  col.appendChild(fillW(makePortalFooter()));
  return screen;
}

function buildFullCheckInScreen(logoHash) {
  const { screen, col } = makeScreenShell("05 — Full Check-In Form", 1440, 1020, false);
  col.appendChild(
    fillW(makePortalHeader("Patient portal", makeButton("← Back to Home", C.cardBg, C.primary, C.inputBorder, 32)))
  );

  const main = makeAutoFrame("Container", "VERTICAL", 16, { t: 28, b: 28, l: 340, r: 340 });
  main.layoutGrow = 1;

  const hdr = makeAutoFrame("Title", "HORIZONTAL", 12, 0);
  hdr.primaryAxisAlignItems = "SPACE_BETWEEN";
  const hdrL = makeAutoFrame("L", "VERTICAL", 6, 0);
  hdrL.appendChild(makeBadge("POSTPARTUM DAY 14 CHECK-IN"));
  hdrL.appendChild(makeText("Recovery Check-In Questionnaire", 24, "bold", C.primary));
  hdrL.appendChild(makeText("Grand River Postpartum Clinic", 12, "regular", C.muted));
  hdr.appendChild(hdrL);
  hdr.appendChild(addLogo(56, logoHash));
  main.appendChild(fillW(hdr));

  const sec1 = makeAutoFrame("Physical Section", "VERTICAL", 12, 20);
  sec1.cornerRadius = 20;
  sec1.fills = solid(C.cardBg);
  sec1.strokes = solid(C.chromeBorder);
  sec1.appendChild(makeText("Physical Recovery & Pain", 14, "bold", C.primary));

  const qScale = makeAutoFrame("Pain Score", "VERTICAL", 8, 14);
  qScale.cornerRadius = 12;
  qScale.fills = solid(C.chromeBg);
  qScale.strokes = solid(C.chromeBorder);
  qScale.appendChild(makeText("Current physical pain level (0 = None, 10 = Severe) — 6/10", 13, "medium", C.primary));
  sec1.appendChild(fillW(qScale));

  const qBool = makeAutoFrame("Incision Question", "HORIZONTAL", 12, 14);
  qBool.primaryAxisAlignItems = "SPACE_BETWEEN";
  qBool.counterAxisAlignItems = "CENTER";
  qBool.cornerRadius = 12;
  qBool.fills = solid(C.chromeBg);
  qBool.strokes = solid(C.chromeBorder);
  qBool.appendChild(makeText("Any new redness, warmth, or swelling at incision/perineum?", 13, "medium", C.primary));
  const yn = makeAutoFrame("YN", "HORIZONTAL", 8, 0);
  yn.appendChild(makeButton("No", C.primary, "#ffffff", null, 30));
  yn.appendChild(makeButton("Yes", C.cardBg, C.muted, C.inputBorder, 30));
  qBool.appendChild(yn);
  sec1.appendChild(fillW(qBool));
  main.appendChild(fillW(sec1));

  const sec2 = makeAutoFrame("Urgent Highlight Section", "VERTICAL", 12, 20);
  sec2.cornerRadius = 20;
  sec2.fills = solid(C.cardBg);
  sec2.strokes = solid(C.chromeBorder);
  sec2.appendChild(makeText("Headache & Blood Pressure", 14, "bold", C.primary));

  const qUrg = makeAutoFrame("Urgent Question", "VERTICAL", 8, 14);
  qUrg.cornerRadius = 12;
  qUrg.fills = solid(C.amberBg);
  qUrg.strokes = solid(C.amberBorder);
  const qUrgTop = makeAutoFrame("Row", "HORIZONTAL", 10, 0);
  qUrgTop.primaryAxisAlignItems = "SPACE_BETWEEN";
  qUrgTop.appendChild(makeText("Blurry vision, flashing lights, or spots?", 13, "medium", C.primary));
  const yn2 = makeAutoFrame("YN2", "HORIZONTAL", 8, 0);
  yn2.appendChild(makeButton("No", C.cardBg, C.muted, C.inputBorder, 30));
  yn2.appendChild(makeButton("Yes", C.amberBtn, "#ffffff", null, 30));
  qUrgTop.appendChild(yn2);
  qUrg.appendChild(fillW(qUrgTop));
  qUrg.appendChild(
    makeText(
      "If you are experiencing this right now, it is safest to get checked in person today (call 911 or visit urgent care), as this portal is not monitored 24/7.",
      12,
      "regular",
      C.primary,
      680
    )
  );
  sec2.appendChild(fillW(qUrg));
  main.appendChild(fillW(sec2));

  const notes = makeAutoFrame("Notes Card", "VERTICAL", 10, 20);
  notes.cornerRadius = 20;
  notes.fills = solid(C.cardBg);
  notes.strokes = solid(C.chromeBorder);
  notes.appendChild(makeText("Anything else you want your nurse to know?", 14, "bold", C.primary));
  notes.appendChild(
    makeText(
      "The pain has been getting worse over the last two days, especially when I stand up, and I have had a mild headache since yesterday.",
      13,
      "regular",
      C.muted,
      680
    )
  );
  main.appendChild(fillW(notes));

  const footBtns = makeAutoFrame("Submit Row", "HORIZONTAL", 12, 0);
  footBtns.primaryAxisAlignItems = "SPACE_BETWEEN";
  footBtns.appendChild(makeButton("Cancel", C.cardBg, C.muted, C.inputBorder, 40));
  footBtns.appendChild(makeButton("Submit Check-In", C.primary, "#ffffff", null, 42));
  main.appendChild(fillW(footBtns));

  col.appendChild(fillW(main));
  col.appendChild(fillW(makePortalFooter()));
  return screen;
}

function buildImmediateCareModalScreen() {
  const { screen, col } = makeScreenShell("06 — Immediate Care Modal", 1440, 960, false);
  screen.fills = solid("#2e3759", 0.35);

  const center = makeAutoFrame("Overlay Center", "VERTICAL", 0, 24);
  center.layoutGrow = 1;
  center.primaryAxisAlignItems = "CENTER";
  center.counterAxisAlignItems = "CENTER";

  const modal = makeAutoFrame("Immediate Care Modal", "VERTICAL", 14, 28);
  modal.resize(448, 360);
  modal.counterAxisSizingMode = "FIXED";
  modal.cornerRadius = 20;
  modal.fills = solid(C.cardBg);
  modal.strokes = solid(C.chromeBorder);
  modal.appendChild(makeBadge("IMMEDIATE CARE GUIDANCE"));
  modal.appendChild(makeText("Take a breath — let's get you supported right away", 20, "bold", C.primary, 390));
  modal.appendChild(
    makeText(
      "You selected a symptom that is safest to have checked in person today. Because this portal is not monitored 24/7, we don't want you waiting on a message reply.",
      13,
      "regular",
      C.muted,
      390
    )
  );

  const callout = makeAutoFrame("Callout", "VERTICAL", 0, 14);
  callout.cornerRadius = 10;
  callout.fills = solid(C.chromeBg);
  callout.strokes = solid(C.chromeBorder);
  callout.appendChild(
    makeText(
      "If you are experiencing these symptoms right now, please call 911, visit your nearest Emergency Department, or speak with a registered nurse 24/7 at Ontario Health811 (811).",
      12,
      "regular",
      C.muted,
      362
    )
  );
  modal.appendChild(fillW(callout));

  const actions = makeAutoFrame("Modal Actions", "HORIZONTAL", 10, 0);
  const b911 = makeButton("Call 911", C.primary, "#ffffff", null, 40);
  b911.layoutGrow = 1;
  const b811 = makeButton("Call Health811 (811)", C.secondary, "#ffffff", null, 40);
  b811.layoutGrow = 1.3;
  const bBack = makeButton("Go Back", C.cardBg, C.primary, C.inputBorder, 40);
  actions.appendChild(b911);
  actions.appendChild(b811);
  actions.appendChild(bBack);
  modal.appendChild(fillW(actions));

  center.appendChild(modal);
  col.appendChild(fillW(center));
  return screen;
}

function buildClinicianQueueScreen() {
  const { screen, col } = makeScreenShell("08 — Clinician Check-In Queue", 1440, 1020, false);
  col.appendChild(fillW(makeClinicianChrome("inbox")));

  const main = makeAutoFrame("Queue Grid", "HORIZONTAL", 20, { t: 24, b: 24, l: 120, r: 120 });
  main.layoutGrow = 1;

  // Left Queue Column
  const left = makeAutoFrame("Queue Column", "VERTICAL", 10, 0);
  left.layoutGrow = 4;
  left.appendChild(makeText("SUBMITTED CHECK-INS • 4 ACTIVE MOTHERS", 11, "bold", C.muted));

  const filters = makeAutoFrame("Mother Filters", "HORIZONTAL", 6, 0);
  filters.layoutWrap = "WRAP";
  filters.appendChild(makeBadge("All Mothers (4)", C.primary, "#ffffff"));
  filters.appendChild(makeBadge("Priya (D6) • 1", C.cardBg, C.primary, C.inputBorder));
  filters.appendChild(makeBadge("Hannah (D4) • 1", C.cardBg, C.primary, C.inputBorder));
  filters.appendChild(makeBadge("Maya (D14)", C.cardBg, C.primary, C.inputBorder));
  filters.appendChild(makeBadge("Elena (D21)", C.cardBg, C.primary, C.inputBorder));
  left.appendChild(fillW(filters));

  const queueCards = [
    ["Priya Patel ↗", "Day 6 • Incision Check • 08:10 AM", "Needs Review", true, ["Pain increased", "New incision/perineal concern"]],
    ["Hannah Brooks ↗", "Day 4 • Headache & BP Check • 07:45 AM", "Needs Review", false, ["New persistent headache"]],
    ["Elena Rostova ↗", "Day 21 Check-In • Yesterday", "Reviewed", false, []],
  ];
  for (const [name, meta, st, sel, diffs] of queueCards) {
    const qc = makeAutoFrame("Queue Card: " + name, "VERTICAL", 6, 15);
    qc.cornerRadius = 16;
    qc.fills = solid(C.cardBg);
    qc.strokes = solid(sel ? C.primary : C.chromeBorder);
    qc.strokeWeight = sel ? 2 : 1;
    const top = makeAutoFrame("Top", "HORIZONTAL", 8, 0);
    top.primaryAxisAlignItems = "SPACE_BETWEEN";
    top.appendChild(makeText(name, 14, "bold", C.primary));
    top.appendChild(
      makeBadge(
        st,
        st === "Reviewed" ? C.emeraldBg : C.amberBg,
        st === "Reviewed" ? C.emeraldText : C.amberText
      )
    );
    qc.appendChild(fillW(top));
    qc.appendChild(makeText(meta, 12, "regular", C.muted));
    if (diffs.length) {
      const dr = makeAutoFrame("Diffs", "HORIZONTAL", 6, 0);
      for (const df of diffs) dr.appendChild(makeBadge(df, C.amberBg, C.amberText, C.amberBorder));
      qc.appendChild(fillW(dr));
    }
    left.appendChild(fillW(qc));
  }

  // Right Detail Panel
  const right = makeAutoFrame("Submission Detail", "VERTICAL", 16, 22);
  right.layoutGrow = 8;
  right.cornerRadius = 20;
  right.fills = solid(C.cardBg);
  right.strokes = solid(C.chromeBorder);

  const dHdr = makeAutoFrame("Detail Header", "HORIZONTAL", 10, 0);
  dHdr.primaryAxisAlignItems = "SPACE_BETWEEN";
  const dLeft = makeAutoFrame("Info", "VERTICAL", 4, 0);
  dLeft.appendChild(makeText("Priya Patel   (Day 6 • C-Section • (519) 555-0173)", 18, "bold", C.primary));
  dLeft.appendChild(makeText("Day 6 • Incision Check • Submitted Nov 29, 2026, 8:10 AM", 12, "regular", C.muted));
  dHdr.appendChild(dLeft);
  const dBtns = makeAutoFrame("Btns", "HORIZONTAL", 8, 0);
  dBtns.appendChild(makeButton("Invite Check-In", C.cardBg, C.primary, C.primary, 34));
  dBtns.appendChild(makeButton("Open Full Patient Chart →", C.badgeBg, C.primary, null, 34));
  dHdr.appendChild(dBtns);
  right.appendChild(fillW(dHdr));

  const diffBox = makeAutoFrame("Deterministic Diff Box", "VERTICAL", 8, 14);
  diffBox.cornerRadius = 14;
  diffBox.fills = solid(C.amberBg);
  diffBox.strokes = solid(C.amberBorder);
  diffBox.appendChild(makeText("CHANGES SINCE PREVIOUS CHECK-IN (C++17 ENGINE)", 11, "bold", C.amberText));
  const diffGrid = makeAutoFrame("Grid", "HORIZONTAL", 10, 0);
  for (const [l, d] of [
    ["Pain increased", "Previously 3/10 → Now 5/10"],
    ["New incision/perineal concern", "Previously No → Now Yes"],
  ]) {
    const dc = makeAutoFrame("Diff", "VERTICAL", 3, 10);
    dc.layoutGrow = 1;
    dc.cornerRadius = 10;
    dc.fills = solid(C.cardBg);
    dc.strokes = solid(C.amberBorder);
    dc.appendChild(makeText(l, 12, "bold", C.primary));
    dc.appendChild(makeText(d, 11, "regular", C.muted));
    diffGrid.appendChild(dc);
  }
  diffBox.appendChild(fillW(diffGrid));
  right.appendChild(fillW(diffBox));

  const notes = makeAutoFrame("Verbatim Patient Notes", "VERTICAL", 6, 15);
  notes.cornerRadius = 12;
  notes.fills = solid(C.badgeBg, 0.7);
  notes.strokes = solid(C.inputBorder);
  notes.appendChild(makeText("PATIENT'S NOTES (VERBATIM)", 11, "bold", C.primary));
  notes.appendChild(
    makeText(
      '"The right corner of my C-section bandage feels a little warm and tender since last night, no fever though."',
      13,
      "regular",
      C.primary,
      700
    )
  );
  right.appendChild(fillW(notes));

  const follow = makeAutoFrame("Follow-Up Actions", "VERTICAL", 10, 0);
  follow.appendChild(makeText("FOLLOW-UP ACTIONS", 11, "bold", C.muted));
  follow.appendChild(fillW(makeInput("Nurse message", "Write a message to Priya (optional)...", false)));
  const actRow = makeAutoFrame("Action Buttons", "HORIZONTAL", 10, 0);
  actRow.appendChild(makeButton("Request Checkup Call", C.primary, "#ffffff", null, 40));
  actRow.appendChild(makeButton("Send Message & Resources", C.secondary, "#ffffff", null, 40));
  follow.appendChild(actRow);
  right.appendChild(fillW(follow));

  main.appendChild(left);
  main.appendChild(right);
  col.appendChild(fillW(main));
  col.appendChild(fillW(makePortalFooter()));
  return screen;
}

function buildPatientChartScreen() {
  const { screen, col } = makeScreenShell("09 — Clinician Patient Charts", 1440, 1020, false);
  col.appendChild(fillW(makeClinicianChrome("chart")));

  const main = makeAutoFrame("Chart Grid", "HORIZONTAL", 20, { t: 24, b: 24, l: 120, r: 120 });
  main.layoutGrow = 1;

  const roster = makeAutoFrame("Clinic Roster", "VERTICAL", 8, 0);
  roster.layoutGrow = 3;
  roster.appendChild(makeText("CLINIC MOTHERS (4)", 11, "bold", C.muted));
  for (const [n, m, active, badge] of [
    ["Priya Patel", "Day 6 • C-Section", true, "1 new"],
    ["Hannah Brooks", "Day 4 • C-Section", false, "1 new"],
    ["Maya Lin", "Day 14 • Vaginal Delivery", false, null],
    ["Elena Rostova", "Day 21 • Vaginal Delivery", false, null],
  ]) {
    const rb = makeAutoFrame("Roster: " + n, "VERTICAL", 3, 13);
    rb.cornerRadius = 14;
    rb.fills = solid(active ? C.primary : C.cardBg);
    rb.strokes = solid(active ? C.primary : C.chromeBorder);
    const rt = makeAutoFrame("Top", "HORIZONTAL", 6, 0);
    rt.primaryAxisAlignItems = "SPACE_BETWEEN";
    rt.appendChild(makeText(n, 14, "bold", active ? "#ffffff" : C.primary));
    if (badge) rt.appendChild(makeBadge(badge, C.amberBg, C.amberText, C.amberBorder));
    rb.appendChild(fillW(rt));
    rb.appendChild(makeText(m, 12, "regular", active ? "#cbd5e1" : C.muted));
    roster.appendChild(fillW(rb));
  }

  const chart = makeAutoFrame("Chart Detail", "VERTICAL", 16, 0);
  chart.layoutGrow = 9;

  const banner = makeAutoFrame("Patient Banner", "HORIZONTAL", 12, 20);
  banner.cornerRadius = 20;
  banner.fills = solid(C.cardBg);
  banner.strokes = solid(C.chromeBorder);
  banner.primaryAxisAlignItems = "SPACE_BETWEEN";
  banner.counterAxisAlignItems = "CENTER";
  const bL = makeAutoFrame("Info", "VERTICAL", 4, 0);
  bL.appendChild(makeText("Priya Patel", 22, "bold", C.primary));
  bL.appendChild(makeText("DOB: 1994-09-03 • Delivery: 2026-11-23 (C-Section • Day 6) • Phone: (519) 555-0173", 12, "regular", C.muted));
  banner.appendChild(bL);
  const bR = makeAutoFrame("Actions", "HORIZONTAL", 8, 0);
  bR.appendChild(makeButton("Invite Scheduled Check-In", C.cardBg, C.primary, C.primary, 38));
  bR.appendChild(makeButton("Export 6-Week FHIR Summary", C.primary, "#ffffff", null, 38));
  banner.appendChild(bR);
  chart.appendChild(fillW(banner));

  const subCard = makeAutoFrame("Submission Card", "VERTICAL", 12, 20);
  subCard.cornerRadius = 20;
  subCard.fills = solid(C.cardBg);
  subCard.strokes = solid(C.chromeBorder);
  subCard.appendChild(makeText("Day 6 • Incision Check — Complete Questionnaire Responses", 15, "bold", C.primary));
  for (const [q, a] of [
    ["Current physical pain level (0 = None, 10 = Severe)", "5 / 10"],
    ["Any new redness, warmth, or swelling at incision/perineum?", "Yes"],
    ["Has vaginal bleeding increased or turned bright red again?", "No"],
    ["How supported and rested have you felt? (1 = Overwhelmed, 5 = Supported)", "3 / 5"],
  ]) {
    const row = makeAutoFrame("Q Row", "HORIZONTAL", 10, { t: 8, b: 8, l: 12, r: 12 });
    row.primaryAxisAlignItems = "SPACE_BETWEEN";
    row.fills = solid(C.chromeBg);
    row.cornerRadius = 8;
    row.appendChild(makeText(q, 12, "medium", C.primary));
    row.appendChild(makeBadge(a, a === "Yes" ? C.amberBg : C.badgeBg, a === "Yes" ? C.amberText : C.primary));
    subCard.appendChild(fillW(row));
  }
  chart.appendChild(fillW(subCard));

  main.appendChild(roster);
  main.appendChild(chart);
  col.appendChild(fillW(main));
  col.appendChild(fillW(makePortalFooter()));
  return screen;
}

function buildClinicSetupScreen() {
  const { screen, col } = makeScreenShell("10 — Clinician Forms & Resources", 1440, 960, false);
  col.appendChild(fillW(makeClinicianChrome("setup")));

  const main = makeAutoFrame("Setup Grid", "HORIZONTAL", 20, { t: 28, b: 28, l: 160, r: 160 });
  main.layoutGrow = 1;

  const qCard = makeAutoFrame("Clinic Questionnaire Card", "VERTICAL", 14, 22);
  qCard.layoutGrow = 1;
  qCard.cornerRadius = 20;
  qCard.fills = solid(C.cardBg);
  qCard.strokes = solid(C.chromeBorder);
  qCard.appendChild(makeText("Clinic Check-In Questionnaire", 18, "bold", C.primary));
  qCard.appendChild(makeText("Set up your clinic's standard questions once to use across all patients.", 12, "regular", C.muted));
  for (const [sec, qs] of [
    ["Physical Recovery & Pain", "• Pain score (0–10)  • Incision redness/swelling  • Bleeding increase"],
    ["Headache & Blood Pressure", "• Persistent headache  • Blurry vision / spots (Urgent)"],
  ]) {
    const sb = makeAutoFrame(sec, "VERTICAL", 4, 12);
    sb.cornerRadius = 12;
    sb.fills = solid(C.chromeBg);
    sb.strokes = solid(C.chromeBorder);
    sb.appendChild(makeText(sec, 12, "bold", C.primary));
    sb.appendChild(makeText(qs, 12, "regular", C.muted, 440));
    qCard.appendChild(fillW(sb));
  }
  qCard.appendChild(fillW(makeInput("Add a Question to Clinic Form", "e.g., Are you able to keep fluids down today?", false)));
  qCard.appendChild(fillW(makeButton("+ Add Question", C.primary, "#ffffff", null, 42)));

  const rCard = makeAutoFrame("Clinic Resource Library Card", "VERTICAL", 14, 22);
  rCard.layoutGrow = 1;
  rCard.cornerRadius = 20;
  rCard.fills = solid(C.cardBg);
  rCard.strokes = solid(C.chromeBorder);
  rCard.appendChild(makeText("Clinic Resource Library", 18, "bold", C.primary));
  rCard.appendChild(makeText("Save helpful links once so any nurse can attach them in one click.", 12, "regular", C.muted));
  for (const [cat, ttl] of [
    ["PHYSICAL RECOVERY", "Postpartum Physical Recovery & Pain Guide (PHAC)"],
    ["HEADACHE & BLOOD PRESSURE", "Postpartum Headaches & Blood Pressure Checklist (CDC)"],
  ]) {
    const rb = makeAutoFrame(ttl, "VERTICAL", 4, 12);
    rb.cornerRadius = 12;
    rb.fills = solid(C.chromeBg);
    rb.strokes = solid(C.chromeBorder);
    rb.appendChild(makeText(cat, 10, "bold", C.muted));
    rb.appendChild(makeText(ttl, 12, "bold", C.primary, 440));
    rCard.appendChild(fillW(rb));
  }
  rCard.appendChild(fillW(makeInput("Add New Resource Link", "Title (e.g., Ontario Postpartum C-Section Guide)", false)));
  rCard.appendChild(fillW(makeButton("+ Save Resource", C.secondary, "#ffffff", null, 42)));

  main.appendChild(qCard);
  main.appendChild(rCard);
  col.appendChild(fillW(main));
  col.appendChild(fillW(makePortalFooter()));
  return screen;
}

figma.ui.onmessage = async (msg) => {
  if (msg.type !== "import-screens") return;
  try {
    await loadAllFonts();
    const logoBytes = decodeBase64ToBytes(LOGO_BASE64);
    const logoImg = figma.createImage(logoBytes);
    const logoHash = logoImg.hash;

    const screens = [
      buildAuthScreen({ title: "01 — Patient Login", isPatient: true, isSignup: false }, logoHash),
      buildAuthScreen({ title: "02 — Patient Sign Up", isPatient: true, isSignup: true }, logoHash),
      buildRegistrationScreen(logoHash),
      buildMotherHomeScreen(logoHash),
      buildFullCheckInScreen(logoHash),
      buildImmediateCareModalScreen(),
      buildAuthScreen({ title: "07 — Clinician Login", isPatient: false, isSignup: false }, logoHash),
      buildClinicianQueueScreen(),
      buildPatientChartScreen(),
      buildClinicSetupScreen(),
    ];

    const colGap = 140;
    const rowGap = 180;
    const baseX = Math.round(figma.viewport.center.x - (5 * 1440 + 4 * colGap) / 2);
    const baseY = Math.round(figma.viewport.center.y - 1050);

    screens.forEach((frame, idx) => {
      const row = Math.floor(idx / 5);
      const colIdx = idx % 5;
      frame.x = baseX + colIdx * (1440 + colGap);
      frame.y = baseY + row * (1040 + rowGap);
      figma.currentPage.appendChild(frame);
      applyFillSizing(frame);
    });

    figma.viewport.scrollAndZoomIntoView(screens);
    figma.ui.postMessage({ type: "done" });
  } catch (err) {
    figma.ui.postMessage({ type: "error", message: String(err && err.message ? err.message : err) });
  }
};
`;

fs.writeFileSync(path.join(__dirname, 'code.js'), codeJs, 'utf8');
console.log('Built figma-plugin/code.js cleanly!');
