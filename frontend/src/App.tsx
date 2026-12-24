import { lazy, Suspense, useState, useEffect, useCallback, useRef } from "react";
import { Routes, Route, useNavigate, useLocation } from "react-router-dom";
import { GoogleLogin, type CredentialResponse } from '@react-oauth/google';
import Header from "@/components/Header/Header";
import Footer from "@/components/Footer/Footer";
import Blog from "@/components/Blog/Blog";
import Dictionary from "@/components/Dictionary/Dictionary";
import About from "@/components/About/About";
import PostDetail from "@/components/Blog/PostDetail";
import Toast from "@/components/Toast/Toast";
import type { PostSummary, Tag, DictionaryItem, User } from "@/types";
import { api } from "@/services/api";
import ScrollManager from "@/components/common/ScrollManager";
import NotFound from "@/components/common/NotFound";
import { readCache, removeCache, writeCache } from "@/utils/storage";
import { useVisitCounter } from "@/utils/useVisitCounter";
import { useTheme } from "@/components/Theme/ThemeContext";

// Carregado sob demanda: o editor de texto é pesado e só o admin o utiliza
const Admin = lazy(() => import("@/components/Admin/Admin"));

const CACHE = { posts: "bs_posts_v2", tags: "bs_cached_tags", dictionary: "bs_cached_dictionary" };

// Versões anteriores guardavam aqui os posts com imagens embutidas, ocupando vários MB
removeCache("bs_cached_posts");

const REVALIDATE_AFTER_MS = 60_000;

type ToastType = "error" | "success" | "warning" | "info";

const LoadingScreen = () => (
  <div className="flex-1 flex flex-col items-center justify-center p-8 animate-fade-in text-center">
    <div className="w-12 h-12 border-4 border-sky-200 dark:border-sky-900 border-t-sky-500 dark:border-t-sky-500 rounded-full animate-spin mb-6 shadow-md"></div>
    <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2 font-heading">
      Preparando tudo...
    </h2>
    <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md">
      O servidor back-end pode estar hibernando e iniciando no momento. Isso pode levar alguns segundos adicionais. Obrigado pela paciência!
    </p>
  </div>
);

const PermissionDeniedRedirect = ({ onDenied }: { onDenied: () => void }) => {
  useEffect(() => {
    onDenied();
  }, [onDenied]);
  return null;
};

function AdminLogin({ onLoginSuccess }: { onLoginSuccess: (user: User, token: string) => void }) {
  const { theme } = useTheme();
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSuccess = async (credentialResponse: CredentialResponse) => {
    if (credentialResponse.credential) {
      try {
        const result = await api.loginGoogle(credentialResponse.credential);
        onLoginSuccess(result.user, result.access_token);
      } catch (error) {
        console.error("Erro ao autenticar no backend:", error);
        setError("Não foi possível entrar. Tente novamente.");
      }
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="flex flex-col items-center gap-6 animate-fade-in">
        <div className="text-center">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2 font-heading">Área Administrativa</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Faça login para continuar.</p>
        </div>
        <GoogleLogin
          onSuccess={handleGoogleSuccess}
          onError={() => setError("O login com o Google falhou. Tente novamente.")}
          theme={theme === 'dark' ? 'filled_black' : 'outline'}
          shape="rectangular"
          text="signin_with"
        />
        {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
      </div>
    </div>
  );
}

function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [posts, setPosts] = useState<PostSummary[]>(() => readCache(CACHE.posts, []));
  const [tags, setTags] = useState<Tag[]>(() => readCache(CACHE.tags, []));
  const [dictionaryItems, setDictionaryItems] = useState<DictionaryItem[]>(() => readCache(CACHE.dictionary, []));

  const [user, setUser] = useState<User | null>(() => readCache("user", null));
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("authToken"));

  const [isLoading, setIsLoading] = useState<boolean>(posts.length === 0);
  const [loadFailed, setLoadFailed] = useState(false);

  const [toast, setToast] = useState<{ id: number; message: string; type: ToastType } | null>(null);

  useVisitCounter(location.pathname, user?.is_admin ?? false);

  const knownPostsRef = useRef<PostSummary[]>(posts);
  const lastFetchRef = useRef<number>(0);

  const showToast = useCallback((message: string, type: ToastType = "warning") => {
    setToast({ id: Date.now(), message, type });
  }, []);
  const closeToast = useCallback(() => setToast(null), []);

  const handleLoginSuccess = (userData: User, rawToken: string) => {
    setUser(userData);
    setToken(rawToken);
    writeCache("user", userData);
    localStorage.setItem("authToken", rawToken);
  };

  // Remove só os dados do login: tema, caches e o rascunho em andamento continuam salvos
  const clearSession = useCallback(() => {
    setUser(null);
    setToken(null);
    removeCache("user");
    removeCache("authToken");
  }, []);

  const handleLogout = () => {
    clearSession();
    navigate("/");
  };

  // Continua em /admin, que passa a mostrar o login; ao entrar, o rascunho é recuperado
  const handleSessionExpired = useCallback(() => {
    clearSession();
    showToast("Sua sessão expirou. Entre novamente: o que você escreveu está salvo.", "warning");
  }, [clearSession, showToast]);

  const handlePermissionDenied = useCallback(() => {
    navigate("/");
    showToast("Você não tem permissão para acessar a área administrativa.", "warning");
  }, [navigate, showToast]);

  const fetchPosts = useCallback(async (announceNew = true) => {
    lastFetchRef.current = Date.now();
    try {
      const [postsData, tagsData] = await Promise.all([api.getPosts(), api.getTags()]);
      const known = knownPostsRef.current;

      if (JSON.stringify(postsData) !== JSON.stringify(known)) {
        const knownIds = new Set(known.map((p) => p.id));
        // Na primeira visita tudo seria "novo", então não há o que anunciar
        if (announceNew && known.length > 0 && postsData.some((p) => !knownIds.has(p.id))) {
          showToast("Novo artigo publicado!", "info");
        }
        knownPostsRef.current = postsData;
        setPosts(postsData);
        writeCache(CACHE.posts, postsData);
      }
      setTags(tagsData);
      writeCache(CACHE.tags, tagsData);
      setLoadFailed(false);
    } catch (err) {
      console.error("Erro ao buscar posts:", err);
      setLoadFailed(true);
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  const fetchDictionary = useCallback(async () => {
    try {
      const data = await api.getDictionaryItems();
      setDictionaryItems((current) => (JSON.stringify(current) === JSON.stringify(data) ? current : data));
      writeCache(CACHE.dictionary, data);
    } catch (err) {
      console.error("Erro ao buscar o dicionário:", err);
    }
  }, []);

  // Busca ao abrir o site e, depois, só quando os dados já têm algum tempo
  useEffect(() => {
    const revalidate = () => {
      if (Date.now() - lastFetchRef.current < REVALIDATE_AFTER_MS) return;
      fetchPosts();
      fetchDictionary();
    };

    revalidate();
    window.addEventListener("focus", revalidate);
    return () => window.removeEventListener("focus", revalidate);
  }, [location.pathname, fetchPosts, fetchDictionary]);

  const refreshData = useCallback(async () => {
    await Promise.all([fetchPosts(false), fetchDictionary()]);
  }, [fetchPosts, fetchDictionary]);

  return (
    <div className="flex flex-col min-h-screen">
      <ScrollManager />
      <Header user={user} onLogout={handleLogout} />

      <Routes>
        <Route path="/" element={
          isLoading ? (
            <LoadingScreen />
          ) : loadFailed && posts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 text-sm">
              <p className="text-red-500">Erro ao carregar os artigos.</p>
              <button onClick={() => fetchPosts()} className="text-sky-blue font-medium cursor-pointer">Tentar novamente</button>
            </div>
          ) : (
            <Blog key={location.state?.blogKey ?? "blog"} posts={posts} tags={tags} />
          )
        } />

        <Route path="/post/:postRef" element={
          <PostDetail posts={posts} dictionaryItems={dictionaryItems} adminToken={user?.is_admin ? token : null} />
        } />

        <Route path="/dicionario" element={<Dictionary items={dictionaryItems} />} />
        <Route path="/sobre" element={<About />} />

        <Route path="/admin" element={
          user && token ? (
            user.is_admin ? (
              <Suspense fallback={<LoadingScreen />}>
                <Admin
                  token={token}
                  tags={tags}
                  dictionaryItems={dictionaryItems}
                  refreshData={refreshData}
                  showToast={showToast}
                  onSessionExpired={handleSessionExpired}
                  onPermissionDenied={handlePermissionDenied}
                />
              </Suspense>
            ) : (
              <PermissionDeniedRedirect onDenied={handlePermissionDenied} />
            )
          ) : (
            <AdminLogin onLoginSuccess={handleLoginSuccess} />
          )
        } />

        <Route path="*" element={<NotFound />} />
      </Routes>

      <Footer />

      {toast && <Toast key={toast.id} message={toast.message} type={toast.type} onClose={closeToast} />}
    </div>
  );
}

export default App;
