import { cn } from "@/lib/utils";
import type { Person } from "./people";
import { profileLook } from "./profile-look";

interface ProfileAvatarProps {
  person: Person | null;
  className?: string;
}

/** Emoji del profilo in un cerchio con il suo gradiente. */
export const ProfileAvatar = ({ person, className }: ProfileAvatarProps) => {
  const look = profileLook(person);
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br text-base leading-none shadow-sm",
        look.gradient,
        className,
      )}
    >
      {look.emoji}
    </span>
  );
};
