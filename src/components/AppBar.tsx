import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { Gamepad2, Home, Camera, Menu, X, LogOut, Bookmark, PenLine } from "lucide-react";
import { HeartIcon } from "@/components/CuteIcons";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-context";
import { ProfileAvatar } from "@/features/auth/ProfileAvatar";
import { ProfileMenu } from "@/features/auth/ProfileMenu";
import { profileLook } from "@/features/auth/profile-look";
import { useUnseenRicordaCount } from "@/features/ricorda/api";

const AppBar = () => {
    const location = useLocation();
    const { person, signOut } = useAuth();
    const unseenRicorda = useUnseenRicordaCount(person);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const isActive = (path: string) => location.pathname === path;

    const toggleMobileMenu = () => {
        setIsMobileMenuOpen(!isMobileMenuOpen);
    };

    const closeMobileMenu = () => {
        setIsMobileMenuOpen(false);
    };

    const navItems = [
        { path: "/anniversary", icon: Home, label: "Home", badge: 0 },
        { path: "/games", icon: Gamepad2, label: "Giochi", badge: 0 },
        { path: "/gallery", icon: Camera, label: "Galleria", badge: 0 },
        ...(person === "andrea"
            ? [{ path: "/ricorda", icon: Bookmark, label: "Ricorda", badge: unseenRicorda }]
            : []),
    ];

    return (
        <>
            <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border/40 shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        {/* Logo */}
                        <div className="flex items-center gap-2">
                            <HeartIcon face className="w-8 h-8 animate-heartbeat" />
                            <span className="text-xl font-script font-bold text-primary">
                                Anniversary
                            </span>
                        </div>

                        {/* Desktop Navigation */}
                        <div className="hidden md:flex items-center gap-4">
                            {navItems.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.path}
                                        to={item.path}
                                        className={cn(
                                            "flex items-center gap-2 px-4 py-2 rounded-full transition-all duration-300",
                                            isActive(item.path)
                                                ? "bg-primary text-primary-foreground shadow-md"
                                                : "hover:bg-accent/10 text-foreground/80"
                                        )}
                                    >
                                        <Icon className="w-4 h-4" />
                                        <span className="font-medium">{item.label}</span>
                                        {item.badge > 0 && (
                                            <span
                                                className={cn(
                                                    "rounded-full px-1.5 py-0.5 text-[0.65rem] font-bold leading-none",
                                                    isActive(item.path)
                                                        ? "bg-white text-rose-600"
                                                        : "bg-rose-500 text-white",
                                                )}
                                            >
                                                {item.badge > 9 ? "9+" : item.badge}
                                            </span>
                                        )}
                                    </Link>
                                );
                            })}
                            <ProfileMenu />
                        </div>

                        {/* Mobile Burger Menu Button */}
                        <Button
                            variant="ghost"
                            size="icon"
                            className="relative md:hidden text-primary hover:bg-primary/10"
                            onClick={toggleMobileMenu}
                        >
                            {isMobileMenuOpen ? (
                                <X className="w-6 h-6" />
                            ) : (
                                <Menu className="w-6 h-6" />
                            )}
                            {person === "andrea" && unseenRicorda > 0 && !isMobileMenuOpen && (
                                <span
                                    className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-background"
                                    aria-label={`${unseenRicorda} nuove card Ricorda`}
                                />
                            )}
                        </Button>
                    </div>
                </div>
            </nav>

            {/* Mobile Sidebar Overlay */}
            {isMobileMenuOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 md:hidden animate-fade-in"
                    onClick={closeMobileMenu}
                />
            )}

            {/* Mobile Sidebar */}
            <div
                className={cn(
                    "fixed top-0 right-0 h-full w-64 bg-background border-l border-border shadow-2xl z-50 md:hidden transition-transform duration-300 ease-in-out",
                    isMobileMenuOpen ? "translate-x-0" : "translate-x-full"
                )}
            >
                <div className="flex flex-col h-full">
                    {/* Sidebar Header */}
                    <div className="flex items-center justify-between p-4 border-b border-border">
                        <div className="flex items-center gap-2">
                            <HeartIcon face className="w-7 h-7 animate-heartbeat" />
                            <span className="text-lg font-script font-bold text-primary">
                                Menu
                            </span>
                        </div>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={closeMobileMenu}
                            className="text-primary hover:bg-primary/10"
                        >
                            <X className="w-5 h-5" />
                        </Button>
                    </div>

                    {/* Sidebar Navigation */}
                    <div className="flex-1 overflow-y-auto py-6">
                        <div className="flex flex-col gap-2 px-4">
                            {navItems.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.path}
                                        to={item.path}
                                        onClick={closeMobileMenu}
                                        className={cn(
                                            "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-300",
                                            isActive(item.path)
                                                ? "bg-primary text-primary-foreground shadow-md"
                                                : "hover:bg-accent/10 text-foreground/80"
                                        )}
                                    >
                                        <Icon className="w-5 h-5" />
                                        <span className="flex-1 font-medium text-lg">{item.label}</span>
                                        {item.badge > 0 && (
                                            <span
                                                className={cn(
                                                    "rounded-full px-2 py-0.5 text-xs font-bold leading-none",
                                                    isActive(item.path)
                                                        ? "bg-white text-rose-600"
                                                        : "bg-rose-500 text-white",
                                                )}
                                            >
                                                {item.badge > 9 ? "9+" : item.badge}
                                            </span>
                                        )}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>

                    {/* Sidebar Footer */}
                    <div className="p-4 border-t border-border space-y-4">
                        {person === "ginevra" && (
                            <Link
                                to="/ricorda"
                                onClick={closeMobileMenu}
                                className={cn(
                                    "flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-colors",
                                    isActive("/ricorda")
                                        ? "bg-primary text-primary-foreground shadow-sm"
                                        : "bg-rose-50 text-rose-600 hover:bg-rose-100",
                                )}
                            >
                                <PenLine className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>Card Ricorda per Andrea</span>
                            </Link>
                        )}
                        <div className="flex items-center gap-3 rounded-2xl bg-secondary/60 p-2 pl-3">
                            <ProfileAvatar person={person} className="h-10 w-10 text-xl" />
                            <span className="flex-1 font-cute text-base text-foreground/80">
                                {profileLook(person).name}
                            </span>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    closeMobileMenu();
                                    signOut().catch(() =>
                                        toast.error("Ops amore, non riesco a farti uscire. Riprova tra un attimo 💕"),
                                    );
                                }}
                                className="rounded-full text-primary hover:bg-primary/10"
                            >
                                <LogOut className="w-4 h-4 mr-1" aria-hidden="true" />
                                Esci
                            </Button>
                        </div>
                        <div className="text-center">
                            <p className="text-sm text-muted-foreground">Fatto con</p>
                            <div className="flex items-center justify-center gap-1 mt-1">
                                <HeartIcon className="w-5 h-5 animate-heartbeat" />
                                <span className="text-sm font-medium text-primary">amore</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default AppBar;
