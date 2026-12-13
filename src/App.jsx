import { createContext, lazy, Suspense, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, NavLink, Outlet, Route, Routes, Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import * as Dialog from "@radix-ui/react-dialog";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { motion } from "motion/react";
import {
  Activity, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Check,
  CheckCircle2, ChevronDown, CircleAlert, Code2, Copy, FileCode2,
  FilePlus2, LayoutDashboard, LogOut, Menu, Moon, MoreHorizontal,
  Play, Search, Settings2, SlidersHorizontal, Sparkles, Sun, Terminal,
  UserRound, X, Zap
} from "lucide-react";
import {
  avatarUrl, compilerPayload, decodeWorkspace, defaultFileName, editorLanguage,
  encodeWorkspace, friendlyError, getCompilerInfo, getMyAttempt, getMyRecords,
  getProblemList, pb, problemFields, runCompiler
} from "./backend";

const Editor = lazy(() => import("@monaco-editor/react"));
const Playground = lazy(() => import("./Playground.jsx"));
const ProblemStudio = lazy(() => import("./ProblemStudio.jsx"));
const ProblemWorkspace = lazy(() => import("./ProblemWorkspace.jsx"));

const AuthContext = createContext(null);
const ThemeContext = createContext(null);
const useAuth = () => useContext(AuthContext);
const useTheme = () => useContext(ThemeContext);

const languageNames = {
  bash: "Bash", c: "C", cpp: "C++", js: "JavaScript",
  php: "PHP", python: "Python", sqlite: "SQLite"
};

const languageColors = {
  bash: "lang-bash", c: "lang-c", cpp: "lang-cpp", js: "lang-js",
  php: "lang-php", python: "lang-python", sqlite: "lang-sqlite"
};

export default function App() {
  const [user, setUser] = useState(pb.authStore.record || null);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("codemayhem-theme") || "dark";
    } catch {
      return "dark";
    }
  });

  useEffect(() => pb.authStore.onChange((_token, record) => setUser(record || null), true), []);
  useEffect(() => {
    if (!user) return;
    setTheme(user.colorscheme === "light" ? "light" : "dark");
  }, [user]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("codemayhem-theme", theme); } catch { /* optional preference */ }
  }, [theme]);

  const auth = useMemo(() => ({
    user,
    async login() {
      return pb.collection("users").authWithOAuth2({ provider: "google" });
    },
    logout() {
      pb.authStore.clear();
    },
    async refreshUser() {
      if (!pb.authStore.isValid) return null;
      const result = await pb.collection("users").authRefresh();
      setUser(result.record);
      return result.record;
    }
  }), [user]);

  const appearance = useMemo(() => ({
    theme,
    setTheme(next) { setTheme(next === "light" ? "light" : "dark"); },
    toggleTheme() {
      const next = theme === "dark" ? "light" : "dark";
      setTheme(next);
      if (user?.id) {
        pb.collection("users").update(user.id, { colorscheme: next }).catch(() => {});
      }
    }
  }), [theme, user]);

  return (
    <AuthContext.Provider value={auth}>
      <ThemeContext.Provider value={appearance}>
        <Routes>
          <Route path="/login" element={<LoginRoute />} />
          <Route path="/playground" element={<PlaygroundRoute />} />
          <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
            <Route index element={<DashboardPage />} />
            <Route path="problems" element={<ProblemsPage />} />
            <Route path="problems/new" element={<StudioRoute />} />
            <Route path="problems/:id" element={<ProblemWorkspaceRoute />} />
            <Route path="attempts" element={<AttemptsPage />} />
            <Route path="progress" element={<ProgressPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ThemeContext.Provider>
    </AuthContext.Provider>
  );
}


function PlaygroundRoute() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  return <main className="public-playground-shell">
    <header className="public-playground-header">
      <Brand />
      <div className="public-playground-header-actions">
        <span className="public-playground-tag"><span className="connected-dot" /> Independent coding space</span>
        <button className="icon-action" onClick={toggleTheme} aria-label="Toggle theme" title="Toggle theme">{theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}</button>
        {user ? <Link className="button button-secondary button-compact" to="/">Back to CodeMayhem <ArrowUpRight size={13} /></Link> : <Link className="button button-primary button-compact" to="/login">Sign in <ArrowRight size={13} /></Link>}
      </div>
    </header>
    <div className="public-playground-content">
      <Suspense fallback={<div className="loading-page"><span className="spinner" /> Opening Playground…</div>}>
        <Playground user={user} theme={theme} />
      </Suspense>
    </div>
    <footer className="public-playground-footer"><span>CODEMAYHEM · PLAYGROUND</span><span>Powered by the existing compiler service</span></footer>
  </main>;
}

function StudioRoute() { const { user } = useAuth(); return <Suspense fallback={<div className="loading-page">Opening Problem Studio…</div>}><ProblemStudio user={user} /></Suspense>; }

function ProblemWorkspaceRoute() { const { user } = useAuth(); const { theme } = useTheme(); return <Suspense fallback={<div className="loading-page">Preparing your workspace…</div>}><ProblemWorkspace user={user} theme={theme} /></Suspense>; }

function ProtectedRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

function LoginRoute() {
  const { user } = useAuth();
  return user ? <Navigate to="/" replace /> : <LoginPage />;
}

function LoginPage() {
  const { login } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function startLogin() {
    setBusy(true);
    setError("");
    try {
      await login();
    } catch (loginError) {
      setError(friendlyError(loginError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-screen">
      <div className="login-ambient login-ambient-a" />
      <div className="login-ambient login-ambient-b" />
      <header className="login-header">
        <Brand />
        <span className="service-note"><span className="service-pulse" /> A place to think in code</span>
      </header>
      <div className="login-layout">
        <motion.section className="login-story" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
          <div className="overline"><span className="overline-mark" /> CODE IS A CRAFT</div>
          <h1>Make every<br />line <em>count.</em></h1>
          <p className="login-description">A focused workspace for curious minds. Explore problems, write real programs, and learn from every run.</p>
          <div className="login-proof">
            <div><span className="proof-icon"><Code2 size={15} /></span><span><b>Thoughtful challenges</b><small>One problem at a time.</small></span></div>
            <div><span className="proof-icon"><Terminal size={15} /></span><span><b>Real execution</b><small>See the compiler's actual output.</small></span></div>
            <div><span className="proof-icon"><Activity size={15} /></span><span><b>Your work, remembered</b><small>Pick up where you left off.</small></span></div>
          </div>
        </motion.section>
        <motion.section className="login-card" initial={{ opacity: 0, scale: .98, y: 14 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ delay: .1 }}>
          <div className="login-card-top"><div className="login-symbol"><Code2 size={20} /></div><span className="micro-label">YOUR PRACTICE SPACE</span></div>
          <h2>Welcome to CodeMayhem.</h2>
          <p>Sign in to open your personal coding workspace.</p>
          <button className="google-signin" onClick={startLogin} disabled={busy}>
            {busy ? <span className="spinner" /> : <GoogleGlyph />}
            <span>{busy ? "Connecting to Google…" : "Continue with Google"}</span>
            {!busy && <ArrowRight size={16} />}
          </button>
          {error && <div className="alert alert-error">{error}</div>}
          <div className="login-card-foot"><span>SECURE ACCOUNT ACCESS</span><span>Powered by PocketBase OAuth</span></div>
        </motion.section>
      </div>
      <footer className="login-footer"><span>© {new Date().getFullYear()} CodeMayhem</span><span>Learn by doing. Improve by repeating.</span></footer>
    </main>
  );
}

function GoogleGlyph() {
  return <svg viewBox="0 0 48 48" className="google-glyph" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.91c-.58 2.96-2.26 5.48-4.72 7.18l7.62 5.91c4.45-4.1 7.17-10.13 7.17-17.56Z" />
    <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.9 23.9 0 0 0 0 21.56l7.98-6.19Z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.89l-7.62-5.91c-2.11 1.42-4.81 2.26-8.28 2.26-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
  </svg>;
}

function Brand({ compact = false }) {
  return <Link to="/" className={"brand" + (compact ? " brand-compact" : "")}>
    <span className="brand-mark"><Code2 size={18} strokeWidth={2.4} /></span>
    <span>code<span className="brand-accent">mayhem</span></span>
  </Link>;
}

function AppLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    function handleWorkspaceShortcut(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "p") {
        event.preventDefault();
        navigate("/problems");
      }
    }
    window.addEventListener("keydown", handleWorkspaceShortcut);
    return () => window.removeEventListener("keydown", handleWorkspaceShortcut);
  }, [navigate]);
  const avatar = avatarUrl(user);

  useEffect(() => setMobileOpen(false), [location.pathname]);

  const navItems = [
    { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/problems", label: "Problem library", icon: BookOpen },
    { to: "/playground", label: "Playground", icon: Code2 },
    { to: "/attempts", label: "My attempts", icon: Terminal },
    { to: "/progress", label: "Progress", icon: CheckCircle2 }
  ];

  const title = location.pathname.startsWith("/problems/") ? "Workspace" :
    ({ "/": "Overview", "/problems": "Problem library", "/playground": "Playground", "/attempts": "My attempts", "/progress": "Progress", "/settings": "Preferences" })[location.pathname] || "Workspace";

  function signOut() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="app-frame">
      <aside className={"sidebar" + (mobileOpen ? " sidebar-open" : "")}>
        <div className="sidebar-brand-row"><Brand /><button className="icon-action mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={18} /></button></div>
        <div className="sidebar-caption">WORKSPACE</div>
        <nav className="main-nav" aria-label="Primary navigation">
          {navItems.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => "nav-item" + (isActive ? " nav-item-active" : "")}>
            <Icon size={17} strokeWidth={1.8} /><span>{label}</span>{label === "Problem library" && <span className="nav-hint">⌘ P</span>}
          </NavLink>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-callout"><span className="callout-glyph"><Zap size={15} /></span><div><b>Stay curious.</b><small>Progress is built one run at a time.</small></div></div>
          <NavLink to="/settings" className={({ isActive }) => "nav-item" + (isActive ? " nav-item-active" : "")}><Settings2 size={17} /><span>Preferences</span></NavLink>
          <div className="account-row">
            <div className="avatar">{avatar ? <img src={avatar} alt="" /> : <UserRound size={16} />}</div>
            <div className="account-copy"><strong>{user?.name || "Developer"}</strong><span>{user?.email || "Signed in"}</span></div>
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild><button className="icon-action account-menu-trigger" aria-label="Account menu"><MoreHorizontal size={18} /></button></DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content className="menu-content" align="end" sideOffset={8}>
                  <DropdownMenu.Label className="menu-label">{user?.email}</DropdownMenu.Label>
                  <DropdownMenu.Item className="menu-item" onSelect={() => navigate("/settings")}><Settings2 size={15} /> Preferences</DropdownMenu.Item>
                  <DropdownMenu.Item className="menu-item menu-danger" onSelect={signOut}><LogOut size={15} /> Sign out</DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </div>
      </aside>
      {mobileOpen && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <main className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-action mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={18} /></button>
            <div className="breadcrumb"><span>CODEMAYHEM</span><span className="crumb-separator">/</span><strong>{title}</strong></div>
          </div>
          <div className="topbar-right">
            <span className="environment-chip"><i /> Practice environment</span>
            <button className="icon-action" onClick={toggleTheme} aria-label="Toggle light and dark theme" title="Toggle theme">{theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}</button>
            <button className="topbar-avatar" onClick={() => navigate("/settings")} aria-label="Open preferences">{avatar ? <img src={avatar} alt="" /> : <UserRound size={16} />}</button>
          </div>
        </header>
        <div className="page-container"><Outlet /></div>
        <footer className="app-footer"><span>CODEMAYHEM <i>·</i> BUILT FOR THE LOVE OF CODE</span><span>Take your time. Make it work. Make it better.</span></footer>
      </main>
    </div>
  );
}

function DashboardPage() {
  const { user } = useAuth();
  const problems = useQuery({ queryKey: ["problems"], queryFn: getProblemList });
  const attempts = useQuery({ queryKey: ["attempts", user.id], queryFn: () => getMyRecords("attempted", user.id, "problem") });
  const solved = useQuery({ queryKey: ["solved", user.id], queryFn: () => getMyRecords("solved", user.id, "problem") });
  const languages = useQuery({ queryKey: ["compiler-info"], queryFn: getCompilerInfo, staleTime: 120_000 });

  const problemItems = problems.data?.items || [];
  const attemptItems = attempts.data?.items || [];
  const solvedItems = solved.data?.items || [];
  const solvedIds = new Set(solvedItems.map((record) => record.problem));
  const firstName = (user?.name || "developer").trim().split(/\s+/)[0];
  const busy = problems.isLoading || attempts.isLoading || solved.isLoading;

  return <div className="dashboard-page">
    <motion.section className="hero-panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <div className="hero-copy">
        <span className="eyebrow"><span className="eyebrow-line" /> YOUR PERSONAL WORKSPACE</span>
        <h1>Good to have you<br /><em>{firstName}.</em></h1>
        <p>There’s always something new to figure out. Find a challenge and get into the flow.</p>
        <Link to="/problems" className="button button-primary hero-button">Explore problems <ArrowRight size={15} /></Link>
      </div>
      <div className="hero-visual" aria-hidden="true">
        <div className="hero-glow" />
        <div className="hero-orbit hero-orbit-one" /><div className="hero-orbit hero-orbit-two" />
        <div className="hero-editor-card">
          <div className="hero-editor-top"><span /><span /><span /><small>main.c</small><MoreHorizontal size={14} /></div>
          <pre><i>01</i> <b>#include</b> <u>&lt;stdio.h&gt;</u>{"\n"}<i>02</i>{"\n"}<i>03</i> <b>int</b> main(<b>void</b>) {"{"}{"\n"}<i>04</i>   puts(<u>"Keep going."</u>);{"\n"}<i>05</i>   <b>return</b> 0;{"\n"}<i>06</i> {"}"}</pre>
          <div className="hero-editor-status"><span><i /> Ready to run</span><span>UTF-8 · C23</span></div>
        </div>
        <span className="hero-orbit-star star-a">✳</span><span className="hero-orbit-star star-b">✦</span>
      </div>
      <div className="hero-index">01 <span>/</span> 04</div>
    </motion.section>

    <section className="metric-grid">
      <Metric icon={BookOpen} label="Available problems" value={busy ? "—" : problemItems.length} detail="Ready to explore" tone="violet" />
      <Metric icon={Terminal} label="Saved attempts" value={busy ? "—" : attemptItems.length} detail="Your working history" tone="blue" />
      <Metric icon={CheckCircle2} label="Solved problems" value={busy ? "—" : solvedItems.length} detail="Backend-recorded progress" tone="green" />
      <Metric icon={Code2} label="Languages online" value={languages.data ? Object.keys(languages.data).length : "—"} detail="Live compiler catalog" tone="amber" />
    </section>

    <section className="dashboard-lower">
      <div className="content-section">
        <SectionHeading label="CURATED FOR PRACTICE" title="Find something to solve" action={<Link to="/problems" className="inline-link">All problems <ArrowUpRight size={14} /></Link>} />
        {problems.isLoading ? <SkeletonList /> : problems.error ? <InlineError>Could not load problems from PocketBase.</InlineError> : (
          <div className="featured-grid">
            {problemItems.slice(0, 4).map((problem, index) => <ProblemCard key={problem.id} problem={problem} solved={solvedIds.has(problem.id)} index={index} />)}
            {!problemItems.length && <EmptyState icon={BookOpen} title="No problems published yet" text="When problems are added to the CodeMayhem collection, they will appear here." />}
          </div>
        )}
      </div>
      <aside className="content-section recent-section">
        <SectionHeading label="PICK UP WHERE YOU LEFT OFF" title="Recent attempts" action={<Link to="/attempts" className="inline-link">View history <ArrowUpRight size={14} /></Link>} />
        {attempts.isLoading ? <SkeletonList /> : attempts.error ? <InlineError>Could not load saved attempts.</InlineError> : (
          <div className="recent-panel">
            {attemptItems.slice(0, 4).map((attempt) => <Link className="recent-entry" to={"/problems/" + attempt.problem} key={attempt.id}>
              <span className="recent-entry-icon"><FileCode2 size={15} /></span>
              <span className="recent-entry-copy"><strong>{attempt.expand?.problem?.title || "Saved problem"}</strong><small>Last saved {formatDate(attempt.updated || attempt.created)}</small></span>
              <ArrowUpRight size={15} />
            </Link>)}
            {!attemptItems.length && <div className="recent-empty"><span className="quiet-icon"><Sparkles size={17} /></span><strong>Your next session starts here.</strong><p>Save an attempt from any problem to keep it close.</p></div>}
          </div>
        )}
      </aside>
    </section>
    <div className="dashboard-footnote"><Sparkles size={15} /><span>Good code comes from curiosity, patience, and a willingness to try again.</span></div>
  </div>;
}

function Metric({ icon: Icon, label, value, detail, tone }) {
  return <article className="metric-card"><div className={"metric-icon metric-" + tone}><Icon size={17} /></div><div className="metric-copy"><span>{label}</span><strong>{value}</strong></div><small>{detail}</small></article>;
}

function SectionHeading({ label, title, action }) {
  return <div className="section-heading"><div><span className="eyebrow">{label}</span><h2>{title}</h2></div>{action}</div>;
}

function ProblemCard({ problem, solved, index }) {
  return <Link to={"/problems/" + problem.id} className="problem-card">
    <div className="problem-card-top"><span className="problem-number">{String(index + 1).padStart(2, "0")}</span><LanguagePill language={problem.language} />{solved && <span className="solved-tag"><Check size={11} /> Solved</span>}<ArrowUpRight size={16} className="problem-card-arrow" /></div>
    <h3>{problem.title}</h3>
    <p>{(problem.description || "Open this challenge to read its description.").replace(/\s+/g, " ").slice(0, 118)}{problem.description?.length > 118 ? "…" : ""}</p>
    <div className="problem-card-foot"><span><Code2 size={13} /> Coding challenge</span><span>{formatDate(problem.created)}</span></div>
  </Link>;
}

function LanguagePill({ language }) {
  return <span className={"language-pill " + (languageColors[language] || "")}>{languageNames[language] || language || "Unknown"}</span>;
}

function ProblemsPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState("all");
  const [filter, setFilter] = useState("all");
  const searchRef = useRef(null);
  const problems = useQuery({ queryKey: ["problems"], queryFn: getProblemList });
  const solved = useQuery({ queryKey: ["solved", user.id], queryFn: () => getMyRecords("solved", user.id) });
  const compiler = useQuery({ queryKey: ["compiler-info"], queryFn: getCompilerInfo, staleTime: 120_000 });
  const solvedIds = new Set((solved.data?.items || []).map((item) => item.problem));

  useEffect(() => {
    function handleSearchShortcut(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleSearchShortcut);
    return () => window.removeEventListener("keydown", handleSearchShortcut);
  }, []);

  const visible = (problems.data?.items || []).filter((problem) => {
    const needle = search.trim().toLowerCase();
    const matchesSearch = !needle || (problem.title + " " + problem.description).toLowerCase().includes(needle);
    const matchesLanguage = language === "all" || problem.language === language;
    const isSolved = solvedIds.has(problem.id);
    return matchesSearch && matchesLanguage &&
      (filter === "all" || (filter === "solved" ? isSolved : !isSolved));
  });

  return <div className="problems-page">
    <PageIntro kicker="THE CHALLENGE LIBRARY" title={<>Find your next <em>challenge.</em></>} description="A collection of problems to sharpen your thinking and strengthen your fundamentals." count={problems.data?.items?.length} countLabel="published problems" />
    <div className="studio-entry-row"><span>Have an idea for a challenge?</span><Link to="/problems/new" className="button button-primary button-compact">Create a problem <ArrowRight size={14}/></Link></div>
    <div className="filter-toolbar">
      <label className="search-box"><Search size={16} /><input ref={searchRef} aria-label="Search problems" placeholder="Search by title or description…" value={search} onChange={(event) => setSearch(event.target.value)} /><kbd>⌘ K</kbd></label>
      <label className="filter-select"><SlidersHorizontal size={15} /><select aria-label="Filter by language" value={language} onChange={(event) => setLanguage(event.target.value)}>
        <option value="all">All languages</option>{Object.keys(compiler.data || {}).map((key) => <option key={key} value={key}>{languageNames[key] || key}</option>)}
      </select><ChevronDown size={13} /></label>
      <div className="filter-tabs" role="group" aria-label="Problem status">
        {["all", "unsolved", "solved"].map((item) => <button key={item} onClick={() => setFilter(item)} className={filter === item ? "filter-active" : ""}>{item[0].toUpperCase() + item.slice(1)}</button>)}
      </div>
    </div>
    <div className="list-meta"><span>{problems.isLoading ? "Loading problems…" : visible.length + " " + (visible.length === 1 ? "problem" : "problems")}</span><span>Recently added first</span></div>
    {problems.isLoading ? <SkeletonList /> : problems.error ? <EmptyState icon={CircleAlert} title="Problem library unavailable" text={friendlyError(problems.error)} /> : (
      <div className="problem-library-grid">{visible.map((problem, index) => <ProblemCard key={problem.id} problem={problem} solved={solvedIds.has(problem.id)} index={index} />)}</div>
    )}
    {!problems.isLoading && !problems.error && !visible.length && <EmptyState icon={Search} title="No matching problems" text="Try changing your search or language filters." action={<button className="button button-secondary" onClick={() => { setSearch(""); setLanguage("all"); setFilter("all"); }}>Reset filters</button>} />}
  </div>;
}

function PageIntro({ kicker, title, description, count, countLabel }) {
  return <section className="page-intro"><div><span className="eyebrow"><span className="eyebrow-line" /> {kicker}</span><h1>{title}</h1><p>{description}</p></div>{count !== undefined && <div className="intro-stat"><strong>{count ?? "—"}</strong><span>{countLabel}</span></div>}</section>;
}

function ProblemPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const [files, setFiles] = useState({});
  const [activeFile, setActiveFile] = useState("");
  const [stdin, setStdin] = useState("");
  const [runResult, setRunResult] = useState(null);
  const [notice, setNotice] = useState(null);
  const [ready, setReady] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const problem = useQuery({
    queryKey: ["problem", id],
    queryFn: () => pb.collection("problems").getOne(id, { fields: problemFields })
  });
  const compiler = useQuery({ queryKey: ["compiler-info"], queryFn: getCompilerInfo, staleTime: 120_000 });
  const attempt = useQuery({
    queryKey: ["attempt", user.id, id],
    queryFn: () => getMyAttempt(user.id, id)
  });

  useEffect(() => {
    setReady(false);
    setRunResult(null);
    setNotice(null);
  }, [id]);

  const record = problem.data;
  const languageInfo = compiler.data?.[record?.language];
  const isSqlite = record?.language === "sqlite";

  useEffect(() => {
    if (!record || !compiler.data || attempt.isLoading || ready) return;
    const initialName = defaultFileName(record.language, languageInfo?.allowedFiles || []);
    const workspace = decodeWorkspace(attempt.data?.solution, initialName, record.boilerplate || "");
    const nextFiles = { ...workspace.files };
    if (isSqlite && !nextFiles["query.sql"]) nextFiles["query.sql"] = workspace.input || record.boilerplate || "";
    setFiles(nextFiles);
    setActiveFile(Object.keys(nextFiles)[0] || initialName);
    setStdin(workspace.input);
    setReady(true);
  }, [record, compiler.data, languageInfo, attempt.data, attempt.isLoading, ready, isSqlite]);

  const runner = useMutation({
    mutationFn: () => {
      const payload = compilerPayload(record.language, files, stdin);
      return runCompiler(record.language, payload.files, payload.input);
    },
    onSuccess: (result) => { setRunResult(result); setNotice(null); },
    onError: (error) => { setRunResult(null); setNotice({ type: "error", text: friendlyError(error) }); }
  });

  const saver = useMutation({
    mutationFn: async () => {
      const solution = encodeWorkspace(files, isSqlite ? "" : stdin);
      if (attempt.data?.id) return pb.collection("attempted").update(attempt.data.id, { solution });
      return pb.collection("attempted").create({ author: user.id, problem: id, solution });
    },
    onSuccess: async () => {
      setNotice({ type: "success", text: "Your workspace has been saved." });
      await queryClient.invalidateQueries({ queryKey: ["attempt", user.id, id] });
      await queryClient.invalidateQueries({ queryKey: ["attempts", user.id] });
    },
    onError: (error) => setNotice({ type: "error", text: friendlyError(error) })
  });

  const allowedFiles = languageInfo?.allowedFiles || [];
  const addableFiles = allowedFiles.map((pattern) => pattern.replace("*", "helper"))
    .filter((fileName) => !Object.prototype.hasOwnProperty.call(files, fileName));

  function addFile(fileName) {
    setFiles((current) => ({ ...current, [fileName]: "" }));
    setActiveFile(fileName);
    setAddOpen(false);
  }

  async function copyOutput() {
    if (!runResult?.output) return;
    try {
      await navigator.clipboard.writeText(runResult.output);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setNotice({ type: "error", text: "Clipboard access is unavailable in this browser." });
    }
  }

  useEffect(() => {
    function onKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && record && ready && !runner.isPending) {
        event.preventDefault();
        runner.mutate();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s" && record && ready && !saver.isPending) {
        event.preventDefault();
        saver.mutate();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (problem.isLoading || compiler.isLoading || attempt.isLoading || (!ready && !problem.error && !compiler.error)) {
    return <div className="loading-page"><span className="spinner" /> Preparing your workspace…</div>;
  }
  if (problem.error) return <EmptyState icon={CircleAlert} title="Problem unavailable" text={friendlyError(problem.error)} action={<Link className="button button-secondary" to="/problems">Back to library</Link>} />;

  const description = (record.description || "").split(/\r?\n/);

  return <div className="workspace-page">
    <div className="workspace-breadcrumb"><Link to="/problems"><ArrowLeft size={14} /> Problem library</Link><span>/</span><strong>{record.title}</strong></div>
    <div className="workspace-title-row"><div><span className="eyebrow"><span className="eyebrow-line" /> PROBLEM WORKSPACE</span><h1>{record.title}</h1><p>Read carefully, work through an approach, and run your solution.</p></div><LanguagePill language={record.language} /></div>
    {compiler.error ? <InlineError>Compiler service unavailable: {friendlyError(compiler.error)}</InlineError> : !languageInfo ? <InlineError>The compiler service does not advertise support for “{record.language}”.</InlineError> : (
      <div className="workspace-layout">
        <motion.aside className="prompt-panel" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}>
          <div className="panel-heading"><span><BookOpen size={15} /> Problem brief</span><span className="panel-overline">DESCRIPTION</span></div>
          <div className="prompt-content">{description.map((line, index) => <p key={index}>{line || "\u00a0"}</p>)}</div>
          <div className="prompt-bottom"><div className="prompt-hint"><Sparkles size={14} /><span>Take a moment to plan before you code. A clear approach makes debugging easier.</span></div></div>
        </motion.aside>

        <section className="editor-column">
          <div className="editor-shell">
            <div className="editor-shell-toolbar">
              <div className="editor-shell-label"><span className="connected-dot" /><strong>Editor</strong><span className="editor-subtitle">Your working files</span></div>
              <div className="editor-actions">
                <span className="keyboard-tip">⌘ ↵ Run</span>
                <button className="button button-secondary button-compact" onClick={() => saver.mutate()} disabled={saver.isPending}><Check size={13} />{saver.isPending ? "Saving…" : "Save"}<kbd>⌘ S</kbd></button>
                <button className="button button-primary button-compact" onClick={() => runner.mutate()} disabled={runner.isPending}><Play size={13} fill="currentColor" />{runner.isPending ? "Running…" : "Run code"}</button>
              </div>
            </div>
            <div className="file-tabs">
              <div className="file-tab-list">
                {Object.keys(files).map((fileName) => <button key={fileName} className={"file-tab" + (activeFile === fileName ? " file-tab-active" : "")} onClick={() => setActiveFile(fileName)}><FileCode2 size={13} />{fileName}</button>)}
              </div>
              {addableFiles.length > 0 && <Dialog.Root open={addOpen} onOpenChange={setAddOpen}>
                <Dialog.Trigger asChild><button className="add-file-trigger"><FilePlus2 size={14} /> Add file</button></Dialog.Trigger>
                <Dialog.Portal>
                  <Dialog.Overlay className="dialog-overlay" />
                  <Dialog.Content className="dialog-content">
                    <div className="dialog-header"><div><span className="eyebrow">WORKSPACE FILES</span><Dialog.Title>Add a source file</Dialog.Title><Dialog.Description>Choose a filename allowed by the compiler service.</Dialog.Description></div><Dialog.Close asChild><button className="icon-action" aria-label="Close"><X size={17} /></button></Dialog.Close></div>
                    <div className="file-options">{addableFiles.map((fileName) => <button key={fileName} onClick={() => addFile(fileName)}><FileCode2 size={15} /><span>{fileName}</span><ArrowRight size={14} /></button>)}</div>
                  </Dialog.Content>
                </Dialog.Portal>
              </Dialog.Root>}
              <span className="editor-language">{languageNames[record.language] || record.language}</span>
            </div>
            <div className="monaco-host">
            <Suspense fallback={<div className="editor-loading"><span className="spinner" /> Loading code editor…</div>}>
              <Editor
                height="430px"
                path={activeFile}
                language={editorLanguage(record.language)}
                theme={theme === "light" ? "light" : "vs-dark"}
                value={files[activeFile] || ""}
                onChange={(value) => setFiles((current) => ({ ...current, [activeFile]: value || "" }))}
                options={{
                  automaticLayout: true, minimap: { enabled: false }, fontSize: Number(user?.fontSize) || 13, lineHeight: 23,
                  fontFamily: "'JetBrains Mono', 'SFMono-Regular', Consolas, monospace",
                  padding: { top: 18, bottom: 18 }, scrollBeyondLastLine: false,
                  tabSize: 2, wordWrap: "on", roundedSelection: false,
                  renderLineHighlight: "all", overviewRulerBorder: false,
                  scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
                  suggestOnTriggerCharacters: true
                }}
              />
            </Suspense>
            </div>
            <div className="stdin-panel">
              <div className="stdin-heading"><span><Terminal size={14} /> {isSqlite ? "SQL query" : "Standard input"}</span><small>{isSqlite ? "The SQL editor content is sent as input" : "Optional · passed to stdin"}</small></div>
              {isSqlite ? <p className="stdin-note">SQLite runs against an in-memory database. Write the query in <code>query.sql</code>.</p> : <textarea value={stdin} onChange={(event) => setStdin(event.target.value)} placeholder="Enter input for your program…" rows={2} />}
            </div>
            <div className="output-panel">
              <div className="output-topbar"><span><Terminal size={14} /> Console output</span><div>{runResult && <span className={"exit-code" + (runResult.status === 0 ? " exit-success" : " exit-error")}>Exit code {runResult.status}</span>}{runResult?.output && <button className="copy-output" onClick={copyOutput}><Copy size={13} />{copied ? "Copied" : "Copy"}</button>}</div></div>
              <pre className={"console-output" + (!runResult ? " console-empty" : "")}>{runResult ? runResult.output || "(No output returned.)" : "Run your program to inspect its output here."}</pre>
              {runResult && <div className="run-metadata"><span>Execution step: <b>{runResult.name || "Program"}</b></span><span>{Object.keys(runResult.toolchain || {}).length} toolchain component(s)</span></div>}
              {runResult?.toolchain && <details className="toolchain-details"><summary>Toolchain versions</summary>{Object.entries(runResult.toolchain).map(([name, version]) => <div key={name}><b>{name}</b><span>{version.trim()}</span></div>)}</details>}
            </div>
          </div>
          {notice && <div className={"toast-inline " + (notice.type === "success" ? "toast-success" : "toast-error")}>{notice.type === "success" ? <CheckCircle2 size={15} /> : <CircleAlert size={15} />}{notice.text}</div>}
          <div className="contract-note"><CircleAlert size={14} /><span>This backend exposes code execution and output, not an online-judge verdict. A successful exit is not automatically marked as a solved problem.</span></div>
        </section>
      </div>
    )}
  </div>;
}

function AttemptsPage() {
  const { user } = useAuth();
  const query = useQuery({ queryKey: ["attempts", user.id], queryFn: () => getMyRecords("attempted", user.id, "problem") });
  const items = query.data?.items || [];

  return <div className="activity-page">
    <PageIntro kicker="YOUR WORK HISTORY" title={<>Every attempt <em>counts.</em></>} description="Return to your most recently saved workspace and keep building on it." count={query.data?.totalItems} countLabel="saved workspaces" />
    {query.isLoading ? <SkeletonList /> : query.error ? <InlineError>{friendlyError(query.error)}</InlineError> : items.length ? <div className="activity-list">
      {items.map((item) => <Link to={"/problems/" + item.problem} className="activity-row" key={item.id}>
        <span className="activity-icon"><FileCode2 size={17} /></span><span className="activity-copy"><strong>{item.expand?.problem?.title || "Saved workspace"}</strong><small>{languageNames[item.expand?.problem?.language] || "Code challenge"} · Updated {formatDate(item.updated || item.created)}</small></span><span className="activity-state"><span /> Saved</span><ArrowUpRight size={16} />
      </Link>)}
    </div> : <EmptyState icon={Terminal} title="Nothing saved yet" text="Open a problem and save your workspace to keep your code here." action={<Link to="/problems" className="button button-primary">Browse problems <ArrowRight size={14} /></Link>} />}
  </div>;
}

function ProgressPage() {
  const { user } = useAuth();
  const query = useQuery({ queryKey: ["solved", user.id], queryFn: () => getMyRecords("solved", user.id, "problem") });
  const items = query.data?.items || [];

  return <div className="activity-page">
    <PageIntro kicker="YOUR MILESTONES" title={<>Progress, <em>recorded.</em></>} description="A history of the problems the backend has recorded as solved." count={query.data?.totalItems} countLabel="solved problems" />
    {query.isLoading ? <SkeletonList /> : query.error ? <InlineError>{friendlyError(query.error)}</InlineError> : items.length ? <div className="activity-list">
      {items.map((item) => <Link to={"/problems/" + item.problem} className="activity-row" key={item.id}>
        <span className="activity-icon activity-icon-green"><CheckCircle2 size={17} /></span><span className="activity-copy"><strong>{item.expand?.problem?.title || "Solved problem"}</strong><small>{languageNames[item.expand?.problem?.language] || "Code challenge"} · Recorded {formatDate(item.created)}</small></span><span className="solved-state"><Check size={13} /> Solved</span><ArrowUpRight size={16} />
      </Link>)}
    </div> : <EmptyState icon={Sparkles} title="Your first milestone is waiting" text="Solved records created by the backend will appear here as you progress." action={<Link to="/problems" className="button button-primary">Explore problems <ArrowRight size={14} /></Link>} />}
    <div className="backend-note"><Sparkles size={15} /><span>This page reflects the PocketBase <code>solved</code> collection. The frontend does not create solved records from a successful compiler exit.</span></div>
  </div>;
}

const settingsSchema = z.object({
  name: z.string().trim().min(2, "Please enter at least two characters.").max(80, "Name is too long."),
  fontSize: z.coerce.number().int().min(12).max(24)
});

function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);
  const avatar = avatarUrl(user);
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(settingsSchema),
    defaultValues: { name: user?.name || "", fontSize: user?.fontSize || 14 }
  });

  useEffect(() => reset({ name: user?.name || "", fontSize: user?.fontSize || 14 }), [user, reset]);

  async function save(values) {
    setSaving(true);
    setStatus(null);
    try {
      await pb.collection("users").update(user.id, {
        name: values.name,
        fontSize: Number(values.fontSize),
        colorscheme: theme
      });
      await refreshUser();
      setStatus({ type: "success", text: "Your preferences have been saved." });
    } catch (error) {
      setStatus({ type: "error", text: friendlyError(error) });
    } finally {
      setSaving(false);
    }
  }

  async function changeTheme(nextTheme) {
    setTheme(nextTheme);
    try {
      await pb.collection("users").update(user.id, { colorscheme: nextTheme });
    } catch (error) {
      setStatus({ type: "error", text: friendlyError(error) });
    }
  }

  return <div className="settings-page">
    <PageIntro kicker="MAKE IT YOURS" title={<>Your space, <em>your flow.</em></>} description="A few thoughtful adjustments to make the workspace feel like yours." />
    <form className="settings-grid" onSubmit={handleSubmit(save)}>
      <section className="settings-card">
        <div className="settings-section-heading"><span className="settings-icon"><UserRound size={17} /></span><div><h2>Profile details</h2><p>Identity and editor preferences linked to your account.</p></div></div>
        <div className="profile-summary"><div className="profile-photo">{avatar ? <img src={avatar} alt="" /> : <UserRound size={22} />}</div><div><strong>{user?.email}</strong><small>Google account</small></div>{user?.verified && <span className="verified-mark"><Check size={12} /> Verified</span>}</div>
        <label className="field-label">Display name<input className="field-control" {...register("name")} placeholder="Your display name" /></label>
        {errors.name && <span className="field-error">{errors.name.message}</span>}
        <label className="field-label">Editor font size<select className="field-control" {...register("fontSize")}>{[12,13,14,15,16,17,18,20,22,24].map((size) => <option value={size} key={size}>{size}px</option>)}</select></label>
        {errors.fontSize && <span className="field-error">{errors.fontSize.message}</span>}
        <p className="field-caption">Font size is stored in your PocketBase profile and applied to the code editor.</p>
      </section>
      <section className="settings-card">
        <div className="settings-section-heading"><span className="settings-icon"><Sun size={17} /></span><div><h2>Appearance</h2><p>Choose the canvas that feels right for your eyes.</p></div></div>
        <div className="theme-cards">
          <button type="button" className={"theme-option " + (theme === "dark" ? "theme-selected" : "")} onClick={() => changeTheme("dark")}><span className="theme-sample sample-dark"><i /><i /><i /></span><span><Moon size={14} /> Dark</span>{theme === "dark" && <Check size={14} />}</button>
          <button type="button" className={"theme-option " + (theme === "light" ? "theme-selected" : "")} onClick={() => changeTheme("light")}><span className="theme-sample sample-light"><i /><i /><i /></span><span><Sun size={14} /> Light</span>{theme === "light" && <Check size={14} />}</button>
        </div>
      </section>
      <div className="settings-actions">{status && <div className={"toast-inline " + (status.type === "success" ? "toast-success" : "toast-error")}>{status.type === "success" ? <CheckCircle2 size={15} /> : <CircleAlert size={15} />}{status.text}</div>}<button className="button button-primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Save profile changes"} <ArrowRight size={14} /></button></div>
    </form>
  </div>;
}

function EmptyState({ icon: Icon, title, text, action }) {
  return <div className="empty-state"><span className="empty-state-icon"><Icon size={20} /></span><h2>{title}</h2><p>{text}</p>{action}</div>;
}
function InlineError({ children }) { return <div className="inline-error"><CircleAlert size={15} />{children}</div>; }
function SkeletonList() { return <div className="skeleton-list"><i /><i /><i /></div>; }
function formatDate(value) {
  if (!value) return "recently";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "recently";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: date.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined }).format(date);
}