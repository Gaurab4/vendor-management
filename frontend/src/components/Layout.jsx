import { NavLink } from "react-router-dom";
import { Leaf } from "lucide-react";

const tabs = [
  { to: "/", label: "Dashboard" },
  { to: "/vendors", label: "Vendors" },
  { to: "/documents", label: "Documents" },
  { to: "/flags", label: "Flags" },
];

export default function Layout({ children }) {
  return (
    <div className="min-h-screen bg-agave-cream">
      <header className="bg-agave-navy text-white">
        <div className="flex w-full items-center justify-between px-6 py-4 lg:px-10 xl:px-12">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-agave-green/20">
              <Leaf className="h-5 w-5 text-agave-green" strokeWidth={2.5} />
            </span>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">Agave</h1>
              <p className="text-xs text-slate-400">Vendor Management</p>
            </div>
          </div>
          <nav className="hidden items-center gap-1 md:flex">
            {tabs.map((tab) => (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.to === "/"}
                className={({ isActive }) =>
                  `rounded-lg px-4 py-2 text-sm font-medium transition ${
                    isActive ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"
                  }`
                }
              >
                {tab.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <nav className="flex gap-1 overflow-x-auto border-t border-white/10 px-4 py-2 md:hidden">
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.to === "/"}
              className={({ isActive }) =>
                `shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium ${
                  isActive ? "bg-white/10 text-white" : "text-slate-400"
                }`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="w-full px-4 py-8 sm:px-6 lg:px-10 xl:px-12">{children}</main>
    </div>
  );
}
