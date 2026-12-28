"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { ThemeTabs } from "@/components/theme/theme-toggle";
import { Dropdown, MenuDivider, MenuItem } from "@/components/ui/dropdown";
import { toast } from "@/lib/toast";
import { useUser } from "./user-context";

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function AccountMenu() {
  const user = useUser();
  const router = useRouter();

  const onLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("Signed out");
    router.push("/login");
    router.refresh();
  };

  return (
    <Dropdown
      label="Account menu"
      place="bottom-end"
      className="w-72"
      buttonClassName="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-brass text-sm font-semibold text-brass-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-text"
      button={getInitials(user.name)}
    >
      <li className="min-w-0 px-3 pt-2 pb-1">
        <p className="truncate text-sm font-medium">{user.name}</p>
        <p className="truncate text-xs text-muted">{user.email}</p>
      </li>
      <MenuDivider />
      <li className="menu-title">Appearance</li>
      <li className="px-1 pb-1">
        <ThemeTabs className="w-full" />
      </li>
      <MenuDivider />
      <MenuItem icon={LogOut} onClick={onLogout}>
        Sign out
      </MenuItem>
    </Dropdown>
  );
}
