import { useAuth } from "@/context/AuthContext";
import { useWorkspaceModeStore } from "@/stores/workspaceModeStore";
import { canAccessVendorDashboard, normalizeVendorStatus } from "@/types/vendor";
import { useEffect } from "react";

/**
 * Reads the saved side, buying or selling, and takes selling away from someone
 * who may no longer sell. Only once it is known who they are: the choice is
 * saved, and an answer still on its way is not a no. Logging out resets it.
 */
export default function WorkspaceModeHydrator() {
  const { user, isHydrating } = useAuth();
  const hydrate = useWorkspaceModeStore((state) => state.hydrate);
  const hydrated = useWorkspaceModeStore((state) => state.hydrated);
  const mode = useWorkspaceModeStore((state) => state.mode);
  const setMode = useWorkspaceModeStore((state) => state.setMode);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (isHydrating || !hydrated || !user || mode !== "sell_only") return;
    const maySell = canAccessVendorDashboard(user.roles, normalizeVendorStatus(user.vendorStatus, user.roles));
    if (!maySell) void setMode("shop_and_sell");
  }, [hydrated, isHydrating, mode, setMode, user]);

  return null;
}
