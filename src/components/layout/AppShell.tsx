import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import UndoToast from "../ui/UndoToast";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function AppShell() {
  const location = useLocation();
  const [mobileMenu, setMobileMenu] = useState(false);

  return (
    <div className="app-bg min-h-screen flex font-body">
      <Sidebar mobileOpen={mobileMenu} onCloseMobile={() => setMobileMenu(false)} />
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar onMenu={() => setMobileMenu(true)} />
        <main className="flex-1 px-4 md:px-6 py-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <UndoToast />
    </div>
  );
}
