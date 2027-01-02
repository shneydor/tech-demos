import { useEffect, useMemo, useState } from "react";
import { Editor } from "./components/Editor";
import { Inspector } from "./components/Inspector";
import { StoryPlayer } from "./components/StoryPlayer";
import { ASHMERE, cloneLedger, PRESETS } from "./data/companies";
import { buildDeck, cardFromHash } from "./lib/deck";
import { t } from "./lib/i18n";
import { buildTheme } from "./lib/theme";
import type { CompanyLedger, Locale } from "./lib/types";

const LOCALE_KEY = "company-wrapped-locale";

function readLocale(): Locale {
  try {
    const stored = localStorage.getItem(LOCALE_KEY);
    if (stored === "he" || stored === "en") return stored;
  } catch {
    // Ignore blocked storage.
  }
  return "en";
}

function readStill(): boolean {
  return new URLSearchParams(window.location.search).has("still");
}

export function App() {
  const [locale, setLocale] = useState<Locale>(() => readLocale());
  const [ledger, setLedger] = useState<CompanyLedger>(() => cloneLedger(ASHMERE));
  const [index, setIndex] = useState(() => cardFromHash(window.location.hash, 14));
  const [autoplay, setAutoplay] = useState(false);
  const [showInspector, setShowInspector] = useState(false);
  const still = useMemo(() => readStill(), []);
  const copy = t(locale);
  const cards = useMemo(() => buildDeck(ledger, locale), [ledger, locale]);
  const theme = useMemo(() => buildTheme(ledger.look, ledger.brandColor), [ledger.look, ledger.brandColor]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "he" ? "rtl" : "ltr";
    try {
      localStorage.setItem(LOCALE_KEY, locale);
    } catch {
      // Ignore blocked storage.
    }
  }, [locale]);

  useEffect(() => {
    const next = `#${index + 1}`;
    if (window.location.hash !== next) {
      history.replaceState(null, "", `${window.location.pathname}${window.location.search}${next}`);
    }
  }, [index]);

  useEffect(() => {
    const onHash = () => setIndex(cardFromHash(window.location.hash, cards.length));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [cards.length]);

  const applyPreset = (id: string) => {
    const preset = PRESETS.find((item) => item.id === id) ?? ASHMERE;
    setLedger(cloneLedger(preset));
    setIndex(0);
  };

  return (
    <div className="shell">
      <header className="top">
        <div>
          <p className="eyebrow">{copy.appTitle}</p>
          <h1 className="mixed-title">
            <bdi>{locale === "he" ? ledger.nameHe || ledger.name : ledger.name || ledger.nameHe}</bdi>
            {locale === "he" ? ` — סיכום ${ledger.year}` : ` — ${ledger.year} Wrapped`}
          </h1>
          <p className="banner">{copy.fictional}</p>
        </div>
        <div className="controls">
          <div className="chip-row" role="group" aria-label={copy.language}>
            <button type="button" className={locale === "en" ? "chip on" : "chip"} onClick={() => setLocale("en")}>
              {copy.english}
            </button>
            <button type="button" className={locale === "he" ? "chip on" : "chip"} onClick={() => setLocale("he")}>
              {copy.hebrew}
            </button>
          </div>
          <button type="button" className={autoplay ? "chip on" : "chip"} onClick={() => setAutoplay((value) => !value)}>
            {autoplay ? copy.autoplayOn : copy.autoplayOff}
          </button>
          <button type="button" className={showInspector ? "chip on" : "chip"} onClick={() => setShowInspector((value) => !value)}>
            {showInspector ? copy.hideInspector : copy.inspector}
          </button>
        </div>
      </header>

      <main className="layout">
        <StoryPlayer
          cards={cards}
          ledger={ledger}
          locale={locale}
          theme={theme}
          index={index}
          still={still}
          autoplay={autoplay}
          onIndex={setIndex}
        />
        <div className="side">
          {showInspector ? <Inspector locale={locale} /> : null}
          <Editor
            ledger={ledger}
            locale={locale}
            contrastNote={theme.contrastNote}
            onChange={setLedger}
            onPreset={applyPreset}
          />
        </div>
      </main>
    </div>
  );
}
