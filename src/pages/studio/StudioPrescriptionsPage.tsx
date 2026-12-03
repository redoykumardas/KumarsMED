import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FilePlus2,
  History,
  Lock,
  Mail,
  MessageCircle,
  Pencil,
  Pill,
  Plus,
  Printer,
  QrCode,
  Search,
  Settings2,
  Share2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Timer,
  Trash2,
  Unlock,
  UserCheck,
  UserPlus,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { useAuthNotifications } from '../../context/AuthNotificationsContext';
import { usePortal } from '../../context/PortalContext';
import type { PatientDetailPayload, PatientWithStats } from '../../types/patient';
import type {
  DoctorEmailDispatchRecord,
  DoctorRxProfile,
  MedicineDictionaryEntry,
  Prescription,
  PrescriptionMedicine,
  PrescriptionPublicPreview,
  PrescriptionTemplate,
  RxAuditEntry,
  RxRejectionReason,
} from '../../types/rx';
import {
  extractPatientMedicationHistory,
  findExactPatientByName,
  formatClinicalTimestamp,
  hasKnownAllergy,
  suggestMatchingPatients,
} from '../../utils/patientLogic';
import {
  buildWhatsAppShareUrl,
  createEmptyMedicineRow,
  DEFAULT_DOCTOR_RX_PROFILE,
  filterMedicineDictionary,
  mergeSavedMedicines,
  RX_DURATION_CHIPS,
  RX_SCHEDULE_CHIPS,
  RX_TIMING_CHIPS,
} from '../../utils/rxLogic';
import {
  buildRxQrCardMetadata,
  downloadRxQrCardPng,
  shareRxQrCardImage,
} from '../../utils/rxQrCard';
import { StudioShell } from '../../components/StudioShell';
import { PrintableRxSheet } from '../../components/PrintableRxSheet';
import { QrCodeSvg } from '../../components/QrCodeSvg';
import { RxShareModal } from '../../components/RxShareModal';
import { GmailWorkspaceModal, type GmailInitialDraft } from '../../components/GmailWorkspaceModal';
import { buildPrescriptionGmailDraft } from '../../utils/gmailLogic';
import { buildRxSharePayload } from '../../utils/mobileAppLogic';
import {
  buildStudioRequestHeaders,
  getStudioActorId,
  isPrivilegedAdminRole,
} from '../../utils/studioLogic';

const REJECTION_REASONS: RxRejectionReason[] = [
  'TrxID not found',
  'Partial amount sent',
  'Sender number mismatch',
];

function playSubtleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
  } catch {
    // ignore audio restriction
  }
}

export function StudioPrescriptionsPage() {
  const { session, navigate, search, hasPermission, activeRolePermissions } = usePortal();
  const { authUser, authToken, gmailAccessToken, gmailEmail } = useAuthNotifications();
  const canReadPatientsDirectory = hasPermission('manage_patients');
  const viewerId = getStudioActorId(session, authUser);
  const isAdminScope = isPrivilegedAdminRole(session.roleId);

  const [activeTab, setActiveTab] = useState<'queue' | 'create'>(() => {
    const params = new URLSearchParams(search);
    return params.get('new') === '1' ? 'create' : 'queue';
  });
  const [queueFilter, setQueueFilter] = useState<'pending' | 'unpaid' | 'confirmed' | 'archived'>('pending');
  const [queueSearch, setQueueSearch] = useState('');

  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [templates, setTemplates] = useState<PrescriptionTemplate[]>([]);
  const [savedMedicines, setSavedMedicines] = useState<MedicineDictionaryEntry[]>([]);
  const [rxAuditLogs, setRxAuditLogs] = useState<RxAuditEntry[]>([]);
  const [emailOutbox, setEmailOutbox] = useState<DoctorEmailDispatchRecord[]>([]);
  const [showEmailOutbox, setShowEmailOutbox] = useState(false);
  const [showQueueAdvancedOptions, setShowQueueAdvancedOptions] = useState(false);
  const [expandedCardTokens, setExpandedCardTokens] = useState<Record<string, boolean>>({});
  const [doctorProfile, setDoctorProfile] = useState<DoctorRxProfile>(DEFAULT_DOCTOR_RX_PROFILE);
  const [globalAutoUnlockDefault, setGlobalAutoUnlockDefault] = useState<boolean>(
    Boolean(DEFAULT_DOCTOR_RX_PROFILE.autoUnlockAfterOneHour)
  );
  const [savingGlobalAutoUnlock, setSavingGlobalAutoUnlock] = useState(false);
  const [loading, setLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [createdQrStatus, setCreatedQrStatus] = useState<string | null>(null);
  const [gmailModalOpen, setGmailModalOpen] = useState(false);
  const [gmailDraft, setGmailDraft] = useState<GmailInitialDraft | null>(null);

  const prevPendingCountRef = useRef<number | null>(null);
  const profileSyncedRef = useRef(false);

  // Patient Registry Autocomplete & Clinical Context State
  const [patientsDirectory, setPatientsDirectory] = useState<PatientWithStats[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(
    () => new URLSearchParams(search).get('patientId')
  );
  const [selectedPatientDetail, setSelectedPatientDetail] = useState<PatientDetailPayload | null>(
    null
  );
  const [patientDropdownOpen, setPatientDropdownOpen] = useState(false);
  const [creatingPatientInline, setCreatingPatientInline] = useState(false);
  const [newBloodGroup, setNewBloodGroup] = useState('Unknown');
  const [newAllergies, setNewAllergies] = useState('');
  const [newChronic, setNewChronic] = useState('');

  // Stage 1: Rapid Rx Form State (supports pre-fill from /studio/patients)
  const [patientName, setPatientName] = useState(
    () => new URLSearchParams(search).get('patientName') ?? ''
  );
  const [patientAge, setPatientAge] = useState(
    () => new URLSearchParams(search).get('patientAge') ?? ''
  );
  const [patientGender, setPatientGender] = useState<'Male' | 'Female' | 'Other'>(() => {
    const g = new URLSearchParams(search).get('patientGender');
    return g === 'Female' || g === 'Other' ? g : 'Male';
  });
  const [patientWhatsapp, setPatientWhatsapp] = useState(
    () => new URLSearchParams(search).get('patientWhatsapp') ?? ''
  );

  // Prescriber Identity & Privacy Controls (Auto-set from Auth User)
  const resolvedDefaultDoctorName =
    authUser?.fullName ||
    (session.name && session.name !== 'Public Reader' ? session.name : doctorProfile.name);
  const resolvedDefaultDoctorEmail =
    authUser?.email || doctorProfile.email || 'doctor@kumarsmed.com';

  const [prescriberName, setPrescriberName] = useState<string>(resolvedDefaultDoctorName);
  const [doctorEmail, setDoctorEmail] = useState<string>(resolvedDefaultDoctorEmail);
  const [hideDoctorName, setHideDoctorName] = useState<boolean>(false);
  const [prescriberCustomized, setPrescriberCustomized] = useState<boolean>(false);
  const [editingRxToken, setEditingRxToken] = useState<string | null>(null);
  const [editingRxCode, setEditingRxCode] = useState<string | null>(null);

  useEffect(() => {
    if (!editingRxToken && !prescriberCustomized) {
      setPrescriberName(
        authUser?.fullName ||
          (session.name && session.name !== 'Public Reader' ? session.name : doctorProfile.name)
      );
      setDoctorEmail(authUser?.email || doctorProfile.email || 'doctor@kumarsmed.com');
    }
  }, [
    authUser?.fullName,
    authUser?.email,
    session.name,
    doctorProfile.name,
    doctorProfile.email,
    editingRxToken,
    prescriberCustomized,
  ]);

  useEffect(() => {
    const params = new URLSearchParams(search);
    if (params.get('new') === '1') {
      setActiveTab('create');
      setCreatedRx(null);
      setEditingRxToken(null);
      setEditingRxCode(null);
    }
    const pId = params.get('patientId');
    const pName = params.get('patientName');
    const pAge = params.get('patientAge');
    const pGender = params.get('patientGender');
    const pWa = params.get('patientWhatsapp');
    if (pId) setSelectedPatientId(pId);
    if (pName !== null) setPatientName(pName);
    if (pAge !== null) setPatientAge(pAge);
    if (pGender === 'Male' || pGender === 'Female' || pGender === 'Other') {
      setPatientGender(pGender);
    }
    if (pWa !== null) setPatientWhatsapp(pWa);
  }, [search]);
  const [diagnosis, setDiagnosis] = useState('');
  const [medicines, setMedicines] = useState<PrescriptionMedicine[]>([createEmptyMedicineRow()]);
  const [activeMedIndex, setActiveMedIndex] = useState<number>(0);
  const [focusedBrandRow, setFocusedBrandRow] = useState<number | null>(null);
  const [advice, setAdvice] = useState('');
  const [followUpDate, setFollowUpDate] = useState('After 5 days');
  const [feeBdt, setFeeBdt] = useState<number>(DEFAULT_DOCTOR_RX_PROFILE.defaultFeeBdt);
  const [isFreeRx, setIsFreeRx] = useState<boolean>(false);
  const [bkashNumber, setBkashNumber] = useState<string>(DEFAULT_DOCTOR_RX_PROFILE.bkashNumber);
  const [bkashAccountType, setBkashAccountType] = useState<'Personal' | 'Merchant'>(
    DEFAULT_DOCTOR_RX_PROFILE.bkashAccountType
  );

  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [showProfileSettings, setShowProfileSettings] = useState(false);
  const [savingRx, setSavingRx] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [createdRx, setCreatedRx] = useState<Prescription | null>(null);

  const [showSaveTplInput, setShowSaveTplInput] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');

  // Stage 4: Verification, Rejection, Preview & Share Modal State
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [rejectingToken, setRejectingToken] = useState<string | null>(null);
  const [selectedReason, setSelectedReason] = useState<RxRejectionReason>('TrxID not found');
  const [busyToken, setBusyToken] = useState<string | null>(null);
  const [printPreviewRx, setPrintPreviewRx] = useState<Prescription | null>(null);
  const [shareModalRx, setShareModalRx] = useState<Prescription | null>(null);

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

  const readHeaders = useMemo(
    () =>
      buildStudioRequestHeaders({
        authToken,
        authUser,
        session,
        activeRolePermissions,
      }),
    [authToken, authUser, session, activeRolePermissions]
  );

  useEffect(() => {
    profileSyncedRef.current = false;
    prevPendingCountRef.current = null;
  }, [viewerId]);

  const fetchPatientsDirectory = useCallback(async () => {
    if (!canReadPatientsDirectory) {
      setPatientsDirectory([]);
      return;
    }
    try {
      const res = await fetch('/api/studio/patients', {
        headers: readHeaders,
      });
      if (!res.ok) return;
      const data = await res.json();
      setPatientsDirectory((data.patients ?? []) as PatientWithStats[]);
    } catch {
      // ignore transient error
    }
  }, [canReadPatientsDirectory, readHeaders]);

  const fetchSelectedPatientDetail = useCallback(
    async (patientId: string) => {
      if (!canReadPatientsDirectory) {
        setSelectedPatientDetail(null);
        return;
      }
      try {
        const res = await fetch(`/api/studio/patients/${encodeURIComponent(patientId)}`, {
          headers: readHeaders,
        });
        if (!res.ok) return;
        const payload = (await res.json()) as PatientDetailPayload;
        setSelectedPatientDetail(payload);
      } catch {
        // ignore transient error
      }
    },
    [canReadPatientsDirectory, readHeaders]
  );

  useEffect(() => {
    if (selectedPatientId) {
      fetchSelectedPatientDetail(selectedPatientId);
    } else {
      setSelectedPatientDetail(null);
    }
  }, [selectedPatientId, fetchSelectedPatientDetail]);

  const fetchStudioData = useCallback(async () => {
    try {
      const [rxRes, emailRes] = await Promise.all([
        fetch('/api/studio/rx', { headers: readHeaders }),
        fetch('/api/studio/rx/emails', { headers: readHeaders }).catch(() => null),
      ]);
      if (!rxRes.ok) return;
      const data = await rxRes.json();
      const list = (data.prescriptions ?? []) as Prescription[];
      setPrescriptions(list);
      setTemplates(data.templates ?? []);
      setSavedMedicines(Array.isArray(data.savedMedicines) ? data.savedMedicines : []);
      setRxAuditLogs(data.auditLogs ?? []);
      if (typeof data.globalAutoUnlockAfterOneHour === 'boolean') {
        setGlobalAutoUnlockDefault(data.globalAutoUnlockAfterOneHour);
      }
      if (data.doctorProfile) {
        setDoctorProfile(data.doctorProfile);
        if (typeof data.globalAutoUnlockAfterOneHour !== 'boolean') {
          setGlobalAutoUnlockDefault(Boolean(data.doctorProfile.autoUnlockAfterOneHour));
        }
        if (!profileSyncedRef.current) {
          profileSyncedRef.current = true;
          setFeeBdt(data.doctorProfile.defaultFeeBdt);
          setBkashNumber(data.doctorProfile.bkashNumber);
          setBkashAccountType(data.doctorProfile.bkashAccountType);
        }
      }
      if (emailRes && emailRes.ok) {
        const emailData = await emailRes.json().catch(() => ({}));
        setEmailOutbox((emailData.emails ?? []) as DoctorEmailDispatchRecord[]);
      }

      const pendingNow = list.filter(
        (p) => !p.archived && p.paymentStatus === 'pending_verification'
      ).length;

      if (
        prevPendingCountRef.current !== null &&
        pendingNow > prevPendingCountRef.current &&
        soundEnabled
      ) {
        playSubtleChime();
      }
      prevPendingCountRef.current = pendingNow;
    } finally {
      setLoading(false);
    }
  }, [readHeaders, soundEnabled]);

  useEffect(() => {
    fetchStudioData();
    fetchPatientsDirectory();
    const timer = window.setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) {
        fetchStudioData();
      }
    }, 6000);
    return () => window.clearInterval(timer);
  }, [fetchStudioData, fetchPatientsDirectory]);

  const patientSuggestions = useMemo(
    () => suggestMatchingPatients(patientsDirectory, patientName, 6),
    [patientsDirectory, patientName]
  );

  const exactPatientMatch = useMemo(
    () => findExactPatientByName(patientsDirectory, patientName),
    [patientsDirectory, patientName]
  );

  const selectedOldMedicines = useMemo(
    () => extractPatientMedicationHistory(selectedPatientDetail?.visits ?? []),
    [selectedPatientDetail]
  );

  const handleSelectExistingPatient = (patient: PatientWithStats) => {
    setSelectedPatientId(patient.id);
    setPatientName(patient.fullName);
    setPatientAge(patient.age);
    setPatientGender(patient.gender);
    setPatientWhatsapp(patient.phone || '');
    setPatientDropdownOpen(false);
    setFormError(null);
  };

  const handleCreatePatientFromRxForm = async () => {
    const cleanName = patientName.trim();
    if (cleanName.length < 2) {
      setFormError('Enter at least 2 characters for the patient name before creating a chart.');
      return;
    }
    setCreatingPatientInline(true);
    setFormError(null);
    try {
      const res = await fetch('/api/studio/patients', {
        method: 'POST',
        headers: studioHeaders,
        body: JSON.stringify({
          fullName: cleanName,
          age: patientAge.trim() || 'Adult',
          gender: patientGender,
          phone: patientWhatsapp.trim(),
          bloodGroup: newBloodGroup,
          allergies: newAllergies.trim() || 'None known',
          chronicConditions: newChronic.trim(),
          doctorName: doctorProfile.name,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data.error || 'Could not create patient chart.');
        return;
      }
      const createdDetail = data as PatientDetailPayload;
      setSelectedPatientId(createdDetail.patient.id);
      setSelectedPatientDetail(createdDetail);
      setPatientDropdownOpen(false);
      await fetchPatientsDirectory();
    } catch {
      setFormError('Network error while creating patient chart.');
    } finally {
      setCreatingPatientInline(false);
    }
  };

  const handleRepeatOldMedicine = (med: {
    brand: string;
    generic?: string;
    strength: string;
    form: string;
    schedule: string;
    timing: string;
    duration: string;
  }) => {
    const nextRow: PrescriptionMedicine = {
      id: `med-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      brand: med.brand,
      generic: med.generic,
      strength: med.strength,
      form: med.form || 'Tablet',
      schedule: med.schedule,
      timing: med.timing,
      duration: med.duration,
    };

    setMedicines((prev) => {
      if (prev.length === 1 && !prev[0].brand.trim()) {
        setActiveMedIndex(0);
        return [nextRow];
      }
      setActiveMedIndex(prev.length);
      return [...prev, nextRow];
    });
  };

  const counts = useMemo(() => {
    const pending = prescriptions.filter(
      (p) => !p.archived && p.paymentStatus === 'pending_verification'
    ).length;
    const unpaid = prescriptions.filter(
      (p) => !p.archived && (p.paymentStatus === 'unpaid' || p.paymentStatus === 'rejected')
    ).length;
    const confirmed = prescriptions.filter((p) => p.paymentStatus === 'confirmed').length;
    const archived = prescriptions.filter(
      (p) => p.archived && p.paymentStatus !== 'confirmed'
    ).length;
    return { pending, unpaid, confirmed, archived };
  }, [prescriptions]);

  const filteredQueue = useMemo(() => {
    const q = queueSearch.trim().toLowerCase();
    return prescriptions.filter((p) => {
      if (queueFilter === 'pending') {
        if (p.archived || p.paymentStatus !== 'pending_verification') return false;
      } else if (queueFilter === 'unpaid') {
        if (p.archived || (p.paymentStatus !== 'unpaid' && p.paymentStatus !== 'rejected'))
          return false;
      } else if (queueFilter === 'confirmed') {
        if (p.paymentStatus !== 'confirmed') return false;
      } else if (queueFilter === 'archived') {
        if (!p.archived || p.paymentStatus === 'confirmed') return false;
      }

      if (!q) return true;
      return (
        p.patientName.toLowerCase().includes(q) ||
        p.rxCode.toLowerCase().includes(q) ||
        (p.submittedTrxId ?? '').toLowerCase().includes(q) ||
        (p.submittedSenderPhone ?? '').includes(q)
      );
    });
  }, [prescriptions, queueFilter, queueSearch]);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // ignore
    }
    setCopiedId(key);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const applyTemplate = (tpl: PrescriptionTemplate) => {
    setDiagnosis(tpl.diagnosis);
    setAdvice(tpl.advice);
    setMedicines(
      tpl.medicines.map((m, idx) => ({
        ...m,
        id: `med-${Date.now()}-${idx}`,
      }))
    );
    setActiveMedIndex(0);
    setFormError(null);
  };

  const updateMedicineRow = (idx: number, patch: Partial<PrescriptionMedicine>) => {
    setMedicines((prev) => prev.map((m, i) => (i === idx ? { ...m, ...patch } : m)));
  };

  const selectDictionaryMedicine = (idx: number, entry: MedicineDictionaryEntry) => {
    updateMedicineRow(idx, {
      brand: entry.brand,
      generic: entry.generic,
      strength: entry.strength,
      form: entry.form,
      schedule: entry.defaultSchedule,
      timing: entry.defaultTiming,
      duration: entry.defaultDuration,
    });
    setFocusedBrandRow(null);
  };

  const handleSavePrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!patientName.trim()) {
      setFormError('Patient name is required.');
      return;
    }

    const validMeds = medicines.filter((m) => m.brand.trim().length > 0);
    if (validMeds.length === 0) {
      setFormError('Add at least one medicine brand before saving the prescription.');
      return;
    }

    setSavingRx(true);

    try {
      const resolvedPatientId = selectedPatientId || exactPatientMatch?.id || undefined;
      const cleanDoctorName =
        prescriberName.trim() ||
        authUser?.fullName ||
        (session.name && session.name !== 'Public Reader' ? session.name : doctorProfile.name);
      const cleanDoctorEmail = doctorEmail.trim() || authUser?.email || doctorProfile.email;

      const endpoint = editingRxToken
        ? `/api/studio/rx/${encodeURIComponent(editingRxToken)}`
        : '/api/studio/rx';
      const method = editingRxToken ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: studioHeaders,
        body: JSON.stringify({
          patientId: resolvedPatientId,
          patientName: patientName.trim(),
          patientAge: patientAge.trim(),
          patientGender,
          patientWhatsapp: patientWhatsapp.trim(),
          bloodGroup: !resolvedPatientId ? newBloodGroup : undefined,
          allergies: !resolvedPatientId ? newAllergies.trim() : undefined,
          chronicConditions: !resolvedPatientId ? newChronic.trim() : undefined,
          diagnosis,
          medicines: validMeds,
          advice,
          followUpDate,
          feeBdt: isFreeRx ? 0 : Number(feeBdt),
          isFree: isFreeRx || Number(feeBdt) === 0,
          bkashNumber,
          bkashAccountType,
          hideDoctorName,
          doctorEmail: cleanDoctorEmail,
          doctorUserId: viewerId,
          doctorOverride: {
            ...doctorProfile,
            name: cleanDoctorName,
            email: cleanDoctorEmail,
            userId: viewerId,
            bkashNumber,
            bkashAccountType,
            defaultFeeBdt: isFreeRx ? doctorProfile.defaultFeeBdt : Number(feeBdt),
          },
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(body.error || 'Could not save prescription.');
        return;
      }

      const saved = body as Prescription;
      setSavedMedicines((prev) => mergeSavedMedicines(prev, saved.medicines));
      setEditingRxToken(null);
      setEditingRxCode(null);
      setCreatedRx(saved);
      setCreatedQrStatus(null);
      await Promise.all([fetchStudioData(), fetchPatientsDirectory()]);
      if (resolvedPatientId) {
        await fetchSelectedPatientDetail(resolvedPatientId);
      }
    } catch {
      setFormError('Network error while saving prescription.');
    } finally {
      setSavingRx(false);
    }
  };

  const handleStartEditRx = (rx: Prescription) => {
    if (rx.paymentStatus === 'confirmed') return;
    setEditingRxToken(rx.token);
    setEditingRxCode(rx.rxCode);
    setCreatedRx(null);
    setFormError(null);
    setSelectedPatientId(null);
    setSelectedPatientDetail(null);
    setPatientName(rx.patientName);
    setPatientAge(rx.patientAge);
    setPatientGender(rx.patientGender);
    setPatientWhatsapp(rx.patientWhatsapp || '');
    setDiagnosis(rx.diagnosis);
    setMedicines(
      rx.medicines.length > 0
        ? rx.medicines.map((m) => ({ ...m }))
        : [createEmptyMedicineRow()]
    );
    setAdvice(rx.advice);
    setFollowUpDate(rx.followUpDate);
    setFeeBdt(rx.feeBdt);
    setIsFreeRx(Boolean(rx.isFree || rx.feeBdt === 0));
    setBkashNumber(rx.bkashNumber);
    setBkashAccountType(rx.bkashAccountType);
    setPrescriberName(rx.doctor.name);
    setDoctorEmail(rx.doctorEmail || rx.doctor.email || doctorProfile.email || '');
    setHideDoctorName(Boolean(rx.hideDoctorName));
    setPrescriberCustomized(true);
    setActiveMedIndex(0);
    setActiveTab('create');
  };

  const handleOpenDraftPreview = () => {
    const cleanDoctorName =
      prescriberName.trim() ||
      authUser?.fullName ||
      (session.name && session.name !== 'Public Reader' ? session.name : doctorProfile.name);
    const validMeds = medicines.filter((m) => m.brand.trim().length > 0);
    const draftRx: Prescription = {
      token: editingRxToken || 'draft-preview',
      rxCode: editingRxCode || 'KM-RX-PREVIEW',
      patientName: patientName.trim() || 'Preview Patient',
      patientAge: patientAge.trim() || 'Adult',
      patientGender,
      patientWhatsapp: patientWhatsapp.trim() || undefined,
      diagnosis: diagnosis.trim() || 'Clinical Consultation',
      medicines:
        validMeds.length > 0
          ? validMeds
          : [
              {
                id: 'draft-med-1',
                brand: 'Add medicine row to preview',
                strength: '',
                form: '',
                schedule: '1+0+1',
                timing: 'After Meal',
                duration: '5 Days',
              },
            ],
      advice: advice.trim(),
      followUpDate: followUpDate.trim() || 'As advised',
      feeBdt: isFreeRx ? 0 : Number(feeBdt) || 0,
      isFree: isFreeRx,
      autoUnlockAfterOneHour: isFreeRx ? false : globalAutoUnlockDefault,
      bkashNumber,
      bkashAccountType,
      doctor: {
        ...doctorProfile,
        name: cleanDoctorName,
        email: doctorEmail.trim() || doctorProfile.email,
      },
      hideDoctorName,
      paymentStatus: isFreeRx ? 'confirmed' : 'unpaid',
      createdAtIso: new Date().toISOString(),
      expiresAtIso: new Date(Date.now() + 7 * 86400_000).toISOString(),
      archived: false,
    };
    setPrintPreviewRx(draftRx);
  };

  const handleToggleGlobalAutoUnlock = async (nextEnabled: boolean) => {
    setSavingGlobalAutoUnlock(true);
    setGlobalAutoUnlockDefault(nextEnabled);
    try {
      const res = await fetch('/api/studio/rx/settings', {
        method: 'PUT',
        headers: studioHeaders,
        body: JSON.stringify({ autoUnlockAfterOneHour: nextEnabled }),
      });
      if (res.ok) {
        await fetchStudioData();
      }
    } finally {
      setSavingGlobalAutoUnlock(false);
    }
  };

  const handleSaveDoctorProfile = async () => {
    try {
      const res = await fetch('/api/studio/rx/profile', {
        method: 'PUT',
        headers: studioHeaders,
        body: JSON.stringify({
          ...doctorProfile,
          name: prescriberName.trim() || doctorProfile.name,
          email: doctorEmail.trim() || doctorProfile.email,
          bkashNumber,
          bkashAccountType,
          defaultFeeBdt: Number(feeBdt) > 0 ? Number(feeBdt) : doctorProfile.defaultFeeBdt,
          autoUnlockAfterOneHour: globalAutoUnlockDefault,
        }),
      });
      if (res.ok) {
        const updated = (await res.json()) as DoctorRxProfile;
        setDoctorProfile(updated);
        setBkashNumber(updated.bkashNumber);
        if (!isFreeRx) setFeeBdt(updated.defaultFeeBdt);
        setGlobalAutoUnlockDefault(Boolean(updated.autoUnlockAfterOneHour));
        setShowProfileSettings(false);
      }
    } catch {
      // ignore
    }
  };

  const handleSaveCustomTemplate = async () => {
    const cleanName = newTemplateName.trim();
    if (!cleanName) return;
    try {
      const res = await fetch('/api/studio/rx/templates', {
        method: 'POST',
        headers: studioHeaders,
        body: JSON.stringify({
          name: cleanName,
          category: doctorProfile.specialty,
          diagnosis,
          advice,
          medicines: medicines
            .filter((m) => m.brand.trim().length > 0)
            .map(({ id: _id, ...rest }) => rest),
        }),
      });
      if (res.ok) {
        setNewTemplateName('');
        setShowSaveTplInput(false);
        await fetchStudioData();
      }
    } catch {
      // ignore
    }
  };

  const handleVerifyConfirm = async (token: string) => {
    setBusyToken(token);
    try {
      const res = await fetch(`/api/studio/rx/${encodeURIComponent(token)}/verify`, {
        method: 'POST',
        headers: studioHeaders,
      });
      if (res.ok) {
        await fetchStudioData();
      }
    } finally {
      setBusyToken(null);
    }
  };

  const handleRejectConfirm = async (token: string) => {
    setBusyToken(token);
    try {
      const res = await fetch(`/api/studio/rx/${encodeURIComponent(token)}/reject`, {
        method: 'POST',
        headers: studioHeaders,
        body: JSON.stringify({ reason: selectedReason }),
      });
      if (res.ok) {
        setRejectingToken(null);
        await fetchStudioData();
      }
    } finally {
      setBusyToken(null);
    }
  };

  const handleMarkUnpaid = async (rx: Prescription) => {
    setBusyToken(rx.token);
    try {
      const targetFee =
        rx.feeBdt > 0
          ? rx.feeBdt
          : doctorProfile.defaultFeeBdt > 0
            ? doctorProfile.defaultFeeBdt
            : 500;
      const res = await fetch(`/api/studio/rx/${encodeURIComponent(rx.token)}/mark-unpaid`, {
        method: 'POST',
        headers: studioHeaders,
        body: JSON.stringify({ feeBdt: targetFee }),
      });
      if (res.ok) {
        const updated = (await res.json()) as Prescription;
        if (createdRx?.token === updated.token) {
          setCreatedRx(updated);
        }
        await fetchStudioData();
      }
    } finally {
      setBusyToken(null);
    }
  };

  const handleMakeFree = async (rx: Prescription) => {
    setBusyToken(rx.token);
    try {
      const res = await fetch(`/api/studio/rx/${encodeURIComponent(rx.token)}/make-free`, {
        method: 'POST',
        headers: studioHeaders,
      });
      if (res.ok) {
        const updated = (await res.json()) as Prescription;
        if (createdRx?.token === updated.token) {
          setCreatedRx(updated);
        }
        await fetchStudioData();
      }
    } finally {
      setBusyToken(null);
    }
  };

  const handleResetCreator = () => {
    setCreatedRx(null);
    setCreatedQrStatus(null);
    setEditingRxToken(null);
    setEditingRxCode(null);
    setSelectedPatientId(null);
    setSelectedPatientDetail(null);
    setPatientName('');
    setPatientAge('');
    setPatientGender('Male');
    setPatientWhatsapp('');
    setNewBloodGroup('Unknown');
    setNewAllergies('');
    setNewChronic('');
    setDiagnosis('');
    setMedicines([createEmptyMedicineRow()]);
    setAdvice('');
    setIsFreeRx(false);
    setFeeBdt(doctorProfile.defaultFeeBdt);
    setHideDoctorName(false);
    setPrescriberCustomized(false);
    setPrescriberName(
      authUser?.fullName ||
        (session.name && session.name !== 'Public Reader' ? session.name : doctorProfile.name)
    );
    setDoctorEmail(authUser?.email || doctorProfile.email || 'doctor@kumarsmed.com');
    setActiveMedIndex(0);
    setFormError(null);
  };

  const activeMed = medicines[activeMedIndex] ?? medicines[0];
  const originUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://kumarsmed.com';

  return (
    <StudioShell
      title="Digital Prescriptions & bKash Unlock"
      subtitle={
        isAdminScope
          ? 'Admin View: Managing all users’ prescriptions, bKash TrxID unlocks, and BMDC printable A4 PDFs'
          : 'Personal Workspace: Showing only your own prescriptions, bKash unlocks, and email alerts'
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setGmailDraft(null);
              setGmailModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#064E3B] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg hover:border-[#064E3B] whitespace-nowrap"
          >
            <Mail className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{gmailAccessToken ? `Gmail: ${gmailEmail || 'Connected'}` : 'Gmail'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            aria-label={soundEnabled ? 'Mute verification chime' : 'Enable verification chime'}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-stone-700 bg-white border border-stone-300 rounded-lg hover:border-stone-400 whitespace-nowrap"
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-[#064E3B]" aria-hidden="true" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
            )}
            <span>{soundEnabled ? 'Chime On' : 'Muted'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (createdRx) handleResetCreator();
              setActiveTab('create');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg transition-colors whitespace-nowrap"
          >
            <FilePlus2 className="w-4 h-4" aria-hidden="true" />
            <span>New Digital Rx</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Pending Verification Alert Banner */}
        {counts.pending > 0 && (
          <div className="bg-[#FFFBEB] border border-[#FCD34D] rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#92400E]">
              <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                <strong className="font-semibold tabular-nums">
                  {counts.pending} New Payment{counts.pending === 1 ? '' : 's'} Awaiting Check
                </strong>{' '}
                — Patients unlock within 5 seconds of your 1-click confirmation.
              </span>
            </div>
            {activeTab !== 'queue' && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('queue');
                  setQueueFilter('pending');
                }}
                className="px-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0 text-xs font-semibold text-[#92400E] bg-white border border-[#FCD34D] rounded-lg hover:bg-[#FEF3C7] shrink-0"
              >
                Review Payments
              </button>
            )}
          </div>
        )}

        {/* Workspace Mode Segmented Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
          <div className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-[#ECFDF5] rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('queue')}
              className={`px-3 sm:px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap truncate ${
                activeTab === 'queue'
                  ? 'bg-white text-stone-900 shadow-2xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <span className="sm:hidden">Queue ({counts.pending})</span>
              <span className="hidden sm:inline">Payment Verification Queue ({counts.pending})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('create')}
              className={`px-3 sm:px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap truncate ${
                activeTab === 'create'
                  ? 'bg-white text-stone-900 shadow-2xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <span className="sm:hidden">Write Rx (~30s)</span>
              <span className="hidden sm:inline">Rapid Rx Writer (~30s)</span>
            </button>
          </div>

          <div className="text-xs text-stone-500 font-mono tabular-nums truncate">
            {doctorProfile.bmdcRegNo} · bKash {doctorProfile.bkashNumber} (৳
            {doctorProfile.defaultFeeBdt}) · Saved Meds: {savedMedicines.length}
          </div>
        </div>

        {/* ================================================================
            TAB 1: STAGE 4 — 1-CLICK DOCTOR VERIFICATION QUEUE
           ================================================================ */}
        {activeTab === 'queue' && (
          <div className="space-y-6">
            <section className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-6 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5">
                  {(
                    [
                      { key: 'pending', label: `Awaiting Check (${counts.pending})` },
                      { key: 'unpaid', label: `Unpaid / Retry (${counts.unpaid})` },
                      { key: 'confirmed', label: `Unlocked (${counts.confirmed})` },
                      { key: 'archived', label: `Archived >7d (${counts.archived})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setQueueFilter(tab.key)}
                      className={`px-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap truncate text-center ${
                        queueFilter === tab.key
                          ? 'bg-[#064E3B] text-white border-[#064E3B]'
                          : 'bg-[#F4FBF8] text-stone-700 border-stone-200 hover:border-stone-300'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search
                    className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    inputMode="search"
                    value={queueSearch}
                    onChange={(e) => setQueueSearch(e.target.value)}
                    placeholder="Search patient, TrxID, phone..."
                    className="pl-8 pr-3 py-2.5 sm:py-1.5 min-h-[44px] sm:min-h-0 text-base sm:text-xs bg-[#F4FBF8] border border-stone-300 rounded-lg w-full sm:w-64 focus:outline-none focus:border-[#064E3B]"
                  />
                </div>
              </div>

              {loading && (
                <div className="py-10 text-center text-xs text-stone-500">
                  Loading prescriptions...
                </div>
              )}

              {!loading && filteredQueue.length === 0 && (
                <div className="py-10 text-center space-y-3 border border-dashed border-stone-200 rounded-xl bg-[#F4FBF8]">
                  <div className="text-sm font-medium text-stone-800">
                    No prescriptions in this view
                  </div>
                  <p className="text-xs text-stone-500 max-w-md mx-auto">
                    Create a new digital prescription in under 30 seconds or check the Unpaid /
                    Unlocked tabs.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('create')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#064E3B] rounded-lg"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Write New Rx</span>
                  </button>
                </div>
              )}

              <div className="space-y-3">
                {filteredQueue.map((rx) => {
                  const isFree = Boolean(rx.isFree || rx.feeBdt === 0);
                  const isMoreOpen = Boolean(expandedCardTokens[rx.token]);
                  return (
                    <div
                      key={rx.token}
                      className="p-4 rounded-xl border border-stone-200 bg-[#F4FBF8] space-y-3"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        {/* Side-by-Side Comparison Metrics */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1 text-xs">
                          <div>
                            <div className="text-stone-500 font-mono text-[11px]">{rx.rxCode}</div>
                            <div className="font-semibold text-stone-900 text-sm mt-0.5">
                              {rx.patientName}
                            </div>
                            <div className="text-stone-500">
                              {rx.patientAge} · {rx.patientGender}
                            </div>
                            {(isFree || rx.autoUnlocked) && (
                              <div className="mt-1 flex flex-wrap items-center gap-1">
                                {isFree && (
                                  <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#ECFDF5] border border-[#064E3B]/25 text-[10px] font-semibold text-[#064E3B]">
                                    Free Rx
                                  </span>
                                )}
                                {rx.autoUnlocked && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#ECFDF5] border border-[#064E3B]/25 text-[10px] font-semibold text-[#064E3B]">
                                    <Timer className="w-2.5 h-2.5" aria-hidden="true" />
                                    Auto-Unlocked
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          <div>
                            <div className="text-stone-500">Fee &amp; Meds</div>
                            <div className="font-mono font-bold text-stone-900 text-base mt-0.5 tabular-nums">
                              {isFree ? 'Free (৳0)' : `৳${rx.feeBdt}`}
                            </div>
                            <div className="text-[11px] text-stone-500 truncate">
                              {rx.medicines.length} meds ·{' '}
                              {rx.hideDoctorName ? 'Clinic Physician' : rx.doctor.name}
                            </div>
                          </div>

                          <div>
                            <div className="text-stone-500">Sender bKash</div>
                            <div className="font-mono font-semibold text-stone-900 text-sm mt-0.5 tabular-nums">
                              {isFree
                                ? 'Instant'
                                : rx.submittedSenderPhone || 'Awaiting payment'}
                            </div>
                            <div className="text-[11px] text-stone-500 truncate">
                              {rx.paymentStatus === 'pending_verification'
                                ? 'Needs check'
                                : rx.paymentStatus === 'confirmed'
                                  ? 'Unlocked'
                                  : rx.paymentStatus === 'rejected'
                                    ? `Rejected: ${rx.rejectionReason}`
                                    : 'Unpaid'}
                            </div>
                          </div>

                          <div>
                            <div className="text-stone-500">TrxID</div>
                            {rx.submittedTrxId && rx.submittedTrxId !== 'FREE-RX' ? (
                              <button
                                type="button"
                                onClick={() => handleCopy(`trx-${rx.token}`, rx.submittedTrxId!)}
                                className="mt-0.5 inline-flex items-center gap-1.5 font-mono font-bold text-sm text-[#9D174D] hover:underline"
                              >
                                <span>{rx.submittedTrxId}</span>
                                {copiedId === `trx-${rx.token}` ? (
                                  <Check className="w-3.5 h-3.5 text-[#064E3B]" aria-hidden="true" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                                )}
                              </button>
                            ) : (
                              <div className="text-stone-400 font-mono text-sm mt-0.5">
                                {isFree ? 'FREE-RX' : '—'}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Streamlined Primary Actions + Compact "More" Toggle */}
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {rx.paymentStatus === 'pending_verification' && !rx.archived && (
                            <>
                              <button
                                type="button"
                                disabled={busyToken === rx.token}
                                onClick={() => handleVerifyConfirm(rx.token)}
                                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 min-h-[44px] sm:min-h-[40px] text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Confirm &amp; Unlock</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setRejectingToken(
                                    rejectingToken === rx.token ? null : rx.token
                                  )
                                }
                                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 min-h-[44px] sm:min-h-[40px] text-xs font-medium text-[#991B1B] bg-white border border-[#FECACA] hover:bg-[#FEF2F2] rounded-lg whitespace-nowrap"
                              >
                                <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Reject</span>
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => setShareModalRx(rx)}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 min-h-[44px] sm:min-h-[40px] text-xs font-semibold text-stone-900 bg-white border border-stone-300 hover:border-[#064E3B] rounded-lg whitespace-nowrap"
                          >
                            <QrCode className="w-3.5 h-3.5 text-[#064E3B]" aria-hidden="true" />
                            <span>Share &amp; QR</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setPrintPreviewRx(rx)}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 min-h-[44px] sm:min-h-[40px] text-xs font-medium text-[#064E3B] bg-white border border-[#064E3B]/30 hover:border-[#064E3B] rounded-lg whitespace-nowrap"
                          >
                            {rx.paymentStatus === 'confirmed' ? (
                              <>
                                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Print A4</span>
                              </>
                            ) : (
                              <>
                                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Review</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            aria-expanded={isMoreOpen}
                            onClick={() =>
                              setExpandedCardTokens((prev) => ({
                                ...prev,
                                [rx.token]: !prev[rx.token],
                              }))
                            }
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-2.5 sm:py-2 min-h-[44px] sm:min-h-[40px] text-xs font-medium text-stone-700 bg-white border border-stone-300 hover:border-stone-400 rounded-lg whitespace-nowrap"
                          >
                            <span>More</span>
                            {isMoreOpen ? (
                              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>

                      {isMoreOpen && (
                        <div className="pt-2.5 border-t border-stone-200 flex flex-wrap items-center gap-2">
                          {rx.paymentStatus !== 'confirmed' && !rx.archived && (
                            <button
                              type="button"
                              disabled={busyToken === rx.token}
                              onClick={() => handleMakeFree(rx)}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-semibold text-[#064E3B] bg-[#ECFDF5] border border-[#064E3B]/30 hover:border-[#064E3B] disabled:opacity-60 rounded-lg whitespace-nowrap"
                            >
                              <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Make Free (৳0)</span>
                            </button>
                          )}

                          {rx.paymentStatus === 'confirmed' && (
                            <button
                              type="button"
                              disabled={busyToken === rx.token}
                              onClick={() => handleMarkUnpaid(rx)}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-semibold text-[#92400E] bg-[#FFFBEB] border border-[#FCD34D] hover:bg-[#FEF3C7] disabled:opacity-60 rounded-lg whitespace-nowrap"
                            >
                              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Make Unpaid</span>
                            </button>
                          )}

                          {rx.paymentStatus !== 'confirmed' && (
                            <button
                              type="button"
                              onClick={() => handleStartEditRx(rx)}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-stone-800 bg-white border border-stone-300 hover:border-[#064E3B] hover:text-[#064E3B] rounded-lg whitespace-nowrap"
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Edit Rx</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => navigate(`/rx/${rx.token}`)}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-stone-700 bg-white border border-stone-300 hover:border-stone-400 rounded-lg whitespace-nowrap"
                          >
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Open Patient View</span>
                          </button>
                        </div>
                      )}

                      {/* Quick Rejection Reason Picker */}
                      {rejectingToken === rx.token && (
                        <div className="pt-3 border-t border-stone-200 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-medium text-stone-700">
                              Rejection reason:
                            </span>
                            {REJECTION_REASONS.map((reason) => (
                              <button
                                key={reason}
                                type="button"
                                onClick={() => setSelectedReason(reason)}
                                className={`px-2.5 py-2 sm:py-1 min-h-[40px] sm:min-h-0 text-xs rounded-lg border transition-colors ${
                                  selectedReason === reason
                                    ? 'bg-[#991B1B] text-white border-[#991B1B]'
                                    : 'bg-white text-stone-700 border-stone-300'
                                }`}
                              >
                                {reason}
                              </button>
                            ))}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setRejectingToken(null)}
                              className="px-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0 text-xs text-stone-600 hover:text-stone-900"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={busyToken === rx.token}
                              onClick={() => handleRejectConfirm(rx.token)}
                              className="px-3.5 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0 text-xs font-semibold text-white bg-[#991B1B] hover:bg-[#7F1D1D] rounded-lg"
                            >
                              Confirm Reject &amp; Reset Form
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Collapsible Queue Advanced Options: Clinic Defaults, Audit Log & Email Outbox */}
            <div className="border border-stone-200 rounded-2xl bg-white overflow-hidden">
              <button
                type="button"
                aria-expanded={showQueueAdvancedOptions}
                onClick={() => setShowQueueAdvancedOptions((v) => !v)}
                className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[#F4FBF8] transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <SlidersHorizontal className="w-4 h-4 text-[#064E3B] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-stone-900">
                      Advanced Options
                    </div>
                    <div className="text-xs text-stone-500 truncate">
                      Global 1h Auto-Unlock policy for everyone, bKash unlock audit log &amp; doctor email outbox
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#064E3B] shrink-0 whitespace-nowrap">
                  <span>{showQueueAdvancedOptions ? 'Hide' : 'Show'}</span>
                  {showQueueAdvancedOptions ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </span>
              </button>

              {showQueueAdvancedOptions && (
                <div className="p-4 sm:p-6 pt-3 border-t border-stone-200 space-y-5 bg-[#F4FBF8]/50">
                  {/* Clinic-Wide Default Policy */}
                  <section className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-xs sm:text-sm font-semibold text-stone-900 inline-flex items-center gap-1.5">
                        <Timer className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                        <span>Clinic Default: Auto-unlock in 1 hour (Applies to everyone)</span>
                      </div>
                      <p className="text-xs text-stone-500">
                        Default setting applied automatically to all new paid prescriptions when a
                        doctor cannot confirm payment within 1 hour.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={globalAutoUnlockDefault}
                      disabled={savingGlobalAutoUnlock}
                      onClick={() => handleToggleGlobalAutoUnlock(!globalAutoUnlockDefault)}
                      className={`px-4 py-2 min-h-[40px] text-xs font-bold rounded-lg border transition-colors shrink-0 whitespace-nowrap ${
                        globalAutoUnlockDefault
                          ? 'bg-[#064E3B] text-white border-[#064E3B]'
                          : 'bg-stone-100 text-stone-700 border-stone-300'
                      }`}
                    >
                      {globalAutoUnlockDefault ? 'Global 1h Auto: ON' : 'Global 1h Auto: OFF'}
                    </button>
                  </section>

                  {/* Verification Audit Log (Mobile Cards + Desktop Table) */}
                  <section className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <ShieldCheck className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                      <h2 className="text-sm sm:text-base font-editorial font-medium text-stone-900">
                        bKash Unlock Audit Log ({rxAuditLogs.length})
                      </h2>
                    </div>

                    <div className="sm:hidden space-y-2.5">
                      {rxAuditLogs.slice(0, 8).map((log) => (
                        <div
                          key={log.id}
                          className="p-3 rounded-xl border border-stone-200 bg-[#F4FBF8] space-y-1 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-semibold text-[#064E3B]">
                              {log.rxCode}
                            </span>
                            <span className="font-mono text-stone-500 tabular-nums">
                              {new Date(log.timestampIso).toLocaleTimeString('en-GB', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <div className="font-medium text-stone-900">
                            {log.actorName} · <span className="text-stone-700">{log.action}</span>
                          </div>
                          <div className="text-stone-600 break-words">{log.details}</div>
                        </div>
                      ))}
                    </div>

                    <div className="hidden sm:block overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-stone-200 text-stone-500">
                            <th className="py-2 pr-4 font-semibold">Rx ID</th>
                            <th className="py-2 pr-4 font-semibold">Actor</th>
                            <th className="py-2 pr-4 font-semibold">Action</th>
                            <th className="py-2 pr-4 font-semibold">Details</th>
                            <th className="py-2 font-semibold text-right">Time</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100">
                          {rxAuditLogs.slice(0, 8).map((log) => (
                            <tr key={log.id}>
                              <td className="py-2 pr-4 font-mono text-stone-700 whitespace-nowrap">
                                {log.rxCode}
                              </td>
                              <td className="py-2 pr-4 font-medium text-stone-900 whitespace-nowrap">
                                {log.actorName}
                              </td>
                              <td className="py-2 pr-4 text-stone-800">{log.action}</td>
                              <td className="py-2 pr-4 text-stone-600">{log.details}</td>
                              <td className="py-2 font-mono text-stone-500 text-right whitespace-nowrap tabular-nums">
                                {new Date(log.timestampIso).toLocaleTimeString('en-GB', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  {/* Doctor Payment Confirmation Emails (Passwordless 1-Click Links) */}
                  <section className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Mail className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                        <h2 className="text-sm sm:text-base font-editorial font-medium text-stone-900">
                          Doctor Email Payment Confirmations ({emailOutbox.length})
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowEmailOutbox((v) => !v)}
                        className="text-xs font-medium text-[#064E3B] hover:underline whitespace-nowrap"
                      >
                        {showEmailOutbox ? 'Hide Email Outbox' : 'Inspect Dispatched Emails'}
                      </button>
                    </div>
                    <p className="text-xs text-stone-500">
                      When a patient submits bKash payment, the system notifies the doctor and
                      dispatches an email with a direct confirmation link.
                    </p>

                    {showEmailOutbox && (
                      <div className="space-y-2.5 pt-2 border-t border-stone-100">
                        {emailOutbox.length === 0 ? (
                          <div className="text-xs text-stone-500 py-3">
                            No payment confirmation emails have been dispatched yet.
                          </div>
                        ) : (
                          emailOutbox.slice(0, 8).map((mail) => (
                            <div
                              key={mail.id}
                              className="p-3.5 rounded-xl border border-stone-200 bg-[#F4FBF8] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                            >
                              <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono font-semibold text-[#064E3B]">
                                    {mail.rxCode}
                                  </span>
                                  <span className="text-stone-700 font-medium truncate">
                                    To: {mail.toEmail}
                                  </span>
                                  <span className="px-2 py-0.5 rounded bg-white border border-stone-200 text-[10px] font-mono text-stone-600">
                                    {mail.status === 'sent'
                                      ? 'Sent via Resend'
                                      : mail.status === 'failed'
                                        ? 'Delivery Failed (Outbox Saved)'
                                        : 'Outbox Preview'}
                                  </span>
                                </div>
                                <div className="text-stone-600">
                                  Patient: <strong>{mail.patientName}</strong> · TrxID{' '}
                                  <span className="font-mono font-semibold text-[#9D174D]">
                                    {mail.submittedTrxId}
                                  </span>{' '}
                                  · ৳{mail.feeBdt}
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  try {
                                    const parsed = new URL(mail.confirmUrl);
                                    navigate(`${parsed.pathname}${parsed.search}`);
                                  } catch {
                                    navigate(`/rx/${mail.token}`);
                                  }
                                }}
                                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg whitespace-nowrap shrink-0"
                              >
                                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Open Email Action</span>
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </section>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================
            TAB 2: STAGE 1 — RAPID PRESCRIPTION CREATOR (~30 SECONDS)
           ================================================================ */}
        {activeTab === 'create' && (
          <div className="space-y-6">
            {createdRx ? (() => {
              const qrMeta = buildRxQrCardMetadata(createdRx, originUrl);
              return (
              <section
                data-testid="rx-share-card"
                className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 space-y-6 max-w-2xl mx-auto"
              >
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#064E3B]/10 text-[#064E3B] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-xl font-editorial font-semibold text-stone-900">
                      Prescription Ready for {createdRx.patientName}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-stone-600">
                      <span className="font-mono font-semibold text-[#064E3B]">{createdRx.rxCode}</span>
                      <span>·</span>
                      <span className="px-2 py-0.5 rounded bg-[#ECFDF5] border border-[#A7F3D0] text-[11px] font-semibold text-[#064E3B]">
                        {qrMeta.qrKindLabel}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#F4FBF8] border border-stone-200 flex flex-col sm:flex-row items-center gap-4">
                  <div className="bg-white p-2.5 rounded-xl border border-stone-200 shrink-0 text-center space-y-1">
                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#064E3B]">
                      {qrMeta.qrKindBadge}
                    </div>
                    <QrCodeSvg
                      value={qrMeta.scanUrl}
                      size={128}
                      fgColor="#064E3B"
                      label={`Patient unlock QR code for ${createdRx.rxCode}`}
                    />
                    <div className="text-[10px] font-mono text-stone-600">{qrMeta.rxCode}</div>
                  </div>
                  <div className="flex-1 min-w-0 space-y-2.5 w-full">
                    <div className="space-y-0.5 text-xs text-stone-700">
                      <div className="font-semibold text-stone-900">{qrMeta.patientLabel}</div>
                      <div className="text-[#064E3B] font-medium">{qrMeta.paymentLabel}</div>
                      <div className="text-stone-500">{qrMeta.prescriberLabel}</div>
                    </div>
                    <div className="font-mono text-[11px] text-stone-700 break-all bg-white px-2.5 py-1.5 rounded-lg border border-stone-200">
                      {qrMeta.scanUrl}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await shareRxQrCardImage(createdRx, originUrl);
                          if (res.mode === 'shared_image') {
                            setCreatedQrStatus('QR card image shared.');
                          } else if (res.mode === 'copied_image') {
                            setCreatedQrStatus('QR card image copied & downloaded — ready to paste in WhatsApp/chat.');
                          } else if (res.mode === 'downloaded') {
                            setCreatedQrStatus(`QR card image downloaded (${qrMeta.fileName}) — ready to send.`);
                          }
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-lg whitespace-nowrap"
                      >
                        <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Share QR Image</span>
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await downloadRxQrCardPng(createdRx, originUrl);
                          if (ok) {
                            setCreatedQrStatus(`Downloaded branded ${qrMeta.qrKindBadge} card (${qrMeta.fileName}).`);
                          }
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-[#064E3B] bg-white border border-[#064E3B]/30 rounded-lg hover:border-[#064E3B] whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Download QR Image</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopy('share-link', qrMeta.scanUrl)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-stone-800 bg-white border border-stone-300 rounded-lg hover:border-stone-400 whitespace-nowrap"
                      >
                        {copiedId === 'share-link' ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#064E3B]" aria-hidden="true" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copy Link</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {createdQrStatus && (
                  <div
                    role="status"
                    className="px-3 py-2 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#064E3B]"
                  >
                    {createdQrStatus}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={async () => {
                      const payload = buildRxSharePayload({
                        patientName: createdRx.patientName,
                        doctorName: createdRx.doctor.name,
                        hideDoctorName: createdRx.hideDoctorName,
                        feeBdt: createdRx.feeBdt,
                        isFree: Boolean(createdRx.isFree || createdRx.feeBdt === 0),
                        bkashNumber: createdRx.bkashNumber,
                        unlockUrl: qrMeta.scanUrl,
                      });
                      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
                        try {
                          await navigator.share(payload);
                          return;
                        } catch {
                          // fallback to copy
                        }
                      }
                      handleCopy('share-link', qrMeta.scanUrl);
                    }}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-xl transition-colors whitespace-nowrap"
                  >
                    <Share2 className="w-4 h-4" aria-hidden="true" />
                    <span>Share Link</span>
                  </button>

                  <a
                    href={buildWhatsAppShareUrl({
                      whatsappPhone: createdRx.patientWhatsapp,
                      patientName: createdRx.patientName,
                      doctorName: createdRx.doctor.name,
                      hideDoctorName: createdRx.hideDoctorName,
                      feeBdt: createdRx.feeBdt,
                      isFree: Boolean(createdRx.isFree || createdRx.feeBdt === 0),
                      bkashNumber: createdRx.bkashNumber,
                      unlockUrl: `${originUrl}/rx/${createdRx.token}`,
                    })}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-xl transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Send on WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      const draft = buildPrescriptionGmailDraft(createdRx, qrMeta.scanUrl);
                      setGmailDraft({
                        to: '',
                        subject: draft.subject,
                        textBody: draft.textBody,
                        fromName: createdRx.hideDoctorName
                          ? createdRx.doctor.affiliation || 'Kumars MED Clinic'
                          : createdRx.doctor.name,
                      });
                      setGmailModalOpen(true);
                    }}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] text-sm font-semibold text-[#064E3B] bg-white border border-[#064E3B]/35 hover:border-[#064E3B] rounded-xl transition-colors whitespace-nowrap"
                  >
                    <Mail className="w-4 h-4" aria-hidden="true" />
                    <span>Send via Gmail</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPrintPreviewRx(createdRx)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] text-sm font-semibold text-[#064E3B] bg-[#ECFDF5] border border-[#064E3B]/30 hover:border-[#064E3B] rounded-xl transition-colors"
                  >
                    <Eye className="w-4 h-4" aria-hidden="true" />
                    <span>Review Rx</span>
                  </button>

                  {createdRx.paymentStatus === 'confirmed' ? (
                    <button
                      type="button"
                      disabled={busyToken === createdRx.token}
                      onClick={() => handleMarkUnpaid(createdRx)}
                      className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] text-sm font-semibold text-[#92400E] bg-[#FFFBEB] border border-[#FCD34D] hover:bg-[#FEF3C7] disabled:opacity-60 rounded-xl transition-colors"
                    >
                      <Lock className="w-4 h-4" aria-hidden="true" />
                      <span>Make Unpaid</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={busyToken === createdRx.token}
                        onClick={() => handleMakeFree(createdRx)}
                        className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] text-sm font-semibold text-[#064E3B] bg-[#ECFDF5] border border-[#064E3B]/30 hover:border-[#064E3B] disabled:opacity-60 rounded-xl transition-colors"
                      >
                        <Unlock className="w-4 h-4" aria-hidden="true" />
                        <span>Make Free</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStartEditRx(createdRx)}
                        className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] text-sm font-medium text-stone-800 bg-white border border-stone-300 rounded-xl hover:border-[#064E3B]"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                        <span>Edit Rx</span>
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => navigate(`/rx/${createdRx.token}`)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] text-sm font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] rounded-xl transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    <span>Open Patient View</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetCreator}
                    className="px-4 py-3 min-h-[48px] text-sm font-medium text-stone-700 bg-[#F4FBF8] border border-stone-300 rounded-xl hover:border-stone-400"
                  >
                    Write Another Rx
                  </button>
                </div>
              </section>
              );
            })() : (
              <form onSubmit={handleSavePrescription} className="space-y-6">
                {editingRxToken && (
                  <div className="p-4 rounded-xl bg-[#ECFDF5] border border-[#064E3B]/30 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#064E3B]">
                      <Pencil className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        Editing <strong className="font-mono">{editingRxCode}</strong> (Allowed
                        until bKash payment is confirmed)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        handleResetCreator();
                        setActiveTab('queue');
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-stone-700 bg-white border border-stone-300 rounded-lg hover:border-stone-400"
                    >
                      Cancel Edit
                    </button>
                  </div>
                )}
                {formError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* 1. Simple Patient Header (Name, Age, Gender) */}
                <section className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-stone-900">1. Patient</h2>
                      <p className="text-xs text-stone-500">
                        Enter patient name, age, and gender (existing patients auto-fill).
                      </p>
                    </div>

                    {selectedPatientDetail ? (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#ECFDF5] border border-[#064E3B]/30 text-[#064E3B] font-medium">
                          <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          <span className="font-mono">{selectedPatientDetail.patient.mrn}</span>
                          <span>· Linked</span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/studio/patients?patientId=${encodeURIComponent(
                                selectedPatientDetail.patient.id
                              )}`
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-stone-300 text-stone-700 hover:border-[#064E3B] hover:text-[#064E3B]"
                        >
                          <History className="w-3 h-3" aria-hidden="true" />
                          <span>Full History</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPatientId(null);
                            setSelectedPatientDetail(null);
                          }}
                          className="text-stone-500 hover:text-stone-900 underline"
                        >
                          Unlink
                        </button>
                      </div>
                    ) : patientName.trim().length >= 2 &&
                      !exactPatientMatch &&
                      !(patientDropdownOpen && patientSuggestions.length > 0) ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FFFBEB] border border-[#FCD34D] text-[#92400E] text-xs font-medium">
                        <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>New Patient — chart auto-created</span>
                      </span>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="relative">
                      <label
                        htmlFor="rx-patient-name"
                        className="block text-xs font-medium text-stone-600 mb-1"
                      >
                        Patient Name *
                      </label>
                      <input
                        id="rx-patient-name"
                        type="text"
                        required
                        autoComplete="off"
                        value={patientName}
                        onFocus={(e) => {
                          setPatientDropdownOpen(true);
                          e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }}
                        onBlur={() => {
                          window.setTimeout(() => setPatientDropdownOpen(false), 180);
                        }}
                        onChange={(e) => {
                          const next = e.target.value;
                          setPatientName(next);
                          setPatientDropdownOpen(true);
                          if (
                            selectedPatientDetail &&
                            selectedPatientDetail.patient.fullName.toLowerCase() !==
                              next.trim().toLowerCase()
                          ) {
                            setSelectedPatientId(null);
                          }
                        }}
                        placeholder="Type name or phone..."
                        className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg focus:outline-none focus:border-[#064E3B]"
                      />

                      {patientDropdownOpen && (
                        <div
                          role="listbox"
                          aria-label="Matching patient charts"
                          className="absolute left-0 right-0 sm:min-w-[330px] top-full mt-1 z-30 bg-white border border-stone-200 rounded-xl shadow-lg overflow-hidden max-h-56 sm:max-h-72 overflow-y-auto"
                        >
                          {patientSuggestions.length > 0 && (
                            <div className="px-3 py-1.5 bg-[#F4FBF8] border-b border-stone-200 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                              Existing Patients ({patientSuggestions.length})
                            </div>
                          )}

                          {patientSuggestions.map((p) => {
                            const allergyFlag = hasKnownAllergy(p.allergies);
                            return (
                              <button
                                key={p.id}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  handleSelectExistingPatient(p);
                                }}
                                onClick={() => handleSelectExistingPatient(p)}
                                className="w-full px-3 py-2.5 text-left hover:bg-[#ECFDF5] border-b border-stone-100 last:border-b-0 transition-colors"
                              >
                                <div className="flex items-center justify-between gap-2 text-xs">
                                  <span className="font-semibold text-stone-900">
                                    {p.fullName}
                                  </span>
                                  <span className="font-mono text-[11px] text-[#064E3B]">
                                    {p.mrn}
                                  </span>
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-stone-600">
                                  <span>
                                    {p.age} · {p.gender} · Blood {p.bloodGroup}
                                  </span>
                                  {p.phone && <span className="font-mono">· {p.phone}</span>}
                                </div>
                                {(allergyFlag || p.chronicConditions || p.rxCount > 0) && (
                                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px]">
                                    {allergyFlag && (
                                      <span className="font-semibold text-[#991B1B]">
                                        Allergy: {p.allergies}
                                      </span>
                                    )}
                                    {p.rxCount > 0 && (
                                      <span className="font-mono text-stone-500">
                                        {p.rxCount} past Rx · {p.visitCount} visits
                                      </span>
                                    )}
                                  </div>
                                )}
                              </button>
                            );
                          })}

                          {patientName.trim().length >= 2 && !exactPatientMatch && (
                            <button
                              type="button"
                              disabled={creatingPatientInline}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                handleCreatePatientFromRxForm();
                              }}
                              onClick={handleCreatePatientFromRxForm}
                              className="w-full px-3 py-2.5 text-left bg-[#FFFBEB] hover:bg-[#FEF3C7] border-t border-[#FCD34D] text-xs font-semibold text-[#92400E] flex items-center justify-between gap-2"
                            >
                              <span className="inline-flex items-center gap-1.5">
                                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>
                                  {creatingPatientInline
                                    ? 'Creating patient chart...'
                                    : `Create new patient chart "${patientName.trim()}"`}
                                </span>
                              </span>
                              <span className="text-[11px] font-mono">+ Save Now</span>
                            </button>
                          )}

                          {patientSuggestions.length === 0 && patientName.trim().length < 2 && (
                            <div className="px-3 py-3 text-xs text-stone-500">
                              Type at least 2 characters to search or create a new patient.
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="rx-patient-age"
                        className="block text-xs font-medium text-stone-600 mb-1"
                      >
                        Age
                      </label>
                      <input
                        id="rx-patient-age"
                        type="text"
                        value={patientAge}
                        onChange={(e) => setPatientAge(e.target.value)}
                        placeholder="e.g. 32 yrs"
                        className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg focus:outline-none focus:border-[#064E3B]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="rx-patient-gender"
                        className="block text-xs font-medium text-stone-600 mb-1"
                      >
                        Gender
                      </label>
                      <select
                        id="rx-patient-gender"
                        value={patientGender}
                        onChange={(e) =>
                          setPatientGender(e.target.value as 'Male' | 'Female' | 'Other')
                        }
                        className="w-full px-3 py-2.5 sm:py-2 text-base sm:text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg focus:outline-none focus:border-[#064E3B]"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  {/* Selected Existing Patient Allergy Safety & Repeat Medicines */}
                  {selectedPatientDetail && (
                    <div className="p-4 rounded-xl bg-[#F4FBF8] border border-stone-200 space-y-3">
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        {hasKnownAllergy(selectedPatientDetail.patient.allergies) ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FEF2F2] border border-[#FCA5A5] text-[#991B1B] font-semibold">
                            <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Allergy Alert: {selectedPatientDetail.patient.allergies}</span>
                          </span>
                        ) : (
                          <span className="text-stone-600">
                            Allergies: <strong>None known</strong>
                          </span>
                        )}
                        <span className="text-stone-600">
                          Blood: <strong className="font-mono">{selectedPatientDetail.patient.bloodGroup}</strong>
                        </span>
                        {selectedPatientDetail.patient.chronicConditions && (
                          <span className="text-stone-700">
                            Chronic: <strong>{selectedPatientDetail.patient.chronicConditions}</strong>
                          </span>
                        )}
                      </div>

                      {selectedOldMedicines.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-stone-200">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-stone-800 inline-flex items-center gap-1.5">
                              <Pill className="w-3.5 h-3.5 text-[#064E3B]" aria-hidden="true" />
                              <span>
                                Repeat Old Medicines ({selectedOldMedicines.length})
                              </span>
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {selectedOldMedicines.slice(0, 8).map((med) => (
                              <button
                                key={med.key}
                                type="button"
                                onClick={() => handleRepeatOldMedicine(med)}
                                className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 hover:border-[#064E3B] text-left text-xs transition-colors"
                              >
                                <Plus className="w-3 h-3 text-[#064E3B] shrink-0" aria-hidden="true" />
                                <span>
                                  <strong className="text-stone-900">
                                    {med.brand} {med.strength}
                                  </strong>{' '}
                                  <span className="font-mono text-stone-600">{med.schedule}</span>
                                  {med.rxCode && (
                                    <span className="text-[10px] text-stone-400 ml-1">
                                      ({formatClinicalTimestamp(med.recordedAt).split(',')[0]})
                                    </span>
                                  )}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </section>

                {/* 2. Medicines & 1-Tap Dosage Chips */}
                <section className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-semibold text-stone-900">
                        2. Medicines &amp; Dosage
                      </h2>
                      <p className="text-xs text-stone-500">
                        Type any brand (Napa, Seclo, Fexo) for instant strength &amp; schedule fill
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const nextIdx = medicines.length;
                        setMedicines((prev) => [...prev, createEmptyMedicineRow()]);
                        setActiveMedIndex(nextIdx);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium text-[#064E3B] bg-[#F4FBF8] border border-[#064E3B]/30 rounded-lg hover:border-[#064E3B] shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add Medicine</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {medicines.map((med, idx) => {
                      const suggestions =
                        focusedBrandRow === idx
                          ? filterMedicineDictionary(med.brand, 6, savedMedicines)
                          : [];
                      const isActive = activeMedIndex === idx;
                      return (
                        <div
                          key={med.id}
                          onClick={() => setActiveMedIndex(idx)}
                          className={`p-3.5 rounded-xl border transition-colors space-y-3 ${
                            isActive
                              ? 'border-[#064E3B] bg-[#F4FBF8]'
                              : 'border-stone-200 bg-white'
                          }`}
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.35fr_0.65fr_0.65fr_1.25fr_0.65fr_auto] gap-2.5 items-end">
                            <div className="relative">
                              <label
                                htmlFor={`med-brand-${idx}`}
                                className="block text-[11px] font-medium text-stone-600 mb-1"
                              >
                                Medicine Brand *
                              </label>
                              <input
                                id={`med-brand-${idx}`}
                                type="text"
                                value={med.brand}
                                onFocus={() => {
                                  setActiveMedIndex(idx);
                                  setFocusedBrandRow(idx);
                                }}
                                onBlur={() => {
                                  window.setTimeout(() => setFocusedBrandRow(null), 160);
                                }}
                                onChange={(e) =>
                                  updateMedicineRow(idx, {
                                    brand: e.target.value,
                                    generic: undefined,
                                  })
                                }
                                placeholder="Type Napa, Seclo or any brand (auto-saved)..."
                                className="w-full px-2.5 py-2.5 sm:py-2 text-base sm:text-sm bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-[#064E3B]"
                              />
                              {suggestions.length > 0 && (
                                <div className="absolute left-0 right-0 top-full mt-1 z-20 bg-white border border-stone-200 rounded-xl shadow-lg overflow-hidden">
                                  {suggestions.map((entry) => (
                                    <button
                                      key={`${entry.brand}-${entry.strength}`}
                                      type="button"
                                      onMouseDown={(e) => {
                                        e.preventDefault();
                                        selectDictionaryMedicine(idx, entry);
                                      }}
                                      className="w-full px-3 py-2.5 min-h-[44px] sm:min-h-0 sm:py-2 text-left text-xs hover:bg-[#F4FBF8] flex items-center justify-between gap-2 border-b border-stone-100 last:border-b-0"
                                    >
                                      <span className="truncate">
                                        <strong className="text-stone-900">{entry.brand}</strong>{' '}
                                        <span className="text-stone-500">({entry.generic})</span>
                                        {entry.isSaved && (
                                          <span className="ml-1.5 text-[10px] font-semibold text-[#064E3B]">
                                            Saved
                                          </span>
                                        )}
                                      </span>
                                      <span className="font-mono text-[#064E3B] shrink-0">
                                        {entry.strength} {entry.form}
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div>
                              <label
                                htmlFor={`med-strength-${idx}`}
                                className="block text-[11px] font-medium text-stone-600 mb-1"
                              >
                                Strength
                              </label>
                              <input
                                id={`med-strength-${idx}`}
                                type="text"
                                value={med.strength}
                                onChange={(e) =>
                                  updateMedicineRow(idx, { strength: e.target.value })
                                }
                                placeholder="500mg"
                                className="w-full px-2.5 py-2.5 sm:py-2 text-base sm:text-sm font-mono bg-white border border-stone-300 rounded-lg"
                              />
                            </div>

                            <div>
                              <label
                                htmlFor={`med-schedule-${idx}`}
                                className="block text-[11px] font-medium text-stone-600 mb-1"
                              >
                                Schedule
                              </label>
                              <input
                                id={`med-schedule-${idx}`}
                                type="text"
                                value={med.schedule}
                                onChange={(e) =>
                                  updateMedicineRow(idx, { schedule: e.target.value })
                                }
                                className="w-full px-2.5 py-2.5 sm:py-2 text-base sm:text-sm font-mono bg-white border border-stone-300 rounded-lg"
                              />
                            </div>

                            <div>
                              <label
                                htmlFor={`med-timing-${idx}`}
                                className="block text-[11px] font-medium text-stone-600 mb-1"
                              >
                                Meal Timing
                              </label>
                              <input
                                id={`med-timing-${idx}`}
                                type="text"
                                value={med.timing}
                                onChange={(e) =>
                                  updateMedicineRow(idx, { timing: e.target.value })
                                }
                                className="w-full px-2.5 py-2.5 sm:py-2 text-base sm:text-xs bg-white border border-stone-300 rounded-lg"
                              />
                            </div>

                            <div>
                              <label
                                htmlFor={`med-duration-${idx}`}
                                className="block text-[11px] font-medium text-stone-600 mb-1"
                              >
                                Duration
                              </label>
                              <input
                                id={`med-duration-${idx}`}
                                type="text"
                                value={med.duration}
                                onChange={(e) =>
                                  updateMedicineRow(idx, { duration: e.target.value })
                                }
                                className="w-full px-2.5 py-2.5 sm:py-2 text-base sm:text-xs bg-white border border-stone-300 rounded-lg"
                              />
                            </div>

                            <button
                              type="button"
                              aria-label={`Remove medicine row ${idx + 1}`}
                              disabled={medicines.length === 1}
                              onClick={(e) => {
                                e.stopPropagation();
                                setMedicines((prev) => prev.filter((_, i) => i !== idx));
                                setActiveMedIndex(Math.max(0, idx - 1));
                              }}
                              className="min-w-[44px] min-h-[44px] flex items-center justify-center p-2 text-stone-400 hover:text-[#991B1B] disabled:opacity-30"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* One-Tap Dosage, Meal Timing & Duration Chips for Active Row */}
                  {activeMed && (
                    <div className="pt-2 border-t border-stone-200 space-y-2.5 text-xs">
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0 sm:flex-wrap">
                        <span className="text-stone-500 font-medium mr-1 whitespace-nowrap shrink-0">
                          Row #{activeMedIndex + 1} Schedule:
                        </span>
                        {RX_SCHEDULE_CHIPS.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => updateMedicineRow(activeMedIndex, { schedule: chip })}
                            className={`px-3 py-2 sm:px-2.5 sm:py-1 min-h-[44px] sm:min-h-0 rounded-lg sm:rounded-md border font-mono transition-colors whitespace-nowrap shrink-0 ${
                              activeMed.schedule === chip
                                ? 'bg-[#064E3B] text-white border-[#064E3B]'
                                : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                            }`}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0 sm:flex-wrap">
                        <span className="text-stone-500 font-medium mr-1 whitespace-nowrap shrink-0">Timing:</span>
                        {RX_TIMING_CHIPS.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => updateMedicineRow(activeMedIndex, { timing: chip })}
                            className={`px-3 py-2 sm:px-2.5 sm:py-1 min-h-[44px] sm:min-h-0 rounded-lg sm:rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                              activeMed.timing === chip
                                ? 'bg-[#064E3B] text-white border-[#064E3B]'
                                : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                            }`}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0 sm:flex-wrap">
                        <span className="text-stone-500 font-medium mr-1 whitespace-nowrap shrink-0">Duration:</span>
                        {RX_DURATION_CHIPS.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => updateMedicineRow(activeMedIndex, { duration: chip })}
                            className={`px-3 py-2 sm:px-2.5 sm:py-1 min-h-[44px] sm:min-h-0 rounded-lg sm:rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                              activeMed.duration === chip
                                ? 'bg-[#064E3B] text-white border-[#064E3B]'
                                : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                            }`}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </section>

                {/* 3. Payment Mode (Paid via bKash vs Free Rx) & Instant Create */}
                <section className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-stone-900">
                        3. Payment &amp; Share Link
                      </h2>
                      <p className="text-xs text-stone-500">
                        Choose a Paid bKash link or a Free instant-unlock prescription.
                      </p>
                    </div>
                    <div className="text-xs font-mono text-stone-500">
                      {hideDoctorName ? 'Prescriber Hidden' : prescriberName} ·{' '}
                      {bkashAccountType} {bkashNumber}
                    </div>
                  </div>

                  {/* 2-Way Paid vs Free Selector */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setIsFreeRx(false);
                        if (feeBdt <= 0) {
                          setFeeBdt(
                            doctorProfile.defaultFeeBdt > 0 ? doctorProfile.defaultFeeBdt : 500
                          );
                        }
                      }}
                      className={`p-3.5 rounded-xl border text-left transition-colors ${
                        !isFreeRx
                          ? 'bg-[#FDF2F8] border-[#9D174D] text-stone-900'
                          : 'bg-[#F4FBF8] border-stone-200 text-stone-600 hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wide text-[#9D174D]">
                          Paid via bKash
                        </span>
                        <Lock className="w-4 h-4 text-[#9D174D]" aria-hidden="true" />
                      </div>
                      <div className="text-xs text-stone-600 mt-1">
                        Medicines stay locked until patient sends ৳{feeBdt > 0 ? feeBdt : 500} &amp; submits TrxID.
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsFreeRx(true)}
                      className={`p-3.5 rounded-xl border text-left transition-colors ${
                        isFreeRx
                          ? 'bg-[#ECFDF5] border-[#064E3B] text-stone-900'
                          : 'bg-[#F4FBF8] border-stone-200 text-stone-600 hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wide text-[#064E3B]">
                          Free Prescription (৳0)
                        </span>
                        <Unlock className="w-4 h-4 text-[#064E3B]" aria-hidden="true" />
                      </div>
                      <div className="text-xs text-stone-600 mt-1">
                        Patient opens full medicines &amp; A4 PDF immediately without bKash payment.
                      </div>
                    </button>
                  </div>

                  {!isFreeRx ? (
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 p-3.5 rounded-xl bg-[#F4FBF8] border border-stone-200">
                      <div className="flex-1 sm:max-w-xs">
                        <label
                          htmlFor="rx-fee-bdt"
                          className="block text-xs font-medium text-stone-600 mb-1"
                        >
                          Consultation Fee (৳ BDT)
                        </label>
                        <input
                          id="rx-fee-bdt"
                          type="number"
                          inputMode="numeric"
                          min={0}
                          value={feeBdt}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value));
                            setFeeBdt(val);
                            if (val === 0) setIsFreeRx(true);
                          }}
                          className="w-full px-3 py-2 text-base sm:text-sm font-mono font-bold bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-[#064E3B]"
                        />
                      </div>

                      <div className="text-xs text-stone-600">
                        Global 1h Auto-Unlock Policy:{' '}
                        <strong className="text-stone-900">
                          {globalAutoUnlockDefault ? 'ON for everyone' : 'OFF'}
                        </strong>{' '}
                        <span className="text-stone-500">(change in Advanced Options)</span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#064E3B]/25 text-xs text-[#064E3B]">
                      Free Rx selected — patient sees the unlocked prescription &amp; PDF button right away. (You can still mark it Unpaid later if needed.)
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                    <button
                      type="submit"
                      disabled={savingRx}
                      className="flex-1 py-3.5 min-h-[48px] px-5 text-sm font-semibold text-white bg-[#064E3B] hover:bg-[#04392B] disabled:opacity-60 rounded-xl transition-colors"
                    >
                      {savingRx
                        ? 'Saving Prescription...'
                        : editingRxToken
                          ? 'Save Prescription Changes'
                          : isFreeRx
                            ? 'Create Free Rx & Share Link'
                            : 'Create & Share Payment Link'}
                    </button>

                    <button
                      type="button"
                      onClick={handleOpenDraftPreview}
                      className="py-3.5 min-h-[48px] px-5 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-[#064E3B] bg-[#ECFDF5] border border-[#064E3B]/30 hover:border-[#064E3B] rounded-xl transition-colors"
                    >
                      <Eye className="w-4 h-4" aria-hidden="true" />
                      <span>Preview Rx</span>
                    </button>
                  </div>
                </section>

                {/* Collapsible Advanced Options Drawer */}
                <div className="border border-stone-200 rounded-2xl bg-white overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={showAdvancedOptions}
                    onClick={() => setShowAdvancedOptions((v) => !v)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[#F4FBF8] transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <SlidersHorizontal
                        className="w-4 h-4 text-[#064E3B] shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-stone-900">
                          Advanced Options
                        </div>
                        <div className="text-xs text-stone-500 truncate">
                          Saved templates, WhatsApp &amp; patient allergies, diagnosis, advice, doctor privacy &amp; bKash defaults
                        </div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#064E3B] shrink-0">
                      <span>{showAdvancedOptions ? 'Hide' : 'Show'}</span>
                      {showAdvancedOptions ? (
                        <ChevronUp className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      )}
                    </span>
                  </button>

                  {showAdvancedOptions && (
                    <div className="p-5 pt-2 border-t border-stone-200 space-y-5 bg-[#F4FBF8]/50">
                      {/* A. 1-Click Saved Rx Templates */}
                      <section className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="text-xs sm:text-sm font-semibold text-stone-900">
                              1-Click Saved Rx Templates
                            </h3>
                            <p className="text-xs text-stone-500">
                              Load common Bangladeshi regimens instantly and customize as needed
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowSaveTplInput((v) => !v)}
                            className="inline-flex items-center min-h-[40px] sm:min-h-0 px-2 sm:px-0 text-xs font-medium text-[#064E3B] hover:underline"
                          >
                            + Save Current as Template
                          </button>
                        </div>

                        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0 sm:flex-wrap">
                          {templates.map((tpl) => (
                            <button
                              key={tpl.id}
                              type="button"
                              onClick={() => applyTemplate(tpl)}
                              className="shrink-0 min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs font-medium text-stone-800 bg-[#F4FBF8] border border-stone-200 hover:border-[#064E3B] hover:text-[#064E3B] rounded-lg transition-colors whitespace-nowrap"
                            >
                              {tpl.name}
                            </button>
                          ))}
                        </div>

                        {showSaveTplInput && (
                          <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-2">
                            <input
                              type="text"
                              value={newTemplateName}
                              onChange={(e) => setNewTemplateName(e.target.value)}
                              placeholder="Template name (e.g. Sinusitis Standard)"
                              className="px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-base sm:text-xs bg-[#F4FBF8] border border-stone-300 rounded-lg w-full sm:w-64"
                            />
                            <button
                              type="button"
                              onClick={handleSaveCustomTemplate}
                              className="px-3.5 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 text-xs font-medium text-white bg-[#064E3B] rounded-lg w-full sm:w-auto"
                            >
                              Save Template
                            </button>
                          </div>
                        )}
                      </section>

                      {/* B. Patient WhatsApp & New Patient Clinical Info */}
                      <section className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
                        <h3 className="text-xs sm:text-sm font-semibold text-stone-900">
                          Patient WhatsApp &amp; Clinical Chart Info
                        </h3>

                        <div>
                          <label
                            htmlFor="rx-patient-whatsapp"
                            className="block text-xs font-medium text-stone-600 mb-1"
                          >
                            Patient WhatsApp Number (Optional)
                          </label>
                          <input
                            id="rx-patient-whatsapp"
                            type="tel"
                            inputMode="tel"
                            value={patientWhatsapp}
                            onChange={(e) => setPatientWhatsapp(e.target.value)}
                            placeholder="017XXXXXXXX"
                            className="w-full sm:max-w-xs px-3 py-2 text-base sm:text-sm font-mono bg-[#F4FBF8] border border-stone-300 rounded-lg focus:outline-none focus:border-[#064E3B]"
                          />
                        </div>

                        {!selectedPatientId &&
                          patientName.trim().length >= 2 &&
                          !exactPatientMatch && (
                            <div className="p-3.5 rounded-xl bg-[#F4FBF8] border border-stone-200 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="text-xs font-semibold text-stone-800">
                                  New Patient Clinical Info (Saved automatically)
                                </div>
                                <button
                                  type="button"
                                  disabled={creatingPatientInline}
                                  onClick={handleCreatePatientFromRxForm}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#064E3B] bg-white border border-[#064E3B]/40 hover:border-[#064E3B] rounded-lg"
                                >
                                  <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>
                                    {creatingPatientInline
                                      ? 'Creating...'
                                      : 'Create Patient Chart Now'}
                                  </span>
                                </button>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <div>
                                  <label
                                    htmlFor="rx-new-blood"
                                    className="block text-[11px] font-medium text-stone-600 mb-1"
                                  >
                                    Blood Group
                                  </label>
                                  <select
                                    id="rx-new-blood"
                                    value={newBloodGroup}
                                    onChange={(e) => setNewBloodGroup(e.target.value)}
                                    className="w-full px-2.5 py-2 sm:py-1.5 text-base sm:text-xs bg-white border border-stone-300 rounded-lg"
                                  >
                                    {[
                                      'Unknown',
                                      'A+',
                                      'A-',
                                      'B+',
                                      'B-',
                                      'O+',
                                      'O-',
                                      'AB+',
                                      'AB-',
                                    ].map((bg) => (
                                      <option key={bg} value={bg}>
                                        {bg}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div>
                                  <label
                                    htmlFor="rx-new-allergies"
                                    className="block text-[11px] font-medium text-stone-600 mb-1"
                                  >
                                    Known Allergies
                                  </label>
                                  <input
                                    id="rx-new-allergies"
                                    type="text"
                                    value={newAllergies}
                                    onChange={(e) => setNewAllergies(e.target.value)}
                                    placeholder="e.g. Penicillin or None known"
                                    className="w-full px-2.5 py-2 sm:py-1.5 text-base sm:text-xs bg-white border border-stone-300 rounded-lg"
                                  />
                                </div>
                                <div>
                                  <label
                                    htmlFor="rx-new-chronic"
                                    className="block text-[11px] font-medium text-stone-600 mb-1"
                                  >
                                    Chronic Conditions
                                  </label>
                                  <input
                                    id="rx-new-chronic"
                                    type="text"
                                    value={newChronic}
                                    onChange={(e) => setNewChronic(e.target.value)}
                                    placeholder="e.g. Hypertension, Diabetes"
                                    className="w-full px-2.5 py-2 sm:py-1.5 text-base sm:text-xs bg-white border border-stone-300 rounded-lg"
                                  />
                                </div>
                              </div>
                            </div>
                          )}
                      </section>

                      {/* C. Diagnosis, Advice & Follow-up + Prescriber Privacy & Defaults */}
                      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4">
                        <section className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
                          <h3 className="text-xs sm:text-sm font-semibold text-stone-900">
                            Diagnosis, Advice &amp; Follow-up
                          </h3>
                          <div>
                            <label
                              htmlFor="rx-diagnosis"
                              className="block text-xs font-medium text-stone-600 mb-1"
                            >
                              Diagnosis / Impression
                            </label>
                            <input
                              id="rx-diagnosis"
                              type="text"
                              value={diagnosis}
                              onChange={(e) => setDiagnosis(e.target.value)}
                              placeholder="e.g. Acute Viral Fever"
                              className="w-full px-3 py-2 text-base sm:text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="rx-advice"
                              className="block text-xs font-medium text-stone-600 mb-1"
                            >
                              Advice (Bengali / English)
                            </label>
                            <textarea
                              id="rx-advice"
                              rows={3}
                              value={advice}
                              onChange={(e) => setAdvice(e.target.value)}
                              placeholder="পর্যাপ্ত পানি পান করুন ও বিশ্রাম নিন..."
                              className="w-full px-3 py-2 text-base sm:text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="rx-followup"
                              className="block text-xs font-medium text-stone-600 mb-1"
                            >
                              Follow-up Date
                            </label>
                            <input
                              id="rx-followup"
                              type="text"
                              value={followUpDate}
                              onChange={(e) => setFollowUpDate(e.target.value)}
                              placeholder="After 5 days"
                              className="w-full px-3 py-2 text-base sm:text-sm bg-[#F4FBF8] border border-stone-300 rounded-lg"
                            />
                          </div>
                        </section>

                        <section className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <h3 className="text-xs sm:text-sm font-semibold text-stone-900">
                              Doctor Privacy &amp; bKash Defaults
                            </h3>
                            <button
                              type="button"
                              onClick={() => setShowProfileSettings((v) => !v)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#064E3B] hover:underline"
                            >
                              <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{showProfileSettings ? 'Done' : 'Edit Defaults'}</span>
                            </button>
                          </div>

                          <div className="p-3 rounded-xl bg-[#F4FBF8] border border-stone-200 space-y-1.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-stone-500">Prescriber</span>
                              <span className="font-semibold text-stone-900 truncate">
                                {hideDoctorName ? (
                                  <span className="inline-flex items-center gap-1 text-[#064E3B]">
                                    <EyeOff className="w-3 h-3" aria-hidden="true" />
                                    <span>Hidden ({prescriberName})</span>
                                  </span>
                                ) : (
                                  prescriberName
                                )}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-stone-500">Doctor Email Alerts</span>
                              <span className="font-mono text-stone-800 truncate">{doctorEmail}</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-stone-500">bKash ({bkashAccountType})</span>
                              <span className="font-mono font-semibold text-[#9D174D] tabular-nums">
                                {bkashNumber}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-stone-500">Global 1h Auto-Unlock</span>
                              <span className="font-semibold text-stone-900">
                                {globalAutoUnlockDefault ? 'ON (Everyone)' : 'OFF'}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-stone-200 bg-white">
                            <div className="text-xs">
                              <div className="font-semibold text-stone-900 inline-flex items-center gap-1.5">
                                <Timer className="w-3.5 h-3.5 text-[#064E3B]" aria-hidden="true" />
                                <span>Clinic Default: 1h Auto-Unlock</span>
                              </div>
                              <div className="text-[11px] text-stone-500">
                                Shared default for everyone (no per-Rx toggle needed)
                              </div>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={globalAutoUnlockDefault}
                              disabled={savingGlobalAutoUnlock}
                              onClick={() => handleToggleGlobalAutoUnlock(!globalAutoUnlockDefault)}
                              className={`px-3 py-1.5 min-h-[38px] text-xs font-bold rounded-lg border transition-colors shrink-0 ${
                                globalAutoUnlockDefault
                                  ? 'bg-[#064E3B] text-white border-[#064E3B]'
                                  : 'bg-stone-100 text-stone-600 border-stone-300'
                              }`}
                            >
                              {globalAutoUnlockDefault ? 'ON' : 'OFF'}
                            </button>
                          </div>

                          <label className="flex items-start gap-2.5 p-3 rounded-xl border border-stone-200 bg-white cursor-pointer hover:border-[#064E3B]/40">
                            <input
                              type="checkbox"
                              checked={hideDoctorName}
                              onChange={(e) => setHideDoctorName(e.target.checked)}
                              className="mt-0.5 rounded border-stone-300 text-[#064E3B] focus:ring-[#064E3B]"
                            />
                            <div className="text-xs">
                              <div className="font-semibold text-stone-900">
                                Hide prescriber name from prescription
                              </div>
                              <div className="text-[11px] text-stone-500">
                                Shows Verified Clinic Physician on patient unlock &amp; A4 PDF.
                              </div>
                            </div>
                          </label>

                          {showProfileSettings && (
                            <div className="p-3 rounded-xl border border-stone-200 space-y-2.5 text-xs">
                              <div>
                                <label
                                  htmlFor="rx-doctor-name"
                                  className="block text-[11px] font-medium text-stone-600 mb-1"
                                >
                                  Prescriber Name
                                </label>
                                <input
                                  id="rx-doctor-name"
                                  type="text"
                                  value={prescriberName}
                                  onChange={(e) => {
                                    setPrescriberName(e.target.value);
                                    setPrescriberCustomized(true);
                                  }}
                                  className="w-full px-2.5 py-2 sm:py-1.5 text-base sm:text-xs bg-[#F4FBF8] border border-stone-300 rounded-lg"
                                />
                              </div>
                              <div>
                                <label
                                  htmlFor="rx-doctor-email"
                                  className="block text-[11px] font-medium text-stone-600 mb-1"
                                >
                                  Doctor Email (1-Click Confirmation Links)
                                </label>
                                <input
                                  id="rx-doctor-email"
                                  type="email"
                                  value={doctorEmail}
                                  onChange={(e) => {
                                    setDoctorEmail(e.target.value);
                                    setPrescriberCustomized(true);
                                  }}
                                  placeholder="doctor@kumarsmed.com"
                                  className="w-full px-2.5 py-2 sm:py-1.5 text-base sm:text-xs bg-[#F4FBF8] border border-stone-300 rounded-lg"
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label
                                    htmlFor="rx-bkash-type"
                                    className="block text-[11px] font-medium text-stone-600 mb-1"
                                  >
                                    bKash Type
                                  </label>
                                  <select
                                    id="rx-bkash-type"
                                    value={bkashAccountType}
                                    onChange={(e) =>
                                      setBkashAccountType(e.target.value as 'Personal' | 'Merchant')
                                    }
                                    className="w-full px-2.5 py-2 sm:py-1.5 text-base sm:text-xs bg-[#F4FBF8] border border-stone-300 rounded-lg"
                                  >
                                    <option value="Personal">Personal</option>
                                    <option value="Merchant">Merchant</option>
                                  </select>
                                </div>
                                <div>
                                  <label
                                    htmlFor="rx-bkash-number"
                                    className="block text-[11px] font-medium text-stone-600 mb-1"
                                  >
                                    bKash Number
                                  </label>
                                  <input
                                    id="rx-bkash-number"
                                    type="tel"
                                    inputMode="tel"
                                    value={bkashNumber}
                                    onChange={(e) => setBkashNumber(e.target.value)}
                                    className="w-full px-2.5 py-2 sm:py-1.5 text-base sm:text-xs font-mono bg-[#F4FBF8] border border-stone-300 rounded-lg"
                                  />
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={handleSaveDoctorProfile}
                                className="w-full py-2 min-h-[40px] sm:min-h-0 sm:py-1.5 text-xs font-medium text-[#064E3B] border border-[#064E3B] rounded-lg hover:bg-[#064E3B]/5"
                              >
                                Save Fee &amp; bKash Defaults
                              </button>
                            </div>
                          )}
                        </section>
                      </div>
                    </div>
                  )}
                </div>
              </form>
            )}
          </div>
        )}
      </div>

      {/* Share Link & QR Code Modal (Accessible at Any Stage) */}
      {shareModalRx && (
        <RxShareModal
          rx={shareModalRx}
          originUrl={originUrl}
          onClose={() => setShareModalRx(null)}
          onOpenPatientView={(token) => navigate(`/rx/${token}`)}
        />
      )}

      {/* Print / Review Modal for Doctor Preview (Any Stage + Draft) */}
      {printPreviewRx && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[1px] overflow-y-auto p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Printable prescription preview"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPrintPreviewRx(null);
          }}
        >
          <div className="max-w-3xl mx-auto space-y-4">
            <div className="no-print bg-white border border-stone-200 rounded-xl px-4 py-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-stone-900 truncate">
                  BMDC A4 Rx Preview · {printPreviewRx.rxCode}
                </div>
                {printPreviewRx.paymentStatus !== 'confirmed' && (
                  <div className="text-[11px] text-[#92400E]">
                    Doctor Review Preview — Medicines remain locked on patient link until payment is
                    confirmed
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 sm:py-1.5 min-h-[44px] sm:min-h-0 text-xs font-semibold text-white bg-[#064E3B] rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Save / Print PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintPreviewRx(null)}
                  aria-label="Close print preview"
                  className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-1.5 text-stone-500 hover:text-stone-900 rounded-lg hover:bg-stone-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <PrintableRxSheet
              rx={printPreviewRx as PrescriptionPublicPreview}
              verifyBaseUrl={originUrl}
            />
          </div>
        </div>
      )}
      <GmailWorkspaceModal
        open={gmailModalOpen}
        onClose={() => setGmailModalOpen(false)}
        initialTab={gmailDraft ? 'compose' : 'inbox'}
        initialDraft={gmailDraft}
      />
    </StudioShell>
  );
}
