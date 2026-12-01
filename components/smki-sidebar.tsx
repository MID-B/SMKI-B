"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Text } from "@/components/language";

const FONT_HEADING = "'Poppins', sans-serif";
const FONT_BODY = "'Inter', sans-serif";

interface SmkiSidebarProps {
  activeMenu: "dashboard" | "account-maintains" | "log-activity";
  isSidebarOpen: boolean;
  setIsSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onLogout: () => void;
}

export default function SmkiSidebar({
  activeMenu,
  isSidebarOpen,
  setIsSidebarOpen,
  onLogout,
}: SmkiSidebarProps) {
  const router = useRouter();
  const [isSmkiOpen, setIsSmkiOpen] = useState(true);

  const goTo = (path: string) => {
    router.push(path);
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  return (
    <>
      {isSidebarOpen && (
        <div
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-[2px] md:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 md:static md:z-auto h-screen shrink-0 bg-[#0f2038] text-white flex flex-col box-border overflow-hidden transition-all duration-300 ease-in-out ${
          isSidebarOpen
            ? "w-[250px] px-4 py-6 translate-x-0"
            : "w-0 p-0 -translate-x-full md:translate-x-0"
        }`}
        style={{ fontFamily: FONT_BODY }}
      >
        {isSidebarOpen && (
          <div className="flex flex-col h-full w-full overflow-hidden">
            <div className="flex items-center justify-between pb-[18px] border-b border-white/10 whitespace-nowrap">
              <div className="flex items-center gap-2.5">
                <img
                  src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Logo-ANDIMA-wzx4gpZx20EFE5IYcH3jqabixELIo3.png"
                  alt="Logo ANDIMA"
                  className="w-9 h-9 object-contain shrink-0"
                />
                <div>
                  <div
                    className="text-white text-[15px] font-extrabold tracking-wide leading-tight"
                    style={{ fontFamily: FONT_HEADING }}
                  >
                    ANDIMA
                  </div>
                  <div className="text-slate-400 text-[11px] mt-0.5">
                    <Text>Logistics Suite</Text>
                  </div>
                </div>
              </div>
            </div>

            <nav className="flex flex-col gap-2 flex-1 mt-5">
              <div>
                <button
                  type="button"
                  onClick={() => setIsSmkiOpen(!isSmkiOpen)}
                  className="w-full h-[42px] px-3.5 border-0 rounded-[10px] bg-[#0550D7] text-white flex items-center justify-between text-sm font-bold cursor-pointer"
                  style={{ fontFamily: FONT_HEADING }}
                >
                  <span>SMKI</span>
                  <span>{isSmkiOpen ? "▾" : "▸"}</span>
                </button>

                {isSmkiOpen && (
                  <div className="relative mt-3 pl-4">
                    <div className="absolute left-1.5 top-1 bottom-1 w-[1px] bg-white/20" />
                    <div className="flex flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => goTo("/smki/dashboard")}
                        style={{
                          paddingLeft: activeMenu === "dashboard" ? "14px" : "28px",
                          backgroundColor: activeMenu === "dashboard" ? "#B0C6D4" : "transparent",
                          color: activeMenu === "dashboard" ? "#334155" : "#ffffff",
                          fontWeight: activeMenu === "dashboard" ? 600 : 500,
                        }}
                        className="w-full py-2 pr-3.5 border-0 rounded-xl flex items-center gap-2.5 text-[13px] cursor-pointer text-left"
                      >
                        {activeMenu === "dashboard" && (
                          <span className="w-2 h-2 rounded-full bg-[#0D9488] shrink-0" />
                        )}
                        <span><Text>Dashboard</Text></span>
                      </button>

                      <button
                        type="button"
                        onClick={() => goTo("/smki/account-maintain")}
                        style={{
                          paddingLeft: activeMenu === "account-maintains" ? "14px" : "28px",
                          backgroundColor:
                            activeMenu === "account-maintains" ? "#B0C6D4" : "transparent",
                          color: activeMenu === "account-maintains" ? "#334155" : "#ffffff",
                          fontWeight: activeMenu === "account-maintains" ? 600 : 500,
                        }}
                        className="w-full py-2 pr-3.5 border-0 rounded-xl flex items-center gap-2.5 text-[13px] cursor-pointer text-left"
                      >
                        {activeMenu === "account-maintains" && (
                          <span className="w-2 h-2 rounded-full bg-[#0D9488] shrink-0" />
                        )}
                        <span><Text>Account Maintains</Text></span>
                      </button>

                      <button
                        type="button"
                        onClick={() => goTo("/smki/dashboard?tab=log-activity")}
                        style={{
                          paddingLeft: activeMenu === "log-activity" ? "14px" : "28px",
                          backgroundColor: activeMenu === "log-activity" ? "#B0C6D4" : "transparent",
                          color: activeMenu === "log-activity" ? "#334155" : "#ffffff",
                          fontWeight: activeMenu === "log-activity" ? 600 : 500,
                        }}
                        className="w-full py-2 pr-3.5 border-0 rounded-xl flex items-center gap-2.5 text-[13px] cursor-pointer text-left"
                      >
                        {activeMenu === "log-activity" && (
                          <span className="w-2 h-2 rounded-full bg-[#0D9488] shrink-0" />
                        )}
                        <span><Text>Log Activity</Text></span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </nav>

            <button
              type="button"
              onClick={onLogout}
              className="w-full h-11 rounded-[22px] border-2 border-[#f43f5e] bg-transparent text-[#f43f5e] flex items-center justify-center cursor-pointer text-[15px] font-bold mt-auto"
              style={{ fontFamily: FONT_HEADING }}
            >
              <Text>Logout</Text>
            </button>
          </div>
        )}
      </aside>
    </>
  );
}