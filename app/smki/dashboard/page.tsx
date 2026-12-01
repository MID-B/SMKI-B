"use client";

import React, { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Text, LanguageSwitcher, useUiText, getUiText } from "@/components/language";
import ProfileContent from "@/components/profile/ProfileContent";
import LogActivity from "@/app/smki/log-activity";
import SmkiSidebar from "@/components/smki-sidebar";
import { supabase } from "@/lib/supabaseClient";
import { isITProfile, IT_ONLY_MESSAGE, loadSmkiProfile } from "@/lib/smki-access";
import { logoutWithActivity, trackActivity } from "@/query/activity";

const FONT_HEADING = "'Poppins', sans-serif";
const FONT_BODY = "'Inter', sans-serif";

const DEPARTMENT_OPTIONS = [
  "Human Capital & Culture",
  "Information Technology",
  "Finance, Accounting & Tax",
  "Commercial & Customer Success",
];

const DEPARTMENT_UUID_MAP: Record<string, string> = {
  "Human Capital & Culture": "6e116b24-22fe-4b8f-be7e-2159b99022bd",
  "Information Technology": "8113ab6f-d5cc-4c94-bbf6-e08047931fab",
  "Finance, Accounting & Tax": "1653db5f-2b64-418f-b28b-68cb7b9dae8e",
  "Commercial & Customer Success": "97ac5d35-5da2-4f5d-9d36-78500f403cc7",
};

const UUID_DEPARTMENT_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(DEPARTMENT_UUID_MAP).map(([k, v]) => [v, k])
);

const POSITION_UUID_MAP: Record<string, string> = {
  "Director": "4acac2d4-8441-4cd8-bcd3-cf3ce4ca0ee0",
  "HR Manager": "446c8f5a-e923-4668-924d-75e28002fa03",
  "Associate Officer": "7f6c629b-2300-4229-8c24-9df137c3cff2",
  "Information Technology": "265c9357-105c-437c-a244-6897122f17c1",
  "Accounting Associate": "8669bd7b-bad6-497e-8bbd-39039949224a",
  "Manager of Accounting": "8b14d133-0c6c-4867-a807-373cf462e5fe",
  "Cash Manager": "4b7c8e36-f133-4e2b-9b98-c1a1554d1545",
  "Tax Manager": "67a8e1ba-daa7-4230-9c82-8dfef7e8fd15",
  "Tax Associate": "44f4f4b2-edb9-46c8-933d-9c0dc0fd3646",
  "Cash Associate": "a8be934a-5d25-46cc-94c7-3be79e3ba035",
  "Sales Administration Associate": "ba43f1eb-7e99-4a85-8471-9d3e54e526b9",
  "Sales Executive": "bc015ef6-0515-4875-a15d-0f38dbf3d2c3",
  "Manager of Customer Success": "48e90a83-86bd-4bd9-8b34-0fe7da11cc18",
  "Field Agent": "2f1901c6-0617-45ba-852f-9556ed957f21",
  "Director of Finance, Accounting & Digital": "69530b28-b35f-4559-afe5-72c0dde0110d",
};

const UUID_POSITION_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(POSITION_UUID_MAP).map(([name, uuid]) => [uuid, name])
);

const VALID_POSITION_DEPARTMENTS: Record<string, string> = {
  "HR Manager": "Human Capital & Culture",
  "Associate Officer": "Human Capital & Culture",
  "Information Technology": "Information Technology",
  "Accounting Associate": "Finance, Accounting & Tax",
  "Manager of Accounting": "Finance, Accounting & Tax",
  "Cash Manager": "Finance, Accounting & Tax",
  "Tax Manager": "Finance, Accounting & Tax",
  "Tax Associate": "Finance, Accounting & Tax",
  "Cash Associate": "Finance, Accounting & Tax",
  "Director of Finance, Accounting & Digital": "Finance, Accounting & Tax",
  "Sales Administration Associate": "Finance, Accounting & Tax",
  "Sales Executive": "Commercial & Customer Success",
  "Manager of Customer Success": "Commercial & Customer Success",
  "Field Agent": "Commercial & Customer Success",
};

const DIRECTOR_DEPARTMENTS = [
  "Human Capital & Culture",
  "Finance, Accounting & Tax",
  "Commercial & Customer Success",
];

const DEPARTMENT_CARD_CONFIG: Record<
  string,
  { shortCode: string; dotColor: string; badgeBg: string; badgeText: string }
> = {
  "Human Capital & Culture": {
    shortCode: "HRMS",
    dotColor: "#8057E8",
    badgeBg: "#F3E8FF",
    badgeText: "#6B21A8",
  },
  "Commercial & Customer Success": {
    shortCode: "CRM",
    dotColor: "#3B6FF5",
    badgeBg: "#DBEAFE",
    badgeText: "#1D4ED8",
  },
  "Finance, Accounting & Tax": {
    shortCode: "CCR",
    dotColor: "#18C7C0",
    badgeBg: "#CCFBF1",
    badgeText: "#0F766E",
  },
  "Information Technology": {
    shortCode: "IT",
    dotColor: "#7C3AED",
    badgeBg: "#EDE9FE",
    badgeText: "#6D28D9",
  },
};

function resolveDepartment(positionTitle: string, rawDept?: string | null): string {
  const trimmedPos = (positionTitle || "").trim();
  const matchedPos = Object.keys(VALID_POSITION_DEPARTMENTS).find(
    (k) => k.toLowerCase() === trimmedPos.toLowerCase()
  );
  if (matchedPos) return VALID_POSITION_DEPARTMENTS[matchedPos];

  if (rawDept) {
    if (UUID_DEPARTMENT_MAP[rawDept]) return UUID_DEPARTMENT_MAP[rawDept];
    const matchedDept = DEPARTMENT_OPTIONS.find(
      (d) => d.toLowerCase() === rawDept.trim().toLowerCase()
    );
    if (matchedDept) return matchedDept;
  }

  if (trimmedPos.toLowerCase() === "director") return DIRECTOR_DEPARTMENTS[0];
  return "Human Capital & Culture";
}

type AcceptedEmployee = {
  id: string;
  employeeCode: string;
  fullName: string;
  personalEmail: string;
  phoneNumber: string;
  positionTitle: string;
  department: string;
  employmentStatus: "Probation" | "Permanent";
};

type AccountHistoryItem = {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  department: string;
  position: string;
  isActive: boolean;
  createdAt?: string;
};

function SmkiDashboardInner() {
  const t = useUiText();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [currentUserFullName, setCurrentUserFullName] = useState("Loading...");
  const [successMessage, setSuccessMessage] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  const [acceptedEmployees, setAcceptedEmployees] = useState<AcceptedEmployee[]>([]);
  const [historyAccounts, setHistoryAccounts] = useState<AccountHistoryItem[]>([]);
  const [historyDeptFilter, setHistoryDeptFilter] = useState("All");
  const [historySearch, setHistorySearch] = useState("");

  // Modal buat akun
  const [selectedCandidate, setSelectedCandidate] = useState<AcceptedEmployee | null>(null);
  const [accountEmail, setAccountEmail] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [formErrors, setFormErrors] = useState<{
    email?: string;
    password?: string;
    general?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const tabParam = searchParams.get("tab");
  const subView =
    tabParam === "profile"
      ? "profile"
      : tabParam === "log-activity" || tabParam === "log-login"
      ? "log-activity"
      : "dashboard";

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      if (window.innerWidth >= 768) setIsSidebarOpen(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const notify = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(""), 5000);
  };

  const fetchDashboardData = async () => {
    const { data: regData } = await supabase
      .from("b2_register")
      .select("id, employee_id, full_name, email, departement_id, position_id, is_active, created_at")
      .order("created_at", { ascending: false });

    const mappedHistory: AccountHistoryItem[] = (regData || []).map((item) => ({
      id: item.id || item.employee_id,
      employeeId: item.employee_id || "EMP-000",
      name: item.full_name || "Karyawan",
      email: item.email || "",
      department: UUID_DEPARTMENT_MAP[item.departement_id] || "Information Technology",
      position: UUID_POSITION_MAP[item.position_id] || "Information Technology",
      isActive: item.is_active !== false,
      createdAt: item.created_at,
    }));

    setHistoryAccounts(mappedHistory);

    const registeredNames = new Set(mappedHistory.map((e) => e.name.trim().toLowerCase()));
    const registeredCodes = new Set(mappedHistory.map((e) => e.employeeId.trim().toLowerCase()));

    const { data: accData } = await supabase.from("d2_accepted_employees").select("*");

    const mappedAccepted: AcceptedEmployee[] = (accData || [])
      .filter((item) => {
        const nameKey = (item.full_name || "").trim().toLowerCase();
        const codeKey = (item.employee_id || item.employee_code || "").trim().toLowerCase();
        if (codeKey && registeredCodes.has(codeKey)) return false;
        if (nameKey && registeredNames.has(nameKey)) return false;
        return true;
      })
      .map((item, idx: number) => {
        const rawPos = item.position_title || item.position || "Associate Officer";
        return {
          id: String(item.id ?? idx),
          employeeCode:
            item.employee_id ||
            item.employee_code ||
            `EMP-${new Date().getFullYear()}-${String(idx + 1).padStart(3, "0")}`,
          fullName: item.full_name || "Kandidat Baru",
          personalEmail: item.email || "-",
          phoneNumber: item.phone_number || item.phone || "-",
          positionTitle: rawPos,
          department: resolveDepartment(
            rawPos,
            item.department || item.departement || item.departement_id
          ),
          employmentStatus: item.employment_status === "Permanent" ? "Permanent" : "Probation",
        };
      });

    setAcceptedEmployees(mappedAccepted);
  };

  useEffect(() => {
    const checkAccess = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.push("/login");
        return;
      }

      let userData;
      try { userData = await loadSmkiProfile(supabase, session.user.id); }
      catch { router.replace('/login?error=profile_check'); return; }
      if (!isITProfile(userData) || !userData) {
        alert(getUiText(IT_ONLY_MESSAGE));
        await supabase.auth.signOut({ scope: 'local' });
        router.replace('/login?error=it_only');
        return;
      }

      if (userData.full_name) {
        setCurrentUserFullName(userData.full_name.trim().split(" ")[0]);
      }

      await fetchDashboardData();
      setIsLoading(false);
    };

    checkAccess();
  }, [router]);

  useEffect(() => {
    const getLocalDateString = () => {
      const now = new Date();
      return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
        now.getDate()
      ).padStart(2, "0")}`;
    };
    const initialDate = getLocalDateString();
    const interval = setInterval(async () => {
      if (getLocalDateString() !== initialDate) {
        clearInterval(interval);
        await logoutWithActivity("Sesi berakhir karena hari berganti.");
        router.push("/login?reason=day_changed");
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [router]);

  async function handleLogout() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await logoutWithActivity('Keluar dari aplikasi SMKI.', 'local');
      sessionStorage.removeItem('tab-auth');
      localStorage.removeItem('last_login_date');
    } finally {
      router.replace('/login');
      router.refresh();
    }
  }

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetchDashboardData();
      notify("Data karyawan baru dari HRMS berhasil diperbarui.");
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleOpenBuatAkun = (cand: AcceptedEmployee) => {
    setSelectedCandidate(cand);
    const suggested = cand.fullName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .split(/\s+/)
      .slice(0, 2)
      .join(".");
    setAccountEmail(suggested ? `${suggested}@andima.co.id` : "");
    setAccountPassword("");
    setFormErrors({});
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCandidate || isSubmitting) return;

    const errors: { email?: string; password?: string; general?: string } = {};
    const trimmedEmail = accountEmail.trim().toLowerCase();
    const trimmedPass = accountPassword.trim();

    if (!trimmedEmail) {
      errors.email = "Email perusahaan wajib diisi.";
    } else if (!trimmedEmail.includes("@andima.co.id") || !/^[^\s@]+@andima\.co\.id$/.test(trimmedEmail)) {
      errors.email = "Email harus menggunakan domain @andima.co.id.";
    } else if (trimmedEmail.length > 30) {
      errors.email = "Email maksimal 30 karakter.";
    }

    if (!trimmedPass) {
      errors.password = "Password wajib diisi.";
    } else if (trimmedPass.length <= 8 || trimmedPass.length >= 15) {
      errors.password = "Password harus lebih dari 8 karakter dan kurang dari 15 karakter.";
    } else {
      const passwordRegex = /^(?=.*[a-zA-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).+$/;
      if (!passwordRegex.test(trimmedPass)) {
        errors.password = "Password harus mengombinasikan huruf, angka, dan karakter spesial.";
      }
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setIsSubmitting(true);
    setFormErrors({});

    try {
      const deptUuid =
        DEPARTMENT_UUID_MAP[selectedCandidate.department] ||
        DEPARTMENT_UUID_MAP["Human Capital & Culture"];
      const matchedPos = Object.keys(POSITION_UUID_MAP).find(
        (k) => k.toLowerCase() === selectedCandidate.positionTitle.trim().toLowerCase()
      );
      const posUuid = matchedPos
        ? POSITION_UUID_MAP[matchedPos]
        : POSITION_UUID_MAP["Associate Officer"];

      const { error } = await supabase.from("b2_register").insert({
        employee_id: selectedCandidate.employeeCode,
        full_name: selectedCandidate.fullName.trim(),
        email: trimmedEmail,
        phone: selectedCandidate.phoneNumber.replace(/[^\d]/g, "") || selectedCandidate.phoneNumber,
        departement_id: deptUuid,
        position_id: posUuid,
        employment_status: selectedCandidate.employmentStatus,
        password: trimmedPass,
        is_active: true,
      });

      if (error) {
        setFormErrors({ general: "Gagal membuat akun di database: " + error.message });
        setIsSubmitting(false);
        return;
      }

      await trackActivity(
        "Create",
        `Membuat akun karyawan baru ${selectedCandidate.fullName} (${trimmedEmail}).`
      );

      await fetchDashboardData();
      notify(`Akun ${selectedCandidate.fullName} (${trimmedEmail}) berhasil dibuat.`);
      setSelectedCandidate(null);
    } catch {
      setFormErrors({ general: "Terjadi kesalahan sistem saat membuat akun." });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="h-screen w-screen bg-[#07111f] text-white flex items-center justify-center" style={{ fontFamily: FONT_HEADING }}>
        <Text>Loading Dashboard IT...</Text>
      </div>
    );
  }

  const deptColumns = [
    "Human Capital & Culture",
    "Finance, Accounting & Tax",
    "Commercial & Customer Success",
    ...(acceptedEmployees.some((e) => e.department === "Information Technology")
      ? ["Information Technology"]
      : []),
  ];

  const filteredHistory = historyAccounts.filter((item) => {
    const matchDept =
      historyDeptFilter === "All" ||
      item.department.toLowerCase() === historyDeptFilter.toLowerCase();
    const q = historySearch.trim().toLowerCase();
    const matchQuery =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.employeeId.toLowerCase().includes(q) ||
      item.email.toLowerCase().includes(q) ||
      item.position.toLowerCase().includes(q);
    return matchDept && matchQuery;
  });

  const compactHistory = filteredHistory.slice(0, 6);

  return (
    <main style={{ width: "100vw", height: "100vh", display: "flex", background: "#000", overflow: "hidden", fontFamily: FONT_BODY, margin: 0, padding: 0, boxSizing: "border-box", position: "relative" }}>
      <SmkiSidebar
        activeMenu={subView === "log-activity" ? "log-activity" : "dashboard"}
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
        onLogout={handleLogout}
      />

      <section className="flex-1 min-w-0 h-screen bg-[#f8fafc] flex flex-col overflow-hidden">
        <header className="w-full min-h-[56px] px-3 sm:px-6 bg-white border-b border-slate-200 text-slate-900 flex items-center justify-between shrink-0 gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsSidebarOpen((prev) => !prev)}
              aria-label={isSidebarOpen ? t("Tutup Sidebar") : t("Buka Sidebar")}
              className="w-[34px] h-[34px] rounded-lg border-0 bg-[#3B6FF5] text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              ☰
            </button>

            <span className="text-xs sm:text-[13px] font-extrabold text-slate-900 whitespace-nowrap truncate" style={{ fontFamily: FONT_HEADING }}>
              ANDIMA SMKI
            </span>

            <span className="hidden sm:inline text-slate-200 text-base font-light">|</span>

            <nav aria-label={t("Breadcrumb")} className="hidden sm:flex items-center gap-1.5 text-xs whitespace-nowrap">
              <span className="font-semibold text-slate-700" style={{ fontFamily: FONT_HEADING }}>SMKI</span>
              <span className="text-slate-400 font-semibold">/</span>
              <span className="font-semibold text-slate-700" style={{ fontFamily: FONT_HEADING }}>
                <Text dynamic>
                  {subView === "profile"
                    ? "Profil pengguna"
                    : subView === "log-activity"
                    ? "Log Activity"
                    : "Dashboard"}
                </Text>
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={() => router.push("/smki/dashboard?tab=profile")}
              className="flex items-center gap-2 rounded-lg text-left"
            >
              <div className="w-7 h-7 rounded-full bg-green-200 text-green-800 flex items-center justify-center text-xs font-extrabold shrink-0" style={{ fontFamily: FONT_HEADING }}>
                IT
              </div>
              <div className="hidden sm:block">
                <div className="text-[11px] font-bold text-slate-900 leading-tight truncate" style={{ fontFamily: FONT_HEADING }}>
                  {currentUserFullName}
                </div>
                <div className="hidden md:block text-[9px] text-slate-500">
                  <Text>Information Technology</Text>
                </div>
              </div>
            </button>
          </div>
        </header>

        {successMessage && (
          <div
            role="status"
            className="fixed right-3 sm:right-6 top-[68px] z-50 w-[calc(100vw-24px)] max-w-[380px] rounded-2xl border border-[#86efac] bg-[#ecfdf5] px-5 py-4 shadow-lg"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[13px] font-extrabold uppercase tracking-wide text-[#064e3b]" style={{ fontFamily: FONT_HEADING }}>
                  <Text>Success</Text>
                </div>
                <p className="mt-1 mb-0 text-[13px] font-medium leading-snug text-[#047857]">
                  <Text dynamic>{successMessage}</Text>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSuccessMessage("")}
                className="text-xs font-bold text-[#047857] cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {subView === "profile" && <ProfileContent />}
        {subView === "log-activity" && <LogActivity active={true} />}

        {subView === "dashboard" && (
          <div className="flex-1 overflow-hidden overflow-x-hidden box-border p-4 sm:p-5 space-y-5 bg-[#f8fafc]">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h1
                  style={{ fontFamily: FONT_HEADING }}
                  className="text-xl sm:text-[22px] font-extrabold text-slate-900 m-0 tracking-tight"
                >
                  <Text>Dashboard SMKI — Aktivasi Akun Karyawan</Text>
                </h1>
                <p className="text-xs sm:text-[13px] text-slate-500 mt-1 mb-0">
                  <Text>
                    Pilih karyawan baru pada masing-masing kartu departemen untuk melengkapi profil dan mengaktifkan akun.
                  </Text>
                </p>
              </div>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={isRefreshing}
                style={{ fontFamily: FONT_HEADING }}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-2xs transition-all cursor-pointer shrink-0 disabled:opacity-60"
              >
                <span className={isRefreshing ? "animate-spin" : ""}>↻</span>
                <span><Text>Tarik Data Baru HRMS</Text></span>
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span
                  style={{ fontFamily: FONT_HEADING }}
                  className="text-[11px] font-bold uppercase tracking-wider text-slate-500"
                >
                  <Text>ANTREAN KARYAWAN BARU DARI HRMS</Text>
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  <Text>Total:</Text>{" "}
                  <span className="font-bold text-slate-800">{acceptedEmployees.length}</span>{" "}
                  <Text>menunggu</Text>
                </span>
              </div>

              <div
                className={`grid grid-cols-1 gap-3.5 ${
                  deptColumns.length >= 4 ? "lg:grid-cols-2 xl:grid-cols-4" : "lg:grid-cols-3"
                }`}
              >
                {deptColumns.map((deptName) => {
                  const deptCandidates = acceptedEmployees.filter((c) => c.department === deptName);
                  const visual = DEPARTMENT_CARD_CONFIG[deptName] || {
                    shortCode: "DEPT",
                    dotColor: "#8057E8",
                    badgeBg: "#F3E8FF",
                    badgeText: "#6B21A8",
                  };

                  return (
                    <div
                      key={deptName}
                      className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col overflow-hidden"
                    >
                      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            style={{ backgroundColor: visual.dotColor }}
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                          />
                          <div className="min-w-0">
                            <div
                              style={{ fontFamily: FONT_HEADING }}
                              className="text-[13px] font-bold text-slate-900 truncate"
                            >
                              Departemen {visual.shortCode}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              <Text dynamic>{deptName}</Text>
                            </div>
                          </div>
                        </div>

                        <span
                          style={{
                            backgroundColor: visual.badgeBg,
                            color: visual.badgeText,
                            fontFamily: FONT_HEADING,
                          }}
                          className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0"
                        >
                          {deptCandidates.length}
                        </span>
                      </div>

                      <div className="p-2.5 space-y-2 max-h-[240px] overflow-y-auto flex-1">
                        {deptCandidates.length > 0 ? (
                          deptCandidates.map((cand) => (
                            <div
                              key={cand.id}
                              className="rounded-xl border border-slate-200/90 bg-white p-2.5 hover:border-blue-300 transition-colors"
                            >
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span
                                  style={{ fontFamily: FONT_HEADING }}
                                  className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[9.5px] font-bold tracking-wide"
                                >
                                  {cand.employeeCode}
                                </span>
                                <span
                                  style={{
                                    backgroundColor: visual.badgeBg,
                                    color: visual.badgeText,
                                    fontFamily: FONT_HEADING,
                                  }}
                                  className="px-1.5 py-0.5 rounded text-[9.5px] font-bold uppercase"
                                >
                                  {visual.shortCode}
                                </span>
                              </div>

                              <div
                                style={{ fontFamily: FONT_HEADING }}
                                className="text-[12.5px] font-bold text-slate-900 leading-tight truncate"
                              >
                                {cand.fullName}
                              </div>
                              <div className="text-[10.5px] text-slate-500 mt-0.5 truncate">
                                <Text dynamic>{cand.positionTitle}</Text>
                              </div>

                              <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2">
                                <span className="text-[10.5px] text-slate-600 font-medium truncate">
                                  {cand.phoneNumber}
                                </span>

                                <button
                                  type="button"
                                  onClick={() => handleOpenBuatAkun(cand)}
                                  style={{ fontFamily: FONT_HEADING }}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#155DFC] hover:bg-[#0f48c7] active:scale-95 text-white text-[10.5px] font-bold transition-all cursor-pointer shrink-0"
                                >
                                  <span>+</span>
                                  <span><Text>Buat Akun</Text></span>
                                </button>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="py-8 text-center text-xs text-slate-400">
                            <Text>Tidak ada antrean karyawan baru di departemen ini.</Text>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RINGKASAN RIWAYAT PEMBUATAN AKUN (COMPACT HELICOPTER VIEW) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="px-4 py-3.5 border-b border-slate-200/80 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2
                    style={{ fontFamily: FONT_HEADING }}
                    className="text-sm sm:text-base font-extrabold text-slate-900 m-0"
                  >
                    <Text>Riwayat Pembuatan Akun</Text>
                  </h2>
                  <span
                    style={{ fontFamily: FONT_HEADING }}
                    className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold"
                  >
                    {historySearch || historyDeptFilter !== "All"
                      ? `${filteredHistory.length} Hasil`
                      : `${historyAccounts.length} Total Akun`}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <select
                    value={historyDeptFilter}
                    onChange={(e) => setHistoryDeptFilter(e.target.value)}
                    className="h-8 px-2.5 rounded-xl border border-slate-200 bg-white text-[11.5px] font-semibold text-slate-700 outline-none focus:border-blue-400 cursor-pointer"
                  >
                    <option value="All">Semua Departemen</option>
                    {DEPARTMENT_OPTIONS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="Cari nama, ID, email..."
                    className="h-8 px-3 rounded-xl border border-slate-200 bg-white text-[11.5px] text-slate-700 placeholder-slate-400 outline-none focus:border-blue-400 min-w-[190px]"
                  />
                </div>
              </div>

              <div className="w-full max-w-full overflow-x-auto bg-[#FFFFFF]">
                <table
                  className="w-full min-w-[760px] table-fixed border-collapse text-left bg-[#FFFFFF]"
                  style={{ backgroundColor: "#FFFFFF" }}
                >
                  <thead className="bg-[#FFFFFF]" style={{ backgroundColor: "#FFFFFF" }}>
                    <tr
                      style={{ fontFamily: FONT_HEADING, backgroundColor: "#FFFFFF" }}
                      className="bg-[#FFFFFF] border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500"
                    >
                      <th className="py-2 px-3.5 w-[135px] bg-[#FFFFFF]" style={{ backgroundColor: "#FFFFFF" }}>
                        <Text>ID KARYAWAN</Text>
                      </th>
                      <th className="py-2 px-3.5 w-[180px] bg-[#FFFFFF]" style={{ backgroundColor: "#FFFFFF" }}>
                        <Text>NAMA LENGKAP</Text>
                      </th>
                      <th className="py-2 px-3.5 w-[115px] bg-[#FFFFFF]" style={{ backgroundColor: "#FFFFFF" }}>
                        <Text>DEPARTEMEN</Text>
                      </th>
                      <th className="py-2 px-3.5 w-[185px] bg-[#FFFFFF]" style={{ backgroundColor: "#FFFFFF" }}>
                        <Text>POSITION</Text>
                      </th>
                      <th className="py-2 px-3.5 w-[195px] bg-[#FFFFFF]" style={{ backgroundColor: "#FFFFFF" }}>
                        <Text>EMAIL</Text>
                      </th>
                      <th className="py-2 px-3.5 w-[90px] bg-[#FFFFFF]" style={{ backgroundColor: "#FFFFFF" }}>
                        <Text>STATUS</Text>
                      </th>
                      <th className="py-2 px-3.5 w-[135px] bg-[#FFFFFF]" style={{ backgroundColor: "#FFFFFF" }}>
                        <Text>DIBUAT</Text>
                      </th>
                    </tr>
                  </thead>
                  <tbody
                    className="divide-y divide-slate-100 text-[11.5px] bg-[#FFFFFF]"
                    style={{ backgroundColor: "#FFFFFF" }}
                  >
                    {compactHistory.length > 0 ? (
                      compactHistory.map((emp) => {
                        const visual = DEPARTMENT_CARD_CONFIG[emp.department] || {
                          shortCode: "DEPT",
                          dotColor: "#8057E8",
                          badgeBg: "#F3E8FF",
                          badgeText: "#6B21A8",
                        };
                        const formattedDate = emp.createdAt
                          ? new Date(emp.createdAt).toLocaleString("id-ID", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "-";

                        return (
                          <tr
                            key={emp.id}
                            className="bg-[#FFFFFF]"
                            style={{ backgroundColor: "#FFFFFF" }}
                          >
                            <td className="py-2 px-3.5 font-medium text-slate-700 whitespace-nowrap truncate bg-[#FFFFFF]">
                              {emp.employeeId}
                            </td>
                            <td className="py-2 px-3.5 font-semibold text-slate-900 truncate bg-[#FFFFFF]">
                              {emp.name}
                            </td>
                            <td className="py-2 px-3.5 bg-[#FFFFFF]">
                              <span
                                style={{
                                  backgroundColor: visual.badgeBg,
                                  color: visual.badgeText,
                                  fontFamily: FONT_HEADING,
                                }}
                                className="px-2 py-0.5 rounded-md text-[10px] font-bold inline-block"
                              >
                                {visual.shortCode}
                              </span>
                            </td>
                            <td className="py-2 px-3.5 text-slate-600 font-medium truncate bg-[#FFFFFF]">
                              <Text dynamic>{emp.position}</Text>
                            </td>
                            <td className="py-2 px-3.5 text-slate-700 font-medium truncate bg-[#FFFFFF]">
                              {emp.email}
                            </td>
                            <td className="py-2 px-3.5 bg-[#FFFFFF]">
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold inline-block ${
                                  emp.isActive
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-slate-100 text-slate-600 border border-slate-200"
                                }`}
                              >
                                <Text>{emp.isActive ? "Aktif" : "Nonaktif"}</Text>
                              </span>
                            </td>
                            <td className="py-2 px-3.5 text-slate-600 whitespace-nowrap truncate bg-[#FFFFFF]">
                              {formattedDate}
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr className="bg-[#FFFFFF]" style={{ backgroundColor: "#FFFFFF" }}>
                        <td colSpan={7} className="py-5 text-center text-slate-400 text-xs bg-[#FFFFFF]">
                          <Text>Belum ada riwayat pembuatan akun yang sesuai filter.</Text>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* MODAL POPUP BUAT AKUN */}
      {selectedCandidate && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-hidden">
          <div className="w-full max-w-[520px] overflow-hidden overflow-y-auto bg-white rounded-2xl p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
              <div>
                <span
                  style={{ fontFamily: FONT_HEADING }}
                  className="inline-block px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11px] font-bold mb-1"
                >
                  {selectedCandidate.employeeCode}
                </span>
                <h3
                  style={{ fontFamily: FONT_HEADING }}
                  className="text-lg font-extrabold text-slate-900 m-0"
                >
                  <Text>Aktivasi & Buat Akun Karyawan</Text>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 mb-0">
                  <Text>Data pribadi bersifat read-only. Isi email (@andima.co.id) dan password (8-15 karakter).</Text>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCandidate(null)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer bg-transparent border-0"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateAccount} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                <div
                  style={{ fontFamily: FONT_HEADING }}
                  className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400"
                >
                  <Text>Data Pribadi Karyawan (Read-Only)</Text>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={selectedCandidate.fullName}
                    readOnly
                    disabled
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-100 text-slate-700 text-[13px] font-medium cursor-not-allowed"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
                      Email
                    </label>
                    <input
                      type="text"
                      value={selectedCandidate.personalEmail}
                      readOnly
                      disabled
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-100 text-slate-700 text-[13px] font-medium cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={selectedCandidate.phoneNumber}
                      readOnly
                      disabled
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-100 text-slate-700 text-[13px] font-medium cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
                      Position Title
                    </label>
                    <input
                      type="text"
                      value={selectedCandidate.positionTitle}
                      readOnly
                      disabled
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-100 text-slate-700 text-[13px] font-medium cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
                      Department
                    </label>
                    <input
                      type="text"
                      value={selectedCandidate.department}
                      readOnly
                      disabled
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-100 text-slate-700 text-[13px] font-medium cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <div>
                  <label
                    style={{ fontFamily: FONT_HEADING }}
                    className="block text-[11px] font-bold text-slate-700 uppercase mb-1"
                  >
                    Email Perusahaan (@andima.co.id) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="nama.karyawan@andima.co.id"
                    value={accountEmail}
                    onChange={(e) => {
                      setAccountEmail(e.target.value);
                      if (formErrors.email) setFormErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    className={`w-full px-3 py-2.5 rounded-lg border text-[13px] outline-none ${
                      formErrors.email ? "border-red-500 bg-red-50/30" : "border-slate-300 focus:border-blue-500"
                    }`}
                  />
                  {formErrors.email && (
                    <span className="text-red-500 text-[11px] font-semibold mt-1 block">
                      {formErrors.email}
                    </span>
                  )}
                </div>

                <div>
                  <label
                    style={{ fontFamily: FONT_HEADING }}
                    className="block text-[11px] font-bold text-slate-700 uppercase mb-1"
                  >
                    Password <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="password"
                    placeholder="8-15 karakter (huruf, angka, simbol)"
                    value={accountPassword}
                    onChange={(e) => {
                      setAccountPassword(e.target.value);
                      if (formErrors.password) setFormErrors((prev) => ({ ...prev, password: undefined }));
                    }}
                    className={`w-full px-3 py-2.5 rounded-lg border text-[13px] outline-none ${
                      formErrors.password ? "border-red-500 bg-red-50/30" : "border-slate-300 focus:border-blue-500"
                    }`}
                  />
                  {formErrors.password ? (
                    <span className="text-red-500 text-[11px] font-semibold mt-1 block">
                      {formErrors.password}
                    </span>
                  ) : (
                    <span className="text-slate-400 text-[11px] mt-1 block">
                      Harus lebih dari 8 karakter dan kurang dari 15 karakter, mengandung huruf, angka, dan simbol.
                    </span>
                  )}
                </div>
              </div>

              {formErrors.general && (
                <div className="p-3 rounded-xl border border-red-300 bg-red-50 text-red-600 text-xs font-semibold">
                  {formErrors.general}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedCandidate(null)}
                  style={{ fontFamily: FONT_HEADING }}
                  className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-sm font-semibold cursor-pointer"
                >
                  <Text>Batal</Text>
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{ fontFamily: FONT_HEADING }}
                  className="py-2.5 px-4 rounded-xl bg-[#155DFC] hover:bg-[#0f48c7] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting ? <Text>Menyimpan...</Text> : <Text>Aktifkan Akun</Text>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

export default function SmkiDashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="flex h-screen items-center justify-center bg-[#07111f] text-white">
          <Text>Loading Dashboard IT...</Text>
        </main>
      }
    >
      <SmkiDashboardInner />
    </Suspense>
  );
}
