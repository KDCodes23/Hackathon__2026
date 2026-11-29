import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const logoPath = path.join(rootDir, 'pcmaternal-app', 'assets', 'logo-no-bg.png');
const logoBase64 = fs.readFileSync(logoPath).toString('base64');
const LOGO_SRC = `data:image/png;base64,${logoBase64}`;

const BASE_STYLES = `
  body {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    margin: 0;
    color: #17224d;
    background-color: #f4f6fd;
  }
  .patient-mesh-bg {
    background-color: #b7d6df;
    background-image:
      radial-gradient(ellipse 55% 48% at 72% 16%, rgba(237, 239, 244, 0.96) 0%, rgba(237, 239, 244, 0) 70%),
      radial-gradient(ellipse 65% 58% at 8% 12%, #2e4869 0%, rgba(46, 72, 105, 0.85) 45%, rgba(46, 72, 105, 0) 80%),
      radial-gradient(ellipse 50% 55% at 96% 45%, #5b99b1 0%, rgba(91, 153, 177, 0) 75%),
      radial-gradient(ellipse 65% 45% at 48% 96%, #c6e8e9 0%, rgba(198, 232, 233, 0) 75%),
      linear-gradient(155deg, #3c5b7c 0%, #8fb1c4 48%, #c7e4e7 85%, #8ec7d7 100%);
  }
`;

function wrapPage(title, bodyHtml, { bodyClass = 'bg-[#f4f6fd] text-[#17224d] antialiased' } = {}) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>PCMaternal — ${title}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>${BASE_STYLES}</style>
</head>
<body class="${bodyClass}">
  ${bodyHtml}
</body>
</html>`;
}

function portalHeader(portalLabel, rightSlot = `<span class="text-xs text-[#6b7694]">Navigating maternity your way.</span>`) {
  return `
  <header class="bg-[#f6f8fe] border-b border-[#e5e9f5] px-12 py-4 flex items-center justify-between">
    <div class="flex items-center gap-3.5">
      <span class="text-[21px] font-bold tracking-tight text-[#17224d]">PCMaternal</span>
      <span class="h-4 w-px bg-[#d8dfee]"></span>
      <span class="text-xs text-[#6b7694]">${portalLabel}</span>
    </div>
    <div class="flex items-center gap-4">
      ${rightSlot}
    </div>
  </header>`;
}

function portalFooter() {
  return `
  <footer class="bg-[#f6f8fe] border-t border-[#e5e9f5] px-12 py-4 flex items-center justify-between text-xs text-[#6b7694] mt-auto">
    <span>© 2026 PCMaternal. All rights reserved.</span>
    <div class="flex gap-6">
      <span>Privacy policy</span>
      <span>Terms of use</span>
    </div>
  </footer>`;
}

function clinicianTabs(activeTab, awaitingCount = 2) {
  const tabClass = (key) =>
    key === activeTab
      ? 'px-3.5 py-1.5 rounded-[8px] text-xs font-semibold bg-[#17224d] text-white'
      : 'px-3.5 py-1.5 rounded-[8px] text-xs font-semibold bg-white text-[#17224d] border border-[#d5dceb]';

  return `
  <header class="bg-[#f6f8fe] border-b border-[#e5e9f5] px-12 py-4 flex items-center justify-between">
    <div class="flex items-center gap-3.5">
      <span class="text-[21px] font-bold tracking-tight text-[#17224d]">PCMaternal</span>
      <span class="h-4 w-px bg-[#d8dfee]"></span>
      <span class="text-xs text-[#6b7694]">Clinician portal • Sarah Jenkins, RN</span>
    </div>
    <div class="flex items-center gap-2">
      <span class="${tabClass('inbox')}">Submitted Check-Ins (${awaitingCount} New)</span>
      <span class="${tabClass('chart')}">Patient Charts</span>
      <span class="${tabClass('setup')}">Clinic Forms &amp; Resources</span>
      <span class="px-2 py-1 text-xs font-semibold text-[#17224d]">Sign out</span>
    </div>
  </header>
  <div class="bg-[#eef1fa] border-b border-[#e5e9f5] px-12 py-2.5">
    <div class="max-w-6xl mx-auto flex items-center justify-between text-xs">
      <div class="text-[#66718e]">
        <strong class="text-[#17224d]">Grand River Postpartum Clinic:</strong> 4 Active Postpartum Mothers
      </div>
      <div class="flex items-center gap-2.5">
        <span class="bg-[#fffbeb] text-[#92400e] border border-[#fcd34d] px-2.5 py-0.5 rounded-[6px] font-semibold">2 Needs Review</span>
        <span class="bg-white text-[#17224d] border border-[#d5dceb] px-2.5 py-0.5 rounded-[6px] font-semibold">0 Call Requested</span>
        <span class="bg-[#ecfdf5] text-[#065f46] border border-[#a7f3d0] px-2.5 py-0.5 rounded-[6px] font-semibold">3 Reviewed</span>
      </div>
    </div>
  </div>`;
}

const logoImg = (px = 76) =>
  `<img src="${LOGO_SRC}" alt="PCMaternal Logo" style="width:${px}px;height:${px}px;object-fit:contain;" />`;

const pages = [
  // 01. Patient Login
  {
    file: '01-patient-login.html',
    name: '01 — Patient Login',
    html: wrapPage(
      'Patient Login',
      `<div class="min-h-screen flex flex-col justify-between patient-mesh-bg">
        ${portalHeader('Patient portal')}
        <main class="flex-1 flex flex-col items-center justify-center px-4 py-10">
          <div class="w-full max-w-[448px] rounded-[20px] p-9 bg-transparent border border-[#17224d]">
            <div class="flex items-start justify-between gap-3 mb-6">
              <div>
                <span class="inline-block text-[10px] font-bold tracking-[0.06em] uppercase px-2.5 py-1 rounded-[6px] mb-3.5 bg-transparent text-[#17224d] border border-[#17224d]">PATIENT PORTAL</span>
                <h1 class="text-[28px] leading-[1.15] font-bold text-[#17224d] tracking-tight">Welcome back</h1>
                <p class="text-[13px] mt-1.5 text-[#66718e]">Sign in to manage your care, your way.</p>
              </div>
              ${logoImg(78)}
            </div>
            <div class="space-y-4">
              <div>
                <div class="text-[13px] font-medium text-[#17224d] mb-1.5">Email address</div>
                <div class="w-full h-[44px] px-3.5 rounded-[8px] text-[13px] border border-[#17224d] text-[#66718e] flex items-center">you@example.com</div>
              </div>
              <div>
                <div class="text-[13px] font-medium text-[#17224d] mb-1.5">Password</div>
                <div class="w-full h-[44px] px-3.5 rounded-[8px] text-[13px] border border-[#17224d] text-[#66718e] flex items-center justify-between">
                  <span>Enter your password</span>
                  <span class="text-xs font-semibold text-[#17224d]">Show</span>
                </div>
              </div>
              <div class="flex items-center justify-between text-xs pt-0.5">
                <div class="flex items-center gap-2 text-[#66718e]">
                  <span class="w-4 h-4 rounded-[4px] bg-white border border-[#17224d] inline-block"></span>
                  <span>Remember me</span>
                </div>
                <span class="font-semibold text-[#17224d]">Forgot password?</span>
              </div>
              <div class="w-full h-[46px] bg-[#17224d] text-white font-semibold text-[13px] rounded-[8px] flex items-center justify-center mt-2">Sign in</div>
            </div>
            <div class="mt-6 text-center text-xs text-[#66718e]">
              New to PCMaternal? <strong class="text-[#17224d]">Create an account</strong>
            </div>
          </div>
          <div class="mt-4 text-center text-xs text-[#66718e]">
            Trouble signing in? <strong class="text-[#17224d]">Contact support</strong>
          </div>
        </main>
        ${portalFooter()}
      </div>`
    ),
  },

  // 02. Patient Sign Up
  {
    file: '02-patient-signup.html',
    name: '02 — Patient Sign Up',
    html: wrapPage(
      'Patient Sign Up',
      `<div class="min-h-screen flex flex-col justify-between patient-mesh-bg">
        ${portalHeader('Patient portal')}
        <main class="flex-1 flex flex-col items-center justify-center px-4 py-10">
          <div class="w-full max-w-[448px] rounded-[20px] p-9 bg-transparent border border-[#17224d]">
            <div class="flex items-start justify-between gap-3 mb-6">
              <div>
                <span class="inline-block text-[10px] font-bold tracking-[0.06em] uppercase px-2.5 py-1 rounded-[6px] mb-3.5 bg-white text-[#17224d]">PATIENT PORTAL</span>
                <h1 class="text-[28px] leading-[1.15] font-bold text-[#17224d] tracking-tight">Welcome</h1>
                <p class="text-[13px] mt-1.5 text-[#66718e]">Create your account to manage your care, your way.</p>
              </div>
              ${logoImg(78)}
            </div>
            <div class="space-y-4">
              <div>
                <div class="text-[13px] font-medium text-[#17224d] mb-1.5">Email address</div>
                <div class="w-full h-[44px] px-3.5 rounded-[8px] text-[13px] border border-[#17224d] text-[#66718e] flex items-center">you@example.com</div>
              </div>
              <div>
                <div class="text-[13px] font-medium text-[#17224d] mb-1.5">Password</div>
                <div class="w-full h-[44px] px-3.5 rounded-[8px] text-[13px] border border-[#17224d] text-[#66718e] flex items-center justify-between">
                  <span>Enter your password</span>
                  <span class="text-xs font-semibold text-[#17224d]">Show</span>
                </div>
              </div>
              <div>
                <div class="text-[13px] font-medium text-[#17224d] mb-1.5">Re-enter your Password</div>
                <div class="w-full h-[44px] px-3.5 rounded-[8px] text-[13px] border border-[#17224d] text-[#66718e] flex items-center justify-between">
                  <span>Enter your password</span>
                  <span class="text-xs font-semibold text-[#17224d]">Show</span>
                </div>
              </div>
              <div class="w-full h-[46px] bg-[#17224d] text-white font-semibold text-[13px] rounded-[8px] flex items-center justify-center mt-2">Create Account</div>
            </div>
            <div class="mt-6 text-center text-xs text-[#66718e]">
              Already an User? <strong class="text-[#17224d]">Sign In</strong>
            </div>
          </div>
          <div class="mt-4 text-center text-xs text-[#66718e]">
            Trouble signing in? <strong class="text-[#17224d]">Contact support</strong>
          </div>
        </main>
        ${portalFooter()}
      </div>`
    ),
  },

  // 03. Patient One-Time Registration
  {
    file: '03-patient-registration.html',
    name: '03 — Patient One-Time Registration',
    html: wrapPage(
      'Complete Your Profile',
      `<div class="min-h-screen flex flex-col justify-between patient-mesh-bg">
        ${portalHeader('Patient portal')}
        <main class="flex-1 flex items-center justify-center px-4 py-10">
          <div class="w-full max-w-[520px] bg-white/95 rounded-[20px] border border-[#17224d]/25 shadow-sm p-9">
            <div class="flex items-start justify-between gap-4 mb-6">
              <div>
                <span class="inline-block text-[10px] font-bold uppercase tracking-[0.06em] bg-[#eef1fa] text-[#17224d] px-2.5 py-1 rounded-[6px] mb-3">ONE-TIME REGISTRATION</span>
                <h1 class="text-[26px] leading-tight font-bold text-[#17224d]">Complete Your Profile</h1>
                <p class="text-[13px] text-[#66718e] mt-1">Fill this in once so your care team has your delivery details ready.</p>
              </div>
              ${logoImg(68)}
            </div>
            <div class="space-y-4">
              <div>
                <div class="text-[13px] font-medium text-[#17224d] mb-1.5">Full Name</div>
                <div class="w-full h-[44px] px-3.5 border border-[#d5dceb] rounded-[8px] text-[13px] bg-white text-[#8c96b0] flex items-center">e.g., Hannah Brooks</div>
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <div class="text-[13px] font-medium text-[#17224d] mb-1.5">Delivery Date</div>
                  <div class="w-full h-[44px] px-3.5 border border-[#d5dceb] rounded-[8px] text-[13px] bg-white text-[#17224d] flex items-center">2026-11-22</div>
                </div>
                <div>
                  <div class="text-[13px] font-medium text-[#17224d] mb-1.5">Date of Birth</div>
                  <div class="w-full h-[44px] px-3.5 border border-[#d5dceb] rounded-[8px] text-[13px] bg-white text-[#17224d] flex items-center">1997-08-22</div>
                </div>
              </div>
              <div>
                <div class="text-[13px] font-medium text-[#17224d] mb-1.5">Delivery Type</div>
                <div class="grid grid-cols-2 gap-2.5">
                  <div class="h-[42px] border border-[#d5dceb] rounded-[8px] text-xs font-semibold text-[#66718e] bg-white flex items-center justify-center">Vaginal Delivery</div>
                  <div class="h-[42px] bg-[#17224d] text-white rounded-[8px] text-xs font-semibold flex items-center justify-center">C-Section</div>
                </div>
              </div>
              <div>
                <div class="text-[13px] font-medium text-[#17224d] mb-1.5">Phone Number (for checkup calls)</div>
                <div class="w-full h-[44px] px-3.5 border border-[#d5dceb] rounded-[8px] text-[13px] bg-white text-[#17224d] flex items-center">(519) 555-0192</div>
              </div>
              <div class="bg-[#f4f6fd] p-3.5 rounded-[10px] border border-[#e5e9f5] text-xs text-[#66718e] flex items-start gap-2.5">
                <span class="w-4 h-4 rounded-[4px] bg-[#17224d] text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">✓</span>
                <span>I agree to share my check-in responses with my care team at Grand River Postpartum Clinic. I understand this portal is not monitored 24/7 for emergencies.</span>
              </div>
              <div class="w-full h-[46px] bg-[#17224d] text-white font-semibold rounded-[8px] text-[13px] flex items-center justify-center mt-2">Continue to My Portal</div>
            </div>
          </div>
        </main>
        ${portalFooter()}
      </div>`
    ),
  },

  // 04. Mother Portal Home
  {
    file: '04-mother-portal-home.html',
    name: '04 — Mother Portal Home',
    html: wrapPage(
      'Mother Portal Home',
      `<div class="min-h-screen flex flex-col bg-[#f4f6fd]">
        ${portalHeader(
          'Patient portal',
          `<span class="bg-[#eef1fa] text-[#17224d] font-bold px-3 py-1 rounded-[6px] text-[11px]">DAY 14 • VAGINAL DELIVERY</span>
           <span class="text-xs font-semibold text-[#17224d]">Sign out</span>`
        )}
        <main class="flex-1 max-w-6xl mx-auto w-full px-8 py-8 grid grid-cols-12 gap-7 items-start">
          <div class="col-span-7 space-y-5">
            <div class="bg-white rounded-[20px] border border-[#e5e9f5] p-7 shadow-xs">
              <div class="flex items-start justify-between gap-4">
                <div>
                  <span class="inline-block text-[10px] font-bold uppercase tracking-[0.06em] bg-[#eef1fa] text-[#17224d] px-2.5 py-1 rounded-[6px] mb-3">PATIENT PORTAL • WEEK 2 OF 6</span>
                  <h1 class="text-[28px] leading-tight font-bold text-[#17224d]">Good morning, Maya</h1>
                  <p class="text-[13px] text-[#66718e] mt-1.5">Your care team at Grand River Postpartum Clinic is connected whenever you need support.</p>
                </div>
                ${logoImg(68)}
              </div>
              <div class="mt-5 pt-4 border-t border-[#e5e9f5] grid grid-cols-3 gap-2.5 text-xs">
                <div class="bg-[#f6f8fe] border border-[#e5e9f5] rounded-[10px] px-3.5 py-2.5">
                  <div class="text-[10px] uppercase tracking-[0.05em] text-[#66718e] font-bold">Day 3</div>
                  <div class="font-semibold text-[#17224d] mt-0.5">✓ Completed</div>
                </div>
                <div class="bg-[#eef1fa] border border-[#17224d]/25 rounded-[10px] px-3.5 py-2.5">
                  <div class="text-[10px] uppercase tracking-[0.05em] text-[#17224d] font-bold">Day 14</div>
                  <div class="font-bold text-[#17224d] mt-0.5">● Ready Now</div>
                </div>
                <div class="bg-[#f6f8fe]/60 border border-[#e5e9f5] rounded-[10px] px-3.5 py-2.5 text-[#66718e]">
                  <div class="text-[10px] uppercase tracking-[0.05em] font-bold">Week 5</div>
                  <div class="font-medium mt-0.5">Upcoming</div>
                </div>
              </div>
            </div>

            <div class="bg-white border border-[#17224d]/30 rounded-[16px] p-5 flex items-center justify-between gap-4">
              <div class="flex items-start gap-3">
                <span class="w-2.5 h-2.5 rounded-full bg-[#17224d] mt-1.5 shrink-0"></span>
                <div>
                  <div class="text-[10px] font-bold text-[#17224d] uppercase tracking-[0.06em]">SCHEDULED CHECK-IN READY</div>
                  <p class="text-[13px] font-semibold text-[#17224d] mt-0.5">Sarah Jenkins, RN invited you to complete your Day 14 check-in</p>
                </div>
              </div>
              <div class="shrink-0 bg-[#17224d] text-white text-xs font-semibold px-4 py-2.5 rounded-[8px]">Start Check-In →</div>
            </div>

            <div class="bg-white border border-[#e5e9f5] rounded-[20px] p-6 space-y-4">
              <div class="flex items-center justify-between">
                <span class="text-[11px] font-bold uppercase tracking-[0.05em] text-[#66718e]">Share a New Concern Anytime</span>
                <span class="text-xs font-semibold text-[#17224d]">Open full check-in form ↗</span>
              </div>
              <div class="w-full h-24 border border-[#d5dceb] rounded-[10px] p-3.5 bg-[#f6f8fe]/50 text-[13px] text-[#8c96b0]">
                What's on your mind today? Describe any symptoms or questions...
              </div>
              <div>
                <div class="text-[11px] font-medium text-[#66718e] mb-2">Tag a topic (optional):</div>
                <div class="flex flex-wrap gap-2">
                  <span class="px-3 py-1.5 rounded-[8px] text-xs font-medium bg-[#f6f8fe] text-[#17224d] border border-[#d5dceb]">+ Physical &amp; Pain</span>
                  <span class="px-3 py-1.5 rounded-[8px] text-xs font-medium bg-[#f6f8fe] text-[#17224d] border border-[#d5dceb]">+ Headache / BP</span>
                  <span class="px-3 py-1.5 rounded-[8px] text-xs font-medium bg-[#f6f8fe] text-[#17224d] border border-[#d5dceb]">+ Mood &amp; Rest</span>
                  <span class="px-3 py-1.5 rounded-[8px] text-xs font-medium bg-[#f6f8fe] text-[#17224d] border border-[#d5dceb]">+ Feeding</span>
                  <span class="px-3 py-1.5 rounded-[8px] text-xs font-semibold bg-[#fffbeb] text-[#92400e] border border-[#fcd34d]">Urgent Signs</span>
                </div>
              </div>
              <div class="pt-3 flex items-center justify-between border-t border-[#e5e9f5]">
                <span class="text-xs px-3.5 py-2 rounded-[8px] border border-[#d5dceb] text-[#66718e] font-medium bg-white">Request a call</span>
                <span class="px-5 py-2.5 rounded-[8px] text-xs font-semibold text-white bg-[#17224d]">Send concern ↑</span>
              </div>
            </div>

            <div class="bg-white border border-[#e5e9f5] rounded-[14px] p-4 flex items-center justify-between text-xs text-[#66718e]">
              <div><strong class="text-[#17224d]">Need immediate urgent care?</strong> This portal is not monitored 24/7. Call <strong class="text-[#17224d]">911</strong> or visit Emergency.</div>
              <span class="font-semibold text-[#17224d]">Ontario Health811 ↗</span>
            </div>
          </div>

          <div class="col-span-5 space-y-5">
            <div class="bg-white border border-[#e5e9f5] rounded-[16px] p-4 flex items-center justify-between gap-3">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-full bg-[#17224d] text-white flex items-center justify-center font-bold text-xs">SJ</div>
                <div>
                  <div class="text-[13px] font-bold text-[#17224d]">Sarah Jenkins, RN</div>
                  <div class="text-[11px] text-[#66718e]">Postpartum Care Nurse • Grand River Postpartum Clinic</div>
                </div>
              </div>
              <span class="text-[10px] font-bold uppercase tracking-[0.05em] bg-[#eef1fa] text-[#17224d] px-2.5 py-1 rounded-[6px]">Connected</span>
            </div>

            <section class="space-y-2.5">
              <div class="flex items-center justify-between px-1">
                <h2 class="text-sm font-bold text-[#17224d]">Previous visits &amp; updates</h2>
                <span class="text-xs text-[#66718e]">1 total</span>
              </div>
              <div class="bg-white border border-[#e5e9f5] rounded-[16px] overflow-hidden">
                <div class="px-5 py-4 flex items-center justify-between gap-3">
                  <div>
                    <div class="text-[13px] font-bold text-[#17224d]">Day 3 Check-In <span class="font-normal text-xs text-[#66718e] ml-1">Nov 18</span></div>
                    <p class="text-xs text-[#66718e] mt-0.5">"Mild cramping when nursing and a bit sore latching..."</p>
                  </div>
                  <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-[6px] bg-[#ecfdf5] text-[#065f46] border border-[#a7f3d0]">Reviewed</span>
                </div>
                <div class="px-5 pb-5 pt-3 bg-[#f6f8fe] border-t border-[#e5e9f5] space-y-3 text-xs">
                  <div class="bg-white p-3.5 rounded-[10px] border border-[#e5e9f5] text-[#17224d]">
                    <strong>What you shared:</strong> "Mild cramping when nursing and a bit sore latching on the left side, otherwise resting okay."
                  </div>
                  <div class="bg-white border border-[#d5dceb] rounded-[12px] p-3.5 space-y-2.5">
                    <div class="font-bold text-[#17224d]">Nurse Note • Sarah Jenkins, RN</div>
                    <p class="text-[#66718e] leading-relaxed">Hi Maya! Mild uterine cramping while nursing is normal in week 1. I've shared our lactation positioning guide and Health811 direct link below.</p>
                    <div class="space-y-1.5 pt-1">
                      <div class="text-[11px] font-semibold text-[#17224d]">Recommended reading:</div>
                      <div class="bg-[#f6f8fe] border border-[#d5dceb] text-[#17224d] font-semibold px-3 py-2 rounded-[8px] text-[11px] flex justify-between">
                        <span>Postpartum Physical Recovery &amp; Pain Guide (PHAC)</span><span>↗</span>
                      </div>
                      <div class="bg-[#f6f8fe] border border-[#d5dceb] text-[#17224d] font-semibold px-3 py-2 rounded-[8px] text-[11px] flex justify-between">
                        <span>Ontario Health811 &amp; Lactation Support Directory</span><span>↗</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section class="bg-white border border-[#e5e9f5] rounded-[16px] p-5 space-y-3">
              <div class="flex items-center justify-between">
                <h2 class="text-sm font-bold text-[#17224d]">Your Assigned Guides</h2>
                <span class="text-[11px] text-[#66718e]">From your nurse</span>
              </div>
              <div class="p-3 rounded-[10px] bg-[#f6f8fe] border border-[#e5e9f5]">
                <div class="text-[10px] font-bold uppercase tracking-[0.05em] text-[#66718e]">Physical Recovery</div>
                <div class="text-xs font-semibold text-[#17224d] mt-0.5 flex justify-between"><span>Postpartum Physical Recovery &amp; Pain Guide (PHAC)</span><span>↗</span></div>
              </div>
              <div class="p-3 rounded-[10px] bg-[#f6f8fe] border border-[#e5e9f5]">
                <div class="text-[10px] font-bold uppercase tracking-[0.05em] text-[#66718e]">Feeding &amp; Lactation</div>
                <div class="text-xs font-semibold text-[#17224d] mt-0.5 flex justify-between"><span>Ontario Health811 &amp; Lactation Support Directory</span><span>↗</span></div>
              </div>
            </section>
          </div>
        </main>
        ${portalFooter()}
      </div>`
    ),
  },

  // 05. Mother Full Check-In Questionnaire
  {
    file: '05-mother-full-checkin.html',
    name: '05 — Full Check-In Questionnaire',
    html: wrapPage(
      'Recovery Check-In Questionnaire',
      `<div class="min-h-screen flex flex-col bg-[#f4f6fd]">
        ${portalHeader(
          'Patient portal',
          `<span class="text-xs font-semibold text-[#17224d] bg-white border border-[#d5dceb] px-3.5 py-1.5 rounded-[8px]">← Back to Home</span>`
        )}
        <main class="flex-1 max-w-3xl mx-auto w-full px-6 py-8 space-y-5">
          <div class="flex items-center justify-between">
            <div>
              <span class="inline-block text-[10px] font-bold uppercase tracking-[0.06em] bg-[#eef1fa] text-[#17224d] px-2.5 py-1 rounded-[6px] mb-2">POSTPARTUM DAY 14 CHECK-IN</span>
              <h1 class="text-2xl font-bold text-[#17224d]">Recovery Check-In Questionnaire</h1>
              <p class="text-xs text-[#66718e] mt-1">Grand River Postpartum Clinic</p>
            </div>
            ${logoImg(58)}
          </div>

          <div class="bg-white rounded-[20px] border border-[#e5e9f5] p-6 space-y-4">
            <h2 class="text-sm font-bold text-[#17224d] border-b border-[#e5e9f5] pb-2.5">Physical Recovery &amp; Pain</h2>
            <div class="p-4 rounded-[12px] bg-[#f6f8fe] border border-[#e5e9f5]">
              <div class="text-[13px] font-medium text-[#17224d]">Current physical pain level (0 = None, 10 = Severe)</div>
              <div class="mt-3 flex items-center gap-4">
                <div class="flex-1 h-2 bg-[#d5dceb] rounded-full relative">
                  <div class="h-2 w-3/5 bg-[#17224d] rounded-full"></div>
                </div>
                <span class="text-sm font-bold text-[#17224d]">6/10</span>
              </div>
            </div>
            <div class="p-4 rounded-[12px] bg-[#f6f8fe] border border-[#e5e9f5] flex items-center justify-between">
              <span class="text-[13px] font-medium text-[#17224d]">Any new redness, warmth, or swelling at incision/perineum?</span>
              <div class="flex gap-2">
                <span class="px-4 py-1.5 rounded-[8px] text-xs font-semibold bg-[#17224d] text-white">No</span>
                <span class="px-4 py-1.5 rounded-[8px] text-xs font-semibold bg-white text-[#66718e] border border-[#d5dceb]">Yes</span>
              </div>
            </div>
          </div>

          <div class="bg-white rounded-[20px] border border-[#e5e9f5] p-6 space-y-4">
            <h2 class="text-sm font-bold text-[#17224d] border-b border-[#e5e9f5] pb-2.5">Headache &amp; Blood Pressure</h2>
            <div class="p-4 rounded-[12px] bg-[#f6f8fe] border border-[#e5e9f5] flex items-center justify-between">
              <span class="text-[13px] font-medium text-[#17224d]">New or persistent headache that does not improve with rest?</span>
              <div class="flex gap-2">
                <span class="px-4 py-1.5 rounded-[8px] text-xs font-semibold bg-white text-[#66718e] border border-[#d5dceb]">No</span>
                <span class="px-4 py-1.5 rounded-[8px] text-xs font-semibold bg-[#d97706] text-white">Yes</span>
              </div>
            </div>
            <div class="p-4 rounded-[12px] bg-[#fffbeb] border border-[#fcd34d] space-y-2.5">
              <div class="flex items-center justify-between">
                <span class="text-[13px] font-medium text-[#17224d]">Blurry vision, flashing lights, or spots?</span>
                <div class="flex gap-2">
                  <span class="px-4 py-1.5 rounded-[8px] text-xs font-semibold bg-white text-[#66718e] border border-[#d5dceb]">No</span>
                  <span class="px-4 py-1.5 rounded-[8px] text-xs font-semibold bg-[#d97706] text-white">Yes</span>
                </div>
              </div>
              <div class="pt-2.5 border-t border-[#fcd34d] text-xs text-[#17224d]">
                If you are experiencing this right now, it is safest to get checked in person today (call <strong>911</strong> or visit urgent care), as this portal is not monitored 24/7.
              </div>
            </div>
          </div>

          <div class="bg-white rounded-[20px] border border-[#e5e9f5] p-6 space-y-3">
            <div class="text-sm font-bold text-[#17224d]">Anything else you want your nurse to know?</div>
            <div class="w-full p-3.5 border border-[#d5dceb] rounded-[10px] text-[13px] text-[#17224d]">
              The pain has been getting worse over the last two days, especially when I stand up, and I have had a mild headache since yesterday.
            </div>
          </div>

          <div class="flex items-center justify-between pt-2">
            <span class="px-5 py-2.5 rounded-[8px] text-xs font-semibold text-[#66718e] bg-white border border-[#d5dceb]">Cancel</span>
            <span class="px-7 py-3 rounded-[8px] text-[13px] font-semibold text-white bg-[#17224d]">Submit Check-In</span>
          </div>
        </main>
        ${portalFooter()}
      </div>`
    ),
  },

  // 06. Immediate Care Modal
  {
    file: '06-immediate-care-modal.html',
    name: '06 — Immediate Care Guidance Modal',
    html: wrapPage(
      'Immediate Care Modal',
      `<div class="min-h-screen flex items-center justify-center bg-[#17224d]/35 p-6">
        <div class="bg-white max-w-md w-full rounded-[20px] border border-[#e5e9f5] p-7 shadow-xl space-y-4">
          <div class="inline-flex items-center bg-[#eef1fa] text-[#17224d] px-3 py-1 rounded-[6px] text-[10px] font-bold uppercase tracking-[0.06em]">
            IMMEDIATE CARE GUIDANCE
          </div>
          <h2 class="text-xl font-bold text-[#17224d]">
            Take a breath — let's get you supported right away
          </h2>
          <p class="text-[13px] text-[#66718e] leading-relaxed">
            You selected a symptom that is safest to have checked in person today. Because <strong class="text-[#17224d]">this portal is not monitored 24/7</strong>, we don't want you waiting on a message reply.
          </p>
          <p class="text-xs text-[#66718e] bg-[#f6f8fe] border border-[#e5e9f5] rounded-[10px] p-3.5 leading-relaxed">
            If you are experiencing these symptoms right now, please call <strong class="text-[#17224d]">911</strong>, visit your nearest Emergency Department, or speak with a registered nurse 24/7 at <strong class="text-[#17224d]">Ontario Health811 (811)</strong>.
          </p>
          <div class="flex gap-2.5 pt-2">
            <span class="flex-1 bg-[#17224d] text-white text-center font-semibold py-2.5 rounded-[8px] text-xs">Call 911</span>
            <span class="flex-1 bg-[#4b7c94] text-white text-center font-semibold py-2.5 rounded-[8px] text-xs">Call Health811 (811)</span>
            <span class="px-4 py-2.5 bg-white border border-[#d5dceb] rounded-[8px] text-xs font-semibold text-[#17224d]">Go Back</span>
          </div>
        </div>
      </div>`
    ),
  },

  // 07. Clinician Login
  {
    file: '07-clinician-login.html',
    name: '07 — Clinician Login',
    html: wrapPage(
      'Clinician Login',
      `<div class="min-h-screen flex flex-col justify-between bg-[#f4f6fd]">
        ${portalHeader('Clinician portal')}
        <main class="flex-1 flex flex-col items-center justify-center px-4 py-10">
          <div class="w-full max-w-[448px] rounded-[20px] p-9 bg-white border border-[#e5e9f5] shadow-xs">
            <div class="flex items-start justify-between gap-3 mb-6">
              <div>
                <span class="inline-block text-[10px] font-bold tracking-[0.06em] uppercase px-2.5 py-1 rounded-[6px] mb-3.5 bg-[#eef1fa] text-[#17224d]">CLINICIAN PORTAL</span>
                <h1 class="text-[28px] leading-[1.15] font-bold text-[#17224d] tracking-tight">Welcome back</h1>
                <p class="text-[13px] mt-1.5 text-[#66718e]">Sign in to manage your care, your way.</p>
              </div>
              ${logoImg(78)}
            </div>
            <div class="space-y-4">
              <div>
                <div class="text-[13px] font-medium text-[#17224d] mb-1.5">Email address</div>
                <div class="w-full h-[44px] px-3.5 rounded-[8px] text-[13px] bg-white border border-[#d5dceb] text-[#8c96b0] flex items-center">you@example.com</div>
              </div>
              <div>
                <div class="text-[13px] font-medium text-[#17224d] mb-1.5">Password</div>
                <div class="w-full h-[44px] px-3.5 rounded-[8px] text-[13px] bg-white border border-[#d5dceb] text-[#8c96b0] flex items-center justify-between">
                  <span>Enter your password</span>
                  <span class="text-xs font-semibold text-[#17224d]">Show</span>
                </div>
              </div>
              <div class="flex items-center justify-between text-xs pt-0.5">
                <div class="flex items-center gap-2 text-[#66718e]">
                  <span class="w-4 h-4 rounded-[4px] bg-white border border-[#d5dceb] inline-block"></span>
                  <span>Remember me</span>
                </div>
                <span class="font-semibold text-[#17224d]">Forgot password?</span>
              </div>
              <div class="w-full h-[46px] bg-[#17224d] text-white font-semibold text-[13px] rounded-[8px] flex items-center justify-center mt-2">Sign in</div>
            </div>
            <div class="mt-6 text-center text-xs text-[#66718e]">
              New to PCMaternal? <strong class="text-[#17224d]">Create an account</strong>
            </div>
          </div>
          <div class="mt-4 text-center text-xs text-[#66718e]">
            Trouble signing in? <strong class="text-[#17224d]">Contact support</strong>
          </div>
        </main>
        ${portalFooter()}
      </div>`
    ),
  },

  // 08. Clinician Submitted Check-Ins Queue
  {
    file: '08-clinician-submitted-checkins.html',
    name: '08 — Clinician Submitted Check-Ins Queue',
    html: wrapPage(
      'Clinician Check-In Queue',
      `<div class="min-h-screen flex flex-col bg-[#f4f6fd]">
        ${clinicianTabs('inbox', 2)}
        <main class="flex-1 max-w-6xl mx-auto w-full px-6 py-6 grid grid-cols-12 gap-6 items-start">
          <div class="col-span-4 space-y-3">
            <div class="flex items-center justify-between px-1">
              <span class="text-[11px] font-bold uppercase tracking-[0.05em] text-[#66718e]">SUBMITTED CHECK-INS</span>
              <span class="text-[11px] text-[#66718e]">4 active mothers</span>
            </div>
            <div class="flex flex-wrap gap-1.5">
              <span class="px-2.5 py-1 rounded-[6px] text-[11px] font-semibold bg-[#17224d] text-white">All Mothers (4)</span>
              <span class="px-2.5 py-1 rounded-[6px] text-[11px] font-semibold bg-white text-[#17224d] border border-[#d5dceb]">Priya (D6) • 1</span>
              <span class="px-2.5 py-1 rounded-[6px] text-[11px] font-semibold bg-white text-[#17224d] border border-[#d5dceb]">Hannah (D4) • 1</span>
              <span class="px-2.5 py-1 rounded-[6px] text-[11px] font-semibold bg-white text-[#17224d] border border-[#d5dceb]">Maya (D14)</span>
              <span class="px-2.5 py-1 rounded-[6px] text-[11px] font-semibold bg-white text-[#17224d] border border-[#d5dceb]">Elena (D21)</span>
            </div>

            <div class="p-4 rounded-[16px] border-2 border-[#17224d] bg-white space-y-1.5">
              <div class="flex items-center justify-between">
                <span class="text-sm font-bold text-[#17224d]">Priya Patel ↗</span>
                <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-[6px] bg-[#fef3c7] text-[#92400e]">Needs Review</span>
              </div>
              <div class="text-xs text-[#66718e]">Day 6 • Incision Check • 08:10 AM</div>
              <div class="flex flex-wrap gap-1.5 pt-1">
                <span class="text-[11px] font-semibold bg-[#fffbeb] text-[#92400e] border border-[#fcd34d] px-2 py-0.5 rounded-[6px]">Pain increased</span>
                <span class="text-[11px] font-semibold bg-[#fffbeb] text-[#92400e] border border-[#fcd34d] px-2 py-0.5 rounded-[6px]">New incision/perineal concern</span>
              </div>
              <div class="text-[11px] font-semibold text-[#17224d] pt-1">Patient requested a call</div>
            </div>

            <div class="p-4 rounded-[16px] border border-[#e5e9f5] bg-white space-y-1.5">
              <div class="flex items-center justify-between">
                <span class="text-sm font-bold text-[#17224d]">Hannah Brooks ↗</span>
                <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-[6px] bg-[#fef3c7] text-[#92400e]">Needs Review</span>
              </div>
              <div class="text-xs text-[#66718e]">Day 4 • Headache &amp; BP Check • 07:45 AM</div>
            </div>

            <div class="p-4 rounded-[16px] border border-[#e5e9f5] bg-white space-y-1.5">
              <div class="flex items-center justify-between">
                <span class="text-sm font-bold text-[#17224d]">Elena Rostova ↗</span>
                <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-[6px] bg-[#d1fae5] text-[#065f46]">Reviewed</span>
              </div>
              <div class="text-xs text-[#66718e]">Day 21 Check-In • Yesterday</div>
            </div>
          </div>

          <div class="col-span-8 bg-white rounded-[20px] border border-[#e5e9f5] p-6 space-y-5">
            <div class="flex items-start justify-between gap-3 border-b border-[#e5e9f5] pb-4">
              <div>
                <div class="flex items-center gap-2.5">
                  <h1 class="text-xl font-bold text-[#17224d]">Priya Patel</h1>
                  <span class="text-xs bg-[#eef1fa] text-[#17224d] font-semibold px-2.5 py-0.5 rounded-[6px]">Day 6 • C-Section • (519) 555-0173</span>
                </div>
                <p class="text-xs text-[#66718e] mt-1">Day 6 • Incision Check • Submitted Nov 29, 2026, 8:10 AM</p>
              </div>
              <div class="flex gap-2">
                <span class="text-xs font-semibold text-[#17224d] bg-white border border-[#17224d] px-3 py-2 rounded-[8px]">Invite Check-In</span>
                <span class="text-xs font-semibold text-[#17224d] bg-[#eef1fa] px-3.5 py-2 rounded-[8px]">Open Full Patient Chart →</span>
              </div>
            </div>

            <div class="bg-[#fffbeb] border border-[#fcd34d] rounded-[14px] p-4 space-y-2.5">
              <div class="text-[11px] font-bold uppercase tracking-[0.05em] text-[#92400e]">Changes Since Previous Check-In</div>
              <div class="grid grid-cols-2 gap-2.5">
                <div class="bg-white border border-[#fcd34d] rounded-[10px] p-2.5">
                  <div class="text-xs font-bold text-[#17224d]">Pain increased</div>
                  <div class="text-xs text-[#66718e] mt-0.5">Previously 3/10 → Now 5/10</div>
                </div>
                <div class="bg-white border border-[#fcd34d] rounded-[10px] p-2.5">
                  <div class="text-xs font-bold text-[#17224d]">New incision/perineal concern</div>
                  <div class="text-xs text-[#66718e] mt-0.5">Previously No → Now Yes</div>
                </div>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div class="p-3.5 rounded-[12px] bg-[#f6f8fe] border border-[#e5e9f5] space-y-1.5 text-xs">
                <div class="text-[11px] font-bold uppercase tracking-[0.05em] text-[#66718e] mb-2">Physical &amp; Headache</div>
                <div>• Pain Score: <strong>5/10</strong></div>
                <div>• Persistent Headache: <strong>No</strong></div>
                <div>• Incision/Perineal Concern: <strong>Yes</strong></div>
                <div>• Bleeding Increase: <strong>No</strong></div>
              </div>
              <div class="p-3.5 rounded-[12px] bg-[#f6f8fe] border border-[#e5e9f5] space-y-1.5 text-xs">
                <div class="text-[11px] font-bold uppercase tracking-[0.05em] text-[#66718e] mb-2">Well-Being &amp; Feeding</div>
                <div>• Emotional Well-Being: <strong>3/5</strong></div>
                <div>• Feeding Concern: <strong>No</strong></div>
                <div>• Patient Requested Call: <strong>Yes</strong></div>
              </div>
            </div>

            <div class="bg-[#eef1fa]/60 border border-[#d5dceb] rounded-[12px] p-4 space-y-1.5">
              <div class="text-[11px] font-bold uppercase tracking-[0.05em] text-[#17224d]">Patient's Notes</div>
              <p class="text-[13px] text-[#17224d]">"The right corner of my C-section bandage feels a little warm and tender since last night, no fever though."</p>
              <div class="text-[10px] text-[#66718e]">SHA-256 Integrity: e3b0c44298fc1c14…</div>
            </div>

            <div class="border-t border-[#e5e9f5] pt-4 space-y-3">
              <div class="text-[11px] font-bold uppercase tracking-[0.05em] text-[#66718e]">Follow-Up Actions</div>
              <div class="w-full p-3 border border-[#d5dceb] rounded-[8px] text-xs text-[#8c96b0] h-16">Write a message to Priya (optional)...</div>
              <div class="flex flex-wrap gap-2">
                <span class="text-xs px-2.5 py-1.5 rounded-[8px] bg-[#eef1fa] border border-[#17224d] text-[#17224d] font-semibold">✓ Physical Recovery</span>
                <span class="text-xs px-2.5 py-1.5 rounded-[8px] bg-[#eef1fa] border border-[#17224d] text-[#17224d] font-semibold">✓ Headache &amp; Blood Pressure</span>
                <span class="text-xs px-2.5 py-1.5 rounded-[8px] bg-white border border-[#d5dceb] text-[#66718e]">+ Mood &amp; Well-Being</span>
                <span class="text-xs px-2.5 py-1.5 rounded-[8px] bg-white border border-[#d5dceb] text-[#66718e]">+ Feeding &amp; Lactation</span>
              </div>
              <div class="flex gap-3 pt-1">
                <span class="bg-[#17224d] text-white text-xs font-semibold px-4 py-2.5 rounded-[8px]">Request Checkup Call</span>
                <span class="bg-[#4b7c94] text-white text-xs font-semibold px-4 py-2.5 rounded-[8px]">Send Message &amp; Resources</span>
              </div>
            </div>
          </div>
        </main>
        ${portalFooter()}
      </div>`
    ),
  },

  // 09. Clinician Patient Charts
  {
    file: '09-clinician-patient-charts.html',
    name: '09 — Clinician Patient Charts',
    html: wrapPage(
      'Clinician Patient Charts',
      `<div class="min-h-screen flex flex-col bg-[#f4f6fd]">
        ${clinicianTabs('chart', 2)}
        <main class="flex-1 max-w-6xl mx-auto w-full px-6 py-6 grid grid-cols-12 gap-6 items-start">
          <div class="col-span-3 space-y-2.5">
            <div class="text-[11px] font-bold uppercase tracking-[0.05em] text-[#66718e] px-1">Clinic Mothers (4)</div>
            <div class="p-3.5 rounded-[14px] bg-[#17224d] text-white">
              <div class="flex items-center justify-between">
                <span class="text-sm font-bold">Priya Patel</span>
                <span class="text-[10px] font-bold bg-[#fffbeb] text-[#92400e] px-1.5 py-0.5 rounded-[4px]">1 new</span>
              </div>
              <div class="text-xs text-slate-300 mt-0.5">Day 6 • C-Section</div>
            </div>
            <div class="p-3.5 rounded-[14px] bg-white border border-[#e5e9f5]">
              <div class="flex items-center justify-between">
                <span class="text-sm font-bold text-[#17224d]">Hannah Brooks</span>
                <span class="text-[10px] font-bold bg-[#fffbeb] text-[#92400e] px-1.5 py-0.5 rounded-[4px]">1 new</span>
              </div>
              <div class="text-xs text-[#66718e] mt-0.5">Day 4 • C-Section</div>
            </div>
            <div class="p-3.5 rounded-[14px] bg-white border border-[#e5e9f5]">
              <div class="text-sm font-bold text-[#17224d]">Maya Lin</div>
              <div class="text-xs text-[#66718e] mt-0.5">Day 14 • Vaginal Delivery</div>
            </div>
            <div class="p-3.5 rounded-[14px] bg-white border border-[#e5e9f5]">
              <div class="text-sm font-bold text-[#17224d]">Elena Rostova</div>
              <div class="text-xs text-[#66718e] mt-0.5">Day 21 • Vaginal Delivery</div>
            </div>
          </div>

          <div class="col-span-9 space-y-5">
            <div class="bg-white rounded-[20px] border border-[#e5e9f5] p-6 flex items-center justify-between gap-4">
              <div>
                <h1 class="text-2xl font-bold text-[#17224d]">Priya Patel</h1>
                <p class="text-xs text-[#66718e] mt-1">DOB: 1994-09-03 • Delivery: 2026-11-23 (C-Section • Day 6) • Phone: (519) 555-0173</p>
              </div>
              <div class="flex gap-2.5">
                <span class="text-xs font-semibold bg-white border border-[#17224d] text-[#17224d] px-3.5 py-2.5 rounded-[8px]">Invite Scheduled Check-In</span>
                <span class="text-xs font-semibold bg-[#17224d] text-white px-4 py-2.5 rounded-[8px]">Export 6-Week FHIR Summary</span>
              </div>
            </div>

            <div class="text-[11px] font-bold uppercase tracking-[0.05em] text-[#66718e] px-1">Full Questionnaire Submissions (2)</div>

            <div class="bg-white rounded-[20px] border border-[#e5e9f5] p-6 space-y-4">
              <div class="flex items-center justify-between border-b border-[#e5e9f5] pb-3.5">
                <div>
                  <span class="font-bold text-base text-[#17224d]">Day 6 • Incision Check</span>
                  <span class="text-xs text-[#66718e] ml-2.5">Nov 29, 2026, 8:10 AM</span>
                </div>
                <span class="text-xs font-semibold px-3 py-1 rounded-[6px] bg-[#fffbeb] text-[#92400e] border border-[#fcd34d]">Needs Review</span>
              </div>

              <div class="border border-[#e5e9f5] rounded-[12px] divide-y divide-[#e5e9f5] overflow-hidden text-xs">
                <div class="px-4 py-2 bg-[#f6f8fe] text-[11px] font-bold uppercase tracking-[0.05em] text-[#17224d]">Physical Recovery &amp; Pain</div>
                <div class="px-4 py-2.5 flex justify-between"><span>Current physical pain level (0 = None, 10 = Severe)</span><span class="px-2.5 py-0.5 rounded-[6px] font-bold bg-[#eef1fa]">5 / 10</span></div>
                <div class="px-4 py-2.5 flex justify-between"><span>Any new redness, warmth, or swelling at incision/perineum?</span><span class="px-2.5 py-0.5 rounded-[6px] font-bold bg-[#fef3c7] text-[#92400e]">Yes</span></div>
                <div class="px-4 py-2.5 flex justify-between"><span>Has vaginal bleeding increased or turned bright red again?</span><span class="px-2.5 py-0.5 rounded-[6px] font-bold bg-[#f6f8fe] text-[#66718e]">No</span></div>
                <div class="px-4 py-2 bg-[#f6f8fe] text-[11px] font-bold uppercase tracking-[0.05em] text-[#17224d]">Emotional Well-Being &amp; Rest</div>
                <div class="px-4 py-2.5 flex justify-between"><span>How supported and rested have you felt? (1 = Overwhelmed, 5 = Supported)</span><span class="px-2.5 py-0.5 rounded-[6px] font-bold bg-[#eef1fa]">3 / 5</span></div>
              </div>

              <div class="text-[13px] text-[#17224d] bg-[#f6f8fe] p-4 rounded-[12px] border border-[#e5e9f5]">
                <div class="text-[11px] font-bold uppercase tracking-[0.05em] text-[#66718e] mb-1">Patient's Written Notes:</div>
                "The right corner of my C-section bandage feels a little warm and tender since last night, no fever though."
              </div>
            </div>
          </div>
        </main>
        ${portalFooter()}
      </div>`
    ),
  },

  // 10. Clinician Clinic Forms & Resources Setup
  {
    file: '10-clinician-clinic-setup.html',
    name: '10 — Clinician Forms & Resources Setup',
    html: wrapPage(
      'Clinic Forms & Resources',
      `<div class="min-h-screen flex flex-col bg-[#f4f6fd]">
        ${clinicianTabs('setup', 2)}
        <main class="flex-1 max-w-5xl mx-auto w-full px-6 py-6 grid grid-cols-2 gap-6 items-start">
          <div class="bg-white rounded-[20px] border border-[#e5e9f5] p-6 space-y-4">
            <div>
              <h2 class="text-lg font-bold text-[#17224d]">Clinic Check-In Questionnaire</h2>
              <p class="text-xs text-[#66718e] mt-0.5">Set up your clinic's standard questions once to use across all patients.</p>
            </div>
            <div class="space-y-2">
              <div class="p-3.5 bg-[#f6f8fe] rounded-[12px] border border-[#e5e9f5] text-xs space-y-1">
                <div class="font-bold text-[#17224d]">Physical Recovery &amp; Pain</div>
                <div class="text-[#66718e]">• Current physical pain level (0 = None, 10 = Severe)</div>
                <div class="text-[#66718e]">• Any new redness, warmth, or swelling at incision/perineum?</div>
              </div>
              <div class="p-3.5 bg-[#f6f8fe] rounded-[12px] border border-[#e5e9f5] text-xs space-y-1">
                <div class="font-bold text-[#17224d]">Headache &amp; Blood Pressure</div>
                <div class="text-[#66718e]">• New or persistent headache that does not improve with rest?</div>
                <div class="text-[#66718e]">• Blurry vision, flashing lights, or spots?</div>
              </div>
            </div>
            <div class="pt-3 border-t border-[#e5e9f5] space-y-2.5">
              <div class="text-xs font-semibold text-[#17224d]">Add a Question to Clinic Form</div>
              <div class="flex flex-wrap gap-1.5">
                <span class="px-2.5 py-1 rounded-[8px] text-[11px] font-semibold bg-[#17224d] text-white">Physical &amp; Pain</span>
                <span class="px-2.5 py-1 rounded-[8px] text-[11px] bg-white border border-[#d5dceb] text-[#66718e]">Headache / BP</span>
                <span class="px-2.5 py-1 rounded-[8px] text-[11px] bg-white border border-[#d5dceb] text-[#66718e]">Mood &amp; Rest</span>
              </div>
              <div class="w-full h-[40px] px-3 border border-[#d5dceb] rounded-[8px] text-xs text-[#8c96b0] flex items-center">e.g., Are you able to keep fluids down today?</div>
              <div class="w-full h-[42px] bg-[#17224d] text-white text-xs font-semibold rounded-[8px] flex items-center justify-center">+ Add Question</div>
            </div>
          </div>

          <div class="bg-white rounded-[20px] border border-[#e5e9f5] p-6 space-y-4">
            <div>
              <h2 class="text-lg font-bold text-[#17224d]">Clinic Resource Library</h2>
              <p class="text-xs text-[#66718e] mt-0.5">Save helpful links once so any nurse can attach them in one click.</p>
            </div>
            <div class="space-y-2">
              <div class="p-3.5 bg-[#f6f8fe] rounded-[12px] border border-[#e5e9f5]">
                <div class="text-[10px] font-bold uppercase tracking-[0.05em] text-[#66718e]">Physical Recovery</div>
                <div class="text-xs font-bold text-[#17224d] mt-0.5">Postpartum Physical Recovery &amp; Pain Guide (PHAC)</div>
                <div class="text-[11px] text-[#66718e] mt-0.5">What normal healing looks like in weeks 1–6 and when to contact your care team.</div>
              </div>
              <div class="p-3.5 bg-[#f6f8fe] rounded-[12px] border border-[#e5e9f5]">
                <div class="text-[10px] font-bold uppercase tracking-[0.05em] text-[#66718e]">Headache &amp; Blood Pressure</div>
                <div class="text-xs font-bold text-[#17224d] mt-0.5">Postpartum Headaches &amp; Blood Pressure Checklist (CDC)</div>
                <div class="text-[11px] text-[#66718e] mt-0.5">How to monitor headaches and blood pressure changes after delivery.</div>
              </div>
            </div>
            <div class="pt-3 border-t border-[#e5e9f5] space-y-2.5">
              <div class="text-xs font-semibold text-[#17224d]">Add New Resource Link</div>
              <div class="w-full h-[40px] px-3 border border-[#d5dceb] rounded-[8px] text-xs text-[#8c96b0] flex items-center">Title (e.g., Ontario Postpartum C-Section Guide)</div>
              <div class="w-full h-[40px] px-3 border border-[#d5dceb] rounded-[8px] text-xs text-[#8c96b0] flex items-center">Brief summary for mothers (optional)</div>
              <div class="w-full h-[42px] bg-[#4b7c94] text-white text-xs font-semibold rounded-[8px] flex items-center justify-center">+ Save Resource</div>
            </div>
          </div>
        </main>
        ${portalFooter()}
      </div>`
    ),
  },
];

for (const page of pages) {
  fs.writeFileSync(path.join(__dirname, page.file), page.html, 'utf8');
}

// Build combined single-canvas page (all 10 screens in a 5x2 grid for 1-click Figma browser import onto 1 page)
const screenBlocks = pages
  .map((p) => {
    const bodyMatch = p.html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    const inner = bodyMatch ? bodyMatch[1] : p.html;
    return `
      <section class="flex flex-col gap-4 w-[1440px]">
        <div class="text-xl font-bold text-[#17224d] tracking-tight">${p.name}</div>
        <div class="w-[1440px] min-h-[960px] rounded-[16px] overflow-hidden border border-[#d5dceb] shadow-md flex flex-col [&>div]:flex-1 [&>div]:min-h-[960px]">
          ${inner}
        </div>
      </section>`;
  })
  .join('\n');

const allScreensCanvasHtml = wrapPage(
  'All 10 Screens (One-Page Figma Canvas)',
  `<div class="p-16 bg-[#e9edf7] min-w-[7900px]">
    <div class="mb-10">
      <div class="inline-block text-xs font-bold uppercase tracking-[0.06em] bg-white text-[#17224d] border border-[#d5dceb] px-3 py-1 rounded-[6px] mb-2">PCMATERNAL • ALL 10 SCREENS ON ONE PAGE</div>
      <h1 class="text-3xl font-bold text-[#17224d]">PCMaternal — Complete Patient &amp; Clinician UI Canvas</h1>
    </div>
    <div class="grid grid-cols-5 gap-24 items-start">
      ${screenBlocks}
    </div>
  </div>`,
  { bodyClass: 'bg-[#e9edf7] text-[#17224d] antialiased' }
);

fs.writeFileSync(path.join(__dirname, 'all-screens-canvas.html'), allScreensCanvasHtml, 'utf8');

const indexHtml = wrapPage(
  'Figma Export Index',
  `<div class="min-h-screen bg-[#f4f6fd] p-10">
    <div class="max-w-3xl mx-auto bg-white rounded-[20px] border border-[#e5e9f5] p-8 space-y-5">
      <div class="flex items-center justify-between">
        <div>
          <span class="inline-block text-[10px] font-bold uppercase tracking-[0.06em] bg-[#eef1fa] text-[#17224d] px-2.5 py-1 rounded-[6px] mb-2">FIGMA BROWSER EXPORT</span>
          <h1 class="text-2xl font-bold text-[#17224d]">PCMaternal — Figma Browser Import</h1>
          <p class="text-xs text-[#66718e] mt-1">Use the combined 1-page canvas for Figma's 3-page free plan, or pick an individual screen.</p>
        </div>
        ${logoImg(60)}
      </div>
      <a href="./all-screens-canvas.html" class="block px-5 py-4 rounded-[14px] bg-[#17224d] text-white no-underline flex items-center justify-between">
        <div>
          <div class="text-[10px] font-bold uppercase tracking-[0.06em] text-[#c7e4e7]">RECOMMENDED FOR FREE PLAN (1 IMPORT • 1 FIGMA PAGE)</div>
          <div class="text-base font-bold mt-0.5">All 10 Screens — Single-Page Canvas</div>
        </div>
        <span class="text-sm font-semibold">all-screens-canvas.html ↗</span>
      </a>
      <div class="grid gap-2.5">
        ${pages
          .map(
            (p) =>
              `<a href="./${p.file}" class="px-4 py-3 rounded-[12px] bg-[#f6f8fe] hover:bg-[#eef1fa] border border-[#e5e9f5] flex items-center justify-between text-sm font-semibold text-[#17224d] no-underline">
                <span>${p.name}</span>
                <span class="text-xs text-[#66718e]">${p.file} ↗</span>
              </a>`
          )
          .join('')}
      </div>
    </div>
  </div>`
);

fs.writeFileSync(path.join(__dirname, 'index.html'), indexHtml, 'utf8');
console.log(`Generated ${pages.length} standalone UI pages + index.html in figma-export/`);
