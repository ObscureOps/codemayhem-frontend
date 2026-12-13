import { createContext, lazy, Suspense, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, NavLink, Outlet, Route, Routes, Link, useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { motion } from "motion/react";
import {
  Activity, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Check,
  CheckCircle2, ChevronDown, CircleAlert, Code2, FileCode2,
  LayoutDashboard, LogOut, Menu, MoreHorizontal, Hammer, Trophy,
  Search, Settings2, SlidersHorizontal, Sparkles, Terminal, Eye,
  UserRound, X, PanelLeftClose, PanelLeftOpen
} from "lucide-react";
import {
  avatarUrl, friendlyError, getCompilerInfo, getMyRecords, getProblemList, pb
} from "./backend";
import { editorThemeBase, normalizeEditorTheme, editorThemes } from "./editorThemes";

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

const languageLandmarks = {
  bash: "landmark-bash", c: "landmark-c", cpp: "landmark-cpp", js: "landmark-js",
  php: "landmark-php", python: "landmark-python", sqlite: "landmark-sqlite"
};

export default function App() {
  const [user, setUser] = useState(pb.authStore.record || null);
  const [editorTheme, setEditorThemeState] = useState(() => normalizeEditorTheme(pb.authStore.record?.colorscheme || (() => {
    try { return localStorage.getItem("codemayhem-editor-theme"); } catch { return "github-dark"; }
  })()));
  const [theme, setTheme] = useState(() => editorThemeBase(editorTheme));
  const [fontSize, setFontSizeState] = useState(() => Number(pb.authStore.record?.fontSize) || 16);
  const [eyeComfort, setEyeComfortState] = useState(() => {
    try {
      const saved = localStorage.getItem("codemayhem-eye-comfort");
      return saved === null ? 0 : Math.min(30, Math.max(0, Number(saved) || 0));
    } catch { return 0; }
  });

  useEffect(() => pb.authStore.onChange((_token, record) => {
    setUser(record || null);
    if (record) {
      const nextEditorTheme = normalizeEditorTheme(record.colorscheme);
      setEditorThemeState(nextEditorTheme);
      setTheme(editorThemeBase(nextEditorTheme));
      setFontSizeState(Number(record.fontSize) || 16);
    }
  }, true), []);

  useEffect(() => {
    document.documentElement.style.setProperty("--eye-comfort-dim", String(eyeComfort / 100));
    try { localStorage.setItem("codemayhem-eye-comfort", String(eyeComfort)); } catch { /* optional preference */ }
  }, [eyeComfort]);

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
    editorTheme,
    fontSize,
    eyeComfort,
    setEyeComfort(next) {
      setEyeComfortState(Math.min(30, Math.max(0, Number(next) || 0)));
    },
    async setEditorTheme(next) {
      const normalized = normalizeEditorTheme(next);
      setEditorThemeState(normalized);
      setTheme(editorThemeBase(normalized));
      try { localStorage.setItem("codemayhem-editor-theme", normalized); } catch { /* optional preference */ }
      if (user?.id) {
        pb.collection("users").update(user.id, { colorscheme: normalized }).then(setUser).catch(() => {});
      }
    },
    setFontSize(next) {
      const size = Math.min(28, Math.max(12, Number(next) || 16));
      setFontSizeState(size);
      if (user?.id) {
        pb.collection("users").update(user.id, { fontSize: size }).then(setUser).catch(() => {});
      }
    },
  }), [theme, editorTheme, fontSize, eyeComfort, user]);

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
  const { theme, editorTheme, fontSize, setEditorTheme, setFontSize } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarControlVisible, setSidebarControlVisible] = useState(true);
  const [sidebarActivity, setSidebarActivity] = useState(0);

  useEffect(() => {
    if (!sidebarControlVisible) return undefined;
    const timeout = window.setTimeout(() => setSidebarControlVisible(false), 2800);
    return () => window.clearTimeout(timeout);
  }, [sidebarControlVisible, sidebarActivity]);

  function revealSidebarControl() {
    setSidebarControlVisible(true);
    setSidebarActivity((activity) => activity + 1);
  }

  const navItems = [
    { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/problems", label: "Problem Library", icon: BookOpen, end: true },
    { to: "/playground", label: "Playground", icon: Code2 },
    { to: "/problems/new", label: "Problem Studio", icon: Hammer }
  ];

  return <main className={"public-playground-shell" + (sidebarOpen ? "" : " playground-sidebar-collapsed")} onPointerMove={revealSidebarControl} onPointerDown={revealSidebarControl} onFocusCapture={revealSidebarControl}>
    <aside className="sidebar playground-sidebar" aria-label="CodeMayhem navigation">
      <div className="sidebar-brand-row"><Brand /></div>
      <div className="sidebar-caption">WORKSPACE</div>
      <nav className="main-nav" aria-label="Primary navigation">
        {navItems.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} title={!sidebarOpen ? label : undefined} className={({ isActive }) => "nav-item" + (isActive ? " nav-item-active" : "")}>
          <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
        </NavLink>)}
      </nav>
      <div className="sidebar-bottom">
        {user ? <><NavLink to="/settings" className={({ isActive }) => "nav-item" + (isActive ? " nav-item-active" : "")}><Settings2 size={17} /><span>Settings</span></NavLink><div className="account-row"><div className="avatar"><UserRound size={16} /></div><div className="account-copy"><strong>{user.name || "Developer"}</strong><span>{user.email || "Signed in"}</span></div></div></> : <NavLink to="/login" className="nav-item"><UserRound size={17}/><span>Sign in</span></NavLink>}
      </div>
    </aside>
    <button
      className={"playground-sidebar-toggle" + (sidebarControlVisible ? " is-visible" : "")}
      onClick={() => setSidebarOpen((open) => !open)}
      onMouseEnter={revealSidebarControl}
      onFocus={revealSidebarControl}
      aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
      title={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
    >{sidebarOpen ? <PanelLeftClose size={17} /> : <PanelLeftOpen size={17} />}</button>
    <section className="public-playground-main">
      <header className="public-playground-header">
        <div className="public-playground-header-actions">
          <span className="public-playground-tag"><span className="connected-dot" /> Independent coding space</span>
          {user ? <Link className="button button-secondary button-compact" to="/">Back to CodeMayhem <ArrowUpRight size={13} /></Link> : <Link className="button button-primary button-compact" to="/login">Sign in <ArrowRight size={13} /></Link>}
        </div>
      </header>
      <div className="public-playground-content">
        <Suspense fallback={<div className="loading-page"><span className="spinner" /> Opening Playground…</div>}>
          <Playground user={user} theme={theme} editorTheme={editorTheme} fontSize={fontSize} setEditorTheme={setEditorTheme} setFontSize={setFontSize} />
        </Suspense>
      </div>
      <footer className="public-playground-footer"><span>CODEMAYHEM · PLAYGROUND</span><span>Powered by the existing compiler service</span></footer>
    </section>
  </main>;
}

function StudioRoute() { const { user } = useAuth(); return <Suspense fallback={<div className="loading-page">Opening Problem Studio…</div>}><ProblemStudio user={user} /></Suspense>; }

function ProblemWorkspaceRoute() { const { user } = useAuth(); const { theme, editorTheme, fontSize, setEditorTheme, setFontSize } = useTheme(); return <Suspense fallback={<div className="loading-page">Preparing your workspace…</div>}><ProblemWorkspace user={user} theme={theme} editorTheme={editorTheme} fontSize={fontSize} setEditorTheme={setEditorTheme} setFontSize={setFontSize} /></Suspense>; }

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
    <main className="login-screen login-arena-screen">
      <header className="login-header login-arena-header">
        <Brand />
        <span className="service-note"><span className="service-pulse" /> CODE · COMPETE · CONQUER</span>
      </header>

      <div className="login-layout login-arena-layout">
        <motion.section className="login-story login-arena-story" initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }}>
          <div className="overline"><span className="overline-mark" /> WELCOME TO CODEMAYHEM</div>
          <h1>Forge Your<br />Coding <em>Legacy.</em></h1>
          <p className="login-description">Sharpen your skills, solve challenging problems, and rise through the ranks in the ultimate coding arena.</p>
          <div className="login-laurel-divider" aria-hidden="true"><span>✥</span></div>
          <div className="login-proof">
            <div><span className="proof-icon"><Code2 size={15} /></span><span><b>Thoughtful challenges</b><small>One problem at a time.</small></span></div>
            <div><span className="proof-icon"><Terminal size={15} /></span><span><b>Real execution</b><small>See the compiler's actual output.</small></span></div>
            <div><span className="proof-icon"><Activity size={15} /></span><span><b>Your work, remembered</b><small>Pick up where you left off.</small></span></div>
          </div>
        </motion.section>

        <motion.section className="login-card login-arena-card" initial={{ opacity: 0, y: 18, scale: .985 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: .12 }}>
          <div className="login-arena-card-heading">
            <BrandMark className="login-arena-crest" />
            <span>ARENA ACCESS</span>
          </div>
          <h2>Welcome Back</h2>
          <p>Continue your journey in the arena.</p>
          <button className="google-signin login-arena-google" onClick={startLogin} disabled={busy}>
            {busy ? <span className="spinner" /> : <GoogleGlyph />}
            <span>{busy ? "Connecting to Google…" : "Continue with Google"}</span>
            {!busy && <ArrowRight size={16} />}
          </button>
          {error && <div className="alert alert-error">{error}</div>}
          <div className="login-card-foot"><span>SECURE ACCOUNT ACCESS</span></div>
        </motion.section>
      </div>

      <footer className="login-footer login-arena-footer">
        <span><b>✥ CodeMayhem</b><i> — A better way to code.</i></span>
        <span><b>✥</b> Built for the curious. Made for builders.</span>
      </footer>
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

function BrandMark({ className = "" }) {
  return <span className={`brand-mark brand-temple-mark ${className}`.trim()} aria-hidden="true">
    <svg viewBox="0 0 40 40" role="img">
      <path d="M5 14 20 5l15 9H5Z M8 16h24 M10 17v13m6-13v13m8-13v13m6-13v13M6 32h28M4 35h32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square"/>
      <path d="M3 12Q1 25 10 33M37 12q2 13-7 21M5 20l4-2m-5 8 5-1m26-7-4-2m5 8-5-1" fill="none" stroke="#d7b16f" strokeWidth="1.5"/>
    </svg>
  </span>;
}

function Brand({ compact = false }) {
  return <Link to="/" className={"brand" + (compact ? " brand-compact" : "")}>
    <BrandMark />
    <span>Code<span className="brand-accent">Mayhem</span></span>
  </Link>;
}

function AppLayout() {
  const { user, logout } = useAuth();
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
    { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/problems", label: "Problem Library", icon: BookOpen, end: true },
    { to: "/playground", label: "Playground", icon: Code2 },
    { to: "/problems/new", label: "Problem Studio", icon: Hammer }
  ];

  const title = location.pathname === "/problems/new" ? "Problem Studio" : location.pathname.startsWith("/problems/") ? "Workspace" :
    ({ "/": "Dashboard", "/problems": "Problem Library", "/playground": "Playground", "/attempts": "My attempts", "/progress": "Progress", "/settings": "Settings" })[location.pathname] || "Workspace";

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
          <NavLink to="/settings" className={({ isActive }) => "nav-item" + (isActive ? " nav-item-active" : "")}><Settings2 size={17} /><span>Settings</span></NavLink>
          <div className="account-row">
            <div className="avatar">{avatar ? <img src={avatar} alt="" /> : <UserRound size={16} />}</div>
            <div className="account-copy"><strong>{user?.name || "Developer"}</strong><span>{user?.email || "Signed in"}</span></div>
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild><button className="icon-action account-menu-trigger" aria-label="Account menu"><MoreHorizontal size={18} /></button></DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content className="menu-content" align="end" sideOffset={8}>
                  <DropdownMenu.Label className="menu-label">{user?.email}</DropdownMenu.Label>
                  <DropdownMenu.Item className="menu-item" onSelect={() => navigate("/settings")}><Settings2 size={15} /> Settings</DropdownMenu.Item>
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
  const nextProblem = problemItems.find((problem) => !solvedIds.has(problem.id)) || problemItems[0];
  const completion = problemItems.length ? Math.min(100, Math.round((solvedItems.length / problemItems.length) * 100)) : 0;

  return <div className="dashboard-page arena-dashboard">
    <div className="arena-dashboard-top">
      <motion.section className="hero-panel arena-welcome" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="hero-copy">
          <span className="eyebrow"><span className="eyebrow-line" /> YOUR PERSONAL WORKSPACE</span>
          <h1>Welcome back,<br /><em>{firstName}!</em></h1>
          <p>Sharpen your skills, take on new challenges, and keep building your craft.</p>
          <div className="arena-divider"><span>✥</span></div>
          <Link to="/problems" className="button button-primary hero-button">Browse Problems <ArrowRight size={15} /></Link>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="hero-glow" />
          <div className="hero-editor-card">
            <div className="hero-editor-top"><span /><span /><span /><small>main.c</small><MoreHorizontal size={14} /></div>
            <pre><i>01</i> <b>#include</b> <u>&lt;stdio.h&gt;</u>{"\n"}<i>02</i>{"\n"}<i>03</i> <b>int</b> main(<b>void</b>) {"{"}{"\n"}<i>04</i>   puts(<u>"Keep going."</u>);{"\n"}<i>05</i>   <b>return</b> 0;{"\n"}<i>06</i> {"}"}</pre>
            <div className="hero-editor-status"><span><i /> Ready to run</span><span>UTF-8 · C23</span></div>
          </div>
        </div>
      </motion.section>

      <aside className="arena-progress-card">
        <div className="arena-panel-heading"><span className="arena-laurel">❧</span><div><span className="eyebrow">YOUR PROGRESS</span><h2>Practice overview</h2></div></div>
        <div className="arena-progress-main">
          <div className="arena-crest"><Trophy size={28} /></div>
          <div><strong>{busy ? "—" : solvedItems.length} <small>solved</small></strong><span>Problems completed</span></div>
        </div>
        <div className="arena-progress-track"><span style={{ width: completion + "%" }} /></div>
        <div className="arena-progress-caption"><span>{busy ? "Loading progress…" : completion + "% of published problems solved"}</span><Link to="/progress">View progress <ArrowUpRight size={13} /></Link></div>
        <div className="arena-progress-stats">
          <div><strong>{busy ? "—" : attemptItems.length}</strong><span>Saved attempts</span></div>
          <div><strong>{languages.data ? Object.keys(languages.data).length : "—"}</strong><span>Languages</span></div>
        </div>
      </aside>
    </div>

    <div className="arena-section-grid">
      <section className="arena-featured-section">
        <div className="arena-section-title"><div><span className="eyebrow">CURATED FOR PRACTICE</span><h2><Trophy size={18} /> Featured Problems</h2></div><Link to="/problems" className="inline-link">View all <ArrowUpRight size={14} /></Link></div>
        {problems.isLoading ? <SkeletonList /> : problems.error ? <InlineError>Could not load problems.</InlineError> : (
          <div className="arena-featured-grid">
            {problemItems.slice(0, 3).map((problem, index) => <ProblemCard key={problem.id} problem={problem} solved={solvedIds.has(problem.id)} index={index} featured />)}
            {!problemItems.length && <EmptyState icon={BookOpen} title="No problems published yet" text="Published challenges will appear here." />}
          </div>
        )}
      </section>

      <aside className="arena-quick-actions">
        <div className="arena-section-title"><div><span className="eyebrow">YOUR WORKSPACE</span><h2><Sparkles size={18} /> Quick Actions</h2></div></div>
        <Link to="/problems/new" className="arena-action-link"><Hammer size={17} /><span>Create a Problem</span><ArrowUpRight size={15} /></Link>
        <Link to="/playground" className="arena-action-link"><Code2 size={17} /><span>Open Playground</span><ArrowUpRight size={15} /></Link>
        <Link to="/attempts" className="arena-action-link"><Terminal size={17} /><span>My Attempts</span><ArrowUpRight size={15} /></Link>
        <Link to="/settings" className="arena-action-link"><Settings2 size={17} /><span>Preferences</span><ArrowUpRight size={15} /></Link>
      </aside>
    </div>

    <div className="arena-bottom-grid">
      <section className="arena-activity-panel">
        <div className="arena-section-title"><div><span className="eyebrow">PICK UP WHERE YOU LEFT OFF</span><h2><Activity size={18} /> Recent Activity</h2></div><Link to="/attempts" className="inline-link">View all <ArrowUpRight size={14} /></Link></div>
        {attempts.isLoading ? <SkeletonList /> : attempts.error ? <InlineError>Could not load saved attempts.</InlineError> : attemptItems.length ? (
          <div className="arena-activity-list">
            {attemptItems.slice(0, 4).map((attempt) => <Link className="arena-activity-row" to={"/problems/" + attempt.problem} key={attempt.id}>
              <span className="arena-activity-dot" /><span className="arena-activity-copy"><strong>{attempt.expand?.problem?.title || "Saved problem"}</strong><small>Workspace saved · {formatDate(attempt.updated || attempt.created)}</small></span><ArrowUpRight size={14} />
            </Link>)}
          </div>
        ) : <div className="arena-empty-activity">Your saved workspaces will appear here after your first save.</div>}
      </section>

      <section className="arena-next-panel">
        <div className="arena-section-title"><div><span className="eyebrow">READY WHEN YOU ARE</span><h2><BookOpen size={18} /> Your Next Challenge</h2></div></div>
        {problems.isLoading ? <SkeletonList /> : problems.error ? <InlineError>Could not load a challenge.</InlineError> : nextProblem ? (
          <Link to={"/problems/" + nextProblem.id} className="arena-next-card">
            <div className="arena-next-art"><span>CODEMAYHEM</span><strong>THE<br />ARENA</strong><i>✥</i></div>
            <div className="arena-next-copy"><LanguagePill language={nextProblem.language} /><h3>{nextProblem.title}</h3><p>{(nextProblem.description || "Open this problem to read the challenge.").replace(/\s+/g, " ").slice(0, 92)}{nextProblem.description?.length > 92 ? "…" : ""}</p><span className="button button-primary button-compact">{solvedIds.has(nextProblem.id) ? "Revisit problem" : "Try challenge"} <ArrowRight size={13} /></span></div>
          </Link>
        ) : <EmptyState icon={BookOpen} title="No challenge available yet" text="A published problem will appear here when one is available." />}
      </section>
    </div>
    <div className="dashboard-footnote"><Sparkles size={15} /><span>Good code comes from curiosity, patience, and a willingness to try again.</span></div>
  </div>;
}

function Metric({ icon: Icon, label, value, detail, tone }) {
  return <article className="metric-card"><div className={"metric-icon metric-" + tone}><Icon size={17} /></div><div className="metric-copy"><span>{label}</span><strong>{value}</strong></div><small>{detail}</small></article>;
}

function SectionHeading({ label, title, action }) {
  return <div className="section-heading"><div><span className="eyebrow">{label}</span><h2>{title}</h2></div>{action}</div>;
}

function ProblemCard({ problem, solved, index, featured = false }) {
  return <Link to={"/problems/" + problem.id} className={"problem-card" + (featured ? " arena-problem-card" : "")}>
    {featured && <div className={"arena-problem-art " + (languageLandmarks[problem.language] || "landmark-default")} aria-hidden="true" />}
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
    </div> : <EmptyState icon={Sparkles} title="Your first milestone is waiting" text="Solve a challenge to record your progress here." action={<Link to="/problems" className="button button-primary">Explore problems <ArrowRight size={14} /></Link>} />}
  </div>;
}

const settingsSchema = z.object({
  name: z.string().trim().min(2, "Please enter at least two characters.").max(80, "Name is too long."),
  fontSize: z.coerce.number().int().min(12).max(28)
});

function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const { editorTheme, setEditorTheme, eyeComfort, setEyeComfort } = useTheme();
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);
  const avatar = avatarUrl(user);
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(settingsSchema),
    defaultValues: { name: user?.name || "", fontSize: user?.fontSize || 16 }
  });

  useEffect(() => reset({ name: user?.name || "", fontSize: user?.fontSize || 16 }), [user, reset]);

  async function save(values) {
    setSaving(true);
    setStatus(null);
    try {
      await pb.collection("users").update(user.id, {
        name: values.name,
        fontSize: Number(values.fontSize),
        colorscheme: editorTheme
      });
      await refreshUser();
      setStatus({ type: "success", text: "Your preferences have been saved." });
    } catch (error) {
      setStatus({ type: "error", text: friendlyError(error) });
    } finally {
      setSaving(false);
    }
  }

  function changeTheme(nextTheme) { setEditorTheme(nextTheme); }

  return <div className="settings-page">
    <PageIntro kicker="MAKE IT YOURS" title={<>Your space, <em>your flow.</em></>} description="A few thoughtful adjustments to make the workspace feel like yours." />
    <form className="settings-grid" onSubmit={handleSubmit(save)}>
      <section className="settings-card">
        <div className="settings-section-heading"><span className="settings-icon"><UserRound size={17} /></span><div><h2>Profile details</h2><p>Identity and editor preferences linked to your account.</p></div></div>
        <div className="profile-summary"><div className="profile-photo">{avatar ? <img src={avatar} alt="" /> : <UserRound size={22} />}</div><div><strong>{user?.email}</strong><small>Google account</small></div>{user?.verified && <span className="verified-mark"><Check size={12} /> Verified</span>}</div>
        <label className="field-label">Display name<input className="field-control" {...register("name")} placeholder="Your display name" /></label>
        {errors.name && <span className="field-error">{errors.name.message}</span>}
        <label className="field-label">Editor font size<select className="field-control" {...register("fontSize")}>{[12,13,14,15,16,17,18,20,22,24,26,28].map((size) => <option value={size} key={size}>{size}px</option>)}</select></label>
        {errors.fontSize && <span className="field-error">{errors.fontSize.message}</span>}
        
      </section>
      <section className="settings-card">
        <div className="settings-section-heading"><span className="settings-icon"><Code2 size={17} /></span><div><h2>Editor appearance</h2><p>Choose a code palette for the dark arena workspace.</p></div></div>
        <label className="field-label">Editor color scheme<select className="field-control" value={editorTheme} onChange={(event) => changeTheme(event.target.value)}>{editorThemes.map((scheme) => <option value={scheme.id} key={scheme.id}>{scheme.label}</option>)}</select></label>
        <div className="eye-comfort-setting">
          <div className="eye-comfort-heading">
            <span className="settings-icon"><Eye size={17} /></span>
            <div><strong>Eye comfort</strong><p>Lower the overall screen intensity without changing your colors or theme.</p></div>
            <output htmlFor="eye-comfort-level">{eyeComfort === 0 ? "Off" : eyeComfort + "%"}</output>
          </div>
          <input id="eye-comfort-level" className="eye-comfort-slider" type="range" min="0" max="30" step="5" value={eyeComfort} onChange={(event) => setEyeComfort(event.target.value)} aria-label="Eye comfort dimming" />
          <div className="eye-comfort-scale"><span>Original brightness</span><span>Gentle dimming</span><span>Maximum</span></div>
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