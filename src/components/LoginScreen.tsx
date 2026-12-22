import React, { lazy, Suspense, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, LogIn } from 'lucide-react';
import {
  formatFirebaseAuthError,
  resetPasswordByEmail,
  signInWithEmail,
} from '../firebase';
import {
  PRIVACY_ACCEPTED_STORAGE_KEY,
  recordPrivacyAcceptanceFs,
} from '../services/journalService';
import type { AccentKey, FontKey, ScaleKey, ThemeMode } from '../data/theme';
import { PWAInstallButton } from './PWAInstallButton';
import { ThemeAppearancePanel } from './ThemeAppearancePanel';

const AboutProjectModal = lazy(() =>
  import('./AboutProjectModal').then((m) => ({ default: m.AboutProjectModal }))
);
const PrivacyPolicyModal = lazy(() =>
  import('./PrivacyPolicyModal').then((m) => ({ default: m.PrivacyPolicyModal }))
);

interface Props {
  themeMode: ThemeMode;
  accent: AccentKey;
  font: FontKey;
  scale: ScaleKey;
  onChangeThemeMode: (mode: ThemeMode) => void;
  onChangeAccent: (accent: AccentKey) => void;
  onChangeFont: (font: FontKey) => void;
  onChangeScale: (scale: ScaleKey) => void;
  onEnterDemo?: () => void;
}

/**
 * Велика плавна органічна blob-форма з теплою сучасною ілюстрацією підтримки,
 * супроводу та розвитку, а також плаваючими градієнтними сферами навколо.
 */
const OrganicSupportArtwork: React.FC = () => (
  <div className="relative w-full max-w-[440px] sm:max-w-[500px] lg:max-w-[560px] mx-auto select-none">
    {/* Floating gradient orbs around the organic blob */}
    <div
      aria-hidden="true"
      style={{ background: 'var(--login-orb-1)' }}
      className="animate-float-orb-1 pointer-events-none absolute -top-3 left-6 sm:left-10 w-14 h-14 sm:w-16 sm:h-16 rounded-full border border-white/30 backdrop-blur-md shadow-[0_12px_32px_rgba(15,23,42,0.18)]"
    />
    <div
      aria-hidden="true"
      style={{ background: 'var(--login-orb-2)' }}
      className="animate-float-orb-2 pointer-events-none absolute top-14 -right-1 sm:right-2 w-10 h-10 sm:w-12 sm:h-12 rounded-full border border-white/30 backdrop-blur-md shadow-[0_10px_28px_rgba(15,23,42,0.16)]"
    />
    <div
      aria-hidden="true"
      style={{ background: 'var(--login-orb-3)' }}
      className="animate-float-orb-3 pointer-events-none absolute bottom-6 left-2 sm:left-6 w-20 h-20 sm:w-24 sm:h-24 rounded-full border border-white/25 backdrop-blur-md shadow-[0_14px_36px_rgba(15,23,42,0.16)]"
    />

    {/* Main floating organic blob with masked warm support illustration */}
    <div className="animate-float-blob relative">
      <svg
        viewBox="0 0 560 520"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Ілюстрація підтримки, турботи та щоденного розвитку"
        className="w-full h-auto drop-shadow-[0_28px_60px_rgba(15,23,42,0.28)]"
      >
        <defs>
          {/* Smooth organic blob shape */}
          <clipPath id="login-organic-blob-clip">
            <path d="M454.5 110.5C508.2 162.8 531.6 244.2 508.9 317.8C486.2 391.4 417.3 457.1 334.6 479.8C251.8 502.5 155.1 482.2 98.2 425.3C41.3 368.4 24.1 274.9 50.8 197.4C77.5 119.9 148.1 58.3 230.6 41.2C313.1 24.1 400.8 58.2 454.5 110.5Z" />
          </clipPath>

          <linearGradient id="blob-surface-grad" x1="60" y1="44" x2="498" y2="478" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.30" />
            <stop offset="52%" stopColor="#FFFFFF" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
          </linearGradient>

          <linearGradient id="blob-inner-sky" x1="80" y1="60" x2="480" y2="460" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.24" />
            <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.10" />
            <stop offset="100%" stopColor="#0F172A" stopOpacity="0.18" />
          </linearGradient>

          <radialGradient id="blob-sun-glow" cx="50%" cy="40%" r="48%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.52" />
            <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="figure-mentor" x1="175" y1="185" x2="290" y2="395" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#E2E8F0" stopOpacity="0.78" />
          </linearGradient>

          <linearGradient id="figure-child" x1="280" y1="228" x2="388" y2="395" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.36" />
          </linearGradient>

          <linearGradient id="wave-hill-back" x1="50" y1="340" x2="500" y2="490" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
          </linearGradient>

          <linearGradient id="wave-hill-front" x1="80" y1="372" x2="510" y2="495" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.30" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.10" />
          </linearGradient>

          <linearGradient id="sprout-leaf" x1="255" y1="125" x2="320" y2="210" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.62" />
          </linearGradient>
        </defs>

        {/* Soft translucent outer echo blob for depth */}
        <path
          d="M466 122C519 175 540 256 516 328C492 400 422 465 339 486C256 507 159 485 104 429C49 373 33 281 61 205C89 129 160 69 242 53C324 37 413 69 466 122Z"
          fill="#FFFFFF"
          fillOpacity="0.07"
        />

        {/* Clipped interior scene inside the main organic blob */}
        <g clipPath="url(#login-organic-blob-clip)">
          <rect x="0" y="0" width="560" height="520" fill="url(#blob-inner-sky)" />

          {/* Warm sunlit radiant halo */}
          <circle
            cx="290"
            cy="204"
            r="168"
            fill="url(#blob-sun-glow)"
            className="animate-pulse-soft"
          />

          {/* Subtle orbital guide arc symbolizing daily rhythm & steady steps */}
          <path
            d="M112 372C126 246 202 162 292 162C382 162 452 246 466 372"
            stroke="#FFFFFF"
            strokeOpacity="0.24"
            strokeWidth="1.6"
            strokeDasharray="5 8"
            strokeLinecap="round"
          />

          {/* Gentle layered hills / stepping path */}
          <path
            d="M24 378C118 336 218 342 318 368C408 391 478 378 544 348V520H24V378Z"
            fill="url(#wave-hill-back)"
          />
          <path
            d="M24 410C132 374 246 382 356 410C436 430 494 422 544 402V520H24V410Z"
            fill="url(#wave-hill-front)"
          />

          {/* Frosted glass journal sheet floating gently at top-left inside scene */}
          <g transform="translate(106 146) rotate(-8)">
            <rect
              x="0"
              y="0"
              width="74"
              height="92"
              rx="14"
              fill="#FFFFFF"
              fillOpacity="0.16"
              stroke="#FFFFFF"
              strokeOpacity="0.34"
              strokeWidth="1.3"
            />
            <line x1="16" y1="26" x2="54" y2="26" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="3" strokeLinecap="round" />
            <line x1="16" y1="42" x2="46" y2="42" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="16" y1="56" x2="58" y2="56" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="22" cy="73" r="5" fill="#FFFFFF" fillOpacity="0.6" />
            <line x1="33" y1="73" x2="52" y2="73" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="2.5" strokeLinecap="round" />
          </g>

          {/* Subtle progress chart card floating gently at top-right inside scene */}
          <g transform="translate(384 152) rotate(7)">
            <rect
              x="0"
              y="0"
              width="78"
              height="68"
              rx="14"
              fill="#FFFFFF"
              fillOpacity="0.16"
              stroke="#FFFFFF"
              strokeOpacity="0.34"
              strokeWidth="1.3"
            />
            <path
              d="M16 46L30 34L44 39L62 20"
              stroke="#FFFFFF"
              strokeOpacity="0.88"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="62" cy="20" r="4" fill="#FFFFFF" />
          </g>

          {/* Central warm human support composition: guiding mentor & child side by side */}
          {/* Guiding mentor / assistant silhouette */}
          <path
            d="M162 396C162 318 202 268 254 268C284 268 308 282 324 304C298 320 284 352 284 396H162Z"
            fill="url(#figure-mentor)"
          />
          <circle cx="242" cy="218" r="32" fill="url(#figure-mentor)" />

          {/* Protective supportive arc connecting mentor and child */}
          <path
            d="M242 292C264 292 288 306 306 326"
            stroke="#FFFFFF"
            strokeOpacity="0.55"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Child / learner silhouette growing alongside */}
          <path
            d="M292 396C292 338 324 302 364 302C404 302 432 338 432 396H292Z"
            fill="url(#figure-child)"
            stroke="#FFFFFF"
            strokeOpacity="0.52"
            strokeWidth="1.6"
          />
          <circle
            cx="362"
            cy="260"
            r="24"
            fill="#FFFFFF"
            fillOpacity="0.78"
          />

          {/* Botanical sprout & radiant spark rising between them (growth & small steps forward) */}
          <g>
            <path
              d="M300 282C300 246 302 212 306 184"
              stroke="#FFFFFF"
              strokeOpacity="0.92"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            {/* Left leaf */}
            <path
              d="M302 224C276 220 262 202 264 182C286 184 303 200 302 224Z"
              fill="url(#sprout-leaf)"
            />
            {/* Right leaf */}
            <path
              d="M306 206C332 200 348 182 346 162C324 164 307 180 306 206Z"
              fill="#FFFFFF"
              fillOpacity="0.82"
            />
            {/* Warm 4-point guiding star */}
            <path
              d="M306 116L311.5 131.5L327 137L311.5 142.5L306 158L300.5 142.5L285 137L300.5 131.5L306 116Z"
              fill="#FFFFFF"
            />
          </g>

          {/* Small ascending stepping-stone dots */}
          <circle cx="196" cy="426" r="5" fill="#FFFFFF" fillOpacity="0.42" />
          <circle cx="242" cy="418" r="6" fill="#FFFFFF" fillOpacity="0.56" />
          <circle cx="294" cy="414" r="7" fill="#FFFFFF" fillOpacity="0.72" />
          <circle cx="348" cy="418" r="5.5" fill="#FFFFFF" fillOpacity="0.52" />

          {/* Subtle ambient stars inside sky */}
          <path
            d="M214 118L216.5 125.5L224 128L216.5 130.5L214 138L211.5 130.5L204 128L211.5 125.5L214 118Z"
            fill="#FFFFFF"
            fillOpacity="0.65"
          />
          <circle cx="364" cy="116" r="4" fill="#FFFFFF" fillOpacity="0.5" />
          <circle cx="436" cy="274" r="3.5" fill="#FFFFFF" fillOpacity="0.45" />
        </g>

        {/* Crisp glass rim highlight along the organic blob contour */}
        <path
          d="M454.5 110.5C508.2 162.8 531.6 244.2 508.9 317.8C486.2 391.4 417.3 457.1 334.6 479.8C251.8 502.5 155.1 482.2 98.2 425.3C41.3 368.4 24.1 274.9 50.8 197.4C77.5 119.9 148.1 58.3 230.6 41.2C313.1 24.1 400.8 58.2 454.5 110.5Z"
          fill="url(#blob-surface-grad)"
          stroke="#FFFFFF"
          strokeOpacity="0.34"
          strokeWidth="1.6"
        />
      </svg>
    </div>
  </div>
);

export const LoginScreen: React.FC<Props> = ({
  themeMode,
  accent,
  font,
  scale,
  onChangeThemeMode,
  onChangeAccent,
  onChangeFont,
  onChangeScale,
  onEnterDemo,
}) => {
  const [view, setView] = useState<'login' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState<boolean>(() => {
    try {
      return Boolean(window.localStorage.getItem(PRIVACY_ACCEPTED_STORAGE_KEY));
    } catch {
      return false;
    }
  });
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password || !privacyAccepted || loading) return;
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      try {
        window.localStorage.setItem(PRIVACY_ACCEPTED_STORAGE_KEY, new Date().toISOString());
      } catch {
        // ignore storage errors
      }
      const credential = await signInWithEmail(email, password);
      if (credential?.user?.uid) {
        void recordPrivacyAcceptanceFs(credential.user.uid);
      }
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || loading) return;
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      await resetPasswordByEmail(email);
      setNotice(
        `Інструкцію для скидання пароля надіслано на ${email.trim()}. Перевірте поштову скриньку та папку «Спам».`
      );
    } catch (err) {
      setError(formatFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-hero-bg relative min-h-screen w-full overflow-x-clip text-white flex flex-col">
      {/* Subtle atmospheric glow accents for unified full-screen depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-32 -left-24 w-[420px] h-[420px] rounded-full bg-white/10 blur-3xl" />
        <div className="absolute bottom-[-120px] right-[-80px] w-[480px] h-[480px] rounded-full bg-black/15 blur-3xl" />
      </div>

      {/* Minimal Top-Right Appearance Switcher (no top-left title clutter) */}
      <div className="fixed top-4 right-4 sm:top-6 sm:right-8 z-30">
        <ThemeAppearancePanel
          themeMode={themeMode}
          accent={accent}
          font={font}
          scale={scale}
          onChangeThemeMode={onChangeThemeMode}
          onChangeAccent={onChangeAccent}
          onChangeFont={onChangeFont}
          onChangeScale={onChangeScale}
          variant="glass"
        />
      </div>

      {/* Unified Full-Screen Two-Column Hero Layout (stacks cleanly on mobile) */}
      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 pt-16 pb-10 sm:pt-20 lg:py-14 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 xl:gap-16 items-center">
          {/* Left Column: Hero Title + Subtitle + Glassmorphism Login Card */}
          <section className="lg:col-span-6 xl:col-span-5 w-full max-w-[460px] mx-auto lg:mx-0 space-y-6">
            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-[1.12] text-white text-balance">
                Щоденник підтримки
              </h1>
              <p className="text-sm sm:text-base text-white/85 leading-relaxed text-balance max-w-md">
                Простір турботи, щоденної підтримки та маленьких кроків уперед.
              </p>
            </div>

            {/* Glassmorphism Auth Card */}
            <div className="bg-white/15 dark:bg-slate-950/35 backdrop-blur-xl border border-white/25 dark:border-white/15 rounded-2xl p-6 sm:p-7 space-y-5 shadow-[0_24px_60px_rgba(15,23,42,0.22)]">
              {view === 'reset' && (
                <div className="space-y-1">
                  <h2 className="text-lg font-semibold text-white">
                    Відновлення пароля
                  </h2>
                  <p className="text-xs text-white/80 leading-relaxed">
                    Уведіть ваш email, щоб отримати посилання для створення нового пароля.
                  </p>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="px-4 py-3 rounded-xl bg-rose-950/75 border border-rose-300/35 text-sm text-rose-100 leading-snug"
                >
                  {error}
                </div>
              )}

              {notice && (
                <div
                  role="status"
                  className="px-4 py-3 rounded-xl bg-emerald-950/75 border border-emerald-300/35 text-sm text-emerald-100 leading-snug"
                >
                  {notice}
                </div>
              )}

              {view === 'login' ? (
                <form onSubmit={handleSignIn} className="space-y-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-white/95">
                      Email
                    </span>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@school.edu.ua"
                      className="login-glass-input w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-white/35 dark:border-white/15 bg-white/92 dark:bg-slate-900/75 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors"
                    />
                  </label>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="login-password"
                        className="text-xs font-semibold text-white/95"
                      >
                        Пароль
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setView('reset');
                          setError(null);
                          setNotice(null);
                        }}
                        className="text-xs font-medium text-white/85 hover:text-white hover:underline underline-offset-2 transition-colors cursor-pointer"
                      >
                        Забули пароль?
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Введіть пароль"
                        className="login-glass-input w-full min-h-[44px] pl-3.5 pr-11 py-2.5 rounded-xl border border-white/35 dark:border-white/15 bg-white/92 dark:bg-slate-900/75 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Приховати пароль' : 'Показати пароль'}
                        className="absolute inset-y-0 right-0 px-3 inline-flex items-center justify-center text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 transition-colors cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 pt-0.5">
                    <input
                      id="login-privacy-consent"
                      type="checkbox"
                      checked={privacyAccepted}
                      onChange={(e) => setPrivacyAccepted(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-white/50 bg-white/90 cursor-pointer shrink-0"
                    />
                    <label
                      htmlFor="login-privacy-consent"
                      className="text-xs text-white/85 leading-relaxed cursor-pointer select-none"
                    >
                      Я ознайомився(-лась) з умовами використання та надаю згоду на обробку
                      персональних даних (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          setShowPrivacyModal(true);
                        }}
                        className="text-white font-semibold underline decoration-white/60 hover:decoration-white underline-offset-2 cursor-pointer"
                      >
                        Політика конфіденційності
                      </button>
                      )
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !privacyAccepted}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white hover:bg-white/92 active:scale-[0.99] disabled:opacity-55 disabled:cursor-not-allowed text-slate-900 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all shadow-[0_10px_25px_rgba(15,23,42,0.18)] cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    {loading ? 'Вхід...' : 'Увійти'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handlePasswordReset} className="space-y-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-white/95">
                      Email облікового запису
                    </span>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@school.edu.ua"
                      className="login-glass-input w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-white/35 dark:border-white/15 bg-white/92 dark:bg-slate-900/75 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white hover:bg-white/92 active:scale-[0.99] disabled:opacity-60 text-slate-900 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all shadow-[0_10px_25px_rgba(15,23,42,0.18)] cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4" />
                    {loading ? 'Надсилання...' : 'Надіслати лист для скидання'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setView('login');
                      setError(null);
                      setNotice(null);
                    }}
                    className="w-full min-h-[40px] text-xs font-medium text-white/85 hover:text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Повернутися до входу
                  </button>
                </form>
              )}

              {/* Card Footer (PWA install & Preview-only demo action) */}
              <div className="pt-4 border-t border-white/20 space-y-3">
                <PWAInstallButton variant="glass" />
                {onEnterDemo && (
                  <button
                    type="button"
                    onClick={onEnterDemo}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-white/30 bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors cursor-pointer"
                  >
                    Перейти в демо-режим (тест усіх 3 ролей)
                  </button>
                )}
                <p className="text-[11px] text-white/75 leading-relaxed text-center">
                  Облікові записи асистентів та батьків створює адміністратор закладу.
                </p>
              </div>
            </div>
          </section>

          {/* Right Column: Organic Blob Mask with Warm Support Illustration & Floating Orbs */}
          <section className="lg:col-span-6 xl:col-span-7 flex items-center justify-center pt-2 lg:pt-0">
            <OrganicSupportArtwork />
          </section>
        </div>
      </main>

      {/* Quiet Bottom Footer with Thin Hairline Divider */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-14 pb-6">
        <div className="pt-4 border-t border-white/15 flex flex-wrap items-center justify-center sm:justify-between gap-x-4 gap-y-2">
          <button
            type="button"
            onClick={() => setShowAboutModal(true)}
            className="text-xs text-white/75 hover:text-white hover:underline underline-offset-2 transition-colors cursor-pointer"
          >
            Щоденник підтримки · Про проєкт
          </button>
          <button
            type="button"
            onClick={() => setShowPrivacyModal(true)}
            className="text-xs text-white/80 hover:text-white hover:underline underline-offset-2 transition-colors cursor-pointer"
          >
            Політика конфіденційності
          </button>
        </div>
      </footer>

      <Suspense fallback={null}>
        {showPrivacyModal && (
          <PrivacyPolicyModal onClose={() => setShowPrivacyModal(false)} />
        )}

        {showAboutModal && (
          <AboutProjectModal onClose={() => setShowAboutModal(false)} />
        )}
      </Suspense>
    </div>
  );
};
