"use client";

import Busy from "@/components/ui/Busy";
import { startNavProgress } from "@/components/ui/NavProgress";
import { createClient } from "@/lib/supabase/client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export default function LogoutButton() {
  const supabase = createClient();
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);

  async function handleLogout() {
    setLeaving(true);
    await supabase.auth.signOut();
    startNavProgress();
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      onClick={handleLogout}
      disabled={leaving}
      className="flex items-center gap-1.5 px-3 py-2 rounded-[4px] text-xs font-medium transition-colors duration-150 cursor-pointer disabled:cursor-wait"
      style={{ color: "#665d50", border: "1.5px solid transparent" }}
      onMouseEnter={(e) => {
        e.currentTarget.style.color = "#1a1714";
        e.currentTarget.style.borderColor = "#e4dfd4";
        e.currentTarget.style.background = "white";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.color = "#665d50";
        e.currentTarget.style.borderColor = "transparent";
        e.currentTarget.style.background = "transparent";
      }}
    >
      {leaving ? <Busy>Logging out…</Busy> : <><LogOut size={13} aria-hidden="true" /> Log out</>}
    </button>
  );
}
