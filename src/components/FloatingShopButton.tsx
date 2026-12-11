import { Link } from "react-router-dom";
import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { floatingShopContent as c } from "@/content/siteContent";

export const FloatingShopButton = () => {
  if (!c.show) return null;

  return (
    <Button
      asChild
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-40 h-20 w-20 flex-col gap-1 rounded-full border border-primary-foreground/20 p-2 text-xs leading-tight md:left-6"
    >
      <Link to={c.link} aria-label={c.label}>
        <ShoppingBag aria-hidden="true" />
        <span className="whitespace-normal text-center">{c.label}</span>
      </Link>
    </Button>
  );
};