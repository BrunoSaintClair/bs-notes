import { Link, useLocation } from 'react-router-dom';
import type { User } from '@/types';
import { useTheme } from '@/components/Theme/ThemeContext';
import { FiSun, FiMoon } from 'react-icons/fi';

const Header = ({ user }: { user: User | null }) => {
    const location = useLocation();
    const { theme, toggleTheme } = useTheme();

    // Valor novo a cada navegação: clicar em "Blog" limpa busca e filtros (ver key em App.tsx)
    const blogState = { blogKey: location.key };

    const navLinks = [
        { label: "Blog", path: "/", active: location.pathname === "/" },
        { label: "Dicionário", path: "/dicionario", active: location.pathname.startsWith("/dicionario") },
        { label: "Sobre", path: "/sobre", active: location.pathname.startsWith("/sobre") },
        ...(user?.is_admin
            ? [{ label: "Admin", path: "/admin", active: location.pathname.startsWith("/admin") }]
            : []),
    ];

    return (
        <header className="sticky top-0 z-40 border-b border-line bg-bar/85 px-4 py-3 backdrop-blur-xl sm:px-6">
            <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-2">
                <Link to="/" state={blogState} className="shrink-0 font-heading text-[1.0625rem] font-extrabold tracking-tight transition-colors duration-150 hover:text-accent sm:text-xl">
                    BS Notes
                </Link>

                <div className="flex min-w-0 items-center sm:gap-1">
                    <nav aria-label="Principal" className="flex min-w-0 items-center overflow-x-auto [scrollbar-width:none] sm:gap-1">
                        {navLinks.map(link => (
                            <Link
                                key={link.path}
                                to={link.path}
                                state={blogState}
                                aria-current={link.active ? "page" : undefined}
                                className={`rounded-lg px-1.5 py-2 text-[0.8125rem] font-medium transition-colors duration-150 sm:px-3.5 sm:text-sm ${
                                    link.active ? "bg-accent-soft text-accent" : "text-muted hover:text-ink"
                                }`}
                            >
                                {link.label}
                            </Link>
                        ))}
                    </nav>

                    <button
                        type="button"
                        onClick={toggleTheme}
                        className="icon-btn"
                        aria-label={theme === 'dark' ? "Ativar tema claro" : "Ativar tema escuro"}
                        title={theme === 'dark' ? "Ativar tema claro" : "Ativar tema escuro"}
                    >
                        {theme === 'dark' ? <FiSun className="size-[18px]" /> : <FiMoon className="size-[18px]" />}
                    </button>
                </div>
            </div>
        </header>
    );
};

export default Header;
