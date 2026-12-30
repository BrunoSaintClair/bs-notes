import { FaGithub, FaLinkedin, FaRss } from "react-icons/fa";

const LINKS = [
  { label: "Assinar por RSS", href: `${import.meta.env.VITE_API_URL ?? ""}/rss.xml`, icon: FaRss, external: false },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/bruno-saint-clair", icon: FaLinkedin, external: true },
  { label: "GitHub", href: "https://github.com/BrunoSaintClair", icon: FaGithub, external: true },
];

const Footer = () => (
  <footer className="border-t border-line px-4 py-4 sm:px-6">
    <div className="mx-auto flex max-w-[1120px] items-center justify-between">
      <p className="text-[0.8125rem] text-muted">&copy; {new Date().getFullYear()} Bruno Saint Clair.</p>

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
