"use client";

import React, { Suspense, useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Text, LanguageInput, LanguageSwitcher, useUiText, getUiText } from "@/components/language";
import SmkiSidebar from "@/components/smki-sidebar";
import HistoryPagination from "@/components/history-pagination";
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

const POSITION_OPTIONS = [
  "Director",
  "HR Manager",
  "Associate Officer",
  "Information Technology",
  "Accounting Associate",
  "Manager of Accounting",
  "Cash Manager",
  "Tax Manager",
  "Tax Associate",
  "Cash Associate",
  "Billing",
  "Sales Administration Associate",
  "Sales Executive",
  "Manager of Customer Success",
  "Field Agent",
];

const DEPARTMENT_UUID_MAP: Record<string, string> = {
  "Human Capital & Culture": "6e116b24-22fe-4b8f-be7e-2159b99022bd",
  "Information Technology": "8113ab6f-d5cc-4c94-bbf6-e08047931fab",
  "Finance, Accounting & Tax": "1653db5f-2b64-418f-b28b-68cb7b9dae8e",
  "Commercial & Customer Success": "97ac5d35-5da2-4f5d-9d36-78500f403cc7",
};

const UUID_DEPARTMENT_MAP: Record<string, string> = {
  "6e116b24-22fe-4b8f-be7e-2159b99022bd": "Human Capital & Culture",
  "8113ab6f-d5cc-4c94-bbf6-e08047931fab": "Information Technology",
  "1653db5f-2b64-418f-b28b-68cb7b9dae8e": "Finance, Accounting & Tax",
  "97ac5d35-5da2-4f5d-9d36-78500f403cc7": "Commercial & Customer Success",
};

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
  "Billing": "7539f5e1-5729-423e-bd87-e15a51fae54c",
  "Sales Administration Associate": "ba43f1eb-7e99-4a85-8471-9d3e54e526b9",
  "Sales Executive": "bc015ef6-0515-4875-a15d-0f38dbf3d2c3",
  "Manager of Customer Success": "48e90a83-86bd-4bd9-8b34-0fe7da11cc18",
  "Field Agent": "2f1901c6-0617-45ba-852f-9556ed957f21",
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
  "Billing": "Finance, Accounting & Tax",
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

const PER_PAGE_OPTIONS = [10, 20, 50, 100, 150] as const;

function isValidPositionForDepartment(position: string, department: string): boolean {
  if (!department || department === "All") return true;
  if (position === "Director") {
    return DIRECTOR_DEPARTMENTS.includes(department);
  }
  return VALID_POSITION_DEPARTMENTS[position] === department;
}

function EditIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{
        width: "18px",
        height: "18px",
        display: "block",
        color: "#475569",
        fill: "currentColor",
      }}
    >
      <path d="M4.5 16.9V20h3.1L18.7 8.9l-3.1-3.1L4.5 16.9Z" fill="currentColor" />
      <path d="M14.5 7.7l3.1 3.1" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function DisableIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{
        width: "18px",
        height: "18px",
        display: "block",
        color: active ? "#64748b" : "#ef4444",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 2,
        strokeLinecap: "round",
        strokeLinejoin: "round",
      }}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="m4.9 4.9 14.2 14.2" />
    </svg>
  );
}

function DeleteIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{
        width: "18px",
        height: "18px",
        display: "block",
        color: "#ef4444",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 2,
        strokeLinecap: "round",
        strokeLinejoin: "round",
      }}
    >
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  );
}

function ChevronDownIcon({ isOpen }: { isOpen?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      style={{
        width: "14px",
        height: "14px",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 2,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
        transition: "transform 0.2s ease",
      }}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

type Employee = {
  id: string;
  employeeId: string;
  initial: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  position: string;
  employmentStatus: "Probation" | "Permanent";
  isActive: boolean;
};

function AccountMaintainInner() {
  const t = useUiText();
  const router = useRouter();

  const [isLoading, setIsLoading] = useState(true);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [currentUserFullName, setCurrentUserFullName] = useState("Loading...");
  const [successMessage, setSuccessMessage] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  const [selectedDepartment, setSelectedDepartment] = useState("All");
  const [selectedPosition, setSelectedPosition] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [openFilterDropdown, setOpenFilterDropdown] = useState<
    "department" | "position" | "status" | null
  >(null);
  const filterDropdownsRef = useRef<HTMLDivElement>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [requestedPageNum, setCurrentPageNum] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [, setOpenEditDropdown] = useState<
    "employmentStatus" | "department" | "position" | null
  >(null);
  const editDropdownsRef = useRef<HTMLDivElement>(null);

  const [editForm, setEditForm] = useState<{
    name: string;
    email: string;
    phone: string;
    department: string;
    position: string;
    employmentStatus: "Probation" | "Permanent";
    newPassword?: string;
  }>({
    name: "",
    email: "",
    phone: "",
    department: DEPARTMENT_OPTIONS[0],
    position: POSITION_OPTIONS[0],
    employmentStatus: "Permanent",
    newPassword: "",
  });

  const [statusConfirmEmployee, setStatusConfirmEmployee] = useState<Employee | null>(null);
  const [deleteConfirmEmployee, setDeleteConfirmEmployee] = useState<Employee | null>(null);

  const notifySuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(""), 5000);
  };

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      if (window.innerWidth >= 768) setIsSidebarOpen(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (filterDropdownsRef.current && !filterDropdownsRef.current.contains(target)) {
        setOpenFilterDropdown(null);
      }
      if (editDropdownsRef.current && !editDropdownsRef.current.contains(target)) {
        setOpenEditDropdown(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchEmployees = async () => {
    const { data, error } = await supabase
      .from("b2_register")
      .select(
        "id, employee_id, full_name, email, phone, departement_id, position_id, employment_status, is_active, created_at"
      )
      .order("created_at", { ascending: false });

    if (error || !data) return;

    setEmployees(
      data.map((item) => {
        const name = item.full_name || "Karyawan";
        return {
          id: item.id || item.employee_id,
          employeeId: item.employee_id || "EMP-000",
          initial: name.trim().charAt(0).toUpperCase() || "A",
          name,
          email: item.email || "",
          phone: item.phone || "-",
          department: UUID_DEPARTMENT_MAP[item.departement_id] || "Information Technology",
          position: UUID_POSITION_MAP[item.position_id] || "Information Technology",
          employmentStatus: item.employment_status || "Permanent",
          isActive: item.is_active !== false,
        };
      })
    );
  };

  useEffect(() => {
    const init = async () => {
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

      await fetchEmployees();
      setIsLoading(false);
    };

    init();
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

  const filteredEmployees = employees
    .filter((emp) => {
      const matchesDept =
        selectedDepartment === "All" ||
        emp.department.toLowerCase() === selectedDepartment.toLowerCase();
      const query = searchQuery.toLowerCase().trim();
      const matchesPos =
        selectedPosition === "All" ||
        emp.position.toLowerCase() === selectedPosition.toLowerCase();
      const matchesSearch =
        !query ||
        emp.name.toLowerCase().includes(query) ||
        emp.email.toLowerCase().includes(query);
      const matchesStatus =
        selectedStatus === "All" ||
        (selectedStatus === "Active" && emp.isActive) ||
        (selectedStatus === "Inactive" && !emp.isActive);
      return matchesSearch && matchesDept && matchesPos && matchesStatus;
    })
    .sort((a, b) => (b.isActive === a.isActive ? 0 : b.isActive ? 1 : -1));

  const effectiveItemsPerPage = Math.max(1, itemsPerPage);
  const totalPages = Math.ceil(filteredEmployees.length / effectiveItemsPerPage) || 1;
  const currentPageNum = Math.max(1, Math.min(requestedPageNum, totalPages));
  const indexOfLastItem = currentPageNum * effectiveItemsPerPage;
  const indexOfFirstItem = indexOfLastItem - effectiveItemsPerPage;
  const currentEmployees = filteredEmployees.slice(indexOfFirstItem, indexOfLastItem);

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedPosition("All");
    setSelectedDepartment("All");
    setSelectedStatus("All");
    setCurrentPageNum(1);
  };

  const handleOpenStatusConfirm = (emp: Employee) => {
    setStatusConfirmEmployee(emp);
  };

  const handleOpenDeleteConfirm = (emp: Employee) => {
    setDeleteConfirmEmployee(emp);
  };

  const handleConfirmToggleStatus = async () => {
    if (!statusConfirmEmployee) return;
    const targetId = statusConfirmEmployee.id;
    const willBeActive = !statusConfirmEmployee.isActive;

    try {
      const { data, error } = await supabase
        .from("b2_register")
        .update({ is_active: willBeActive })
        .eq("id", targetId)
        .select("id");

      if (error) {
        alert(
          getUiText("Gagal memperbarui status keaktifan di database: ") + error.message
        );
        return;
      }
      if (!data?.length) {
        alert(
          getUiText(
            "Gagal memperbarui status: Akun tidak ditemukan atau dibatasi oleh policy database."
          )
        );
        return;
      }

      trackActivity(
        willBeActive ? "Activate" : "Deactivate",
        `${willBeActive ? "Mengaktifkan" : "Menonaktifkan"} akun ${
          statusConfirmEmployee.name
        } (${statusConfirmEmployee.email}).`
      );

      setEmployees((prev) =>
        prev.map((emp) => (emp.id === targetId ? { ...emp, isActive: willBeActive } : emp))
      );

      notifySuccess(
        willBeActive
          ? `Account ${statusConfirmEmployee.name} has been successfully activated.`
          : `Account ${statusConfirmEmployee.name} has been successfully deactivated.`
      );
    } catch {
      alert(getUiText("Terjadi kesalahan sistem saat memperbarui status."));
    } finally {
      setStatusConfirmEmployee(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirmEmployee) return;
    const targetId = deleteConfirmEmployee.id;

    try {
      const { data, error } = await supabase
        .from("b2_register")
        .delete()
        .eq("id", targetId)
        .select("id");

      if (error) {
        if (error.code === "23503" || error.code === "23001") {
          alert(getUiText("Akun belum dapat dihapus karena masih digunakan oleh data lain, misalnya KPI, absensi, atau transaksi. Gunakan fitur nonaktifkan akun dan koordinasikan dengan pemilik data terkait."));
        } else if (error.code === "42501") {
          alert(getUiText("Akses hapus akun ditolak oleh aturan database. Hubungi pengelola akses SMKI."));
        } else {
          alert(getUiText("Gagal menghapus karyawan dari database: ") + error.message);
        }
        return;
      }
      if (data?.length !== 1 || data[0].id !== targetId) {
        alert(getUiText("Penghapusan belum terkonfirmasi."));
        return;
      }

      trackActivity(
        "Delete",
        `Menghapus karyawan ${deleteConfirmEmployee.name} (${deleteConfirmEmployee.email}).`
      );

      setEmployees((prev) => prev.filter((emp) => emp.id !== targetId));
      notifySuccess(
        `Employee ${deleteConfirmEmployee.name} has been permanently deleted.`
      );
    } catch {
      alert(getUiText("Terjadi kesalahan sistem saat menghapus data."));
    } finally {
      setDeleteConfirmEmployee(null);
    }
  };

  const handleOpenEdit = (emp: Employee) => {
    setEditingEmployee(emp);
    setOpenEditDropdown(null);
    setEditForm({
      name: emp.name,
      email: emp.email,
      phone: emp.phone,
      department: emp.department,
      position: emp.position,
      employmentStatus: emp.employmentStatus,
      newPassword: "",
    });
    setFieldErrors({});
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee) return;

    const errors: Record<string, string> = {};
    if (!editForm.name?.trim()) {
      errors.name = "Full Name is required.";
    } else if (editForm.name.length > 50) {
      errors.name = "Full name cannot exceed 50 characters.";
    }

    if (!editForm.email?.trim()) {
      errors.email = "Email address is required.";
    } else if (editForm.email.length > 30) {
      errors.email = "Email Address must not exceed 30 characters.";
    } else if (!/^[^\s@]+@andima\.co\.id$/.test(editForm.email.trim())) {
      errors.email = "Email must use the @andima.co.id domain.";
    }

    if (editForm.newPassword && editForm.newPassword.trim() !== "") {
      const newPass = editForm.newPassword.trim();
      const passwordRegex =
        /^(?=.*[a-zA-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).+$/;
      if (newPass.length < 8) {
        errors.newPassword = "The password must be at least 8 characters long.";
      } else if (newPass.length > 15) {
        errors.newPassword = "Password cannot exceed 15 characters.";
      } else if (!passwordRegex.test(newPass)) {
        errors.newPassword =
          "The password must contain letters, numbers, and special characters.";
      }
    }

    if (!editForm.phone?.trim()) {
      errors.phone = "Phone number is required.";
    } else if (!/^\d*$/.test(editForm.phone.trim())) {
      errors.phone = "Phone Number must contain numbers only.";
    } else if (editForm.phone.trim().length < 10 || editForm.phone.trim().length > 12) {
      errors.phone = "Phone Number must be between 10 and 12 digits.";
    }

    if (!editForm.department) errors.department = "Please select a department.";
    if (!editForm.position) errors.position = "Please select a position.";

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    try {
      const updateData: Record<string, string> = {
        full_name: editForm.name.trim(),
        email: editForm.email.trim(),
        phone: editForm.phone.trim(),
        departement_id: DEPARTMENT_UUID_MAP[editForm.department],
        position_id: POSITION_UUID_MAP[editForm.position],
        employment_status: editForm.employmentStatus,
      };
      if (editForm.newPassword && editForm.newPassword.trim() !== "") {
        updateData.password = editForm.newPassword.trim();
      }

      const { data, error } = await supabase
        .from("b2_register")
        .update(updateData)
        .eq("id", editingEmployee.id)
        .select("id");

      if (error || !data?.length) {
        setFieldErrors({
          general: error?.message || "Data tidak ditemukan di Supabase.",
        });
        return;
      }

      trackActivity(
        "Update",
        `Mengubah data akun ${editForm.name.trim()} (${editForm.email.trim()}).`
      );
      await fetchEmployees();
      setEditingEmployee(null);
      notifySuccess(`Account ${editForm.name.trim()} has been successfully updated.`);
    } catch {
      setFieldErrors({ general: "Terjadi kesalahan sistem saat menyimpan data." });
    }
  };

  if (isLoading) {
    return (
      <div
        className="h-screen w-screen bg-[#07111f] text-white flex items-center justify-center"
        style={{ fontFamily: FONT_HEADING }}
      >
        <Text>Loading Account Maintains...</Text>
      </div>
    );
  }

  return (
    <main
      style={{
        width: "100vw",
        height: "100vh",
        display: "flex",
        background: "#000",
        overflow: "hidden",
        fontFamily: FONT_BODY,
        margin: 0,
        padding: 0,
        boxSizing: "border-box",
        position: "relative",
      }}
    >
      <SmkiSidebar
        activeMenu="account-maintains"
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
        onLogout={handleLogout}
      />

      <section className="flex-1 min-w-0 h-screen bg-white flex flex-col overflow-hidden">
        {/* TOP HEADER */}
        <header className="w-full min-h-[50px] px-3 sm:px-5 bg-white border-b border-slate-200 text-slate-900 flex items-center justify-between shrink-0 gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsSidebarOpen((prev) => !prev)}
              aria-label={isSidebarOpen ? t("Tutup Sidebar") : t("Buka Sidebar")}
              className="w-[32px] h-[32px] rounded-lg border-0 bg-[#3B6FF5] text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              ☰
            </button>

            <span
              className="text-xs sm:text-[13px] font-extrabold text-slate-900 whitespace-nowrap truncate"
              style={{ fontFamily: FONT_HEADING }}
            >
              ANDIMA SMKI
            </span>

            <span className="hidden sm:inline text-slate-200 text-base font-light">|</span>

            <nav
              aria-label={t("Breadcrumb")}
              className="hidden sm:flex items-center gap-1.5 text-xs whitespace-nowrap"
            >
              <span
                className="font-semibold text-slate-700"
                style={{ fontFamily: FONT_HEADING }}
              >
                SMKI
              </span>
              <span className="text-slate-400 font-semibold">/</span>
              <span
                className="font-semibold text-slate-700"
                style={{ fontFamily: FONT_HEADING }}
              >
                <Text>Account Maintains</Text>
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
              <div
                className="w-7 h-7 rounded-full bg-green-200 text-green-800 flex items-center justify-center text-xs font-extrabold shrink-0"
                style={{ fontFamily: FONT_HEADING }}
              >
                IT
              </div>
              <div className="hidden sm:block">
                <div
                  className="text-[11px] font-bold text-slate-900 leading-tight truncate"
                  style={{ fontFamily: FONT_HEADING }}
                >
                  {currentUserFullName}
                </div>
                <div className="hidden md:block text-[9px] text-slate-500">
                  <Text>Information Technology</Text>
                </div>
              </div>
            </button>
          </div>
        </header>

        {/* TOAST SUKSES */}
        {successMessage && (
          <div
            role="status"
            className="fixed right-3 sm:right-6 top-[62px] z-50 w-[calc(100vw-24px)] max-w-[380px] rounded-2xl border border-[#86efac] bg-[#ecfdf5] px-5 py-4 shadow-lg"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div
                  className="text-[13px] font-extrabold uppercase tracking-wide text-[#064e3b]"
                  style={{ fontFamily: FONT_HEADING }}
                >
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

        {/* KONTEN ACCOUNT MAINTAINS */}
        <div className="flex-1 overflow-y-auto box-border bg-[#f1f3fc] p-2.5 sm:p-3 lg:px-5 lg:py-3">
          {/* CONTAINER FILTER */}
          <div className="bg-white p-2 rounded-xl border border-slate-200/80 shadow-xs mb-3 flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between xl:gap-1.5 w-full min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 xl:flex-nowrap flex-1 shrink min-w-0">
              <div className="relative w-full xl:w-auto xl:flex-1 min-w-0">
                <LanguageInput
                  type="text"
                  placeholder="Search by Employee's Name"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPageNum(1);
                  }}
                  className="w-full h-8 pl-3 pr-7 bg-[#f1f3fe] text-[11px] font-medium text-slate-700 placeholder-slate-400 rounded-lg border border-transparent focus:border-purple-300 focus:bg-white focus:outline-none transition-all truncate"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setCurrentPageNum(1);
                    }}
                    className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer bg-transparent border-0"
                  >
                    ✕
                  </button>
                )}
              </div>

              <div ref={filterDropdownsRef} className="contents">
                {(
                  [
                    {
                      key: "department",
                      value: selectedDepartment,
                      allLabel: <Text>All Departement</Text>,
                      options: DEPARTMENT_OPTIONS,
                      isDynamic: true,
                      menuClass: "min-w-full w-max max-w-[230px]",
                      onSelect: (val: string) => {
                        setSelectedDepartment(val);
                        setCurrentPageNum(1);
                        if (!isValidPositionForDepartment(selectedPosition, val)) {
                          setSelectedPosition("All");
                        }
                      },
                    },
                    {
                      key: "position",
                      value: selectedPosition,
                      allLabel: <Text>All Position</Text>,
                      options: POSITION_OPTIONS.filter((pos) =>
                        isValidPositionForDepartment(pos, selectedDepartment)
                      ),
                      isDynamic: true,
                      menuClass: "max-h-60 min-w-full w-max max-w-[230px] overflow-y-auto",
                      onSelect: (val: string) => {
                        setSelectedPosition(val);
                        setCurrentPageNum(1);
                      },
                    },
                    {
                      key: "status",
                      value: selectedStatus,
                      allLabel: <Text>All Status</Text>,
                      options: ["Active", "Inactive"],
                      isDynamic: false,
                      menuClass: "min-w-full w-max max-w-[180px]",
                      onSelect: (val: string) => {
                        setSelectedStatus(val);
                        setCurrentPageNum(1);
                      },
                    },
                  ] as const
                ).map((filter) => {
                  const isOpen = openFilterDropdown === filter.key;
                  return (
                    <div
                      key={filter.key}
                      className="relative shrink flex-1 basis-[calc(50%-0.375rem)] sm:basis-0 min-w-0"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFilterDropdown(isOpen ? null : filter.key)}
                        className={`flex h-8 w-full items-center justify-between gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium text-slate-700 outline-none cursor-pointer ${
                          isOpen
                            ? "border-slate-300 bg-[#D9E2EC]"
                            : "border-slate-200 bg-white hover:bg-[#D9E2EC]"
                        }`}
                      >
                        <span className="truncate">
                          {filter.value === "All" ? (
                            filter.allLabel
                          ) : filter.isDynamic ? (
                            <Text dynamic>{filter.value}</Text>
                          ) : (
                            <Text>{filter.value}</Text>
                          )}
                        </span>
                        <ChevronDownIcon isOpen={isOpen} />
                      </button>

                      {isOpen && (
                        <div
                          className={`absolute left-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ${filter.menuClass}`}
                        >
                          {["All", ...filter.options].map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                filter.onSelect(opt);
                                setOpenFilterDropdown(null);
                              }}
                              className={`flex w-full items-center px-3.5 py-2 text-left text-[11px] cursor-pointer border-b border-slate-100 last:border-b-0 ${
                                filter.value === opt
                                  ? "bg-[#D9E2EC] font-bold text-slate-900"
                                  : "bg-white font-medium text-slate-700 hover:bg-[#D9E2EC]"
                              }`}
                            >
                              {opt === "All" ? (
                                filter.allLabel
                              ) : filter.isDynamic ? (
                                <Text dynamic>{opt}</Text>
                              ) : (
                                <Text>{opt}</Text>
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleResetFilters}
                className="h-8 px-2.5 flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-purple-600 bg-slate-50 hover:bg-slate-100 rounded-lg cursor-pointer border border-slate-200 shrink-0"
              >
                <span><Text>Reset</Text></span>
              </button>
            </div>
          </div>

            <div className="w-full rounded-[6px] border border-slate-200 bg-white">

              {/* AREA SCROLL HORIZONTAL KHUSUS ISI TABEL */}
              <div className="w-full overflow-x-auto rounded-t-[6px]">
                <div style={{ minWidth: "760px" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1.3fr 1.1fr 1.1fr 0.8fr", alignItems: "center", padding: "10px 16px", background: "#f8fafc", color: "#64748b", fontSize: "11px", fontWeight: 700, fontFamily: FONT_HEADING, letterSpacing: "0.5px", borderBottom: "1px solid #e2e8f0" }}>
                    <div><Text>{"EMPLOYEE'S NAME"}</Text></div>
                    <div><Text>E-MAIL</Text></div>
                    <div><Text>DEPARTMENT</Text></div>
                    <div><Text>POSITION</Text></div>
                    <div style={{ textAlign: "center" }}><Text>ACTION</Text></div>
                  </div>

                  {currentEmployees.length > 0 ? (
                    currentEmployees.map((employee) => (
                      <div key={employee.id} style={{ display: "grid", gridTemplateColumns: "1.3fr 1.3fr 1.1fr 1.1fr 0.8fr", alignItems: "center", padding: "12px 16px", borderBottom: "1px solid #f1f5f9", fontSize: "12px", fontFamily: FONT_BODY, color: !employee.isActive ? "#94a3b8" : "#1e293b", background: "#ffffff" }}>

                        <div style={{ display: "flex", alignItems: "center", gap: "10px", fontWeight: 600 }}>
                          <span style={{ width: "26px", height: "26px", borderRadius: "50%", background: "#cbd5e1", color: "#334155", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", fontWeight: 700, fontFamily: FONT_HEADING, flexShrink: 0 }}>
                            {employee.initial}
                          </span>
                          <span>{employee.name}</span>
                        </div>

                        <div style={{ color: "#64748b", wordBreak: "break-all", paddingRight: "8px" }}>{employee.email}</div>

                        <div style={{ fontWeight: 500, color: "#334155" }}>
                          <Text dynamic>{employee.department}</Text>
                        </div>

                        <div style={{ fontWeight: 500, color: "#334155" }}>
                          <Text dynamic>{employee.position}</Text>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "12px" }}>
                          <button onClick={() => handleOpenEdit(employee)} style={{ border: 0, background: "transparent", cursor: "pointer", padding: 0 }} title={t("Edit")}>
                            <EditIcon />
                          </button>
                          <button onClick={() => handleOpenStatusConfirm(employee)} style={{ border: 0, background: "transparent", cursor: "pointer", padding: 0 }} title={employee.isActive ? t("Deactivate") : t("Activate")}>
                            <DisableIcon active={employee.isActive} />
                          </button>
                          <button onClick={() => handleOpenDeleteConfirm(employee)} style={{ border: 0, background: "transparent", cursor: "pointer", padding: 0 }} title={t("Delete Employee")}>
                            <DeleteIcon />
                          </button>
                        </div>

                      </div>
                    ))
                  ) : (
                    <div style={{ padding: "24px", textAlign: "center", color: "#94a3b8", fontSize: "12px" }}>
                      <Text>No employees found.</Text>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* FOOTER PAGINATION DI LUAR KOTAK TABEL */}
            <div className="mt-3 px-1">
              <HistoryPagination
                total={filteredEmployees.length}
                page={currentPageNum}
                perPage={effectiveItemsPerPage}
                perPageOptions={PER_PAGE_OPTIONS}
                itemLabel="employees"
                onPageChange={(newPage) => setCurrentPageNum(newPage)}
                onPerPageChange={(newPerPage) => {
                  setItemsPerPage(newPerPage);
                  setCurrentPageNum(1);
                }}
              />
            </div>
            </div>
        </section>

      {/* MODAL EDIT */}
      {editingEmployee && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-5">
          <div className="w-full max-w-[520px] max-h-[90vh] overflow-y-auto bg-white rounded-2xl p-7 shadow-xl">
            <div className="flex justify-between items-center mb-5">
              <h3
                style={{ fontFamily: FONT_HEADING }}
                className="m-0 text-lg font-bold text-slate-900"
              >
                <Text>Edit Account (</Text>
                {editingEmployee.employeeId})
              </h3>
              <button
                type="button"
                onClick={() => setEditingEmployee(null)}
                className="border-0 bg-transparent text-xl cursor-pointer text-slate-500"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="flex flex-col gap-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase mb-1">
                  <Text>Full Name</Text>
                </label>
                <LanguageInput
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-[13px]"
                />
                {fieldErrors.name && (
                  <span className="text-red-500 text-[11px] font-semibold mt-1 block">
                    {fieldErrors.name}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase mb-1">
                  <Text>Email Address</Text>
                </label>
                <LanguageInput
                  type="text"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-[13px]"
                />
                {fieldErrors.email && (
                  <span className="text-red-500 text-[11px] font-semibold mt-1 block">
                    {fieldErrors.email}
                  </span>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase mb-1">
                  <Text>Phone Number</Text>
                </label>
                <LanguageInput
                  type="text"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-[13px]"
                />
                {fieldErrors.phone && (
                  <span className="text-red-500 text-[11px] font-semibold mt-1 block">
                    {fieldErrors.phone}
                  </span>
                )}
              </div>

              <div ref={editDropdownsRef} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 uppercase mb-1">
                    <Text>Department</Text>
                  </label>
                  <select
                    value={editForm.department}
                    onChange={(e) => {
                      const dept = e.target.value;
                      const posValid = isValidPositionForDepartment(editForm.position, dept);
                      setEditForm({
                        ...editForm,
                        department: dept,
                        position: posValid ? editForm.position : "",
                      });
                    }}
                    className="w-full p-2.5 rounded-lg border border-slate-300 text-[13px]"
                  >
                    {DEPARTMENT_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 uppercase mb-1">
                    <Text>Position</Text>
                  </label>
                  <select
                    value={editForm.position}
                    onChange={(e) =>
                      setEditForm({ ...editForm, position: e.target.value })
                    }
                    className="w-full p-2.5 rounded-lg border border-slate-300 text-[13px]"
                  >
                    <option value="">Select Position</option>
                    {POSITION_OPTIONS.filter((pos) =>
                      isValidPositionForDepartment(pos, editForm.department)
                    ).map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase mb-1">
                  <Text>Reset Password (Optional)</Text>
                </label>
                <LanguageInput
                  type="password"
                  value={editForm.newPassword || ""}
                  onChange={(e) =>
                    setEditForm({ ...editForm, newPassword: e.target.value })
                  }
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-[13px]"
                />
                {fieldErrors.newPassword && (
                  <span className="text-red-500 text-[11px] font-semibold mt-1 block">
                    {fieldErrors.newPassword}
                  </span>
                )}
              </div>

              {fieldErrors.general && (
                <div className="p-2.5 rounded-lg border border-red-300 bg-red-50 text-red-600 text-xs font-semibold">
                  {fieldErrors.general}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 mt-3">
                <button
                  type="button"
                  onClick={() => setEditingEmployee(null)}
                  className="py-3 rounded-xl bg-slate-800 text-white text-sm font-semibold cursor-pointer"
                >
                  <Text>Cancel</Text>
                </button>
                <button
                  type="submit"
                  className="py-3 rounded-xl bg-[#3B6FF5] text-white text-sm font-semibold cursor-pointer"
                >
                  <Text>Edit User</Text>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI STATUS */}
      {statusConfirmEmployee && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="w-full max-w-[400px] bg-white border-2 border-[#D9364F] rounded-2xl p-7 text-center">
            <h3
              style={{ fontFamily: FONT_HEADING }}
              className="text-lg font-bold text-slate-900 mb-2"
            >
              {statusConfirmEmployee.isActive
                ? "Confirm To Deactivate?"
                : "Confirm To Activate?"}
            </h3>
            <p className="text-xs text-slate-500 mb-6">
              <b>{statusConfirmEmployee.name}</b> ({statusConfirmEmployee.employeeId})
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={handleConfirmToggleStatus}
                className="px-6 py-2.5 rounded-lg bg-[#155DFC] text-white text-sm font-semibold cursor-pointer"
              >
                <Text>Yes</Text>
              </button>
              <button
                type="button"
                onClick={() => setStatusConfirmEmployee(null)}
                className="px-6 py-2.5 rounded-lg bg-[#D9364F] text-white text-sm font-semibold cursor-pointer"
              >
                <Text>No</Text>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI DELETE */}
      {deleteConfirmEmployee && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="w-full max-w-[400px] bg-white border-2 border-[#D9364F] rounded-2xl p-7 text-center">
            <h3
              style={{ fontFamily: FONT_HEADING }}
              className="text-lg font-bold text-slate-900 mb-2"
            >
              <Text>Confirm To Delete?</Text>
            </h3>
            <p className="text-xs text-slate-500 mb-6">
              <b>{deleteConfirmEmployee.name}</b> ({deleteConfirmEmployee.employeeId})
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-6 py-2.5 rounded-lg bg-[#155DFC] text-white text-sm font-semibold cursor-pointer"
              >
                <Text>Yes</Text>
              </button>
              <button
                type="button"
                onClick={() => setDeleteConfirmEmployee(null)}
                className="px-6 py-2.5 rounded-lg bg-[#D9364F] text-white text-sm font-semibold cursor-pointer"
              >
                <Text>No</Text>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default function AccountMaintainPage() {
  return (
    <Suspense
      fallback={
        <main className="flex h-screen items-center justify-center bg-[#07111f] text-white">
          <Text>Loading Account Maintains...</Text>
        </main>
      }
    >
      <AccountMaintainInner />
    </Suspense>
  );
}
