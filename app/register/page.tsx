'use client';

import { Text, LanguageInput } from '@/components/language';
import React, { useState, useEffect, useRef, FormEvent, ChangeEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';

interface FieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
  phone?: string;
  employmentStatus?: string;
  positionId?: string;
  departementId?: string;
}

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [phone, setPhone] = useState<string>('');
  const [employmentStatus, setEmploymentStatus] = useState<string>('');
  const [positionId, setPositionId] = useState<string>('');
  const [departementId, setDepartementId] = useState<string>('');
  const [greeting, setGreeting] = useState<string>('Good Morning');

  useEffect(() => {
      const frame = window.requestAnimationFrame(() => {
      const hour = new Date().getHours();
      if (hour >= 3 && hour < 12) setGreeting('Good Morning');
      else if (hour >= 12 && hour < 17) setGreeting('Good Afternoon');
      else setGreeting('Good Evening');
      });
      return () => window.cancelAnimationFrame(frame);
    }, []);

  const [isLoading, setIsLoading] = useState<boolean>(false);

  const submitting = useRef(false);

  // States Error UI
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [generalError, setGeneralError] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');

  // // 1. Pemetaan Prefiks ID berdasarkan ID Departemen
  // const DEPARTMENT_PREFIX_MAP: Record<string, string> = {
  //   '6e116b24-22fe-4b8f-be7e-2159b99022bd': 'HCC-HR-MGR', // HRMS
  //   '8113ab6f-d5cc-4c94-bbf6-e08047931fab': 'IT-DEV',      // IT
  //   '1653db5f-2b64-418f-b28b-68cb7b9dae8e': 'FNC-CS',     // Finance & Tax
  //   '97ac5d35-5da2-4f5d-9d36-78500f403cc7': 'COM-CS-MGR',  // CRM / Commercial
  // };

  const POSITION_PREFIX_MAP: Record<string, string> = {
    // Human Capital & Culture (HCC)
    '446c8f5a-e923-4668-924d-75e28002fa03': 'HCC-HR-MGR',   // HR Manager
    '7f6c629b-2300-4229-8c24-9df137c3cff2': 'HCC-HRA',      // Associate Officer

    // IT
    '265c9357-105c-437c-a244-6897122f17c1': 'IT',           // IT / Information Technology

    // Finance, Accounting & Tax (FAT)
    '8b14d133-0c6c-4867-a807-373cf462e5fe': 'FAT-ACC-MGR',  // Manager of Accounting
    '8669bd7b-bad6-497e-8bbd-39039949224a': 'FAT-BIL',      // Accounting Associate
    'a8be934a-5d25-46cc-94c7-3be79e3ba035': 'FAT-TRS-MGR',  // Cash Manager
    '67a8e1ba-daa7-4230-9c82-8dfef7e8fd15': 'FAT-TAX-MGR',  // Tax Manager
    '44f4f4b2-edb9-46c8-933d-9c0dc0fd3646': 'FAT-TAX-ASC',  // Tax Associate (di gambar: FAT-TAX-ASC-001)

    // Commercial / CRM (COM)
    '2f1901c6-0617-45ba-852f-9556ed957f21': 'COM-FA',       // Field Agent
    '48e90a83-86bd-4bd9-8b34-0fe7da11cc18': 'COM-CS-MGR',   // Manager of Customer Success
    'ba43f1eb-7e99-4a85-8471-9d3e54e526b9': 'COM-SA',       // Sales Administration Associate
    'bc015ef6-0515-4875-a15d-0f38dbf3d2c3': 'COM-SLS',      // Sales Executive (di gambar: COM-SLS-003)
  };

  const VALID_POSITION_DEPARTMENTS: Record<string, string> = {
    '446c8f5a-e923-4668-924d-75e28002fa03': '6e116b24-22fe-4b8f-be7e-2159b99022bd', // HR Manager -> Human Capital & Culture
    '265c9357-105c-437c-a244-6897122f17c1': '8113ab6f-d5cc-4c94-bbf6-e08047931fab', // Information Technology -> IT
    'bc015ef6-0515-4875-a15d-0f38dbf3d2c3': '97ac5d35-5da2-4f5d-9d36-78500f403cc7', // Sales Executive -> Commercial, Customer Success Executive -> Cust Success
    '48e90a83-86bd-4bd9-8b34-0fe7da11cc18': '97ac5d35-5da2-4f5d-9d36-78500f403cc7', // Manager of Customer Success -> Commercial, Customer Success Manager -> Cust Success
    '2f1901c6-0617-45ba-852f-9556ed957f21': '97ac5d35-5da2-4f5d-9d36-78500f403cc7', // Field Agent -> Commercial
    '8b14d133-0c6c-4867-a807-373cf462e5fe': '1653db5f-2b64-418f-b28b-68cb7b9dae8e', // Manager of Accounting -> Finance
    'a8be934a-5d25-46cc-94c7-3be79e3ba035': '1653db5f-2b64-418f-b28b-68cb7b9dae8e', // Cash Manager Associate -> Finance
    '67a8e1ba-daa7-4230-9c82-8dfef7e8fd15': '1653db5f-2b64-418f-b28b-68cb7b9dae8e', // Tax Manager -> Finance
    '44f4f4b2-edb9-46c8-933d-9c0dc0fd3646': '1653db5f-2b64-418f-b28b-68cb7b9dae8e', // Tax Associate -> Finance
    'ba43f1eb-7e99-4a85-8471-9d3e54e526b9': '1653db5f-2b64-418f-b28b-68cb7b9dae8e', // Sales Administration Associate -> Customer Success
    '7f6c629b-2300-4229-8c24-9df137c3cff2': '6e116b24-22fe-4b8f-be7e-2159b99022bd', // Associate Officer -> Human Capital & Culture
    '8669bd7b-bad6-497e-8bbd-39039949224a': '1653db5f-2b64-418f-b28b-68cb7b9dae8e', // Accounting Associate -> Finance
  };

  const DIRECTOR_POSITION_ID = '4acac2d4-8441-4cd8-bcd3-cf3ce4ca0ee0';

  const DIRECTOR_CODE_BY_DEPARTMENT: Record<string, string> = {
    '1653db5f-2b64-418f-b28b-68cb7b9dae8e': 'DRT-FAT-001', // Finance
    '97ac5d35-5da2-4f5d-9d36-78500f403cc7': 'DRT-COM-001', // Commercial
    '6e116b24-22fe-4b8f-be7e-2159b99022bd': 'DRT-HCC-001', // Human Capital & Culture
  };

  // 3. Fungsi Generate ID menggunakan RPC Database (Aman dari RLS)
  const generateNextEmployeeId = async (
    selectedDepartmentId: string,
    selectedPositionId: string
  ): Promise<string> => {
    const IS_DIRECTOR = selectedPositionId === DIRECTOR_POSITION_ID;

    if (IS_DIRECTOR) {
      const specificDirCode = DIRECTOR_CODE_BY_DEPARTMENT[selectedDepartmentId];

      if (!specificDirCode) {
        throw new Error('Departemen yang dipilih untuk posisi Direktur tidak memiliki alokasi kode resmi.');
      }

      const { data: existingDir, error: checkError } = await supabase
        .from('b2_register')
        .select('employee_id')
        .eq('employee_id', specificDirCode)
        .maybeSingle();

      if (checkError) throw new Error('Gagal memeriksa ketersediaan akun Direktur.');

      if (existingDir) {
        throw new Error(`Pendaftaran gagal: Posisi Direktur untuk departemen ini (${specificDirCode}) sudah memiliki akun terdaftar!`);
      }

      return specificDirCode;
    }

    // Karyawan Biasa: Memanggil fungsi RPC PostgreSQL
    const prefix = POSITION_PREFIX_MAP[selectedPositionId];

    if (!prefix) {
      throw new Error(`Prefiks untuk positionId "${selectedPositionId}" belum terdaftar.`);
    }

    const { data: nextId, error: rpcError } = await supabase
      .rpc('get_next_employee_id', { dept_prefix: prefix });

    if (rpcError || !nextId) {
      throw new Error('Gagal men-generate ID registrasi: ' + (rpcError?.message || 'Unknown error'));
    }

    return nextId;
  };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();

      if (submitting.current || successMessage) return;

      setFieldErrors({});
      setGeneralError('');
      setSuccessMessage('');

      const errors: FieldErrors = {};

      const nameRegex = /^[a-zA-Z\s]+$/;
      if (!fullName.trim()) {
        errors.fullName = 'Full name is required.';
      } else if (fullName.trim().length > 50) {
        errors.fullName = 'Full name cannot exceed 50 characters.';
      } else if (!nameRegex.test(fullName.trim())) {
        errors.fullName = 'Full name must contain letters and spaces only.';
      }

      const emailLower = email.trim().toLowerCase();
      if (!email.trim()) {
        errors.email = 'Email address is required.';
      } else if (email.trim().length > 30) {
        errors.email = 'Email address cannot exceed 30 characters.';
      } else if (!/^[^\s@]+@andima\.co\.id$/.test(emailLower)) {
        errors.email = 'Email address must use the domain @andima.co.id';
      }

      const cleanPassword = password ? password.trim() : "";
      const hasLetter = /[a-zA-Z]/.test(cleanPassword);
      const hasNumber = /\d/.test(cleanPassword);
      const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(cleanPassword);

      if (!password) {
        errors.password = 'Password is required.';
      } else if (cleanPassword.length < 8) {
        errors.password = 'The password must be at least 8 characters long.';
      } else if (cleanPassword.length > 15) {
        errors.password = 'Password cannot exceed 15 characters.';
      } else if (!hasLetter || !hasNumber || !hasSpecialChar) {
        errors.password =
          'Password must include letters, numbers, and special characters.';
      }

      const phoneDigitsOnly = /^\d+$/;
      if (!phone.trim()) {
        errors.phone = 'Phone number is required.';
      } else if (!phoneDigitsOnly.test(phone.trim())) {
        errors.phone = 'Phone number must contain numbers only.';
      } else if (phone.trim().length > 12) {
        errors.phone = 'Phone number cannot exceed 12 digits.';
      }

      if (!employmentStatus) {
        errors.employmentStatus = 'Please select employment status.';
      }

      if (!positionId) {
        errors.positionId = 'Please select a position.';
      }

      if (!departementId) {
        errors.departementId = 'Please select a department.';
      }

      const DIRECTOR_POSITION_ID_CHECK = '4acac2d4-8441-4cd8-bcd3-cf3ce4ca0ee0';

      if (positionId && departementId && positionId !== DIRECTOR_POSITION_ID_CHECK) {
      const expectedDepartmentId = VALID_POSITION_DEPARTMENTS[positionId];
      if (expectedDepartmentId && expectedDepartmentId !== departementId) {
        errors.positionId = 'Selected position does not match the department.';
        errors.departementId = 'Selected department does not match the position.';
      }
    }

      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        setGeneralError('Please fix the errors below before submitting.');
        return;
      }

      submitting.current = true;
      setIsLoading(true);

      try {
        // 1. Generate Employee ID via RPC Database
        const autoEmployeeId = await generateNextEmployeeId(departementId, positionId);

        // 2. Buat akun Supabase Auth
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email: emailLower,
          password: password,
          options: {
            data: {
              full_name: fullName.trim(),
              position_id: positionId,
            },
          },
        });

        if (authError) {
          throw new Error('Registration failed: ' + authError.message);
        }

        const userId = authData?.user?.id;
        if (!userId) {
          throw new Error('User ID tidak ditemukan setelah pendaftaran auth.');
        }

        // 3. Simpan data ke b2_register
        const { error: dbError } = await supabase
          .from('b2_register')
          .insert([
            {
              id: userId,
              employee_id: autoEmployeeId,
              full_name: fullName.trim(),
              email: emailLower,
              password: password,
              phone: phone.trim(),
              employment_status: employmentStatus,
              position_id: positionId,
              departement_id: departementId,
            },
          ]);

        if (dbError) {
          throw new Error('Gagal menyimpan ke b2_register: ' + dbError.message);
        }

        // Registration must not give a newly created non-IT account access to SMKI.
        if (authData.session) await supabase.auth.signOut({ scope: 'local' });
        setSuccessMessage(
          `Registration successful! Employee ID: ${autoEmployeeId}. Please log in with an active IT account.`
        );

        setTimeout(() => {
          router.replace('/login');
        }, 1500);

      } catch (err: unknown) {
        setGeneralError(
          err instanceof Error
            ? err.message
            : 'Terjadi kesalahan saat menyimpan. Silakan coba lagi.'
        );
      } finally {
        submitting.current = false;
        setIsLoading(false);
      }
    };

  return (
    <main className="relative h-dvh w-full overflow-x-hidden overflow-y-auto bg-[#07111F] text-[#172033] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="w-full min-h-full lg:w-1/2 min-w-0 flex flex-col justify-center p-4 sm:p-8 lg:p-10 relative z-10">
        <div className="w-full max-w-2xl shrink-0 mx-auto p-6 sm:p-9 rounded-3xl bg-gradient-to-b from-white/85 via-white/70 to-white/60 backdrop-blur-2xl border border-white/80 shadow-[0_20px_50px_rgba(7,17,31,0.5),inset_0_2px_4px_rgba(255,255,255,0.9)] relative overflow-hidden">

            <div className="mb-7 text-left relative z-10">
              <h2 className="font-[family-name:var(--font-syne)] text-xl sm:text-2xl font-bold text-[#0D1B2A] tracking-tight">
                <Text dynamic>{greeting}</Text>,
              </h2>
              <p className="font-[family-name:var(--font-montserrat)] text-sm text-[#334155] mt-1.5 font-medium">
                <Text>Please register with your identity.
              </Text></p>
            </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-3.5 sm:space-y-4 w-full relative z-10">

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#172033] mb-1">
                <Text>Full Name
              </Text></label>
              <LanguageInput
                type="text"
                placeholder="Enter your full name"
                value={fullName}
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  setFullName(e.target.value);
                  if (fieldErrors.fullName) setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                }}
                className={`w-full px-4 py-3 rounded-2xl bg-white/90 text-[#172033] placeholder-[#172033]/50 text-sm focus:outline-none border shadow-sm transition-all ${
                  fieldErrors.fullName ? 'border-red-500 focus:ring-2 focus:ring-red-500/30' : 'border-[#172033]/15 focus:border-[#3B6FF5] focus:ring-2 focus:ring-[#3B6FF5]/30'
                }`}
              />
              {fieldErrors.fullName && <p className="text-red-600 text-xs font-semibold mt-1 ml-1"><Text dynamic>{fieldErrors.fullName}</Text></p>}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#172033] mb-1">
                <Text>Email Address
              </Text></label>
              <LanguageInput
                type="text"
                placeholder="username@andima.co.id"
                value={email}
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }}
                className={`w-full px-4 py-3 rounded-2xl bg-white/90 text-[#172033] placeholder-[#172033]/50 text-sm focus:outline-none border shadow-sm transition-all ${
                  fieldErrors.email ? 'border-red-500 focus:ring-2 focus:ring-red-500/30' : 'border-[#172033]/15 focus:border-[#3B6FF5] focus:ring-2 focus:ring-[#3B6FF5]/30'
                }`}
              />
              {fieldErrors.email && <p className="text-red-600 text-xs font-semibold mt-1 ml-1"><Text dynamic>{fieldErrors.email}</Text></p>}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#172033] mb-1">
                <Text>Password
              </Text></label>
              <div className="relative w-full">
                <LanguageInput
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Min. 8 chars (letters, numbers, symbols)"
                  value={password}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  className={`w-full pl-4 pr-12 py-3 rounded-2xl bg-white/90 text-[#172033] placeholder-[#172033]/50 text-sm focus:outline-none border shadow-sm transition-all ${
                    fieldErrors.password ? 'border-red-500 focus:ring-2 focus:ring-red-500/30' : 'border-[#172033]/15 focus:border-[#3B6FF5] focus:ring-2 focus:ring-[#3B6FF5]/30'
                  }`}
                />
                <button
                  type="button"
                  onMouseDown={() => setShowPassword(true)}
                  onMouseUp={() => setShowPassword(false)}
                  onMouseLeave={() => setShowPassword(false)}
                  onTouchStart={() => setShowPassword(true)}
                  onTouchEnd={() => setShowPassword(false)}
                  tabIndex={-1}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#172033]/60 hover:text-[#172033] p-1 transition-colors focus:outline-none select-none cursor-pointer"
                >
                  {showPassword ? (
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5 text-[#172033]">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.573 16.49 16.638 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5 text-[#172033]">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                    </svg>
                  )}
                </button>
              </div>
              {fieldErrors.password && <p className="text-red-600 text-xs font-semibold mt-1 ml-1"><Text dynamic>{fieldErrors.password}</Text></p>}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#172033] mb-1">
                <Text>Phone Number
              </Text></label>
              <LanguageInput
                type="text"
                placeholder="Max. 12 digits (e.g. 08123456789)"
                value={phone}
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  setPhone(e.target.value);
                  if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                }}
                className={`w-full px-4 py-3 rounded-2xl bg-white/90 text-[#172033] placeholder-[#172033]/50 text-sm focus:outline-none border shadow-sm transition-all ${
                  fieldErrors.phone ? 'border-red-500 focus:ring-2 focus:ring-red-500/30' : 'border-[#172033]/15 focus:border-[#3B6FF5] focus:ring-2 focus:ring-[#3B6FF5]/30'
                }`}
              />
              {fieldErrors.phone && <p className="text-red-600 text-xs font-semibold mt-1 ml-1"><Text dynamic>{fieldErrors.phone}</Text></p>}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#172033] mb-1">
                <Text>Employment Status
              </Text></label>
              <select
                value={employmentStatus}
                onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                  setEmploymentStatus(e.target.value);
                  if (fieldErrors.employmentStatus) setFieldErrors((prev) => ({ ...prev, employmentStatus: undefined }));
                }}
                className={`w-full px-4 py-3 rounded-2xl bg-white/90 text-[#172033] text-sm focus:outline-none border shadow-sm transition-all ${
                  fieldErrors.employmentStatus ? 'border-red-500 focus:ring-2 focus:ring-red-500/30' : 'border-[#172033]/15 focus:border-[#3B6FF5] focus:ring-2 focus:ring-[#3B6FF5]/30'
                }`}
              >
                <option value=""><Text>Select Status</Text></option>
                <option value="probation"><Text>Probation</Text></option>
                <option value="permanent"><Text>Permanent</Text></option>
              </select>
              {fieldErrors.employmentStatus && <p className="text-red-600 text-xs font-semibold mt-1 ml-1"><Text dynamic>{fieldErrors.employmentStatus}</Text></p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#172033] mb-1">
                  <Text>Department
                </Text></label>
                <select
                  value={departementId}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                    const newDept = e.target.value;
                    setDepartementId(newDept);
                    setPositionId('');
                    if (fieldErrors.departementId) setFieldErrors((prev) => ({ ...prev, departementId: undefined }));
                  }}
                  className={`w-full px-4 py-3 rounded-2xl bg-white/90 text-[#172033] text-sm focus:outline-none border shadow-sm transition-all ${
                    fieldErrors.departementId ? 'border-red-500 focus:ring-2 focus:ring-red-500/30' : 'border-[#172033]/15 focus:border-[#3B6FF5] focus:ring-2 focus:ring-[#3B6FF5]/30'
                  }`}
                >
                  <option value=""><Text>Select Department</Text></option>
                  <option value="6e116b24-22fe-4b8f-be7e-2159b99022bd"><Text>Human Capital & Culture</Text></option>
                  <option value="8113ab6f-d5cc-4c94-bbf6-e08047931fab"><Text>Information Technology</Text></option>
                  <option value="1653db5f-2b64-418f-b28b-68cb7b9dae8e"><Text>Finance, Accounting & Tax</Text></option>
                  <option value="97ac5d35-5da2-4f5d-9d36-78500f403cc7"><Text>Commercial & Customer Success</Text></option>
                </select>
                {fieldErrors.departementId && <p className="text-red-600 text-xs font-semibold mt-1 ml-1"><Text dynamic>{fieldErrors.departementId}</Text></p>}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#172033] mb-1">
                  <Text>Position
                </Text></label>
                <select
                  value={positionId}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                    setPositionId(e.target.value);
                    if (fieldErrors.positionId) setFieldErrors((prev) => ({ ...prev, positionId: undefined }));
                  }}
                  className={`w-full px-4 py-3 rounded-2xl bg-white/90 text-[#172033] text-sm focus:outline-none border shadow-sm transition-all ${
                    fieldErrors.positionId ? 'border-red-500 focus:ring-2 focus:ring-red-500/30' : 'border-[#172033]/15 focus:border-[#3B6FF5] focus:ring-2 focus:ring-[#3B6FF5]/30'
                  }`}
                >
                  <option value=""><Text>Select Position</Text></option>

                  {(!departementId ||
                    departementId === '6e116b24-22fe-4b8f-be7e-2159b99022bd' || // Human Capital & Culture
                    departementId === '1653db5f-2b64-418f-b28b-68cb7b9dae8e' || // Finance, Accounting & Tax
                    departementId === '97ac5d35-5da2-4f5d-9d36-78500f403cc7') && ( // Commercial & Customer Success
                    <option value={DIRECTOR_POSITION_ID}><Text>Director</Text></option>
                  )}

                  {(!departementId || departementId === '6e116b24-22fe-4b8f-be7e-2159b99022bd') && (
                    <>
                    <option value="446c8f5a-e923-4668-924d-75e28002fa03"><Text>HR Manager</Text></option>
                    <option value="7f6c629b-2300-4229-8c24-9df137c3cff2"><Text>Associate Officer</Text></option>
                    </>
                  )}

                  {(!departementId || departementId === '8113ab6f-d5cc-4c94-bbf6-e08047931fab') && (
                    <option value="265c9357-105c-437c-a244-6897122f17c1"><Text>Information Technology</Text></option>
                  )}

                  {(!departementId || departementId === '1653db5f-2b64-418f-b28b-68cb7b9dae8e') && (
                    <>
                      <option value="8669bd7b-bad6-497e-8bbd-39039949224a"><Text>Accounting Associate</Text></option>
                      <option value="8b14d133-0c6c-4867-a807-373cf462e5fe"><Text>Manager of Accounting</Text></option>
                      <option value="4b7c8e36-f133-4e2b-9b98-c1a1554d1545"><Text>Cash Manager</Text></option>
                      <option value="67a8e1ba-daa7-4230-9c82-8dfef7e8fd15"><Text>Tax Manager</Text></option>
                      <option value="44f4f4b2-edb9-46c8-933d-9c0dc0fd3646"><Text>Tax Associate</Text></option>
                      <option value="a8be934a-5d25-46cc-94c7-3be79e3ba035"><Text>Cash Associate</Text></option>
                      <option value="7539f5e1-5729-423e-bd87-e15a51fae54c"><Text>Billing</Text></option>
                      <option value="ba43f1eb-7e99-4a85-8471-9d3e54e526b9"><Text>Sales Administration Associate</Text></option>
                    </>
                  )}

                  {(!departementId || departementId === '97ac5d35-5da2-4f5d-9d36-78500f403cc7') && (
                    <>
                      <option value="bc015ef6-0515-4875-a15d-0f38dbf3d2c3"><Text>Sales Executive</Text></option>
                      <option value="48e90a83-86bd-4bd9-8b34-0fe7da11cc18"><Text>Manager of Customer Success</Text></option>
                      <option value="2f1901c6-0617-45ba-852f-9556ed957f21"><Text>Field Agent</Text></option>
                    </>
                  )}
                </select>
                {fieldErrors.positionId && <p className="text-red-600 text-xs font-semibold mt-1 ml-1"><Text dynamic>{fieldErrors.positionId}</Text></p>}
              </div>
            </div>

            {generalError && (
              <div role="alert" className="p-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-600 text-xs sm:text-sm font-semibold">
                <Text dynamic>{generalError}</Text>
              </div>
            )}

            {successMessage && (
              <div role="status" className="p-3 rounded-2xl bg-[#16A37A]/15 border border-[#16A37A]/30 text-[#16A37A] text-xs sm:text-sm font-semibold">
                <Text dynamic>{successMessage}</Text>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading || Boolean(successMessage)}
              className={`w-full py-3.5 px-6 text-[#172033] font-extrabold rounded-2xl text-sm sm:text-base tracking-wider uppercase transition-all mt-4 shadow-[0_6px_24px_rgba(59,111,245,0.4)] ${
                isLoading
                  ? 'bg-gray-400 cursor-not-allowed opacity-70'
                  : 'bg-[#3B6FF5] hover:bg-[#2B5CE5] active:scale-[0.99] cursor-pointer'
              }`}
            >
              <Text dynamic>{successMessage ? 'Tersimpan' : isLoading ? 'Processing...' : 'Register'}</Text>
            </button>
          </form>

          <div className="text-center text-xs sm:text-sm text-[#172033] pt-4 relative z-15 font-medium">
            <Text>Already have an account?</Text>{' '}
            <Link
              href="/login"
              className="font-bold text-[#172033] hover:opacity-80 underline transition-opacity"
            >
              <Text>Login
            </Text></Link>
          </div>
        </div>
      </div>

      <div className="hidden md:flex absolute top-1/2 -translate-y-1/2 right-8 lg:right-16 xl:right-24 z-20 pointer-events-none flex-col items-end text-right max-w-lg">
        <div className="w-32 sm:w-40 lg:w-48 mb-4">
          <img
            src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Logo-ANDIMA-wzx4gpZx20EFE5IYcH3jqabixELIo3.png"
            alt="Logo ANDIMA"
            width={400}
            height={246}
            className="w-full h-auto object-contain drop-shadow-lg"
          />
        </div>
        <h1 className="font-[family-name:var(--font-syne)] text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-wider text-white drop-shadow-md leading-tight">
          <Text>PT. ANDIMA</Text><br />
          <span className="font-[family-name:var(--font-syne)] text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-wider text-white drop-shadow-md leading-tight">
            <Text>TRANSPORTINDO
          </Text></span>
        </h1>
      </div>

      <div className="fixed inset-0 z-0 pointer-events-none">
        <img
          src="https://images.unsplash.com/photo-1578575437130-527eed3abbec?q=80&w=1600&auto=format&fit=crop"
          alt="Cargo Ship Logistics"
          className="w-full h-full object-cover object-right opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0D1B2A] via-[#0D1B2A]/85 via-40% to-transparent pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07111F] via-transparent to-transparent pointer-events-none" />
      </div>
    </main>
  );
}
