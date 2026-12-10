/* SOCIAL ICONS — the links come from `socialLinks` in src/content/siteContent.ts.
 * Links still set to "to be added" are hidden automatically. */
import { FaInstagram, FaTiktok, FaFacebookF, FaLinkedinIn, FaYoutube, FaWhatsapp } from "react-icons/fa";
import { socialLinks } from "@/content/siteContent";
import { cn } from "@/lib/utils";

const icons = {
  instagram: FaInstagram,
  tiktok: FaTiktok,
  facebook: FaFacebookF,
  linkedin: FaLinkedinIn,
  youtube: FaYoutube,
  whatsapp: FaWhatsapp,
};

/** True when a value has been filled in (not blank and not "to be added"). */
export const isFilled = (value: string) => !!value.trim() && value.trim().toLowerCase() !== "to be added";

export const SocialIcons = ({ className, tone = "default" }: { className?: string; tone?: "default" | "inverse" }) => {
  const links = socialLinks.filter((l) => isFilled(l.url));
  if (!links.length) return null;
  return (
    <ul className={cn("flex flex-wrap gap-3", className)}>
      {links.map(({ platform, label, url }) => {
        const Icon = icons[platform];
        return (
          <li key={platform}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              title={label}
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-full border transition-colors duration-300",
                tone === "inverse"
                  ? "border-background/20 text-background/70 hover:bg-background hover:text-foreground"
                  : "border-border text-foreground hover:bg-foreground hover:text-background",
              )}
            >
              <Icon className="h-4 w-4" />
            </a>
          </li>
        );
      })}
    </ul>
  );
};
