import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Banknote,
  Calendar,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardPlus,
  Edit3,
  FileText,
  HeartPulse,
  Phone,
  Pill,
  Plus,
  Search,
  SlidersHorizontal,
  Stethoscope,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAuthNotifications } from '../../context/AuthNotificationsContext';
import { usePortal } from '../../context/PortalContext';
import type {
  PatientDetailPayload,
  PatientGender,
  PatientVisitType,
  PatientWithStats,
} from '../../types/patient';
import {
  buildPrefilledRxUrl,
  computePatientDirectoryStats,
  extractPatientMedicationHistory,
  filterPatients,
  formatClinicalTimestamp,
  hasKnownAllergy,
  type PatientFilterKind,
} from '../../utils/patientLogic';
import {
  buildStudioRequestHeaders,
  isPrivilegedAdminRole,
} from '../../utils/studioLogic';
import { StudioShell } from '../../components/StudioShell';

const BLOOD_GROUPS = ['Unknown', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

export function StudioPatientsPage() {
  const { session, navigate, search, activeRolePermissions } = usePortal();
  const { authToken, authUser } = useAuthNotifications();
  const isAdminScope = isPrivilegedAdminRole(session.roleId);

  const [patients, setPatients] = useState<PatientWithStats[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    new URLSearchParams(search).get('patientId')
  );
  const [detail, setDetail] = useState<PatientDetailPayload | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterKind, setFilterKind] = useState<PatientFilterKind>('all');
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [mobileShowDetail, setMobileShowDetail] = useState<boolean>(() =>
    Boolean(new URLSearchParams(search).get('patientId'))
  );

  // New Patient modal state
  const [showAddPatient, setShowAddPatient] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState('');
  const [newGender, setNewGender] = useState<PatientGender>('Male');
  const [newPhone, setNewPhone] = useState('');
  const [newBloodGroup, setNewBloodGroup] = useState('O+');
  const [newAllergies, setNewAllergies] = useState('');
  const [newChronic, setNewChronic] = useState('');
  const [newInitDiagnosis, setNewInitDiagnosis] = useState('');
  const [newInitVitals, setNewInitVitals] = useState('');
  const [newInitNotes, setNewInitNotes] = useState('');
  const [creatingPatient, setCreatingPatient] = useState(false);
  const [patientFormError, setPatientFormError] = useState<string | null>(null);

  // Add Visit form state
  const [showAddVisit, setShowAddVisit] = useState(false);
  const [visitType, setVisitType] = useState<PatientVisitType>('consultation');
  const [visitTitle, setVisitTitle] = useState('');
  const [visitVitals, setVisitVitals] = useState('');
  const [visitDiagnosis, setVisitDiagnosis] = useState('');
  const [visitNotes, setVisitNotes] = useState('');
  const [savingVisit, setSavingVisit] = useState(false);
  const [visitError, setVisitError] = useState<string | null>(null);

  // Edit Profile form state
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [editAge, setEditAge] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editBloodGroup, setEditBloodGroup] = useState('Unknown');
  const [editAllergies, setEditAllergies] = useState('');
  const [editChronic, setEditChronic] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const studioHeaders = useMemo(
    () =>
      buildStudioRequestHeaders({
        authToken,
        authUser,
        session,
        activeRolePermissions,
        json: true,
      }),
    [authToken, authUser, session, activeRolePermissions]
  );

  const loadPatients = useCallback(
    async (preferSelectId?: string) => {
      try {
        const res = await fetch('/api/studio/patients', { headers: studioHeaders });
        if (!res.ok) return;
        const data = (await res.json()) as { patients?: PatientWithStats[] };
        const list = data.patients ?? [];
        setPatients(list);

        setSelectedId((prev) => {
          if (preferSelectId && list.some((p) => p.id === preferSelectId)) return preferSelectId;
          if (prev && list.some((p) => p.id === prev)) return prev;
          return list[0]?.id ?? null;
        });
      } finally {
        setLoadingList(false);
      }
    },
    [studioHeaders]
  );

  const loadDetail = useCallback(
    async (patientId: string) => {
      setLoadingDetail(true);
      try {
        const res = await fetch(`/api/studio/patients/${encodeURIComponent(patientId)}`, {
          headers: studioHeaders,
        });
        if (!res.ok) return;
        const payload = (await res.json()) as PatientDetailPayload;
        setDetail(payload);
        setEditAge(payload.patient.age);
        setEditPhone(payload.patient.phone || '');
        setEditBloodGroup(payload.patient.bloodGroup);
        setEditAllergies(payload.patient.allergies);
        setEditChronic(payload.patient.chronicConditions);
      } finally {
        setLoadingDetail(false);
      }
    },
    [studioHeaders]
  );

  useEffect(() => {
    const requestedId = new URLSearchParams(search).get('patientId');
    if (requestedId) {
      setMobileShowDetail(true);
    }
    loadPatients(requestedId || undefined);
  }, [loadPatients, search]);

  useEffect(() => {
    if (selectedId) {
      loadDetail(selectedId);
      setShowAddVisit(false);
      setShowEditProfile(false);
    } else {
      setDetail(null);
    }
  }, [selectedId, loadDetail]);

  const stats = useMemo(() => computePatientDirectoryStats(patients), [patients]);

  const filteredList = useMemo(
    () => filterPatients(patients, searchQuery, filterKind),
    [patients, searchQuery, filterKind]
  );

  const medicationHistory = useMemo(
    () => extractPatientMedicationHistory(detail?.visits ?? []),
    [detail]
  );

  const handleCreatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    setPatientFormError(null);
    setCreatingPatient(true);
    try {
      const res = await fetch('/api/studio/patients', {
        method: 'POST',
        headers: studioHeaders,
        body: JSON.stringify({
          fullName: newName,
          age: newAge,
          gender: newGender,
          phone: newPhone,
          bloodGroup: newBloodGroup,
          allergies: newAllergies,
          chronicConditions: newChronic,
          initialDiagnosis: newInitDiagnosis,
          initialVitals: newInitVitals,
          initialNotes: newInitNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPatientFormError(data.error || 'Could not register patient.');
        return;
      }
      const createdId = (data as PatientDetailPayload).patient.id;
      setShowAddPatient(false);
      setMobileShowDetail(true);
      setNewName('');
      setNewAge('');
      setNewPhone('');
      setNewAllergies('');
      setNewChronic('');
      setNewInitDiagnosis('');
      setNewInitVitals('');
      setNewInitNotes('');
      await loadPatients(createdId);
      await loadDetail(createdId);
    } finally {
      setCreatingPatient(false);
    }
  };

  const handleAddVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    setVisitError(null);
    setSavingVisit(true);
    try {
      const res = await fetch(
        `/api/studio/patients/${encodeURIComponent(selectedId)}/visits`,
        {
          method: 'POST',
          headers: studioHeaders,
          body: JSON.stringify({
            visitType,
            title: visitTitle,
            vitals: visitVitals,
            diagnosis: visitDiagnosis,
            notes: visitNotes,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setVisitError(data.error || 'Could not record clinical visit.');
        return;
      }
      setDetail(data as PatientDetailPayload);
      setShowAddVisit(false);
      setVisitTitle('');
      setVisitVitals('');
      setVisitDiagnosis('');
      setVisitNotes('');
      await loadPatients(selectedId);
    } finally {
      setSavingVisit(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    setSavingProfile(true);
    try {
      const res = await fetch(`/api/studio/patients/${encodeURIComponent(selectedId)}`, {
        method: 'PUT',
        headers: studioHeaders,
        body: JSON.stringify({
          age: editAge,
          phone: editPhone,
          bloodGroup: editBloodGroup,
          allergies: editAllergies,
          chronicConditions: editChronic,
        }),
      });
      if (!res.ok) return;
      const updated = (await res.json()) as PatientDetailPayload;
      setDetail(updated);
      setShowEditProfile(false);
      await loadPatients(selectedId);
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <StudioShell
      title="Patient Directory & Clinical History"
      subtitle={
        isAdminScope
          ? 'Admin View: Managing all users’ patient charts, allergy flags, and Digital Rx records'
          : 'Personal Workspace: Showing only your own patient charts, visits, and Digital Rx records'
      }
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/studio/prescriptions')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#064E3B] bg-white border border-[#064E3B]/30 hover:border-[#064E3B] rounded-lg transition-colors whitespace-nowrap"
          >
            <Stethoscope className="w-4 h-4" aria-hidden="true" />
            <span>Prescriptions</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddPatient(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>Add Patient</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6 min-w-0">
        {/* Collapsible Directory Metrics under Advanced Options */}
        <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
          <button
            type="button"
            aria-expanded={showAdvancedOptions}
            onClick={() => setShowAdvancedOptions((v) => !v)}
            className="w-full px-5 py-3 min-h-[44px] flex items-center justify-between gap-3 text-left hover:bg-[#F4FBF8] transition-colors"
          >
            <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-stone-900">
              <SlidersHorizontal className="w-4 h-4 text-[#064E3B] shrink-0" aria-hidden="true" />
              <span>Advanced Options</span>
              <span className="text-xs font-normal text-stone-500 hidden sm:inline">
                · Patient directory analytics ({loadingList ? '—' : stats.totalPatients} patients ·{' '}
                {loadingList ? '—' : stats.allergyAlertCount} allergy alerts)
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#064E3B] whitespace-nowrap shrink-0">
              <span>{showAdvancedOptions ? 'Hide' : 'Show'}</span>
              {showAdvancedOptions ? (
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              )}
            </span>
          </button>

          {showAdvancedOptions && (
            <section className="p-4 sm:p-5 pt-2 border-t border-stone-100 bg-[#F4FBF8]/50 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5">
                <div className="flex items-center justify-between text-xs font-medium text-stone-500">
                  <span>Registered Patients</span>
                  <Users className="w-4 h-4 text-[#064E3B] shrink-0" aria-hidden="true" />
                </div>
                <div className="mt-2 text-2xl font-editorial font-medium text-stone-900 tabular-nums">
                  {loadingList ? '—' : stats.totalPatients}
                </div>
                <div className="mt-1 text-[11px] sm:text-xs text-stone-500">Synced with Digital Rx</div>
              </div>

              <div className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5">
                <div className="flex items-center justify-between text-xs font-medium text-stone-500">
                  <span>Total Clinical Visits</span>
                  <Activity className="w-4 h-4 text-[#064E3B] shrink-0" aria-hidden="true" />
                </div>
                <div className="mt-2 text-2xl font-editorial font-medium text-stone-900 tabular-nums">
                  {loadingList ? '—' : stats.totalVisits}
                </div>
                <div className="mt-1 text-[11px] sm:text-xs text-stone-500">Consultations &amp; Rx</div>
              </div>

              <div className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5">
                <div className="flex items-center justify-between text-xs font-medium text-stone-500">
                  <span>Chronic Follow-Ups</span>
                  <HeartPulse className="w-4 h-4 text-[#064E3B] shrink-0" aria-hidden="true" />
                </div>
                <div className="mt-2 text-2xl font-editorial font-medium text-stone-900 tabular-nums">
                  {loadingList ? '—' : stats.chronicCount}
                </div>
                <div className="mt-1 text-[11px] sm:text-xs text-stone-500">Ongoing monitoring</div>
              </div>

              <div className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5">
                <div className="flex items-center justify-between text-xs font-medium text-stone-500">
                  <span>Allergy Alerts</span>
                  <AlertTriangle className="w-4 h-4 text-[#991B1B] shrink-0" aria-hidden="true" />
                </div>
                <div className="mt-2 text-2xl font-editorial font-medium text-stone-900 tabular-nums">
                  {loadingList ? '—' : stats.allergyAlertCount}
                </div>
                <div className="mt-1 text-[11px] sm:text-xs text-stone-500">Drug / food flags</div>
              </div>
            </section>
          )}
        </div>

        {/* Two-Pane Patient List & History Chart (Master-Detail on Mobile, Side-by-Side on Desktop) */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.35fr)] gap-6 items-start min-w-0">
          {/* Left Pane: Searchable Patient List */}
          <section
            className={`${
              mobileShowDetail && detail ? 'hidden lg:block' : ''
            } min-w-0 bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-4`}
          >
            <div className="space-y-3">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  inputMode="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, MRN, phone, or diagnosis..."
                  className="w-full pl-9 pr-3 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-base sm:text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg focus:outline-none focus:border-[#064E3B]"
                />
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1 p-1 bg-[#ECFDF5] rounded-lg">
                {(
                  [
                    { key: 'all', label: `All (${patients.length})` },
                    { key: 'chronic', label: 'Chronic' },
                    { key: 'allergy', label: 'Allergy Alert' },
                    { key: 'pending_rx', label: 'Pending bKash' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilterKind(tab.key)}
                    className={`px-3 py-2 sm:px-2.5 sm:py-1 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                      filterKind === tab.key
                        ? 'bg-white text-stone-900 shadow-2xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredList.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-stone-200 rounded-xl bg-[#F4FBF8] text-xs text-stone-500">
                No matching patient charts found.
              </div>
            ) : (
              <div className="divide-y divide-stone-200 border border-stone-200 rounded-xl overflow-hidden">
                {filteredList.map((patient) => {
                  const selected = patient.id === selectedId;
                  const allergyAlert = hasKnownAllergy(patient.allergies);
                  return (
                    <button
                      key={patient.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(patient.id);
                        setMobileShowDetail(true);
                      }}
                      className={`w-full text-left p-4 transition-colors ${
                        selected
                          ? 'bg-[#ECFDF5] ring-1 ring-inset ring-[#064E3B]/35'
                          : 'bg-white hover:bg-[#F4FBF8]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono font-semibold text-[#064E3B]">
                          {patient.mrn}
                        </span>
                        <span className="font-mono text-stone-500 tabular-nums inline-flex items-center gap-1">
                          <span>
                            {patient.visitCount} {patient.visitCount === 1 ? 'visit' : 'visits'} ·{' '}
                            {patient.rxCount} Rx
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-stone-400 lg:hidden" aria-hidden="true" />
                        </span>
                      </div>

                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-stone-900 truncate">
                          {patient.fullName}
                        </span>
                        {allergyAlert && (
                          <span className="text-[11px] font-semibold text-[#991B1B] shrink-0">
                            Allergy
                          </span>
                        )}
                      </div>

                      <div className="mt-0.5 text-xs text-stone-600 truncate">
                        {patient.age} · {patient.gender} · Blood {patient.bloodGroup}
                        {patient.phone ? ` · ${patient.phone}` : ''}
                      </div>

                      {(patient.latestDiagnosis || patient.chronicConditions) && (
                        <div className="mt-1 text-[11px] text-stone-500 truncate">
                          {patient.latestDiagnosis || patient.chronicConditions}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Right Pane: Patient Chart & Visit History Timeline */}
          <section
            className={`${
              mobileShowDetail && (detail || loadingDetail) ? '' : 'hidden lg:block'
            } min-w-0 bg-white border border-stone-200 rounded-2xl p-4 sm:p-6 space-y-5`}
          >
            {mobileShowDetail && (
              <div className="lg:hidden flex items-center justify-between pb-3 border-b border-stone-100">
                <button
                  type="button"
                  onClick={() => setMobileShowDetail(false)}
                  className="inline-flex items-center gap-2 px-3 py-2 min-h-[44px] text-xs font-semibold text-[#064E3B] bg-[#ECFDF5] border border-[#064E3B]/25 rounded-xl"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>All Patients</span>
                </button>
                {detail && (
                  <span className="text-xs font-mono text-stone-500">{detail.patient.mrn}</span>
                )}
              </div>
            )}

            {!detail && !loadingDetail && (
              <div className="py-12 text-center text-sm text-stone-500">
                Select a patient from the directory to view their full clinical history.
              </div>
            )}

            {detail && (
              <>
                {/* Patient Clinical Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-stone-200 pb-5">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-mono text-[#064E3B]">
                      <span>{detail.patient.mrn}</span>
                      <span aria-hidden="true" className="text-stone-300">
                        ·
                      </span>
                      <span>Blood {detail.patient.bloodGroup}</span>
                    </div>
                    <h2 className="text-2xl font-editorial font-medium text-stone-900">
                      {detail.patient.fullName}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600">
                      <span>
                        {detail.patient.age} · {detail.patient.gender}
                      </span>
                      {detail.patient.phone && (
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Phone className="w-3 h-3 text-stone-400" aria-hidden="true" />
                          <span>{detail.patient.phone}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => navigate(buildPrefilledRxUrl(detail.patient))}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-1.5 min-h-[44px] sm:min-h-0 text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Write New Rx</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddVisit((prev) => !prev)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium text-stone-800 bg-[#F4FBF8] border border-stone-300 hover:border-[#064E3B] rounded-lg whitespace-nowrap"
                    >
                      <ClipboardPlus className="w-3.5 h-3.5 text-[#064E3B]" aria-hidden="true" />
                      <span>Add Visit Note</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowEditProfile((prev) => !prev)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium text-stone-700 bg-white border border-stone-300 hover:border-stone-400 rounded-lg whitespace-nowrap"
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                  </div>
                </div>

                {/* Complete Patient Information Summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl border border-stone-200 bg-[#F4FBF8]">
                    <div className="text-[11px] text-stone-500">Total Visits</div>
                    <div className="mt-0.5 font-mono font-semibold text-stone-900 tabular-nums">
                      {detail.patient.visitCount} {detail.patient.visitCount === 1 ? 'visit' : 'visits'} ·{' '}
                      {detail.patient.rxCount} Rx
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-stone-200 bg-[#F4FBF8]">
                    <div className="text-[11px] text-stone-500">Old Medicines</div>
                    <div className="mt-0.5 font-mono font-semibold text-[#064E3B] tabular-nums">
                      {medicationHistory.length} prescribed
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-stone-200 bg-[#F4FBF8]">
                    <div className="text-[11px] text-stone-500">Last Visit</div>
                    <div className="mt-0.5 font-mono text-stone-900 tabular-nums truncate">
                      {formatClinicalTimestamp(detail.patient.lastVisitAt).split(',')[0]}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-stone-200 bg-[#F4FBF8]">
                    <div className="text-[11px] text-stone-500">Chart Created</div>
                    <div className="mt-0.5 font-mono text-stone-900 tabular-nums truncate">
                      {formatClinicalTimestamp(detail.patient.createdAt).split(',')[0]}
                    </div>
                  </div>
                </div>

                {/* Allergy & Chronic Conditions Summary */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    className={`p-3.5 rounded-xl border text-xs ${
                      hasKnownAllergy(detail.patient.allergies)
                        ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]'
                        : 'bg-[#F4FBF8] border-stone-200 text-stone-700'
                    }`}
                  >
                    <div className="font-semibold flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Allergies</span>
                    </div>
                    <div className="mt-1">{detail.patient.allergies || 'None known'}</div>
                  </div>

                  <div className="p-3.5 rounded-xl border border-stone-200 bg-[#F4FBF8] text-xs text-stone-700">
                    <div className="font-semibold flex items-center gap-1.5 text-stone-900">
                      <HeartPulse className="w-3.5 h-3.5 text-[#064E3B] shrink-0" aria-hidden="true" />
                      <span>Chronic Conditions</span>
                    </div>
                    <div className="mt-1">
                      {detail.patient.chronicConditions || 'No chronic conditions recorded'}
                    </div>
                  </div>
                </div>

                {/* Inline Edit Patient Profile Form */}
                {showEditProfile && (
                  <form
                    onSubmit={handleSaveProfile}
                    className="p-4 rounded-xl border border-stone-200 bg-[#F4FBF8] space-y-3"
                  >
                    <div className="text-xs font-semibold text-stone-900">
                      Update Clinical Profile
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-stone-600 mb-1">
                          Age
                        </label>
                        <input
                          type="text"
                          value={editAge}
                          onChange={(e) => setEditAge(e.target.value)}
                          className="w-full px-3 py-2.5 sm:py-1.5 min-h-[44px] sm:min-h-0 text-base sm:text-xs bg-white border border-stone-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-stone-600 mb-1">
                          Phone / WhatsApp
                        </label>
                        <input
                          type="tel"
                          inputMode="tel"
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          placeholder="017XXXXXXXX"
                          className="w-full px-3 py-2.5 sm:py-1.5 min-h-[44px] sm:min-h-0 text-base sm:text-xs bg-white border border-stone-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-stone-600 mb-1">
                          Blood Group
                        </label>
                        <select
                          value={editBloodGroup}
                          onChange={(e) => setEditBloodGroup(e.target.value)}
                          className="w-full px-3 py-2.5 sm:py-1.5 min-h-[44px] sm:min-h-0 text-base sm:text-xs bg-white border border-stone-300 rounded-lg"
                        >
                          {BLOOD_GROUPS.map((bg) => (
                            <option key={bg} value={bg}>
                              {bg}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-stone-600 mb-1">
                          Allergies
                        </label>
                        <input
                          type="text"
                          value={editAllergies}
                          onChange={(e) => setEditAllergies(e.target.value)}
                          placeholder="e.g. Penicillin, Sulfa, or None known"
                          className="w-full px-3 py-2.5 sm:py-1.5 min-h-[44px] sm:min-h-0 text-base sm:text-xs bg-white border border-stone-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-stone-600 mb-1">
                          Chronic Conditions
                        </label>
                        <input
                          type="text"
                          value={editChronic}
                          onChange={(e) => setEditChronic(e.target.value)}
                          placeholder="e.g. Hypertension, Type 2 Diabetes"
                          className="w-full px-3 py-2.5 sm:py-1.5 min-h-[44px] sm:min-h-0 text-base sm:text-xs bg-white border border-stone-300 rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowEditProfile(false)}
                        className="px-4 py-2.5 min-h-[44px] sm:min-h-0 sm:px-3 sm:py-1.5 text-xs font-medium text-stone-700 bg-white border border-stone-300 rounded-lg"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="px-4 py-2.5 min-h-[44px] sm:min-h-0 sm:px-3.5 sm:py-1.5 text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg"
                      >
                        {savingProfile ? 'Saving...' : 'Save Changes'}
                      </button>
                    </div>
                  </form>
                )}

                {/* Inline Add Visit Note Form */}
                {showAddVisit && (
                  <form
                    onSubmit={handleAddVisit}
                    className="p-4 rounded-xl border border-[#064E3B]/30 bg-[#ECFDF5]/50 space-y-3"
                  >
                    <div className="text-xs font-semibold text-stone-900">
                      Record Clinical Visit or Follow-Up Note
                    </div>
                    {visitError && (
                      <div className="text-xs text-[#991B1B] font-medium">{visitError}</div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-stone-600 mb-1">
                          Visit Type
                        </label>
                        <select
                          value={visitType}
                          onChange={(e) => setVisitType(e.target.value as PatientVisitType)}
                          className="w-full px-3 py-2.5 sm:py-1.5 min-h-[44px] sm:min-h-0 text-base sm:text-xs bg-white border border-stone-300 rounded-lg"
                        >
                          <option value="consultation">Consultation</option>
                          <option value="follow_up">Follow-Up Review</option>
                          <option value="lab_review">Lab / Diagnostic Review</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-stone-600 mb-1">
                          Visit Title
                        </label>
                        <input
                          type="text"
                          value={visitTitle}
                          onChange={(e) => setVisitTitle(e.target.value)}
                          placeholder="e.g. Blood Pressure Follow-Up"
                          required
                          className="w-full px-3 py-2.5 sm:py-1.5 min-h-[44px] sm:min-h-0 text-base sm:text-xs bg-white border border-stone-300 rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-stone-600 mb-1">
                          Vitals (Optional)
                        </label>
                        <input
                          type="text"
                          value={visitVitals}
                          onChange={(e) => setVisitVitals(e.target.value)}
                          placeholder="e.g. BP 124/80 mmHg · Temp 98.6°F"
                          className="w-full px-3 py-2.5 sm:py-1.5 min-h-[44px] sm:min-h-0 text-base sm:text-xs bg-white border border-stone-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-stone-600 mb-1">
                          Diagnosis / Assessment
                        </label>
                        <input
                          type="text"
                          value={visitDiagnosis}
                          onChange={(e) => setVisitDiagnosis(e.target.value)}
                          placeholder="e.g. Controlled Hypertension"
                          className="w-full px-3 py-2.5 sm:py-1.5 min-h-[44px] sm:min-h-0 text-base sm:text-xs bg-white border border-stone-300 rounded-lg"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-stone-600 mb-1">
                        Clinical Notes
                      </label>
                      <textarea
                        rows={2}
                        value={visitNotes}
                        onChange={(e) => setVisitNotes(e.target.value)}
                        placeholder="Observations, lab summary, medication adjustments..."
                        className="w-full px-3 py-2.5 sm:py-1.5 text-base sm:text-xs bg-white border border-stone-300 rounded-lg"
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAddVisit(false)}
                        className="px-4 py-2.5 min-h-[44px] sm:min-h-0 sm:px-3 sm:py-1.5 text-xs font-medium text-stone-700 bg-white border border-stone-300 rounded-lg"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingVisit}
                        className="px-4 py-2.5 min-h-[44px] sm:min-h-0 sm:px-3.5 sm:py-1.5 text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg"
                      >
                        {savingVisit ? 'Recording...' : 'Save Visit Note'}
                      </button>
                    </div>
                  </form>
                )}

                {/* Medication History (Old & Prescribed Medicines) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-editorial font-medium text-stone-900 inline-flex items-center gap-2">
                      <Pill className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                      <span>Medication History & Old Medicines ({medicationHistory.length})</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => navigate(buildPrefilledRxUrl(detail.patient))}
                      className="text-xs font-semibold text-[#064E3B] hover:underline whitespace-nowrap"
                    >
                      + Prescribe New
                    </button>
                  </div>

                  {medicationHistory.length === 0 ? (
                    <div className="py-6 px-4 text-center border border-dashed border-stone-200 rounded-xl bg-[#F4FBF8] text-xs text-stone-500">
                      No previous prescriptions or old medicines recorded yet for {detail.patient.fullName}.
                    </div>
                  ) : (
                    <>
                      {/* Mobile Stacked Cards */}
                      <div className="sm:hidden space-y-2.5">
                        {medicationHistory.map((med) => (
                          <div
                            key={med.key}
                            className="p-3 rounded-xl border border-stone-200 bg-[#F4FBF8] space-y-1 text-xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="font-semibold text-stone-900">
                                  {med.brand}{' '}
                                  <span className="font-mono text-[#064E3B]">{med.strength}</span>
                                </div>
                                <div className="text-[11px] text-stone-500">
                                  {med.generic ? `${med.generic} · ` : ''}
                                  {med.form}
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <div className="font-mono text-[11px] text-stone-800">
                                  {med.rxCode || 'Visit Note'}
                                </div>
                                <div className="text-[11px] text-stone-500">
                                  {formatClinicalTimestamp(med.recordedAt).split(',')[0]}
                                </div>
                              </div>
                            </div>
                            <div className="pt-1 border-t border-stone-200/70 font-mono text-[11px] text-stone-700">
                              {med.schedule} · {med.timing} · {med.duration}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Desktop Table */}
                      <div className="hidden sm:block overflow-x-auto border border-stone-200 rounded-xl bg-[#F4FBF8]">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-stone-200 bg-white text-stone-500">
                              <th className="py-2.5 px-3 font-semibold">Medicine & Strength</th>
                              <th className="py-2.5 px-3 font-semibold">Schedule & Timing</th>
                              <th className="py-2.5 px-3 font-semibold">Duration</th>
                              <th className="py-2.5 px-3 font-semibold">Rx / Date</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-200">
                            {medicationHistory.map((med) => (
                              <tr key={med.key} className="hover:bg-white/70">
                                <td className="py-2.5 px-3">
                                  <div className="font-semibold text-stone-900">
                                    {med.brand}{' '}
                                    <span className="font-mono text-[#064E3B]">{med.strength}</span>
                                  </div>
                                  <div className="text-[11px] text-stone-500">
                                    {med.generic ? `${med.generic} · ` : ''}
                                    {med.form}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3">
                                  <div className="font-mono font-semibold text-stone-800">
                                    {med.schedule}
                                  </div>
                                  <div className="text-[11px] text-stone-600">{med.timing}</div>
                                </td>
                                <td className="py-2.5 px-3 text-stone-800 whitespace-nowrap">
                                  {med.duration}
                                </td>
                                <td className="py-2.5 px-3 whitespace-nowrap">
                                  <div className="font-mono text-stone-800">
                                    {med.rxCode || 'Visit Note'}
                                  </div>
                                  <div className="text-[11px] text-stone-500">
                                    {formatClinicalTimestamp(med.recordedAt).split(',')[0]}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </div>

                {/* Longitudinal Visit History Timeline */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-editorial font-medium text-stone-900">
                      Clinical History Timeline ({detail.visits.length})
                    </h3>
                    <span className="text-[11px] font-mono text-stone-500">Newest first</span>
                  </div>

                  {detail.visits.length === 0 ? (
                    <div className="py-8 text-center border border-dashed border-stone-200 rounded-xl bg-[#F4FBF8] text-xs text-stone-500">
                      No visits or prescriptions recorded yet for this patient.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {detail.visits.map((visit) => (
                        <article
                          key={visit.id}
                          className="p-4 rounded-xl border border-stone-200 bg-[#F4FBF8] space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold uppercase tracking-wider text-[#064E3B] inline-flex items-center gap-1">
                                {visit.rxCode ? (
                                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                                ) : (
                                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                                <span>{visit.visitType.replace('_', ' ')}</span>
                              </span>
                              {visit.rxCode && (
                                <>
                                  <span aria-hidden="true" className="text-stone-300">
                                    ·
                                  </span>
                                  <span className="font-mono text-stone-700">{visit.rxCode}</span>
                                </>
                              )}
                              {visit.paymentStatus && (
                                <>
                                  <span aria-hidden="true" className="text-stone-300">
                                    ·
                                  </span>
                                  <span className="inline-flex items-center gap-1 font-mono text-[#92400E]">
                                    <Banknote className="w-3 h-3" aria-hidden="true" />
                                    <span>
                                      ৳{visit.feeBdt} ({visit.paymentStatus.replace('_', ' ')})
                                    </span>
                                  </span>
                                </>
                              )}
                            </div>

                            <span className="font-mono text-stone-500 tabular-nums">
                              {formatClinicalTimestamp(visit.recordedAt)}
                            </span>
                          </div>

                          <div className="text-sm font-semibold text-stone-900">{visit.title}</div>

                          {visit.diagnosis && (
                            <div className="text-xs text-stone-800">
                              <strong>Assessment:</strong> {visit.diagnosis}
                            </div>
                          )}

                          {visit.vitals && (
                            <div className="text-xs font-mono text-stone-700 bg-white border border-stone-200 rounded-lg px-2.5 py-1.5">
                              {visit.vitals}
                            </div>
                          )}

                          {visit.medicines && visit.medicines.length > 0 && (
                            <div className="bg-white border border-stone-200 rounded-lg divide-y divide-stone-100">
                              {visit.medicines.map((m, idx) => (
                                <div
                                  key={`${visit.id}-m-${m.id || idx}`}
                                  className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                                >
                                  <div>
                                    <span className="font-semibold text-stone-900">
                                      {m.brand} {m.strength}
                                    </span>
                                    {m.generic && (
                                      <span className="text-stone-500 ml-1">({m.generic})</span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-stone-700 font-mono">
                                    {m.schedule} · {m.timing} · {m.duration}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {visit.advice ? (
                            <p className="text-xs text-stone-700 leading-relaxed">
                              <strong>Advice:</strong> {visit.advice}
                              {visit.followUpDate ? ` · Follow-up: ${visit.followUpDate}` : ''}
                            </p>
                          ) : visit.notes ? (
                            <p className="text-xs text-stone-600 leading-relaxed">{visit.notes}</p>
                          ) : null}

                          <div className="pt-1 flex items-center justify-between gap-2 text-[11px] text-stone-500">
                            <span>Recorded by {visit.doctorName}</span>
                            {visit.rxToken && (
                              <button
                                type="button"
                                onClick={() => navigate('/studio/prescriptions')}
                                className="font-semibold text-[#064E3B] hover:underline"
                              >
                                Manage Digital Rx →
                              </button>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      </div>

      {/* Add New Patient Modal (Android Bottom Sheet on Mobile) */}
      {showAddPatient && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/45 backdrop-blur-[2px] p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Register new patient"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddPatient(false);
          }}
        >
          <div className="w-full max-w-lg bg-white border border-stone-200 rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden pb-safe animate-sheet-up sm:animate-none">
            <div className="sm:hidden pt-3 pb-1 flex justify-center bg-[#F4FBF8]">
              <div className="w-10 h-1 bg-stone-300 rounded-full" />
            </div>
            <div className="px-5 py-4 border-b border-stone-200 bg-[#F4FBF8] flex items-center justify-between">
              <div>
                <h2 className="text-lg font-editorial font-medium text-stone-900">
                  Register New Patient Chart
                </h2>
                <p className="text-xs text-stone-500">
                  Saved in SQLite with automatic MRN assignment
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddPatient(false)}
                aria-label="Close new patient form"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleCreatePatient}
              className="p-5 space-y-3.5 max-h-[80vh] overflow-y-auto"
            >
              {patientFormError && (
                <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#991B1B]">
                  {patientFormError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Patient Full Name *
                  </label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Ayesha Siddiqua"
                    required
                    minLength={2}
                    className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">Age *</label>
                  <input
                    type="text"
                    value={newAge}
                    onChange={(e) => setNewAge(e.target.value)}
                    placeholder="e.g. 29 yrs"
                    required
                    className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">Gender</label>
                  <select
                    value={newGender}
                    onChange={(e) => setNewGender(e.target.value as PatientGender)}
                    className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Phone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Blood Group
                  </label>
                  <select
                    value={newBloodGroup}
                    onChange={(e) => setNewBloodGroup(e.target.value)}
                    className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg"
                  >
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Known Allergies
                  </label>
                  <input
                    type="text"
                    value={newAllergies}
                    onChange={(e) => setNewAllergies(e.target.value)}
                    placeholder="e.g. Penicillin or None known"
                    className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Chronic Conditions
                  </label>
                  <input
                    type="text"
                    value={newChronic}
                    onChange={(e) => setNewChronic(e.target.value)}
                    placeholder="e.g. Diabetes, Asthma"
                    className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="border-t border-stone-200 pt-3 space-y-2.5">
                <div className="text-xs font-semibold text-stone-800">
                  Initial Intake Note (Optional)
                </div>
                <input
                  type="text"
                  value={newInitVitals}
                  onChange={(e) => setNewInitVitals(e.target.value)}
                  placeholder="Vitals (e.g. BP 120/78 · Temp 98.4°F · SpO2 99%)"
                  className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs bg-[#F4FBF8] border border-stone-300 rounded-lg"
                />
                <input
                  type="text"
                  value={newInitDiagnosis}
                  onChange={(e) => setNewInitDiagnosis(e.target.value)}
                  placeholder="Initial complaint or diagnosis"
                  className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs bg-[#F4FBF8] border border-stone-300 rounded-lg"
                />
                <textarea
                  rows={2}
                  value={newInitNotes}
                  onChange={(e) => setNewInitNotes(e.target.value)}
                  placeholder="Clinical history notes..."
                  className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-xs bg-[#F4FBF8] border border-stone-300 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddPatient(false)}
                  className="px-4 py-2.5 min-h-[44px] sm:min-h-0 sm:py-2 text-xs font-medium text-stone-700 bg-white border border-stone-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingPatient}
                  className="px-4 py-2.5 min-h-[44px] sm:min-h-0 sm:py-2 text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg"
                >
                  {creatingPatient ? 'Creating...' : 'Create Patient Chart'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </StudioShell>
  );
}
