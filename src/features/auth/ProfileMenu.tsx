import { LogOut, PenLine } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "./auth-context";
import { ProfileAvatar } from "./ProfileAvatar";
import { profileLook } from "./profile-look";

/** Menu profilo discreto per l'AppBar: avatar + nome, con "Esci". */
export const ProfileMenu = () => {
  const { person, signOut } = useAuth();
  const navigate = useNavigate();
  const { name } = profileLook(person);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Menu profilo di ${name}`}
          className="flex items-center gap-2 rounded-full border border-border/60 bg-card/70 py-1 pl-1 pr-3 transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <ProfileAvatar person={person} />
          <span className="font-cute text-sm text-foreground/80">{name}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 rounded-2xl">
        <DropdownMenuLabel className="font-cute font-normal">Ciao {name} 💕</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {person === "ginevra" && (
          <>
            <DropdownMenuItem
              onSelect={() => navigate("/ricorda")}
              className="cursor-pointer gap-2 rounded-xl text-rose-600 focus:text-rose-700"
            >
              <PenLine className="h-4 w-4" aria-hidden="true" />
              Card Ricorda per Andrea
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem onSelect={() =>
            signOut().catch(() => toast.error("Ops amore, non riesco a farti uscire. Riprova tra un attimo 💕"))
          } className="cursor-pointer gap-2 rounded-xl">
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Esci
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
