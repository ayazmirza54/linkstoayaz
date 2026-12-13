import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  Copy,
  Download,
  Github,
  Linkedin,
  Mail,
  Moon,
  Search,
  Share2,
  Sun,
  Twitter,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import portrait from './assets/profile.png';
import { isSoundOn, setSound, sfx } from './sfx';
import { isMusicOn, isPlaying, setMusic, subscribe } from './music';

const EMAIL = 'ayazmirza54@gmail.com';

type Icon = typeof Github;
type Group = 'Sites' | 'AI' | 'Dev tools' | 'Web & fun' | 'Elsewhere';
type Entry = { title: string; description: string; href: string; group: Group };

const socials: { label: string; href: string; icon: Icon }[] = [
  { label: 'GitHub', href: 'https://github.com/ayazmirza54', icon: Github },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/ayazmirza54/', icon: Linkedin },
  { label: 'X', href: 'https://x.com/ayazmirza54', icon: Twitter },
  { label: 'Dev.to', href: 'https://dev.to/ayazmirza54', icon: BookOpen },
];

const groups: Group[] = ['Sites', 'AI', 'Dev tools', 'Web & fun', 'Elsewhere'];

const entries: Entry[] = [
  { title: 'ayazmirza.dev', description: 'Data engineering portfolio — ETL work, cloud and credentials', href: 'https://ayazmirza.dev/', group: 'Sites' },
  { title: 'Drive my portfolio', description: 'Steer a small car around a world of my work', href: 'https://game.ayazmirza54.in/', group: 'Sites' },
  { title: 'ayaz.oss', description: 'Open-source tools for data & engineering', href: 'https://oss.ayazmirza54.in/', group: 'Sites' },
  { title: 'WebGold', description: 'A searchable directory of developer tools I rely on', href: 'https://webgold.ayazmirza54.in/', group: 'Sites' },

  { title: 'QuerySmith', description: 'AI assistant for writing SQL queries', href: 'https://query-smith.streamlit.app/', group: 'AI' },
  { title: 'Gen-a-mail', description: 'AI assistant for drafting email messages', href: 'https://gen-email-agent-ai.streamlit.app/', group: 'AI' },
  { title: 'Text to Content AI', description: 'Generate content from a simple text prompt', href: 'https://texttocontentai.vercel.app/', group: 'AI' },
  { title: 'IntelliSketch', description: 'AI-powered drawing and maths sketch companion', href: 'https://intellisketch.vercel.app/', group: 'AI' },
  { title: 'Chat2PDF', description: 'Conversational PDF assistant built with Gemini', href: 'https://chat2pdf-using-gemini.streamlit.app/', group: 'AI' },
  { title: 'StudySensei', description: 'Turn topics into quizzes with Gemini AI', href: 'https://studysensei.vercel.app/', group: 'AI' },
  { title: 'WebSearch AI', description: 'An AI-assisted web search experiment', href: 'https://websearchai.streamlit.app/', group: 'AI' },
  { title: 'Text/Code Utils.AI', description: 'Google Gemini API competition entry', href: 'https://ai.google.dev/competition/projects/text-code-utilsai', group: 'AI' },

  { title: 'linux.manual', description: 'Every Linux command, offline — with topic guides and shell tips', href: 'https://linuxmanual.vercel.app/', group: 'Dev tools' },
  { title: 'Nightshift', description: 'A catalog of terminal apps with install commands per OS', href: 'https://nightshift-hazel.vercel.app/', group: 'Dev tools' },
  { title: 'UnixBot', description: 'A practical chatbot for Unix commands', href: 'https://unix-bot.streamlit.app/', group: 'Dev tools' },
  { title: 'DevOps Script Generator', description: 'Generate Docker, Terraform and Ansible scripts', href: 'https://devopslab.streamlit.app/', group: 'Dev tools' },
  { title: 'EC2 Manager TUI', description: 'Terminal-based AWS EC2 instance manager', href: 'https://github.com/ayazmirza54/ec2-manager-tui', group: 'Dev tools' },

  { title: 'AI Gadgets', description: 'A curated marketplace for AI tools', href: 'https://www.aigadgets.show/', group: 'Web & fun' },
  { title: 'Movie Finder', description: 'Browse films using The Movie Database API', href: 'https://movie-finder-lake-six.vercel.app/', group: 'Web & fun' },
  { title: 'Rock Paper Scissors', description: 'A browser game built for a quick break', href: 'https://rock-paper-scrissors.netlify.app/', group: 'Web & fun' },

  { title: 'Google Developer Profile', description: 'g.dev/ayazmirza54', href: 'https://g.dev/ayazmirza54', group: 'Elsewhere' },
  { title: 'Skills archive', description: 'Earlier portfolio — skills', href: 'https://ayazmirza.vercel.app#skills', group: 'Elsewhere' },
  { title: 'Experience archive', description: 'Earlier portfolio — work experience', href: 'https://ayazmirza.vercel.app#workexp', group: 'Elsewhere' },
];

type Theme = 'light' | 'dark';

function readStoredTheme(): Theme | null {
  try {
    const value = localStorage.getItem('theme');
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

function useTheme() {
  const [theme, setTheme] = useState<Theme>(
    () => readStoredTheme() ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#111412' : '#efeadf');
    try {
      localStorage.setItem('theme', theme);
    } catch {
      /* storage unavailable — theme still applies for this visit */
    }
  }, [theme]);

  return [theme, () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))] as const;
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Counts from the previous value to the new one; reduced-motion users see the final value. */
function useCountUp(target: number, ms = 400) {
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (prefersReducedMotion()) { from.current = target; setValue(target); return; }
    const start = performance.now(), a = from.current;
    let raf = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      const v = Math.round(a + (target - a) * (1 - (1 - k) ** 3));
      setValue(v);
      from.current = v;
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return value;
}

const lucknowTime = () =>
  new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date());

function useLucknowTime() {
  const [time, setTime] = useState(lucknowTime);
  useEffect(() => {
    const id = window.setInterval(() => setTime(lucknowTime()), 20_000);
    return () => window.clearInterval(id);
  }, []);
  return time;
}

function hostOf(href: string) {
  return new URL(href).hostname.replace(/^www\./, '');
}

const ext = { target: '_blank', rel: 'noreferrer' } as const;
const stagger = (i: number) => ({ '--i': i }) as React.CSSProperties;

function EqBars() {
  return <span className="eq" aria-hidden="true"><i /><i /><i /><i /></span>;
}

function App() {
  const [theme, toggleTheme] = useTheme();
  const time = useLucknowTime();
  const [filter, setFilter] = useState<'All' | Group>('All');
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [soundOn, setSoundOn] = useState(isSoundOn);
  const musicOn = useSyncExternalStore(subscribe, isMusicOn);
  const musicPlaying = useSyncExternalStore(subscribe, isPlaying);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(id);
  }, [copied]);

  // Ctrl/⌘+K or "/" jumps to search.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest('input, textarea');
      if ((e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter(
      (e) =>
        (filter === 'All' || e.group === filter) &&
        (!q || `${e.title} ${e.description} ${e.group} ${hostOf(e.href)}`.toLowerCase().includes(q)),
    );
  }, [filter, query]);
  const shownCount = useCountUp(visible.length);

  const toggleSound = () => {
    const next = !soundOn;
    setSound(next);
    setSoundOn(next);
    sfx.click(); // plays only when turning on — confirms the new state
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  };

  const sharePage = async () => {
    const data = { title: 'Ayaz Mirza — Links', url: window.location.href };
    if (navigator.share) {
      try {
        await navigator.share(data);
      } catch {
        /* share sheet dismissed */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(data.url);
      setToast('Link copied to clipboard');
    } catch {
      setToast(data.url);
    }
  };

  const reset = () => { setQuery(''); setFilter('All'); };
  let n = 0; // running entry number across groups

  return (
    <div className="page">
      <a className="skip" href="#index">Skip to links</a>

      <header className="topbar">
        <a className="mark" href="https://www.ayazmirza54.in/" {...ext}>ayaz<span>/links</span></a>
        <div className="toolbar">
          <button className="icon-btn" onClick={sharePage} aria-label="Share this page" data-sfx="pop"><Share2 size={17} /></button>
          <button className="icon-btn" onClick={toggleTheme} aria-label="Dark theme" aria-pressed={theme === 'dark'} data-sfx="whoosh">
            <span className="morph" key={theme}>{theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}</span>
          </button>
          <button className="icon-btn" onClick={() => setMusic(!musicOn)} aria-label="Lofi music" aria-pressed={musicOn} data-playing={musicPlaying} data-sfx="none" title="Lofi music">
            <EqBars />
          </button>
          <button className="icon-btn" onClick={toggleSound} aria-label="Sound effects" aria-pressed={soundOn} data-sfx="none" title="Sound effects">
            <span className="morph" key={String(soundOn)}>{soundOn ? <Volume2 size={17} /> : <VolumeX size={17} />}</span>
          </button>
        </div>
      </header>

      <div className="shell">
        <aside className="masthead" aria-labelledby="name">
          <p className="kicker reveal" style={stagger(0)}>
            <span>The links issue</span>
            <span>Nº 54</span>
          </p>

          <h1 id="name" className="name">
            <span className="name__line"><span style={stagger(1)}>Ayaz</span></span>
            <span className="name__line"><em style={stagger(2)}>Mirza.</em></span>
          </h1>

          <p className="deck reveal" style={stagger(3)}>
            Data engineer and senior consultant. I build data pipelines on the cloud by day, and AI tools and
            small web experiments on weekends.
          </p>

          <div className="byline reveal" style={stagger(4)}>
            <img src={portrait} alt="Portrait of Ayaz Mirza" width={56} height={56} />
            <dl>
              <div><dt className="sr-only">Location</dt><dd>Lucknow, India · <time>{time}</time> IST</dd></div>
              <div><dt className="sr-only">Status</dt><dd className="status"><span className="status__dot" aria-hidden="true" /> Open to opportunities</dd></div>
            </dl>
          </div>

          <div className="actions reveal" style={stagger(5)}>
            <a className="btn btn--primary" href="https://www.ayazmirza54.in/" {...ext}>
              Portfolio <ArrowUpRight size={18} aria-hidden="true" />
            </a>
            <a className="btn" href="/AyazResume.pdf" download="Ayaz_Mirza_Resume.pdf">
              Résumé <Download size={17} aria-hidden="true" />
            </a>
            <button className="email" onClick={copyEmail} data-sfx="blip" aria-label={`Copy email address ${EMAIL}`}>
              <Mail size={16} aria-hidden="true" />
              <span className="email__addr">{EMAIL}</span>
              <span className={`email__state${copied ? ' email__state--done' : ''}`} aria-live="polite">
                <span className="morph" key={String(copied)}>{copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}</span>
                {copied ? 'Copied' : 'Copy'}
              </span>
            </button>
          </div>

          <nav className="socials reveal" style={stagger(6)} aria-label="Social profiles">
            {socials.map(({ label, href, icon: SocialIcon }) => (
              <a key={label} href={href} {...ext}>
                <SocialIcon size={15} strokeWidth={1.8} aria-hidden="true" />
                <span className="hl">{label}</span>
              </a>
            ))}
          </nav>
        </aside>

        <main id="index" className="index" aria-labelledby="index-title">
          <div className="index__head reveal" style={stagger(3)}>
            <h2 id="index-title">Index</h2>
            <span className="count" aria-label={`${visible.length} of ${entries.length} links shown`}>
              {String(shownCount).padStart(2, '0')} / {entries.length}
            </span>
          </div>

          <div className="controls reveal" style={stagger(4)}>
            <label className="search">
              <Search size={16} aria-hidden="true" />
              <input
                ref={searchRef}
                type="search"
                placeholder="Search sites, projects, tools"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Escape') setQuery(''); }}
                aria-label="Search links"
              />
              {query
                ? <button type="button" onClick={() => setQuery('')} aria-label="Clear search"><X size={14} /></button>
                : <kbd className="kbd" aria-hidden="true">/</kbd>}
            </label>
            <div className="tabs" role="group" aria-label="Filter by section">
              {(['All', ...groups] as const).map((g) => (
                <button key={g} type="button" className="tab" aria-pressed={filter === g} onClick={() => setFilter(g)} data-sfx="tick">
                  {g}
                  <sup>{g === 'All' ? entries.length : entries.filter((e) => e.group === g).length}</sup>
                </button>
              ))}
            </div>
          </div>

          {groups.map((g) => {
            const items = visible.filter((e) => e.group === g);
            if (!items.length) return null;
            return (
              <section key={g} className="group" aria-labelledby={`g-${g}`}>
                <div className="group__head">
                  <h3 id={`g-${g}`}>{g}</h3>
                  <span>{items.length}</span>
                </div>
                <ol className="entries">
                  {items.map((e) => {
                    n += 1;
                    return (
                      <li key={e.title} style={stagger(n)}>
                        <a className="entry" href={e.href} {...ext}>
                          <span className="entry__no" aria-hidden="true">{String(n).padStart(2, '0')}</span>
                          <span className="entry__main">
                            <span className="entry__title"><span className="hl">{e.title}</span></span>
                            <span className="entry__desc">{e.description}</span>
                          </span>
                          <span className="entry__host">{hostOf(e.href)}</span>
                          <ArrowUpRight className="entry__arrow" size={18} aria-hidden="true" />
                        </a>
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })}

          {visible.length === 0 && (
            <p className="empty">
              Nothing matches “{query}”. <button type="button" onClick={reset}>Show everything</button>
            </p>
          )}

          <footer className="colophon">
            <p className="colophon__cta">Have a data problem or an idea worth building?</p>
            <a className="colophon__mail" href={`mailto:${EMAIL}`}><span className="hl">Write to me</span> <ArrowUpRight size={22} aria-hidden="true" /></a>
            <div className="colophon__meta">
              <span>© {new Date().getFullYear()} Ayaz Mirza</span>
              <span>Set in Bodoni Moda, Geist &amp; Geist Mono · Sound &amp; music made live in your browser</span>
              <span>Press <kbd>/</kbd> to search</span>
            </div>
          </footer>
        </main>
      </div>

      <div className={`toast${toast ? ' toast--show' : ''}`} role="status" aria-live="polite">
        {toast && <><Check size={15} aria-hidden="true" /> {toast}</>}
      </div>
    </div>
  );
}

export default App;
