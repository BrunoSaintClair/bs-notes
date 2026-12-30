import { FaGithub, FaLinkedin, FaRss } from "react-icons/fa";

const LINKS = [
  { label: "Assinar por RSS", href: `${import.meta.env.VITE_API_URL ?? ""}/rss.xml`, icon: FaRss, external: false },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/bruno-saint-clair", icon: FaLinkedin, external: true },
  { label: "GitHub", href: "https://github.com/BrunoSaintClair", icon: FaGithub, external: true },
];

/** `onLogout` só existe para quem está com a conta aberta. */
const Footer = ({ onLogout }: { onLogout?: () => void }) => (
  <footer className="border-t border-line px-4 py-4 sm:px-6">
    <div className="mx-auto flex max-w-[1120px] items-center justify-between">
      <div className="flex flex-wrap items-center gap-x-4 text-[0.8125rem] text-muted">
        <p>&copy; {new Date().getFullYear()} Bruno Saint Clair.</p>
        {onLogout && (
          <button type="button" onClick={onLogout} className="py-1 transition-colors duration-150 hover:text-ink">Sair da conta</button>
        )}
      </div>

      <div className="flex">
        {LINKS.map(({ label, href, icon: Icon, external }) => (
          <a
            key={label}
            href={href}
            {...(external && { target: "_blank", rel: "noopener noreferrer" })}
            aria-label={label}
            title={label}
            className="icon-btn"
          >
            <Icon className="size-[18px]" />
          </a>
        ))}
      </div>
    </div>
  </footer>
);

export default Footer;
