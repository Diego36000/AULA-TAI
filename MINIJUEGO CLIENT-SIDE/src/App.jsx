import React, { useEffect, useReducer, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as signOutFirebase,
  updateProfile
} from "firebase/auth";
import {
  Link,
  NavLink,
  Navigate,
  Outlet,
  Route,
  Routes,
  useNavigate,
  useParams
} from "react-router-dom";
import "../assets/js/preguntas.js";
import "../assets/css/styles.css";
import { requestApi } from "./api.js";
import { auth } from "./firebase.js";
import {
  blocks,
  getTopicNumber,
  topicGroups,
  topics
} from "./data/syllabus.js";
import {
  getQuestionTimeLimit,
  getQuizSettings,
  getStreakMultiplier
} from "./data/quiz-settings.js";

const studyFields = window.STUDY_FIELDS;
const THEME_KEY = "tai-quiz-theme";
const constitutionCategories = [
  { category: "est", label: "Estructura", description: "Organización y disposiciones de la Constitución" },
  { category: "pre", label: "Preámbulo y Título Preliminar", description: "Preámbulo y artículos 1–9" },
  { category: "t1", label: "Título I", description: "Derechos y deberes fundamentales" },
  { category: "t2", label: "Título II", description: "La Corona" },
  { category: "t3", label: "Título III", description: "Las Cortes Generales" },
  { category: "t4", label: "Título IV", description: "Gobierno y Administración" },
  { category: "t5", label: "Título V", description: "Relaciones entre Gobierno y Cortes" },
  { category: "t9", label: "Título IX", description: "Tribunal Constitucional" },
  { category: "all", label: "Todas combinadas", description: "Preguntas mezcladas de la Constitución Española" }
];

function getInitialTheme() {
  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === "light" || savedTheme === "dark") return savedTheme;
  } catch (error) {
    console.error("No se pudo leer la preferencia de tema.", error);
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getAuthErrorMessage(error, fallback) {
  const messages = {
    "auth/email-already-in-use": "Ya existe una cuenta con ese correo.",
    "auth/invalid-credential": "El correo o la contraseña no son correctos.",
    "auth/invalid-email": "El correo electrónico no es válido.",
    "auth/network-request-failed": "No se pudo conectar con Firebase. Comprueba tu conexión.",
    "auth/too-many-requests": "Se han realizado demasiados intentos. Espera un momento y vuelve a probar.",
    "auth/weak-password": "La contraseña debe tener al menos 6 caracteres."
  };
  const code = typeof error?.code === "string" ? error.code : "";
  return messages[code] ?? (error instanceof Error ? error.message : fallback);
}

function BrandLink({ to = "/inicio", className = "" }) {
  return (
    <Link className={`site-brand${className ? ` ${className}` : ""}`} to={to}>
      <span className="site-brand-mark" aria-hidden="true">TAI</span>
      <span className="site-brand-copy">
        <strong>Aula TAI</strong>
        <small>Preparación de oposiciones</small>
      </span>
    </Link>
  );
}

function PlatformDisclaimer({ className = "" }) {
  return (
    <aside
      className={`platform-disclaimer${className ? ` ${className}` : ""}`}
      aria-label="Aviso sobre la naturaleza de la plataforma"
    >
      <strong>Plataforma privada e independiente.</strong>{" "}
      Aula TAI no está vinculada, avalada ni patrocinada por el Instituto Nacional de Administración Pública (INAP) ni por ningún organismo o registro oficial.
    </aside>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState(getInitialTheme);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let isCurrent = true;
    let requestId = 0;
    let initialAuthState = true;
    const unsubscribe = onAuthStateChanged(auth, firebaseUser => {
      if (initialAuthState) {
        initialAuthState = false;
        if (!firebaseUser) {
          setUser(null);
          setAuthLoading(false);
          return;
        }

        const currentRequestId = ++requestId;
        setAuthLoading(true);
        requestApi("/profiles/me", { method: "PUT" })
          .then(response => {
            if (isCurrent && currentRequestId === requestId) setUser(response.user);
          })
          .catch(error => {
            if (!isCurrent || currentRequestId !== requestId) return;
            console.error("No se pudo recuperar el perfil de Firebase.", error);
            setUser(null);
            setAuthError(error instanceof Error ? error.message : "No se pudo cargar el perfil.");
          })
          .finally(() => {
            if (isCurrent && currentRequestId === requestId) setAuthLoading(false);
          });
        return;
      }

      if (!firebaseUser) {
        requestId++;
        setUser(null);
        setAuthError("");
        setAuthLoading(false);
      }
    }, error => {
      if (!isCurrent) return;
      console.error("No se pudo comprobar la sesión de Firebase.", error);
      setAuthError(error.message);
      setAuthLoading(false);
    });

    return () => {
      isCurrent = false;
      requestId++;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function changeTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    try {
      localStorage.setItem(THEME_KEY, nextTheme);
    } catch (error) {
      console.error("No se pudo guardar la preferencia de tema.", error);
    }
  }

  async function signOut() {
    try {
      await signOutFirebase(auth);
    } catch (error) {
      console.error("No se pudo cerrar la sesión.", error);
      setAuthError(error instanceof Error ? error.message : "No se pudo cerrar la sesión.");
    }
  }

  if (authLoading) {
    return (
      <main className="auth-shell">
        <p role="status">Comprobando la sesión…</p>
        <PlatformDisclaimer />
      </main>
    );
  }

  if (authError) {
    return (
      <main className="auth-shell">
        <section className="auth-card">
          <p className="form-error" role="alert">{authError}</p>
          <button className="btn" type="button" onClick={() => window.location.reload()}>
            Reintentar
          </button>
        </section>
        <PlatformDisclaimer />
      </main>
    );
  }

  return (
    <Routes>
      <Route
        path="/acceso"
        element={user ? <Navigate to="/inicio" replace /> : <AuthPage onAuthenticated={setUser} />}
      />
      <Route
        path="/registro"
        element={user ? <Navigate to="/inicio" replace /> : <AuthPage initialMode="register" onAuthenticated={setUser} />}
      />
      <Route
        element={user
          ? <AppShell user={user} theme={theme} onThemeToggle={changeTheme} onSignOut={signOut} />
          : <Navigate to="/acceso" replace />}
      >
        <Route path="/inicio" element={<HomePage />} />
        <Route path="/bloques/:blockId" element={<BlockPage />} />
        <Route path="/grupos/:groupId" element={<TopicGroupPage />} />
        <Route path="/temas/:topicId" element={<TopicPage />} />
        <Route path="/repaso-mixto" element={<MixedQuizPage />} />
        <Route
          path="/perfil"
          element={<ProfilePage user={user} onProfileUpdated={setUser} />}
        />
      </Route>
      <Route path="/" element={<Navigate to={user ? "/inicio" : "/acceso"} replace />} />
      <Route path="*" element={<Navigate to={user ? "/inicio" : "/acceso"} replace />} />
    </Routes>
  );
}

function AuthPage({ initialMode = "login", onAuthenticated }) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const isRegister = mode === "register";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Introduce un correo y una contraseña para continuar.");
      return;
    }
    if (isRegister && !name.trim()) {
      setError("Introduce tu nombre para crear el perfil.");
      return;
    }
    if (isRegister && password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (isRegister && password !== confirmation) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setIsSubmitting(true);
    try {
      const credential = isRegister
        ? await createUserWithEmailAndPassword(auth, email.trim(), password)
        : await signInWithEmailAndPassword(auth, email.trim(), password);
      if (isRegister) {
        await updateProfile(credential.user, { displayName: name.trim() });
      }

      const token = await credential.user.getIdToken(true);
      const response = await requestApi("/profiles/me", {
        method: "PUT",
        token
      });
      onAuthenticated(response.user);
      navigate("/inicio", { replace: true });
    } catch (requestError) {
      console.error("No se pudo completar la autenticación con Firebase.", requestError);
      setError(getAuthErrorMessage(requestError, "No se pudo completar la autenticación."));
    } finally {
      setIsSubmitting(false);
    }
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
    navigate(nextMode === "register" ? "/registro" : "/acceso", { replace: true });
  }

  return (
    <main className="auth-shell">
      <BrandLink to="/acceso" className="auth-brand" />
      <section className="auth-card">
        <p className="eyebrow">Técnico Auxiliar de Informática</p>
        <h1>{isRegister ? "Crea tu perfil" : "Bienvenido de nuevo"}</h1>
        <p className="auth-description">
          {isRegister
            ? "Crea tu perfil para guardar tus puntuaciones máximas."
            : "Accede a los bloques del temario y continúa practicando."}
        </p>

        <div className="demo-notice" role="note">
          El acceso se gestiona mediante Firebase Authentication y tus récords se guardan en Firestore.
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {isRegister && (
            <label className="form-field">
              <span>Nombre</span>
              <input
                autoComplete="name"
                value={name}
                onChange={event => setName(event.target.value)}
                required
              />
            </label>
          )}
          <label className="form-field">
            <span>Correo electrónico</span>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={event => setEmail(event.target.value)}
              required
            />
          </label>
          <label className="form-field">
            <span>Contraseña</span>
            <input
              type="password"
              autoComplete={isRegister ? "new-password" : "current-password"}
              value={password}
              onChange={event => setPassword(event.target.value)}
              minLength={isRegister ? 8 : undefined}
              required
            />
          </label>
          {isRegister && (
            <label className="form-field">
              <span>Repite la contraseña</span>
              <input
                type="password"
                autoComplete="new-password"
                value={confirmation}
                onChange={event => setConfirmation(event.target.value)}
                minLength={8}
                required
              />
            </label>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="btn auth-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? "Conectando…"
              : isRegister ? "Crear perfil" : "Entrar"}
          </button>
        </form>

        <p className="auth-switch">
          {isRegister ? "¿Ya tienes perfil?" : "¿Aún no tienes perfil?"}{" "}
          <button
            className="text-button"
            type="button"
            onClick={() => switchMode(isRegister ? "login" : "register")}
          >
            {isRegister ? "Inicia sesión" : "Crear perfil"}
          </button>
        </p>
      </section>
      <PlatformDisclaimer />
      <p className="auth-footnote">
        La API verifica los tokens de Firebase antes de guardar o consultar datos.
      </p>
    </main>
  );
}

function AppShell({ user, theme, onThemeToggle, onSignOut }) {
  const [showTop, setShowTop] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    function updateVisibility() {
      setShowTop(
        window.scrollY > 0 &&
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1
      );
    }
    window.addEventListener("scroll", updateVisibility, { passive: true });
    updateVisibility();
    return () => window.removeEventListener("scroll", updateVisibility);
  }, []);

  useEffect(() => {
    if (!isMobileMenuOpen) return undefined;
    function closeOnEscape(event) {
      if (event.key === "Escape") setIsMobileMenuOpen(false);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isMobileMenuOpen]);

  return (
    <>
      <header className="site-navbar">
        <div className="site-navbar__inner">
          <BrandLink />
          <nav className="site-navbar__actions" aria-label="Navegación principal">
            <NavLink className="site-nav-link" to="/inicio">Inicio</NavLink>
            <NavLink className="site-nav-link" to="/perfil">Perfil</NavLink>
            <span className="user-greeting">Hola, {user.nickname || user.name}</span>
            <button
              className="theme-toggle desktop-theme-toggle"
              type="button"
              aria-label={`Cambiar al tema ${theme === "dark" ? "claro" : "oscuro"}`}
              aria-pressed={theme === "dark"}
              onClick={onThemeToggle}
            >
              {theme === "dark" ? <SunIcon /> : <MoonIcon />}
            </button>
            <button className="nav-logout" type="button" onClick={onSignOut}>Salir</button>
            <button
              className="mobile-menu-toggle"
              type="button"
              aria-label={isMobileMenuOpen ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-navigation-menu"
              onClick={() => setIsMobileMenuOpen(open => !open)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            {isMobileMenuOpen && (
              <div className="mobile-navigation-panel" id="mobile-navigation-menu">
                <NavLink className="site-nav-link" to="/inicio" onClick={() => setIsMobileMenuOpen(false)}>
                  Inicio
                </NavLink>
                <NavLink className="site-nav-link" to="/perfil" onClick={() => setIsMobileMenuOpen(false)}>
                  Perfil
                </NavLink>
                <button
                  className="nav-logout mobile-menu-logout"
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    onSignOut();
                  }}
                >
                  Salir
                </button>
                <div className="mobile-navigation-theme">
                  <span className="theme-label">
                    Tema {theme === "dark" ? "claro" : "oscuro"}
                  </span>
                  <button
                    className="theme-toggle"
                    type="button"
                    aria-label={`Cambiar al tema ${theme === "dark" ? "claro" : "oscuro"}`}
                    aria-pressed={theme === "dark"}
                    onClick={onThemeToggle}
                  >
                    {theme === "dark" ? <SunIcon /> : <MoonIcon />}
                  </button>
                </div>
              </div>
            )}
          </nav>
        </div>
      </header>
      <PlatformDisclaimer />
      <main className="app-main">
        <Outlet />
      </main>
      {showTop && (
        <button
          className="back-to-top"
          type="button"
          aria-label="Volver arriba"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 7-7 7 7M12 5v14" /></svg>
        </button>
      )}
    </>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5a8.5 8.5 0 1 0 12 12Z" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
    </svg>
  );
}

function HomePage() {
  return (
    <section>
      <p className="eyebrow">Tu espacio de estudio</p>
      <h1>Preparación para la oposición TAI</h1>
      <p className="page-lead">
        Elige un bloque para consultar sus temas y empezar a practicar.
      </p>
      <div className="block-grid">
        {blocks.map(block => {
          const blockTopics = topics.filter(topic => topic.blockId === block.id);
          return (
            <Link className="block-card" key={block.id} to={`/bloques/${block.id}`}>
              <span className="block-number">Bloque {block.numeral}</span>
              <h2>{block.title}</h2>
              <p>{block.range} <span aria-hidden="true">·</span> {blockTopics.length} temas</p>
              <span className="card-arrow" aria-hidden="true">→</span>
            </Link>
          );
        })}
      </div>
      <Link className="full-review-card" to="/repaso-mixto">
        <span>
          <strong>Repaso mixto · Temario completo</strong>
          <small>Incluye un examen de prueba de 80 preguntas</small>
        </span>
        <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}

function BlockPage() {
  const { blockId } = useParams();
  const block = blocks.find(item => item.id === blockId);
  const blockTopics = topics.filter(topic => topic.blockId === blockId);
  const blockGroups = topicGroups.filter(group => group.blockId === blockId);
  const groupedTopicIds = new Set(blockGroups.flatMap(group => group.topicIds));
  const standaloneTopics = blockTopics.filter(topic => !groupedTopicIds.has(topic.id));

  if (!block) return <NotFoundPage />;

  return (
    <section>
      <Link className="back-link" to="/inicio">← Todos los bloques</Link>
      <p className="eyebrow">Bloque {block.numeral} · {block.range}</p>
      <h1>{block.title}</h1>
      <p className="page-lead">Selecciona un tema o grupo de temas para ver sus opciones de estudio.</p>
      <div className="topic-grid">
        {blockGroups.map(group => (
          <Link className="topic-card topic-group-card" key={group.id} to={`/grupos/${group.id}`}>
            <span className="topic-number">Temas {group.topicIds.join(", ")}</span>
            <h2>{group.title}</h2>
            <p>{group.description}</p>
            <span className="topic-action">
              Ver {group.topicIds.length} temas <span aria-hidden="true">→</span>
            </span>
          </Link>
        ))}
        {standaloneTopics.map(topic => (
          <Link className="topic-card" key={topic.id} to={`/temas/${topic.id}`}>
            <span className="topic-number">Tema {topic.id}</span>
            <h2>{topic.title}</h2>
            <p>{topic.description}</p>
            <span className="topic-action">Ver opciones <span aria-hidden="true">→</span></span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function TopicGroupPage() {
  const { groupId } = useParams();
  const group = topicGroups.find(item => item.id === groupId);
  const block = group && blocks.find(item => item.id === group.blockId);
  const [selectedQuiz, setSelectedQuiz] = useState(null);

  if (!group || !block) return <NotFoundPage />;

  if (selectedQuiz) {
    return (
      <section>
        <button className="back-link back-button" type="button" onClick={() => setSelectedQuiz(null)}>
          ← Opciones de Constitución
        </button>
        <p className="eyebrow">{selectedQuiz.label} · Constitución Española</p>
        <h1>{group.title}</h1>
        <QuizSession
          key={`constitution-${selectedQuiz.category}`}
          quiz={{ field: "constitution", ...selectedQuiz }}
          onBack={() => setSelectedQuiz(null)}
        />
      </section>
    );
  }

  const constitutionField = studyFields.constitution;

  return (
    <section>
      <Link className="back-link" to={`/bloques/${block.id}`}>← Bloque {block.numeral}</Link>
      <p className="eyebrow">Temas {group.topicIds.join(", ")} · Bloque {block.numeral}</p>
      <h1>{group.title}</h1>
      <p className="page-lead">{group.description} Elige una categoría para practicar.</p>
      <div className="quiz-choice-grid">
        {constitutionCategories.map((categoryOption, index) => {
          const count = constitutionField
            ? constitutionField.questions.filter(question =>
              matchesCategory("constitution", question, categoryOption.category)
            ).length
            : 0;
          return (
            <button
              className="quiz-choice"
              key={categoryOption.category}
              type="button"
              disabled={!constitutionField || count === 0}
              onClick={() => setSelectedQuiz(categoryOption)}
            >
              <span className="choice-number">{String(index + 1).padStart(2, "0")}</span>
              <span className="choice-copy">
                <strong>{categoryOption.label}</strong>
                <small>{categoryOption.description} · {count} preguntas</small>
              </span>
              <span className="choice-arrow" aria-hidden="true">→</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function TopicPage() {
  const { topicId } = useParams();
  const topicNumber = getTopicNumber(topicId);
  const topic = topics.find(item => item.id === String(topicNumber));
  const block = topic && blocks.find(item => item.id === topic.blockId);
  const [selectedQuiz, setSelectedQuiz] = useState(null);

  useEffect(() => setSelectedQuiz(null), [topicId]);

  if (!topic || !block) return <NotFoundPage />;

  if (selectedQuiz) {
    return (
      <section>
        <button className="back-link back-button" type="button" onClick={() => setSelectedQuiz(null)}>
          ← Menú del tema
        </button>
        <p className="eyebrow">Tema {topic.id} · {selectedQuiz.label}</p>
        <h1>{topic.title}</h1>
        <QuizSession
          key={`${topic.id}-${selectedQuiz.field}-${selectedQuiz.category}`}
          quiz={selectedQuiz}
          onBack={() => setSelectedQuiz(null)}
        />
      </section>
    );
  }

  return (
    <section>
      <Link className="back-link" to={`/bloques/${block.id}`}>← Bloque {block.numeral}</Link>
      <p className="eyebrow">Tema {topic.id} · Bloque {block.numeral}</p>
      <h1>{topic.title}</h1>
      <p className="page-lead">{topic.description}</p>
      <h2 className="section-heading">Elige cómo practicar</h2>
      <div className="quiz-choice-grid">
        {topic.quizzes.map((quizOption, index) => {
          const field = studyFields[quizOption.field];
          const count = field
            ? field.questions.filter(question =>
              matchesCategory(quizOption.field, question, quizOption.category)
            ).length
            : 0;
          return (
            <button
              className="quiz-choice"
              key={`${quizOption.field}-${quizOption.category}`}
              type="button"
              disabled={!field || count === 0}
              onClick={() => setSelectedQuiz(quizOption)}
            >
              <span className="choice-number">{String(index + 1).padStart(2, "0")}</span>
              <span className="choice-copy">
                <strong>{quizOption.label}</strong>
                <small>{field ? `${quizOption.description} · ${count} preguntas` : "Banco no disponible"}</small>
              </span>
              <span className="choice-arrow" aria-hidden="true">→</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function MixedQuizPage() {
  const navigate = useNavigate();

  return (
    <section>
      <Link className="back-link" to="/inicio">← Inicio</Link>
      <p className="eyebrow">Entrenamiento completo · TAI 2026</p>
      <h1>Repaso mixto</h1>
      <p className="page-lead">Una selección aleatoria de preguntas de todos los temas del banco TAI 2026.</p>
      <QuizSession
        key="tai2026-all"
        quiz={{
          field: "tai2026",
          category: "all",
          label: "Temario TAI 2026 completo"
        }}
        onBack={() => navigate("/inicio")}
      />
    </section>
  );
}

function ProfilePage({ user, onProfileUpdated }) {
  const [scores, setScores] = useState(null);
  const [scoresError, setScoresError] = useState("");
  const [name, setName] = useState(user.name ?? "");
  const [nickname, setNickname] = useState(user.nickname ?? user.name ?? "");
  const [profileError, setProfileError] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [isSendingPasswordReset, setIsSendingPasswordReset] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    requestApi("/scores")
      .then(response => {
        if (isCurrent) setScores(response.scores);
      })
      .catch(requestError => {
        if (isCurrent) {
          setScoresError(requestError instanceof Error
            ? requestError.message
            : "No se pudieron cargar tus récords.");
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [user.uid]);

  async function saveProfile(event) {
    event.preventDefault();
    setProfileError("");
    setProfileMessage("");
    setIsSavingProfile(true);

    try {
      const response = await requestApi("/profiles/me", {
        method: "PATCH",
        body: { name, nickname }
      });
      setName(response.user.name);
      setNickname(response.user.nickname);
      onProfileUpdated(response.user);
      setProfileMessage("Se han guardado los cambios del perfil.");
    } catch (error) {
      console.error("No se pudo actualizar el perfil.", error);
      setProfileError(error instanceof Error ? error.message : "No se pudo actualizar el perfil.");
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function sendPasswordReset() {
    setPasswordError("");
    setPasswordMessage("");
    setIsSendingPasswordReset(true);

    try {
      await sendPasswordResetEmail(auth, user.email);
      setPasswordMessage(`Hemos enviado un enlace para cambiar la contraseña a ${user.email}.`);
    } catch (error) {
      console.error("No se pudo enviar el correo para cambiar la contraseña.", error);
      setPasswordError(getAuthErrorMessage(error, "No se pudo enviar el correo de recuperación."));
    } finally {
      setIsSendingPasswordReset(false);
    }
  }

  return (
    <section className="profile-empty">
      <p className="eyebrow">Área personal</p>
      <h1>Perfil</h1>
      <p className="page-lead">Hola, {user.nickname || user.name}. Aquí puedes gestionar tu perfil y consultar tus puntuaciones máximas.</p>
      <div className="empty-state">
        <h2>Nombre y nick</h2>
        <form className="auth-form" onSubmit={saveProfile}>
          <label className="form-field">
            <span>Nombre</span>
            <input
              autoComplete="name"
              value={name}
              onChange={event => setName(event.target.value)}
            />
          </label>
          <label className="form-field">
            <span>Nick</span>
            <input
              autoComplete="nickname"
              value={nickname}
              onChange={event => setNickname(event.target.value)}
            />
          </label>
          {profileError && <p className="form-error" role="alert">{profileError}</p>}
          {profileMessage && <p className="record-notice" role="status">{profileMessage}</p>}
          <button className="btn" type="submit" disabled={isSavingProfile}>
            {isSavingProfile ? "Guardando…" : "Guardar cambios"}
          </button>
        </form>
      </div>
      <div className="empty-state">
        <h2>Contraseña</h2>
        <p>Enviaremos un enlace de cambio a <b>{user.email}</b>.</p>
        {passwordError && <p className="form-error" role="alert">{passwordError}</p>}
        {passwordMessage && <p className="record-notice" role="status">{passwordMessage}</p>}
        <button
          className="secondary-button"
          type="button"
          onClick={sendPasswordReset}
          disabled={isSendingPasswordReset}
        >
          {isSendingPasswordReset ? "Enviando…" : "Enviar enlace para cambiar la contraseña"}
        </button>
      </div>
      <div className="empty-state">
        <h2>Récords personales</h2>
        {scoresError && <p className="form-error" role="alert">{scoresError}</p>}
        {scores === null && !scoresError && <p role="status">Cargando puntuaciones…</p>}
        {scores?.length === 0 && <p>Aún no tienes puntuaciones guardadas.</p>}
        {scores?.length > 0 && (
          <ul className="miss">
            {scores.map(score => (
              <li key={`${score.field}-${score.category}-${score.difficulty}`}>
                <b>{score.field} · {score.category} · {
                  score.difficulty === "ten" ? "10 preguntas · sin racha"
                    : score.difficulty === "all-questions" ? "Todas · racha x2"
                      : score.difficulty
                }</b><br />
                <span className="mute">{score.maxScore} puntos</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function NotFoundPage() {
  return (
    <section className="empty-state">
      <p className="eyebrow">Página no encontrada</p>
      <h1>No encontramos ese contenido</h1>
      <Link className="btn link-button" to="/inicio">Volver al inicio</Link>
    </section>
  );
}

function shuffle(items) {
  const shuffledItems = items.slice();
  for (let index = shuffledItems.length - 1; index > 0; index--) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffledItems[index], shuffledItems[randomIndex]] = [shuffledItems[randomIndex], shuffledItems[index]];
  }
  return shuffledItems;
}

function getQuestionCategory(fieldId, question) {
  if (question.c) return question.c;
  if (fieldId !== "constitution") return "";

  const match = /\d+/.exec(question.a);
  if (!match) return "est";

  const article = Number(match[0]);
  if (article <= 9) return "pre";
  if (article <= 55) return "t1";
  if (article <= 65) return "t2";
  if (article <= 96) return "t3";
  if (article <= 107) return "t4";
  if (article <= 116) return "t5";
  if (article >= 159 && article <= 165) return "t9";
  return "";
}

function matchesCategory(fieldId, question, category) {
  return category === "all" || getQuestionCategory(fieldId, question) === category;
}

const difficultyLabels = {
  easy: "Fácil",
  normal: "Normal",
  hard: "Difícil",
  ten: "10 preguntas",
  "all-questions": "Todas las preguntas",
  exam: "Examen de Prueba"
};

function resolveAnswer(state, selectedAnswer) {
  const question = state.questions[state.index];
  const correct = selectedAnswer === question.o[0];
  const streak = correct ? state.streak + 1 : 0;
  const streakMultiplier = getStreakMultiplier(state.difficulty, streak);
  const points = correct
    ? Math.round((100 + Math.ceil(state.secondsLeft) * 5) * streakMultiplier)
    : 0;
  const lives = correct ? state.lives : state.lives - 1;
  const feedback = {
    correct,
    timedOut: selectedAnswer === null,
    selectedAnswer,
    points,
    gameOver: lives <= 0 || state.index === state.questions.length - 1
  };

  return {
    ...state,
    status: "feedback",
    answered: true,
    secondsLeft: selectedAnswer === null ? 0 : state.secondsLeft,
    score: state.score + points,
    correctAnswers: state.correctAnswers + Number(correct),
    streak,
    lives,
    missed: correct ? state.missed : [...state.missed, question],
    feedback
  };
}

function gameReducer(state, action) {
  switch (action.type) {
    case "START": {
      if (!action.pool.length) return { ...state, error: "No hay preguntas disponibles para esta opción." };
      const { questionCount, lives } = getQuizSettings(action.pool.length, action.difficulty);
      const questions = shuffle(action.pool).slice(0, questionCount);
      if (!questions.length) return { ...state, error: "No hay preguntas disponibles para esta opción." };
      const questionTimeLimit = getQuestionTimeLimit(questions[0]);
      return {
        status: "playing",
        field: action.field,
        category: action.category,
        difficulty: action.difficulty,
        pool: action.pool,
        questions,
        index: 0,
        currentOptions: shuffle(questions[0].o),
        score: 0,
        correctAnswers: 0,
        streak: 0,
        lives,
        initialLives: lives,
        missed: [],
        secondsLeft: questionTimeLimit,
        questionTimeLimit,
        answered: false,
        feedback: null,
        error: ""
      };
    }
    case "TICK":
      if (state.status !== "playing" || state.answered) return state;
      if (state.secondsLeft <= 1) return resolveAnswer(state, null);
      return { ...state, secondsLeft: state.secondsLeft - 1 };
    case "ANSWER":
      if (state.status !== "playing" || state.answered) return state;
      return resolveAnswer(state, action.answer);
    case "NEXT": {
      if (state.status !== "feedback") return state;
      if (state.feedback.gameOver) return { ...state, status: "results" };
      const questionTimeLimit = getQuestionTimeLimit(state.questions[state.index + 1]);
      return {
        ...state,
        status: "playing",
        index: state.index + 1,
        currentOptions: shuffle(state.questions[state.index + 1].o),
        secondsLeft: questionTimeLimit,
        questionTimeLimit,
        answered: false,
        feedback: null
      };
    }
    case "MENU":
      return { status: "menu", error: "" };
    default:
      return state;
  }
}

function QuizSession({ quiz, onBack }) {
  const [game, dispatch] = useReducer(gameReducer, { status: "menu", error: "" });
  const [difficulty, setDifficulty] = useState("easy");
  const [record, setRecord] = useState(null);
  const [recordError, setRecordError] = useState("");
  const [personalRecords, setPersonalRecords] = useState({});
  const field = studyFields[quiz.field];
  const pool = field
    ? field.questions.filter(question => matchesCategory(quiz.field, question, quiz.category))
    : [];
  const easySettings = getQuizSettings(pool.length, "easy");
  const normalSettings = getQuizSettings(pool.length, "normal");
  const hardSettings = getQuizSettings(pool.length, "hard");
  const tenSettings = pool.length >= 10 ? getQuizSettings(pool.length, "ten") : null;
  const allQuestionsSettings = getQuizSettings(pool.length, "all-questions");
  const isMixedReview = quiz.field === "tai2026" && quiz.category === "all";
  const examSettings = isMixedReview && pool.length >= 80
    ? getQuizSettings(pool.length, "exam")
    : null;
  const gameSettings = {
    easy: easySettings,
    normal: normalSettings,
    hard: hardSettings,
    ten: tenSettings,
    "all-questions": allQuestionsSettings,
    exam: examSettings
  }[difficulty];
  useEffect(() => {
    if (game.status !== "playing") return undefined;
    const timerId = window.setInterval(() => dispatch({ type: "TICK" }), 1000);
    return () => window.clearInterval(timerId);
  }, [game.status, game.index]);

  useEffect(() => {
    let isCurrent = true;
    requestApi("/scores")
      .then(response => {
        if (!isCurrent) return;
        const records = {};
        for (const score of response.scores) {
          if (score.field === quiz.field && score.category === quiz.category) {
            records[score.difficulty] = score.maxScore;
          }
        }
        setPersonalRecords(records);
      })
      .catch(() => {
        if (isCurrent) setPersonalRecords({});
      });
    return () => {
      isCurrent = false;
    };
  }, [quiz.field, quiz.category]);

  useEffect(() => {
    if (game.status !== "results") return;
    let isCurrent = true;
    const validFields = typeof quiz.field === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(quiz.field);
    const validCategory = typeof quiz.category === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(quiz.category);
    const validDifficulty = ["easy", "normal", "hard", "exam", "ten", "all-questions"].includes(difficulty);
    const validScore = Number.isSafeInteger(game.score) && game.score >= 0;
    if (!validFields || !validCategory || !validDifficulty || !validScore) {
      setRecord(null);
      setRecordError("No se pudo guardar el récord: los datos de la partida no son válidos.");
      return () => {
        isCurrent = false;
      };
    }
    requestApi("/scores", {
      method: "POST",
      body: {
        field: quiz.field,
        category: quiz.category,
        difficulty,
        score: game.score
      }
    })
      .then(response => {
        if (!isCurrent) return;
        setRecord({
          score: response.score.maxScore,
          isNewRecord: response.isNewRecord
        });
        setPersonalRecords(previous => ({
          ...previous,
          [difficulty]: response.score.maxScore
        }));
        setRecordError("");
      })
      .catch(error => {
        if (!isCurrent) return;
        console.error("No se pudo guardar el récord en el servidor.", error);
        setRecord(null);
        setRecordError(error instanceof Error
          ? `No se pudo guardar el récord: ${error.message}`
          : "No se pudo guardar el récord en el servidor.");
      });

    return () => {
      isCurrent = false;
    };
  }, [game.status, game.score, quiz.field, quiz.category, difficulty]);

  function startGame() {
    setRecord(null);
    setRecordError("");
    dispatch({ type: "START", field: quiz.field, category: quiz.category, pool, difficulty });
  }

  if (!field) {
    return <p className="form-error" role="alert">No se encontró el banco de preguntas «{quiz.field}».</p>;
  }

  if (game.status === "menu") {
    return (
      <div className="quiz-menu">
        <div className="quiz-menu-summary">
          <div><strong>{pool.length}</strong><span>preguntas disponibles</span></div>
          <div><strong>{gameSettings.questionCount}</strong><span>preguntas por partida</span></div>
          <div><strong>{gameSettings.lives}</strong><span>vidas</span></div>
        </div>
        <div className={`quiz-difficulty-picker${examSettings ? " has-exam" : ""}`} role="group" aria-label="Dificultad">
          <button
            className={`difficulty-option${difficulty === "easy" ? " selected" : ""}`}
            type="button"
            aria-pressed={difficulty === "easy"}
            disabled={!easySettings.questionCount}
            onClick={() => setDifficulty("easy")}
          >
            <strong>Fácil</strong>
            <span>Menos preguntas · más margen</span>
            <small>
              Racha: hasta x{easySettings.maxStreakMultiplier}<br />
              {personalRecords.easy === undefined ? "Sin récord personal" : `Récord personal: ${personalRecords.easy} puntos`}
            </small>
          </button>
          <button
            className={`difficulty-option${difficulty === "normal" ? " selected" : ""}`}
            type="button"
            aria-pressed={difficulty === "normal"}
            disabled={!normalSettings.questionCount}
            onClick={() => setDifficulty("normal")}
          >
            <strong>Normal</strong>
            <span>Duración y margen equilibrados</span>
            <small>
              Racha: hasta x{normalSettings.maxStreakMultiplier}<br />
              {personalRecords.normal === undefined ? "Sin récord personal" : `Récord personal: ${personalRecords.normal} puntos`}
            </small>
          </button>
          <button
            className={`difficulty-option${difficulty === "hard" ? " selected" : ""}`}
            type="button"
            aria-pressed={difficulty === "hard"}
            disabled={!hardSettings.questionCount}
            onClick={() => setDifficulty("hard")}
          >
            <strong>Difícil</strong>
            <span>Más preguntas · menos vidas</span>
            <small>
              Racha: hasta x{hardSettings.maxStreakMultiplier}<br />
              {personalRecords.hard === undefined ? "Sin récord personal" : `Récord personal: ${personalRecords.hard} puntos`}
            </small>
          </button>
          {tenSettings && (
            <button
              className={`difficulty-option${difficulty === "ten" ? " selected" : ""}`}
              type="button"
              aria-pressed={difficulty === "ten"}
              onClick={() => setDifficulty("ten")}
            >
              <strong>10 preguntas</strong>
              <span>Partida corta</span>
              <small>
                Sin multiplicador por racha<br />
                {personalRecords.ten === undefined ? "Sin récord personal" : `Récord personal: ${personalRecords.ten} puntos`}
              </small>
            </button>
          )}
          <button
            className={`difficulty-option${difficulty === "all-questions" ? " selected" : ""}`}
            type="button"
            aria-pressed={difficulty === "all-questions"}
            onClick={() => setDifficulty("all-questions")}
          >
            <strong>Todas las preguntas</strong>
            <span>Completa todo el banco disponible</span>
            <small>
              Racha: hasta x{allQuestionsSettings.maxStreakMultiplier}<br />
              {personalRecords["all-questions"] === undefined ? "Sin récord personal" : `Récord personal: ${personalRecords["all-questions"]} puntos`}
            </small>
          </button>
          {examSettings && (
            <button
              className={`difficulty-option${difficulty === "exam" ? " selected" : ""}`}
              type="button"
              aria-pressed={difficulty === "exam"}
              onClick={() => setDifficulty("exam")}
            >
              <strong>Examen de Prueba</strong>
              <span>Simulacro completo del temario</span>
              <small>
                Racha: hasta x{examSettings.maxStreakMultiplier}<br />
                {personalRecords.exam === undefined ? "Sin récord personal" : `Récord personal: ${personalRecords.exam} puntos`}
              </small>
            </button>
          )}
        </div>
        <p className="mute">La racha aumenta los puntos por respuesta correcta hasta el multiplicador indicado. Tienes 30 segundos por pregunta; si una respuesta supera 35 palabras, dispones de 45 segundos.</p>
        {!gameSettings.questionCount && <p className="mute">Este modo no alcanza a incluir una pregunta dentro de su límite. Elige otra dificultad.</p>}
        {game.error && <p className="form-error" role="alert">{game.error}</p>}
        <div className="quiz-menu-actions">
          <button className="btn" type="button" disabled={!gameSettings.questionCount} onClick={startGame}>Empezar partida</button>
          <button className="secondary-button" type="button" onClick={onBack}>Volver al tema</button>
        </div>
      </div>
    );
  }

  if (game.status === "playing" || game.status === "feedback") {
    const question = game.questions[game.index];
    const timerHue = Math.round((game.secondsLeft / game.questionTimeLimit) * 120);
    return (
      <div className="quiz-game">
        <div className="hud">
          <span>Pregunta {game.index + 1} de {game.questions.length}</span>
          <span className="lives" role="img" aria-label={`Vidas: ${game.lives} de ${game.initialLives}`}>
            {Array.from({ length: game.initialLives }, (_, index) => (
              <span className={`life-heart${index >= game.lives ? " lost" : ""}`} key={index} aria-hidden="true">♥</span>
            ))}
          </span>
          <span>{game.score} pts</span>
        </div>
        <div
          className="bar"
          role="progressbar"
          aria-label="Tiempo restante"
          aria-valuemin={0}
          aria-valuemax={game.questionTimeLimit}
          aria-valuenow={game.secondsLeft}
        >
          <i
            style={{
              width: `${(game.secondsLeft / game.questionTimeLimit) * 100}%`,
              "--timer-hue": timerHue
            }}
          />
        </div>
        <div className="card"><h2>{question.q}</h2></div>
        <div className="opts">
          {game.currentOptions.map(answer => {
            const isCorrect = answer === question.o[0];
            const isSelected = game.feedback && answer === game.feedback.selectedAnswer;
            return (
              <button
                className={`opt${game.status === "feedback" && isCorrect ? " ok" : ""}${isSelected && !isCorrect ? " bad" : ""}`}
                key={answer}
                type="button"
                disabled={game.status !== "playing"}
                onClick={() => dispatch({ type: "ANSWER", answer })}
              >
                {answer}
              </button>
            );
          })}
        </div>
        {game.status === "feedback" && (
          <div className="quiz-feedback" aria-live="polite">
            <div className="stamp">
              <b>{question.a}</b>
              <span className="verdict" style={{ color: game.feedback.correct ? "var(--ok)" : "var(--red)" }}>
                {game.feedback.correct
                  ? `Correcto, +${game.feedback.points} puntos`
                  : game.feedback.timedOut ? "Se acabó el tiempo" : "Respuesta incorrecta"}
              </span>
            </div>
            <p className="fb">{question.e}</p>
            <button className="btn" type="button" onClick={() => dispatch({ type: "NEXT" })}>
              {game.feedback.gameOver ? "Ver resultado" : "Siguiente"}
            </button>
          </div>
        )}
      </div>
    );
  }

  const survived = game.lives > 0;
  return (
    <div className="quiz-results">
      <h2>{survived ? "Partida completada" : "Te quedaste sin vidas"}</h2>
      <p className="mute">Modo: {difficultyLabels[difficulty]}</p>
      {record?.isNewRecord && <p className="record-notice">Nuevo récord personal: {record.score} puntos.</p>}
      {record && !record.isNewRecord && <p className="mute">Récord personal en {difficultyLabels[difficulty]}: {record.score} puntos.</p>}
      {recordError && <p className="form-error" role="status">{recordError}</p>}
      <div className="stats">
        <div><b>{game.score}</b>puntos</div>
        <div><b>{game.correctAnswers}</b>aciertos</div>
        <div><b>{game.missed.length}</b>fallos</div>
      </div>
      {game.missed.length > 0 ? (
        <>
          <h3>Para repasar</h3>
          <ul className="miss">
            {game.missed.map(question => (
              <li key={question.q}>
                <b>{question.a}</b><br />
                <span>{question.q}</span><br />
                <span className="mute">{question.o[0]}</span>
              </li>
            ))}
          </ul>
        </>
      ) : <p className="mute">Sin ningún fallo. Buen repaso.</p>}
      <div className="quiz-menu-actions">
        <button className="btn" type="button" onClick={startGame}>Jugar otra vez</button>
        <button className="secondary-button" type="button" onClick={onBack}>Cambiar opción</button>
      </div>
    </div>
  );
}

export default App;
