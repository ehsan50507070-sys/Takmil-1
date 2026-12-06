// Communication Data Slice — Private & Class Chat, Appointments, Forms, Notifications, Announcements, Archive, Surveys, Public Portal & Office Automation
import React, { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import {
  getTodayJalali,
} from '../../../lib/jalali';
import type {
  AnonymousSurvey,
  AppointmentSlot,
  ChatOutboxItem,
  ClassChatDraftItem,
  ClassChatMessage,
  ClassChatPoll,
  ClassChatRoomConfig,
  ClassChatRoomMode,
  ElectronicForm,
  ElectronicFormResponse,
  FlippedVideoLesson,
  MediaResource,
  NotificationTemplate,
  ParentChatChannelType,
  ParentStaffMessage,
  QuestionBankItem,
  SurveyAnonymousResponse,
  SurveyAudienceRole,
  SurveyCommentReviewStatus,
  SurveyParticipationReceipt,
  SmartContentArchiveItem,
  SchoolAnnouncement,
  NotificationReadReceipt,
  PublicPortalConfig,
  PublicPortalNews,
  PublicPortalHonor,
  PublicPreRegRequest,
  PreRegRequestStatus,
  OfficeLetter,
  OfficeLetterType,
  OfficeLetterPriority,
  OfficeLetterConfidentiality,
  OfficeLetterRecipient,
  OfficeLetterAttachment,
} from '../../../types/domain';
import {
  COMPLEX_GENERAL_PREREG_ID,
  generatePreRegTrackingCode,
  validatePreRegInput,
  type PreRegInput,
} from '../../../services/phase9d/publicPortalService';
import {
  buildAllowedRecipientDirectory,
  canUserReferLetter,
  generateIndicatorNumber,
  isStaffAutomationRole,
  type OfficeRecipientOption,
} from '../../../services/phase9d/officeAutomationService';
import {
  computeInternalNotifications,
  type ComputedNotificationCenterState,
} from '../../notifications/notificationHelpers';
import {
  canBookAppointmentSlot,
} from '../../../plugins/appointments/appointmentsHelpers';
import {
  applyPollVote,
  canUserPostInClassRoom,
  getClassChatChannelName,
} from '../../../plugins/class-chat/classChatHelpers';
import {
  computeUnreadParentChatCount,
  filterMessagesForRole,
  getParentChatChannelName,
} from '../../../plugins/parent-staff-chat/parentChatHelpers';
import {
  authorizeMutation,
} from '../../auth/policy';
import {
  ROLE_DEFINITIONS,
} from '../../auth/rbac';
import {
  generateUUID,
  sanitizeText,
} from '../../security/sanitize';
import {
  GLOBAL_TENANT_ID,
} from '../../super-admin/superAdminHelpers';
import {
  sharedRepository,
} from '../LocalIndexedDBAdapter';
import type { MutationResult } from './types';
import { useDataBase, buildActiveViewDataset } from './sliceBase';
import { useCoreData } from './coreDataSlice';
import { useAcademicData } from './academicDataSlice';

export interface CommunicationDataSliceValue {
  chatOutbox: ChatOutboxItem[];
  classChatDraftQueue: ClassChatDraftItem[];
  parentStaffMessages: ParentStaffMessage[];
  unreadParentChatCount: number;
  classChatRooms: ClassChatRoomConfig[];
  classChatMessages: ClassChatMessage[];
  appointmentSlots: AppointmentSlot[];
  electronicForms: ElectronicForm[];
  electronicFormResponses: ElectronicFormResponse[];
  notificationTemplates: NotificationTemplate[];
  anonymousSurveys: AnonymousSurvey[];
  surveyParticipationReceipts: SurveyParticipationReceipt[];
  surveyAnonymousResponses: SurveyAnonymousResponse[];
  smartContentArchive: SmartContentArchiveItem[];
  schoolAnnouncements: SchoolAnnouncement[];
  notificationCenter: ComputedNotificationCenterState;
  publicPortalConfigs: PublicPortalConfig[];
  publicPortalNews: PublicPortalNews[];
  publicPortalHonors: PublicPortalHonor[];
  publicPreRegRequests: PublicPreRegRequest[];
  officeLetters: OfficeLetter[];
  officeRecipientDirectory: OfficeRecipientOption[];
  sendMediaToClassChat: (item: ChatOutboxItem) => MutationResult;
  addClassChatDraft: (draft: ClassChatDraftItem) => MutationResult;
  deleteClassChatDraft: (id: string) => MutationResult;
  sendParentStaffMessage: (params: {
    studentId: string;
    classId: string;
    channelType: ParentChatChannelType;
    targetTeacherId?: string;
    text: string;
  }) => MutationResult;
  markParentChatThreadRead: (studentId: string, channelType: ParentChatChannelType) => void;
  setClassChatRoomMode: (classId: string, mode: ClassChatRoomMode) => MutationResult;
  sendClassChatMessage: (params: {
    classId: string;
    kind: 'text' | 'poll' | 'question_bank';
    text: string;
    poll?: ClassChatPoll;
  }) => MutationResult;
  voteClassChatPoll: (messageId: string, optionId: string) => MutationResult;
  createAppointmentSlots: (slots: AppointmentSlot[]) => MutationResult;
  deleteAppointmentSlot: (id: string) => MutationResult;
  bookAppointmentSlot: (slotId: string, topic: string) => MutationResult;
  cancelAppointmentBooking: (slotId: string) => MutationResult;
  completeAppointmentSlot: (slotId: string, outcomeNotes: string) => MutationResult;
  upsertElectronicForm: (form: ElectronicForm) => MutationResult;
  deleteElectronicForm: (id: string) => MutationResult;
  submitElectronicFormResponse: (response: ElectronicFormResponse) => MutationResult;
  upsertNotificationTemplate: (template: NotificationTemplate) => MutationResult;
  deleteNotificationTemplate: (id: string) => MutationResult;
  upsertAnonymousSurvey: (
    survey: AnonymousSurvey,
    publishAllSchools?: boolean
  ) => Promise<MutationResult>;
  deleteAnonymousSurvey: (surveyId: string) => MutationResult;
  submitAnonymousSurveyVote: (params: {
    surveyId: string;
    participantKey: string;
    audienceRole: SurveyAudienceRole;
    answers: Record<string, string | number>;
    openComment?: string;
    submittedDayBucket: string;
  }) => MutationResult;
  updateSurveyResponseReview: (params: {
    responseId: string;
    reviewStatus: SurveyCommentReviewStatus;
    internalManagementNote?: string;
  }) => MutationResult;
  upsertSmartArchiveItem: (item: SmartContentArchiveItem) => MutationResult;
  deleteSmartArchiveItem: (id: string) => MutationResult;
  reuseArchiveItemInClass: (params: {
    archiveId: string;
    targetClassId: string;
    deadlineJalali?: string;
  }) => MutationResult;
  upsertSchoolAnnouncement: (announcement: SchoolAnnouncement) => MutationResult;
  deleteSchoolAnnouncement: (id: string) => MutationResult;
  markNotificationRead: (notificationKey: string) => void;
  markAllNotificationsRead: () => void;
  upsertPublicPortalConfig: (cfg: PublicPortalConfig) => Promise<MutationResult>;
  upsertPublicPortalNews: (item: PublicPortalNews) => Promise<MutationResult>;
  softDeletePublicPortalNews: (id: string, schoolId: string) => Promise<MutationResult>;
  upsertPublicPortalHonor: (item: PublicPortalHonor) => Promise<MutationResult>;
  softDeletePublicPortalHonor: (id: string, schoolId: string) => Promise<MutationResult>;
  submitPublicPreRegRequest: (
    input: PreRegInput
  ) => Promise<MutationResult & { trackingCode?: string; request?: PublicPreRegRequest }>;
  updatePublicPreRegRequest: (
    id: string,
    schoolId: string,
    updates: { status: PreRegRequestStatus; staffNote?: string }
  ) => Promise<MutationResult>;
  softDeletePublicPreRegRequest: (id: string, schoolId: string) => Promise<MutationResult>;
  saveOrSendOfficeLetter: (params: {
    existingId?: string;
    mode: 'draft' | 'sent';
    letterType: OfficeLetterType;
    priority: OfficeLetterPriority;
    confidentiality: OfficeLetterConfidentiality;
    subject: string;
    body: string;
    recipients: OfficeLetterRecipient[];
    attachments: OfficeLetterAttachment[];
    referenceLetterId?: string;
    referenceIndicatorNumber?: string;
    referenceSubject?: string;
  }) => Promise<MutationResult & { letter?: OfficeLetter }>;
  recordOfficeLetterReadReceipt: (letterId: string) => Promise<MutationResult>;
  acknowledgeOfficeLetter: (letterId: string) => Promise<MutationResult>;
  referOfficeLetter: (
    letterId: string,
    target: OfficeRecipientOption,
    note: string
  ) => Promise<MutationResult>;
  toggleOfficeLetterArchive: (letterId: string) => Promise<MutationResult>;
  softDeleteOfficeLetter: (letterId: string) => Promise<MutationResult>;
}

const CommunicationDataContext = createContext<CommunicationDataSliceValue | null>(null);

export const CommunicationDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    dataset,
    setDataset,
    session,
    allSchools,
    schools,
    roleDef,
    resolvedSchoolId,
    activeSchool,
    isParentOrStudent,
    linkedStudent,
    linkedTeacher,
    teacherAssignedClassIds,
    authGuardContext,
    refreshSoftDeletedItems,
    logSecurityEvent,
  } = useDataBase();
  const { classes, students } = useCoreData();
  const { homeworkAssignments, homeworkSubmissions } = useAcademicData();

  const chatOutbox = useMemo(() => {
    if (!session) return [];
    const list = dataset.chat_outbox
      .filter((c) => c.schoolId === resolvedSchoolId)
      .sort((a, b) => b.sentAt.localeCompare(a.sentAt));
    if (isParentOrStudent) {
      return linkedStudent ? list.filter((c) => c.classId === linkedStudent.classId) : [];
    }
    if (session.role === 'teacher') {
      return list.filter((c) => teacherAssignedClassIds.includes(c.classId));
    }
    return list;
  }, [dataset.chat_outbox, resolvedSchoolId, session, isParentOrStudent, linkedStudent, teacherAssignedClassIds]);

  const classChatDraftQueue = useMemo(() => {
    if (!session || isParentOrStudent) return [];
    const list = dataset.class_chat_draft_queue
      .filter((d) => d.schoolId === resolvedSchoolId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (session.role === 'teacher') {
      return list.filter((d) => teacherAssignedClassIds.includes(d.classId));
    }
    return list;
  }, [dataset.class_chat_draft_queue, resolvedSchoolId, session, isParentOrStudent, teacherAssignedClassIds]);

  const parentStaffMessages = useMemo(() => {
    if (!session || session.role === 'student') return [];
    const schoolMsgs = dataset.parent_staff_messages
      .filter((m) => m.schoolId === resolvedSchoolId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return filterMessagesForRole({
      messages: schoolMsgs,
      role: session.role,
      linkedStudentId: linkedStudent?.id,
      teacherAssignedClassIds,
    });
  }, [dataset.parent_staff_messages, resolvedSchoolId, session, linkedStudent, teacherAssignedClassIds]);

  const unreadParentChatCount = useMemo(() => {
    if (!session || session.role === 'student') return 0;
    return computeUnreadParentChatCount(parentStaffMessages, session.role);
  }, [parentStaffMessages, session]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(getParentChatChannelName(resolvedSchoolId));
    channel.onmessage = (event: MessageEvent) => {
      const payload = event.data as
        | { type: 'chat_message'; message: ParentStaffMessage }
        | { type: 'chat_read'; studentId: string; channelType: ParentChatChannelType; reader: 'parent' | 'staff' }
        | undefined;
      if (!payload) return;
      if (payload.type === 'chat_message' && payload.message?.schoolId === resolvedSchoolId) {
        setDataset((prev) => {
          const exists = prev.parent_staff_messages.some((m) => m.id === payload.message.id);
          if (exists) return prev;
          return {
            ...prev,
            parent_staff_messages: [...prev.parent_staff_messages, payload.message],
          };
        });
      } else if (payload.type === 'chat_read') {
        setDataset((prev) => ({
          ...prev,
          parent_staff_messages: prev.parent_staff_messages.map((m) => {
            if (
              m.schoolId === resolvedSchoolId &&
              m.studentId === payload.studentId &&
              m.channelType === payload.channelType
            ) {
              return payload.reader === 'parent'
                ? { ...m, readByParent: true }
                : { ...m, readByStaff: true };
            }
            return m;
          }),
        }));
      }
    };
    return () => {
      channel.close();
    };
  }, [resolvedSchoolId]);

  const classChatRooms = useMemo(() => {
    if (!session) return [];
    const list = dataset.class_chat_rooms.filter((r) => r.schoolId === resolvedSchoolId);
    if (isParentOrStudent) {
      return linkedStudent ? list.filter((r) => r.classId === linkedStudent.classId) : [];
    }
    if (session.role === 'teacher') {
      return list.filter((r) => teacherAssignedClassIds.includes(r.classId));
    }
    return list;
  }, [dataset.class_chat_rooms, resolvedSchoolId, session, isParentOrStudent, linkedStudent, teacherAssignedClassIds]);

  const classChatMessages = useMemo(() => {
    if (!session) return [];
    const list = dataset.class_chat_messages
      .filter((m) => m.schoolId === resolvedSchoolId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    if (isParentOrStudent) {
      return linkedStudent ? list.filter((m) => m.classId === linkedStudent.classId) : [];
    }
    if (session.role === 'teacher') {
      return list.filter((m) => teacherAssignedClassIds.includes(m.classId));
    }
    return list;
  }, [dataset.class_chat_messages, resolvedSchoolId, session, isParentOrStudent, linkedStudent, teacherAssignedClassIds]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(getClassChatChannelName(resolvedSchoolId));
    channel.onmessage = (event: MessageEvent) => {
      const payload = event.data as
        | { type: 'class_chat_message'; message: ClassChatMessage }
        | { type: 'class_chat_room'; room: ClassChatRoomConfig }
        | undefined;
      if (!payload) return;
      if (payload.type === 'class_chat_message' && payload.message?.schoolId === resolvedSchoolId) {
        setDataset((prev) => {
          const exists = prev.class_chat_messages.some((m) => m.id === payload.message.id);
          return {
            ...prev,
            class_chat_messages: exists
              ? prev.class_chat_messages.map((m) =>
                  m.id === payload.message.id ? payload.message : m
                )
              : [...prev.class_chat_messages, payload.message],
          };
        });
      } else if (payload.type === 'class_chat_room' && payload.room?.schoolId === resolvedSchoolId) {
        setDataset((prev) => {
          const filtered = prev.class_chat_rooms.filter(
            (r) => !(r.schoolId === payload.room.schoolId && r.classId === payload.room.classId)
          );
          return {
            ...prev,
            class_chat_rooms: [...filtered, payload.room],
          };
        });
      }
    };
    return () => {
      channel.close();
    };
  }, [resolvedSchoolId]);

  const appointmentSlots = useMemo(() => {
    if (!session || session.role === 'student') return [];
    const list = dataset.appointment_slots
      .filter((s) => s.schoolId === resolvedSchoolId)
      .sort((a, b) =>
        `${a.jalaliDate} ${a.startTime}`.localeCompare(`${b.jalaliDate} ${b.startTime}`)
      );
    if (session.role === 'parent') {
      if (!linkedStudent) return [];
      return list
        .filter((s) => {
          const targetsChildClass =
            s.targetClassIds.length === 0 || s.targetClassIds.includes(linkedStudent.classId);
          if (!targetsChildClass) return false;
          // Parents see open slots OR slots booked for their own child (never other families' bookings)
          return s.status === 'open' || s.bookedStudentId === linkedStudent.id;
        })
        .map((s) => ({
          ...s,
          // Keep staff-only meeting outcome notes strictly confidential
          meetingOutcomeNotes: undefined,
        }));
    }
    if (session.role === 'teacher') {
      return list.filter(
        (s) =>
          (linkedTeacher && s.linkedTeacherId === linkedTeacher.id) ||
          (s.bookedClassId && teacherAssignedClassIds.includes(s.bookedClassId)) ||
          s.targetClassIds.some((cid) => teacherAssignedClassIds.includes(cid))
      );
    }
    return list;
  }, [dataset.appointment_slots, resolvedSchoolId, session, linkedStudent, linkedTeacher, teacherAssignedClassIds]);

  const electronicForms = useMemo(() => {
    if (!session || session.role === 'student') return [];
    const list = dataset.electronic_forms
      .filter((f) => f.schoolId === resolvedSchoolId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (session.role === 'parent') {
      if (!linkedStudent) return [];
      return list.filter(
        (f) =>
          f.active &&
          (f.targetAudience === 'all_school' || f.targetClassIds.includes(linkedStudent.classId))
      );
    }
    if (session.role === 'teacher') {
      return list.filter(
        (f) =>
          f.targetAudience === 'all_school' ||
          f.targetClassIds.some((cid) => teacherAssignedClassIds.includes(cid))
      );
    }
    return list;
  }, [dataset.electronic_forms, resolvedSchoolId, session, linkedStudent, teacherAssignedClassIds]);

  const electronicFormResponses = useMemo(() => {
    if (!session || session.role === 'student') return [];
    const list = dataset.electronic_form_responses
      .filter((r) => r.schoolId === resolvedSchoolId)
      .sort((a, b) => b.submittedAtIso.localeCompare(a.submittedAtIso));
    if (session.role === 'parent') {
      return linkedStudent ? list.filter((r) => r.studentId === linkedStudent.id) : [];
    }
    if (session.role === 'teacher') {
      return list.filter((r) => teacherAssignedClassIds.includes(r.classId));
    }
    return list;
  }, [dataset.electronic_form_responses, resolvedSchoolId, session, linkedStudent, teacherAssignedClassIds]);

  const notificationTemplates = useMemo(() => {
    if (!session || isParentOrStudent) return [];
    return dataset.notification_templates
      .filter((t) => t.schoolId === resolvedSchoolId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [dataset.notification_templates, resolvedSchoolId, session, isParentOrStudent]);

  const anonymousSurveys = useMemo(() => {
    if (!session) return [];
    const list = dataset.anonymous_surveys
      .filter((s) => s.schoolId === resolvedSchoolId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (roleDef.canManageSurveys) {
      return list;
    }
    if (session.role === 'teacher' || session.role === 'parent' || session.role === 'student') {
      const targetRole: SurveyAudienceRole = session.role;
      return list.filter((s) => s.status === 'active' && s.targetRoles.includes(targetRole));
    }
    return [];
  }, [dataset.anonymous_surveys, resolvedSchoolId, session, roleDef.canManageSurveys]);

  const surveyParticipationReceipts = useMemo(() => {
    if (!session) return [];
    return dataset.survey_participation_receipts.filter((r) => r.schoolId === resolvedSchoolId);
  }, [dataset.survey_participation_receipts, resolvedSchoolId, session]);

  const surveyAnonymousResponses = useMemo(() => {
    // Strictly visible only to management roles; participants never see raw responses
    if (!session || !roleDef.canManageSurveys) return [];
    return dataset.survey_anonymous_responses.filter((r) => r.schoolId === resolvedSchoolId);
  }, [dataset.survey_anonymous_responses, resolvedSchoolId, session, roleDef.canManageSurveys]);

  const sendMediaToClassChat = useCallback(
    (item: ChatOutboxItem): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'chat_outbox', 'write', {
        schoolId: item.schoolId,
        classId: item.classId,
        record: item,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        chat_outbox: [item, ...prev.chat_outbox],
      }));
      void sharedRepository.putItem('chat_outbox', item).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const addClassChatDraft = useCallback(
    (draft: ClassChatDraftItem): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'class_chat_draft_queue', 'write', {
        schoolId: draft.schoolId,
        classId: draft.classId,
        record: draft,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        class_chat_draft_queue: [draft, ...prev.class_chat_draft_queue],
      }));
      void sharedRepository.putItem('class_chat_draft_queue', draft).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const sendParentStaffMessage = useCallback(
    (params: {
      studentId: string;
      classId: string;
      channelType: ParentChatChannelType;
      targetTeacherId?: string;
      text: string;
    }): MutationResult => {
      if (!session || session.role === 'student') {
        return {
          ok: false,
          errorFa: 'دسترسی به گفت‌وگوی اختصاصی اولیا برای این نقش مجاز نیست.',
        };
      }
      const trimmed = sanitizeText(params.text, 2000);
      if (!trimmed) {
        return { ok: false, errorFa: 'لطفاً متن پیام معتبر را وارد کنید.' };
      }
      const now = new Date();
      const timeText = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      const isParentSender = session.role === 'parent';

      const msg: ParentStaffMessage = {
        id: `${resolvedSchoolId}:pchat:${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        schoolId: resolvedSchoolId,
        studentId: params.studentId,
        classId: params.classId,
        channelType: params.channelType,
        targetTeacherId: params.targetTeacherId,
        senderRole: session.role,
        senderUserId: session.userId,
        senderName: session.displayName,
        text: trimmed,
        jalaliDate: getTodayJalali(),
        timeText,
        createdAt: now.toISOString(),
        readByParent: isParentSender,
        readByStaff: !isParentSender,
      };

      const decision = authorizeMutation(authGuardContext, 'parent_staff_messages', 'write', {
        schoolId: msg.schoolId,
        classId: msg.classId,
        record: msg,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        parent_staff_messages: [...prev.parent_staff_messages, msg],
      }));
      void sharedRepository.putItem('parent_staff_messages', msg).catch(() => {});

      if (typeof BroadcastChannel !== 'undefined') {
        try {
          const ch = new BroadcastChannel(getParentChatChannelName(resolvedSchoolId));
          ch.postMessage({ type: 'chat_message', message: msg });
          ch.close();
        } catch {
          // ignore broadcast errors in restricted contexts
        }
      }
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId, session]
  );

  const markParentChatThreadRead = useCallback(
    (studentId: string, channelType: ParentChatChannelType): void => {
      if (!session || session.role === 'student') return;
      const isParentReader = session.role === 'parent';
      const toUpdate = dataset.parent_staff_messages
        .filter((m) => {
          if (
            m.schoolId !== resolvedSchoolId ||
            m.studentId !== studentId ||
            m.channelType !== channelType
          ) {
            return false;
          }
          return isParentReader
            ? m.senderRole !== 'parent' && !m.readByParent
            : m.senderRole === 'parent' && !m.readByStaff;
        })
        .map((m) =>
          isParentReader ? { ...m, readByParent: true } : { ...m, readByStaff: true }
        );

      if (toUpdate.length === 0) return;

      const updatedById = new Map(toUpdate.map((m) => [m.id, m]));
      setDataset((prev) => ({
        ...prev,
        parent_staff_messages: prev.parent_staff_messages.map((m) => updatedById.get(m.id) ?? m),
      }));
      void sharedRepository.putMany('parent_staff_messages', toUpdate).catch(() => {});

      if (typeof BroadcastChannel !== 'undefined') {
        try {
          const ch = new BroadcastChannel(getParentChatChannelName(resolvedSchoolId));
          ch.postMessage({
            type: 'chat_read',
            studentId,
            channelType,
            reader: isParentReader ? 'parent' : 'staff',
          });
          ch.close();
        } catch {
          // ignore
        }
      }
    },
    [dataset.parent_staff_messages, resolvedSchoolId, session]
  );

  const setClassChatRoomMode = useCallback(
    (classId: string, mode: ClassChatRoomMode): MutationResult => {
      if (!session) return { ok: false, errorFa: 'لطفاً وارد حساب کاربری شوید.' };
      const existingRooms = dataset.class_chat_rooms.filter(
        (r) => r.schoolId === resolvedSchoolId && r.classId === classId
      );
      const canonicalId = `${resolvedSchoolId}:room:${classId}`;
      const room: ClassChatRoomConfig = {
        id: canonicalId,
        schoolId: resolvedSchoolId,
        classId,
        mode,
        updatedBy: session.displayName,
        updatedAt: new Date().toISOString(),
      };
      const decision = authorizeMutation(authGuardContext, 'class_chat_rooms', 'write', {
        schoolId: room.schoolId,
        classId: room.classId,
        record: room,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const filtered = prev.class_chat_rooms.filter(
          (r) => !(r.schoolId === room.schoolId && r.classId === room.classId)
        );
        return {
          ...prev,
          class_chat_rooms: [...filtered, room],
        };
      });
      for (const stale of existingRooms) {
        if (stale.id !== canonicalId) {
          void sharedRepository.deleteItem('class_chat_rooms', resolvedSchoolId, stale.id).catch(() => {});
        }
      }
      void sharedRepository.putItem('class_chat_rooms', room).catch(() => {});

      if (typeof BroadcastChannel !== 'undefined') {
        try {
          const ch = new BroadcastChannel(getClassChatChannelName(resolvedSchoolId));
          ch.postMessage({ type: 'class_chat_room', room });
          ch.close();
        } catch {
          // ignore
        }
      }
      return { ok: true };
    },
    [authGuardContext, dataset.class_chat_rooms, resolvedSchoolId, session]
  );

  const sendClassChatMessage = useCallback(
    (params: {
      classId: string;
      kind: 'text' | 'poll' | 'question_bank';
      text: string;
      poll?: ClassChatPoll;
    }): MutationResult => {
      if (!session) return { ok: false, errorFa: 'لطفاً وارد حساب کاربری شوید.' };
      const trimmed = sanitizeText(params.text, 2000);
      if (!trimmed && params.kind !== 'poll') {
        return { ok: false, errorFa: 'لطفاً متن پیام معتبر را وارد کنید.' };
      }

      const roomCfg = dataset.class_chat_rooms.find(
        (r) => r.schoolId === resolvedSchoolId && r.classId === params.classId
      );
      const currentMode: ClassChatRoomMode = roomCfg?.mode ?? 'open';
      if (!canUserPostInClassRoom(session.role, currentMode)) {
        return {
          ok: false,
          errorFa:
            'این گروه در «حالت اطلاع‌رسانی» است و در حال حاضر فقط معلم و مدیریت امکان ارسال پیام دارند.',
        };
      }

      const now = new Date();
      const timeText = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;

      const sanitizedPoll: ClassChatPoll | undefined = params.poll
        ? {
            ...params.poll,
            question: sanitizeText(params.poll.question, 300),
            options: params.poll.options.map((opt) => ({
              ...opt,
              text: sanitizeText(opt.text, 160),
            })),
          }
        : undefined;

      const msg: ClassChatMessage = {
        id: `${resolvedSchoolId}:ccmsg:${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        schoolId: resolvedSchoolId,
        classId: params.classId,
        kind: params.kind,
        senderRole: session.role,
        senderUserId: session.userId,
        senderName: session.displayName,
        text: trimmed || (sanitizedPoll ? sanitizedPoll.question : ''),
        poll: sanitizedPoll,
        jalaliDate: getTodayJalali(),
        timeText,
        createdAt: now.toISOString(),
      };

      const decision = authorizeMutation(authGuardContext, 'class_chat_messages', 'write', {
        schoolId: msg.schoolId,
        classId: msg.classId,
        record: msg,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        class_chat_messages: [...prev.class_chat_messages, msg],
      }));
      void sharedRepository.putItem('class_chat_messages', msg).catch(() => {});

      if (typeof BroadcastChannel !== 'undefined') {
        try {
          const ch = new BroadcastChannel(getClassChatChannelName(resolvedSchoolId));
          ch.postMessage({ type: 'class_chat_message', message: msg });
          ch.close();
        } catch {
          // ignore
        }
      }
      return { ok: true };
    },
    [authGuardContext, dataset.class_chat_rooms, resolvedSchoolId, session]
  );

  const voteClassChatPoll = useCallback(
    (messageId: string, optionId: string): MutationResult => {
      if (!session) return { ok: false, errorFa: 'لطفاً وارد حساب کاربری شوید.' };
      const existing = dataset.class_chat_messages.find(
        (m) => m.id === messageId && m.schoolId === resolvedSchoolId
      );
      if (!existing || existing.kind !== 'poll' || !existing.poll) {
        return { ok: false, errorFa: 'نظرسنجی مورد نظر یافت نشد.' };
      }
      const voteRes = applyPollVote(existing.poll, optionId, session.userId);
      if (!voteRes.ok || !voteRes.updatedPoll) {
        return { ok: false, errorFa: voteRes.errorFa };
      }

      const updated: ClassChatMessage = {
        ...existing,
        poll: voteRes.updatedPoll,
      };
      const decision = authorizeMutation(authGuardContext, 'class_chat_messages', 'write', {
        schoolId: updated.schoolId,
        classId: updated.classId,
        record: updated,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        class_chat_messages: prev.class_chat_messages.map((m) =>
          m.id === updated.id ? updated : m
        ),
      }));
      void sharedRepository.putItem('class_chat_messages', updated).catch(() => {});

      if (typeof BroadcastChannel !== 'undefined') {
        try {
          const ch = new BroadcastChannel(getClassChatChannelName(resolvedSchoolId));
          ch.postMessage({ type: 'class_chat_message', message: updated });
          ch.close();
        } catch {
          // ignore
        }
      }
      return { ok: true };
    },
    [authGuardContext, dataset.class_chat_messages, resolvedSchoolId, session]
  );

  const deleteClassChatDraft = useCallback(
    (id: string): MutationResult => {
      const existing = dataset.class_chat_draft_queue.find(
        (d) => d.id === id && d.schoolId === resolvedSchoolId
      );
      const decision = authorizeMutation(authGuardContext, 'class_chat_draft_queue', 'delete', {
        schoolId: resolvedSchoolId,
        classId: existing?.classId,
        record: existing,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        class_chat_draft_queue: prev.class_chat_draft_queue.filter(
          (d) => !(d.id === id && d.schoolId === resolvedSchoolId)
        ),
      }));
      void sharedRepository.deleteItem('class_chat_draft_queue', resolvedSchoolId, id).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.class_chat_draft_queue, resolvedSchoolId]
  );

  const createAppointmentSlots = useCallback(
    (slots: AppointmentSlot[]): MutationResult => {
      if (slots.length === 0) return { ok: false, errorFa: 'بازه زمانی معتبری تولید نشد.' };
      for (const slot of slots) {
        const decision = authorizeMutation(authGuardContext, 'appointment_slots', 'write', {
          schoolId: slot.schoolId,
          record: slot,
        });
        if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };
      }
      setDataset((prev) => ({
        ...prev,
        appointment_slots: [...prev.appointment_slots, ...slots],
      }));
      void sharedRepository.putMany('appointment_slots', slots).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const deleteAppointmentSlot = useCallback(
    (id: string): MutationResult => {
      const existing = dataset.appointment_slots.find(
        (s) => s.id === id && s.schoolId === resolvedSchoolId
      );
      const decision = authorizeMutation(authGuardContext, 'appointment_slots', 'delete', {
        schoolId: resolvedSchoolId,
        record: existing,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        appointment_slots: prev.appointment_slots.filter(
          (s) => !(s.id === id && s.schoolId === resolvedSchoolId)
        ),
      }));
      void sharedRepository.deleteItem('appointment_slots', resolvedSchoolId, id).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.appointment_slots, resolvedSchoolId]
  );

  const bookAppointmentSlot = useCallback(
    (slotId: string, topic: string): MutationResult => {
      if (!session || session.role !== 'parent' || !linkedStudent) {
        return { ok: false, errorFa: 'فقط ولی دانش‌آموز امکان رزرو نوبت جلسه را دارد.' };
      }
      const existing = dataset.appointment_slots.find(
        (s) => s.id === slotId && s.schoolId === resolvedSchoolId
      );
      if (!existing) return { ok: false, errorFa: 'بازه زمانی مورد نظر یافت نشد.' };

      const guard = canBookAppointmentSlot(existing);
      if (!guard.allowed) return { ok: false, errorFa: guard.reasonFa };

      const nowIso = new Date().toISOString();
      const updated: AppointmentSlot = {
        ...existing,
        status: 'booked',
        bookedByParentUserId: session.userId,
        bookedStudentId: linkedStudent.id,
        bookedClassId: linkedStudent.classId,
        bookedParentName: linkedStudent.parentName || session.displayName,
        bookingTopic: topic.trim() || 'گفت‌وگو و بررسی وضعیت تحصیلی دانش‌آموز',
        bookedAtIso: nowIso,
        updatedAt: nowIso,
      };

      const decision = authorizeMutation(authGuardContext, 'appointment_slots', 'write', {
        schoolId: updated.schoolId,
        record: updated,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        appointment_slots: prev.appointment_slots.map((s) => (s.id === slotId ? updated : s)),
      }));
      void sharedRepository.putItem('appointment_slots', updated).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.appointment_slots, linkedStudent, resolvedSchoolId, session]
  );

  const cancelAppointmentBooking = useCallback(
    (slotId: string): MutationResult => {
      if (!session) return { ok: false, errorFa: 'لطفاً وارد حساب کاربری شوید.' };
      const existing = dataset.appointment_slots.find(
        (s) => s.id === slotId && s.schoolId === resolvedSchoolId
      );
      if (!existing) return { ok: false, errorFa: 'بازه زمانی مورد نظر یافت نشد.' };
      if (session.role === 'parent' && existing.bookedStudentId !== linkedStudent?.id) {
        return { ok: false, errorFa: 'شما فقط می‌توانید نوبت رزروشده فرزند خود را لغو کنید.' };
      }

      const updated: AppointmentSlot = {
        ...existing,
        status: 'open',
        bookedByParentUserId: undefined,
        bookedStudentId: undefined,
        bookedClassId: undefined,
        bookedParentName: undefined,
        bookingTopic: undefined,
        bookedAtIso: undefined,
        updatedAt: new Date().toISOString(),
      };
      const decision = authorizeMutation(authGuardContext, 'appointment_slots', 'write', {
        schoolId: updated.schoolId,
        record: updated,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        appointment_slots: prev.appointment_slots.map((s) => (s.id === slotId ? updated : s)),
      }));
      void sharedRepository.putItem('appointment_slots', updated).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.appointment_slots, linkedStudent, resolvedSchoolId, session]
  );

  const completeAppointmentSlot = useCallback(
    (slotId: string, outcomeNotes: string): MutationResult => {
      const existing = dataset.appointment_slots.find(
        (s) => s.id === slotId && s.schoolId === resolvedSchoolId
      );
      if (!existing) return { ok: false, errorFa: 'بازه زمانی مورد نظر یافت نشد.' };
      const updated: AppointmentSlot = {
        ...existing,
        status: 'completed',
        meetingOutcomeNotes: outcomeNotes.trim(),
        updatedAt: new Date().toISOString(),
      };
      const decision = authorizeMutation(authGuardContext, 'appointment_slots', 'write', {
        schoolId: updated.schoolId,
        record: updated,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        appointment_slots: prev.appointment_slots.map((s) => (s.id === slotId ? updated : s)),
      }));
      void sharedRepository.putItem('appointment_slots', updated).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.appointment_slots, resolvedSchoolId]
  );

  const upsertElectronicForm = useCallback(
    (form: ElectronicForm): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'electronic_forms', 'write', {
        schoolId: form.schoolId,
        record: form,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const exists = prev.electronic_forms.some((f) => f.id === form.id);
        return {
          ...prev,
          electronic_forms: exists
            ? prev.electronic_forms.map((f) => (f.id === form.id ? form : f))
            : [form, ...prev.electronic_forms],
        };
      });
      void sharedRepository.putItem('electronic_forms', form).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const deleteElectronicForm = useCallback(
    (id: string): MutationResult => {
      const existing = dataset.electronic_forms.find(
        (f) => f.id === id && f.schoolId === resolvedSchoolId
      );
      const decision = authorizeMutation(authGuardContext, 'electronic_forms', 'delete', {
        schoolId: resolvedSchoolId,
        record: existing,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        electronic_forms: prev.electronic_forms.filter(
          (f) => !(f.id === id && f.schoolId === resolvedSchoolId)
        ),
      }));
      void sharedRepository.deleteItem('electronic_forms', resolvedSchoolId, id).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.electronic_forms, resolvedSchoolId]
  );

  const submitElectronicFormResponse = useCallback(
    (response: ElectronicFormResponse): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'electronic_form_responses', 'write', {
        schoolId: response.schoolId,
        classId: response.classId,
        record: response,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const exists = prev.electronic_form_responses.some((r) => r.id === response.id);
        return {
          ...prev,
          electronic_form_responses: exists
            ? prev.electronic_form_responses.map((r) => (r.id === response.id ? response : r))
            : [response, ...prev.electronic_form_responses],
        };
      });
      void sharedRepository.putItem('electronic_form_responses', response).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const upsertNotificationTemplate = useCallback(
    (template: NotificationTemplate): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'notification_templates', 'write', {
        schoolId: template.schoolId,
        record: template,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const exists = prev.notification_templates.some((t) => t.id === template.id);
        return {
          ...prev,
          notification_templates: exists
            ? prev.notification_templates.map((t) => (t.id === template.id ? template : t))
            : [template, ...prev.notification_templates],
        };
      });
      void sharedRepository.putItem('notification_templates', template).catch(() => {});
      return { ok: true };
    },
    [authGuardContext]
  );

  const deleteNotificationTemplate = useCallback(
    (id: string): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'notification_templates', 'delete', {
        schoolId: resolvedSchoolId,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        notification_templates: prev.notification_templates.filter(
          (t) => !(t.id === id && t.schoolId === resolvedSchoolId)
        ),
      }));
      void sharedRepository.deleteItem('notification_templates', resolvedSchoolId, id).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const upsertAnonymousSurvey = useCallback(
    async (survey: AnonymousSurvey, publishAllSchools = false): Promise<MutationResult> => {
      const nowIso = new Date().toISOString();
      const canPublishAll = publishAllSchools && roleDef.canViewComplexComparison;
      const groupKey = canPublishAll
        ? survey.groupKey || `complex-survey-${Date.now().toString(36)}`
        : survey.groupKey;

      const targets = canPublishAll
        ? schools.map((sc) => ({
            ...survey,
            id:
              sc.id === resolvedSchoolId
                ? survey.id
                : `${sc.id}:survey:${groupKey}`,
            schoolId: sc.id,
            groupKey,
            updatedAt: nowIso,
          }))
        : [{ ...survey, schoolId: resolvedSchoolId, groupKey, updatedAt: nowIso }];

      for (const item of targets) {
        const decision = authorizeMutation(authGuardContext, 'anonymous_surveys', 'write', {
          schoolId: item.schoolId,
          record: item,
        });
        if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };
      }

      const targetIds = new Set(targets.map((t) => t.id));
      setDataset((prev) => ({
        ...prev,
        anonymous_surveys: [
          ...prev.anonymous_surveys.filter((s) => !targetIds.has(s.id)),
          ...targets,
        ],
      }));
      await sharedRepository.putMany('anonymous_surveys', targets).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId, roleDef.canViewComplexComparison, schools]
  );

  const deleteAnonymousSurvey = useCallback(
    (surveyId: string): MutationResult => {
      const existing = dataset.anonymous_surveys.find((s) => s.id === surveyId);
      const decision = authorizeMutation(authGuardContext, 'anonymous_surveys', 'delete', {
        schoolId: existing?.schoolId ?? resolvedSchoolId,
        record: existing,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };
      setDataset((prev) => ({
        ...prev,
        anonymous_surveys: prev.anonymous_surveys.filter((s) => s.id !== surveyId),
      }));
      void sharedRepository.deleteItem('anonymous_surveys', surveyId, resolvedSchoolId).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.anonymous_surveys, resolvedSchoolId]
  );

  const submitAnonymousSurveyVote = useCallback(
    (params: {
      surveyId: string;
      participantKey: string;
      audienceRole: SurveyAudienceRole;
      answers: Record<string, string | number>;
      openComment?: string;
      submittedDayBucket: string;
    }): MutationResult => {
      // 1. Prevent duplicate submission via receipt collection ONLY
      const receiptId = `${resolvedSchoolId}:receipt:${params.surveyId}:${params.participantKey}`;
      const alreadyVoted = dataset.survey_participation_receipts.some(
        (r) =>
          r.id === receiptId ||
          (r.schoolId === resolvedSchoolId &&
            r.surveyId === params.surveyId &&
            r.participantKey === params.participantKey)
      );
      if (alreadyVoted) {
        return { ok: false, errorFa: 'پاسخ شما قبلاً برای این نظرسنجی ثبت شده است.' };
      }

      const receipt: SurveyParticipationReceipt = {
        id: receiptId,
        schoolId: resolvedSchoolId,
        surveyId: params.surveyId,
        participantKey: params.participantKey,
        submittedDateJalali: params.submittedDayBucket,
      };

      // 2. Strictly PII-free anonymous response record (opaque random ID, NO userId/studentId/fullName/phone/exact timestamp)
      const randomToken = `${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 6)}`;
      const anonymousResponse: SurveyAnonymousResponse = {
        id: `anon-${randomToken}`,
        schoolId: resolvedSchoolId,
        surveyId: params.surveyId,
        audienceRole: params.audienceRole,
        answers: { ...params.answers },
        ...(params.openComment?.trim() ? { openComment: params.openComment.trim() } : {}),
        submittedDayBucket: params.submittedDayBucket,
        reviewStatus: 'new',
      };

      const receiptDecision = authorizeMutation(
        authGuardContext,
        'survey_participation_receipts',
        'write',
        { schoolId: receipt.schoolId, record: receipt }
      );
      if (!receiptDecision.allowed) return { ok: false, errorFa: receiptDecision.reasonFa };

      const respDecision = authorizeMutation(
        authGuardContext,
        'survey_anonymous_responses',
        'write',
        { schoolId: anonymousResponse.schoolId, record: anonymousResponse }
      );
      if (!respDecision.allowed) return { ok: false, errorFa: respDecision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        survey_participation_receipts: [...prev.survey_participation_receipts, receipt],
        survey_anonymous_responses: [...prev.survey_anonymous_responses, anonymousResponse],
      }));
      void sharedRepository.putItem('survey_participation_receipts', receipt).catch(() => {});
      void sharedRepository.putItem('survey_anonymous_responses', anonymousResponse).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.survey_participation_receipts, resolvedSchoolId]
  );

  const updateSurveyResponseReview = useCallback(
    (params: {
      responseId: string;
      reviewStatus: SurveyCommentReviewStatus;
      internalManagementNote?: string;
    }): MutationResult => {
      const existing = dataset.survey_anonymous_responses.find(
        (r) => r.id === params.responseId && r.schoolId === resolvedSchoolId
      );
      if (!existing) {
        return { ok: false, errorFa: 'پاسخ مورد نظر یافت نشد.' };
      }
      const updated: SurveyAnonymousResponse = {
        ...existing,
        reviewStatus: params.reviewStatus,
        internalManagementNote: params.internalManagementNote?.trim() || undefined,
      };
      const decision = authorizeMutation(authGuardContext, 'survey_anonymous_responses', 'write', {
        schoolId: updated.schoolId,
        record: updated,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };
      setDataset((prev) => ({
        ...prev,
        survey_anonymous_responses: [
          ...prev.survey_anonymous_responses.filter((r) => r.id !== updated.id),
          updated,
        ],
      }));
      void sharedRepository.putItem('survey_anonymous_responses', updated).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.survey_anonymous_responses, resolvedSchoolId]
  );

  const smartContentArchive = useMemo(() => {
    if (!session) return [];
    return (dataset.smart_content_archive ?? [])
      .filter((item) => item.schoolId === resolvedSchoolId)
      .sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso));
  }, [dataset.smart_content_archive, resolvedSchoolId, session]);

  const schoolAnnouncements = useMemo(() => {
    if (!session) return [];
    const list = (dataset.school_announcements ?? [])
      .filter((ann) => ann.schoolId === resolvedSchoolId)
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        return b.updatedAtIso.localeCompare(a.updatedAtIso);
      });
    if (session.role === 'student' || session.role === 'parent') {
      const childClassId = linkedStudent?.classId;
      return list.filter(
        (ann) =>
          (ann.audienceRoles.length === 0 || ann.audienceRoles.includes(session.role)) &&
          (!ann.classId || ann.classId === childClassId)
      );
    }
    if (session.role === 'teacher') {
      return list.filter(
        (ann) =>
          (ann.audienceRoles.length === 0 || ann.audienceRoles.includes('teacher')) &&
          (!ann.classId || teacherAssignedClassIds.includes(ann.classId))
      );
    }
    return list;
  }, [dataset.school_announcements, linkedStudent?.classId, resolvedSchoolId, session, teacherAssignedClassIds]);

  const notificationCenter = useMemo<ComputedNotificationCenterState>(() => {
    if (!session) {
      return {
        items: [],
        totalUnreadCount: 0,
        homeworkAlertCount: 0,
        messagesAlertCount: 0,
        announcementsAlertCount: 0,
        sidebarBadges: {},
        teacherHomeworkTrackers: [],
      };
    }
    const schoolCounselingSessions = (dataset.counseling_sessions ?? []).filter(
      (cs) => cs.schoolId === resolvedSchoolId
    );
    return computeInternalNotifications({
      role: session.role,
      userId: session.userId,
      linkedStudentId: linkedStudent?.id,
      linkedTeacherId: linkedTeacher?.id,
      classes,
      students,
      homeworkAssignments,
      homeworkSubmissions,
      parentStaffMessages,
      classChatMessages,
      schoolAnnouncements,
      readReceipts: (dataset.notification_read_receipts ?? []).filter(
        (r) => r.schoolId === resolvedSchoolId
      ),
      counselingSessions: schoolCounselingSessions,
      officeLetters: dataset.office_letters ?? [],
    });
  }, [
    classChatMessages,
    classes,
    dataset.counseling_sessions,
    dataset.notification_read_receipts,
    dataset.office_letters,
    homeworkAssignments,
    homeworkSubmissions,
    linkedStudent?.id,
    linkedTeacher?.id,
    parentStaffMessages,
    resolvedSchoolId,
    schoolAnnouncements,
    session,
    students,
  ]);

  const upsertSmartArchiveItem = useCallback(
    (rawItem: SmartContentArchiveItem): MutationResult => {
      const nowIso = new Date().toISOString();
      const item: SmartContentArchiveItem = {
        ...rawItem,
        id: rawItem.id || generateUUID(),
        complexId: rawItem.complexId || activeSchool.complexId || 'complex-1',
        schoolId: resolvedSchoolId,
        academicYearId: rawItem.academicYearId || activeSchool.academicYear || '1404-1405',
        createdAtIso: rawItem.createdAtIso || nowIso,
        updatedAtIso: nowIso,
        title: sanitizeText(rawItem.title, 200),
        subject: sanitizeText(rawItem.subject, 100),
        description: sanitizeText(rawItem.description, 1200),
        teacherName: sanitizeText(rawItem.teacherName, 120),
        tags: rawItem.tags.map((t) => sanitizeText(t, 40)).filter(Boolean),
      };
      const decision = authorizeMutation(authGuardContext, 'smart_content_archive', 'write', {
        schoolId: item.schoolId,
        record: item,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...(prev.smart_content_archive ?? [])];
        const idx = list.findIndex((a) => a.id === item.id);
        if (idx >= 0) list[idx] = item;
        else list.unshift(item);
        return { ...prev, smart_content_archive: list };
      });
      void sharedRepository.putItem('smart_content_archive', item).catch(() => {});
      return { ok: true };
    },
    [activeSchool.academicYear, activeSchool.complexId, authGuardContext, resolvedSchoolId]
  );

  const deleteSmartArchiveItem = useCallback(
    (id: string): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'smart_content_archive', 'delete', {
        schoolId: resolvedSchoolId,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        smart_content_archive: (prev.smart_content_archive ?? []).filter(
          (a) => !(a.id === id && a.schoolId === resolvedSchoolId)
        ),
      }));
      void sharedRepository.deleteItem('smart_content_archive', resolvedSchoolId, id).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const reuseArchiveItemInClass = useCallback(
    (params: { archiveId: string; targetClassId: string; deadlineJalali?: string }): MutationResult => {
      const archiveItem = (dataset.smart_content_archive ?? []).find(
        (a) => a.id === params.archiveId && a.schoolId === resolvedSchoolId
      );
      if (!archiveItem) {
        return { ok: false, errorFa: 'مورد انتخاب‌شده در آرشیو هوشمند یافت نشد.' };
      }
      const targetClass = dataset.classes.find(
        (c) => c.id === params.targetClassId && c.schoolId === resolvedSchoolId
      );
      if (!targetClass) {
        return { ok: false, errorFa: 'کلاس مقصد معتبر نیست.' };
      }

      const nowIso = new Date().toISOString();
      const todayJalali = getTodayJalali();
      const actorName = session?.displayName ?? archiveItem.teacherName;
      const actorTeacherId = session?.linkedTeacherId ?? archiveItem.teacherId;

      if (archiveItem.contentType === 'video') {
        const newLesson: FlippedVideoLesson = {
          id: generateUUID(),
          schoolId: resolvedSchoolId,
          classId: targetClass.id,
          teacherId: actorTeacherId,
          teacherName: actorName,
          subject: archiveItem.subject,
          title: archiveItem.title,
          description: `${archiveItem.description}${archiveItem.url ? ` — لینک: ${archiveItem.url}` : ''}`,
          deadlineJalali: params.deadlineJalali || todayJalali,
          videoSource: 'demo_60s',
          durationSeconds: 60,
          microQuiz: [
            {
              id: generateUUID(),
              questionText: `مهم‌ترین نکته آموزشی درس «${archiveItem.title}» کدام است؟`,
              options: [
                'درک کامل مفاهیم پایه و تمرین عملی',
                'حفظ کردن بدون درک مفهوم',
                'بی‌توجهی به نکات کلیدی',
                'نداشتن مرور هفتگی',
              ],
              correctOptionIndex: 0,
            },
          ],
          createdAtJalali: todayJalali,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        const res = authorizeMutation(authGuardContext, 'flipped_lessons', 'write', {
          schoolId: resolvedSchoolId,
          classId: targetClass.id,
          record: newLesson,
        });
        if (!res.allowed) return { ok: false, errorFa: res.reasonFa };
        setDataset((prev) => ({
          ...prev,
          flipped_lessons: [newLesson, ...prev.flipped_lessons],
        }));
        void sharedRepository.putItem('flipped_lessons', newLesson).catch(() => {});
      } else if (archiveItem.contentType === 'handout') {
        const newMedia: MediaResource = {
          id: generateUUID(),
          schoolId: resolvedSchoolId,
          gradeLevel: targetClass.gradeLevel,
          subject: archiveItem.subject,
          weekNumber: 1,
          kind: archiveItem.url ? 'link' : 'pdf',
          title: `${archiveItem.title} (${targetClass.name})`,
          description: archiveItem.description,
          url: archiveItem.url,
          fileName: archiveItem.attachmentName,
          uploadedByName: actorName,
          uploadedByRole: session?.role ?? 'teacher',
          createdAtJalali: todayJalali,
          createdAt: nowIso,
        };
        const res = authorizeMutation(authGuardContext, 'media_resources', 'write', {
          schoolId: resolvedSchoolId,
          record: newMedia,
        });
        if (!res.allowed) return { ok: false, errorFa: res.reasonFa };
        setDataset((prev) => ({
          ...prev,
          media_resources: [newMedia, ...prev.media_resources],
        }));
        void sharedRepository.putItem('media_resources', newMedia).catch(() => {});
      } else {
        const newQuestion: QuestionBankItem = {
          id: generateUUID(),
          schoolId: resolvedSchoolId,
          gradeLevel: targetClass.gradeLevel,
          gradeLabel: targetClass.customGradeLabel ?? `پایه ${targetClass.gradeLevel}`,
          subject: archiveItem.subject,
          chapter: archiveItem.tags[1] ?? 'بازاستفاده از آرشیو',
          difficulty: 'medium',
          type: 'descriptive',
          questionText: archiveItem.description || archiveItem.title,
          createdById: session?.userId ?? 'staff',
          createdByName: actorName,
          createdByRole: session?.role ?? 'teacher',
          createdAtJalali: todayJalali,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        const res = authorizeMutation(authGuardContext, 'question_bank', 'write', {
          schoolId: resolvedSchoolId,
          record: newQuestion,
        });
        if (!res.allowed) return { ok: false, errorFa: res.reasonFa };
        setDataset((prev) => ({
          ...prev,
          question_bank: [newQuestion, ...prev.question_bank],
        }));
        void sharedRepository.putItem('question_bank', newQuestion).catch(() => {});
      }

      const updatedArchive: SmartContentArchiveItem = {
        ...archiveItem,
        reuseCount: archiveItem.reuseCount + 1,
        reusedInClassIds: archiveItem.reusedInClassIds.includes(targetClass.id)
          ? archiveItem.reusedInClassIds
          : [...archiveItem.reusedInClassIds, targetClass.id],
        updatedAtIso: nowIso,
      };
      setDataset((prev) => ({
        ...prev,
        smart_content_archive: (prev.smart_content_archive ?? []).map((a) =>
          a.id === updatedArchive.id ? updatedArchive : a
        ),
      }));
      void sharedRepository.putItem('smart_content_archive', updatedArchive).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.classes, dataset.smart_content_archive, resolvedSchoolId, session]
  );

  const upsertSchoolAnnouncement = useCallback(
    (rawAnn: SchoolAnnouncement): MutationResult => {
      const nowIso = new Date().toISOString();
      const ann: SchoolAnnouncement = {
        ...rawAnn,
        id: rawAnn.id || generateUUID(),
        complexId: rawAnn.complexId || activeSchool.complexId || 'complex-1',
        schoolId: resolvedSchoolId,
        academicYearId: rawAnn.academicYearId || activeSchool.academicYear || '1404-1405',
        createdAtIso: rawAnn.createdAtIso || nowIso,
        updatedAtIso: nowIso,
        title: sanitizeText(rawAnn.title, 200),
        body: sanitizeText(rawAnn.body, 2000),
        subject: rawAnn.subject ? sanitizeText(rawAnn.subject, 100) : undefined,
        authorName: sanitizeText(rawAnn.authorName || session?.displayName || 'مدیریت مدرسه', 120),
        publishedAtJalali: rawAnn.publishedAtJalali || getTodayJalali(),
      };
      const decision = authorizeMutation(authGuardContext, 'school_announcements', 'write', {
        schoolId: ann.schoolId,
        classId: ann.classId,
        record: ann,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => {
        const list = [...(prev.school_announcements ?? [])];
        const idx = list.findIndex((a) => a.id === ann.id);
        if (idx >= 0) list[idx] = ann;
        else list.unshift(ann);
        return { ...prev, school_announcements: list };
      });
      void sharedRepository.putItem('school_announcements', ann).catch(() => {});
      return { ok: true };
    },
    [activeSchool.academicYear, activeSchool.complexId, authGuardContext, resolvedSchoolId, session]
  );

  const deleteSchoolAnnouncement = useCallback(
    (id: string): MutationResult => {
      const decision = authorizeMutation(authGuardContext, 'school_announcements', 'delete', {
        schoolId: resolvedSchoolId,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        school_announcements: (prev.school_announcements ?? []).filter(
          (a) => !(a.id === id && a.schoolId === resolvedSchoolId)
        ),
      }));
      void sharedRepository.deleteItem('school_announcements', resolvedSchoolId, id).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const markNotificationRead = useCallback(
    (notificationKey: string) => {
      if (!session || !notificationKey) return;
      const receiptId = `${resolvedSchoolId}:nread:${session.userId}:${notificationKey}`;
      const alreadyExists = (dataset.notification_read_receipts ?? []).some(
        (r) => r.id === receiptId
      );
      if (alreadyExists) return;
      const nowIso = new Date().toISOString();
      const receipt: NotificationReadReceipt = {
        id: receiptId,
        complexId: activeSchool.complexId ?? 'complex-1',
        schoolId: resolvedSchoolId,
        academicYearId: activeSchool.academicYear || '1404-1405',
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
        createdByUserId: session.userId,
        userId: session.userId,
        notificationKey,
        readAtIso: nowIso,
      };
      setDataset((prev) => ({
        ...prev,
        notification_read_receipts: [...(prev.notification_read_receipts ?? []), receipt],
      }));
      void sharedRepository.putItem('notification_read_receipts', receipt).catch(() => {});
    },
    [activeSchool.academicYear, activeSchool.complexId, dataset.notification_read_receipts, resolvedSchoolId, session]
  );

  const markAllNotificationsRead = useCallback(() => {
    if (!session) return;
    const nowIso = new Date().toISOString();
    const newReceipts: NotificationReadReceipt[] = [];
    for (const item of notificationCenter.items) {
      if (!item.canDismissByRead || !item.readReceiptKey) continue;
      const receiptId = `${resolvedSchoolId}:nread:${session.userId}:${item.readReceiptKey}`;
      if ((dataset.notification_read_receipts ?? []).some((r) => r.id === receiptId)) continue;
      newReceipts.push({
        id: receiptId,
        complexId: activeSchool.complexId ?? 'complex-1',
        schoolId: resolvedSchoolId,
        academicYearId: activeSchool.academicYear || '1404-1405',
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
        createdByUserId: session.userId,
        userId: session.userId,
        notificationKey: item.readReceiptKey,
        readAtIso: nowIso,
      });
    }
    if (newReceipts.length === 0) return;
    setDataset((prev) => ({
      ...prev,
      notification_read_receipts: [...(prev.notification_read_receipts ?? []), ...newReceipts],
    }));
    void sharedRepository.putMany('notification_read_receipts', newReceipts).catch(() => {});
  }, [
    activeSchool.academicYear,
    activeSchool.complexId,
    dataset.notification_read_receipts,
    notificationCenter.items,
    resolvedSchoolId,
    session,
  ]);

  const publicPortalConfigs = useMemo<PublicPortalConfig[]>(
    () => dataset.public_portal_configs ?? [],
    [dataset.public_portal_configs]
  );

  const publicPortalNews = useMemo<PublicPortalNews[]>(
    () => dataset.public_portal_news ?? [],
    [dataset.public_portal_news]
  );

  const publicPortalHonors = useMemo<PublicPortalHonor[]>(
    () => dataset.public_portal_honors ?? [],
    [dataset.public_portal_honors]
  );

  const publicPreRegRequests = useMemo<PublicPreRegRequest[]>(() => {
    const allReqs = dataset.public_prereg_requests ?? [];
    if (!session) return [];
    if (session.role === 'super_admin') {
      return [...allReqs].sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
    }
    if (session.role === 'principal') {
      return allReqs
        .filter((r) => r.schoolId === resolvedSchoolId)
        .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
    }
    return [];
  }, [dataset.public_prereg_requests, session, resolvedSchoolId]);

  const officeLetters = useMemo<OfficeLetter[]>(() => {
    if (!session || !isStaffAutomationRole(session.role)) return [];
    return [...(dataset.office_letters ?? [])].sort((a, b) =>
      (b.sentAtIso || b.updatedAtIso).localeCompare(a.sentAtIso || a.updatedAtIso)
    );
  }, [dataset.office_letters, session]);

  const officeRecipientDirectory = useMemo<OfficeRecipientOption[]>(() => {
    if (!session || !isStaffAutomationRole(session.role)) return [];
    return buildAllowedRecipientDirectory({
      session,
      schools: allSchools,
      managedAdmins: dataset.managed_admin_accounts,
      teachers: dataset.teachers,
    });
  }, [session, allSchools, dataset.managed_admin_accounts, dataset.teachers]);

  const upsertPublicPortalConfig = useCallback(
    async (raw: PublicPortalConfig): Promise<MutationResult> => {
      if (!session) return { ok: false, errorFa: 'ابتدا وارد سامانه شوید.' };
      const nowIso = new Date().toISOString();
      const targetSchoolId = raw.scope === 'complex' ? GLOBAL_TENANT_ID : raw.schoolId || resolvedSchoolId;
      const item: PublicPortalConfig = {
        ...raw,
        id: raw.id || (raw.scope === 'complex' ? 'portal-cfg-complex' : `portal-cfg-${targetSchoolId}`),
        complexId: raw.complexId || activeSchool?.complexId || 'complex-1',
        schoolId: targetSchoolId,
        academicYearId: raw.academicYearId || activeSchool?.academicYear || '1404-1405',
        heroTitle: raw.heroTitle ? sanitizeText(raw.heroTitle, 160) : undefined,
        heroSubtitle: raw.heroSubtitle ? sanitizeText(raw.heroSubtitle, 400) : undefined,
        seoDescription: raw.seoDescription ? sanitizeText(raw.seoDescription, 280) : undefined,
        introText: sanitizeText(raw.introText, 1200),
        gradesSummary: raw.gradesSummary ? sanitizeText(raw.gradesSummary, 160) : undefined,
        address: raw.address ? sanitizeText(raw.address, 260) : undefined,
        phone: raw.phone ? sanitizeText(raw.phone, 40) : undefined,
        workingHours: raw.workingHours ? sanitizeText(raw.workingHours, 140) : undefined,
        contactEmail: raw.contactEmail ? sanitizeText(raw.contactEmail, 120) : undefined,
        createdByUserId: raw.createdByUserId || session.userId,
        createdAtIso: raw.createdAtIso || nowIso,
        updatedAtIso: nowIso,
      };
      try {
        await sharedRepository.putItem('public_portal_configs', item);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        logSecurityEvent({
          eventType: 'public_portal_updated',
          schoolId: targetSchoolId,
          username: session.username,
          displayName: session.displayName,
          role: session.role,
          detailsFa:
            item.scope === 'complex'
              ? 'به‌روزرسانی اطلاعات معرفی و سئوی صفحه اصلی کل مجموعه'
              : `به‌روزرسانی اطلاعات معرفی عمومی مدرسه (${targetSchoolId})`,
        });
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          errorFa: err instanceof Error ? err.message : 'خطا در ذخیره تنظیمات پورتال عمومی.',
        };
      }
    },
    [session, resolvedSchoolId, activeSchool, logSecurityEvent]
  );

  const upsertPublicPortalNews = useCallback(
    async (raw: PublicPortalNews): Promise<MutationResult> => {
      if (!session) return { ok: false, errorFa: 'ابتدا وارد سامانه شوید.' };
      const nowIso = new Date().toISOString();
      const targetSchoolId = raw.scope === 'complex' ? GLOBAL_TENANT_ID : raw.schoolId || resolvedSchoolId;
      const item: PublicPortalNews = {
        ...raw,
        id: raw.id || generateUUID(),
        complexId: raw.complexId || activeSchool?.complexId || 'complex-1',
        schoolId: targetSchoolId,
        academicYearId: raw.academicYearId || activeSchool?.academicYear || '1404-1405',
        title: sanitizeText(raw.title, 200),
        summary: sanitizeText(raw.summary, 420),
        body: sanitizeText(raw.body, 4000),
        categoryLabel: sanitizeText(raw.categoryLabel || 'اطلاعیه', 60),
        publishedAtJalali: raw.publishedAtJalali || getTodayJalali(),
        authorName: sanitizeText(raw.authorName || session.displayName, 120),
        createdByUserId: raw.createdByUserId || session.userId,
        createdAtIso: raw.createdAtIso || nowIso,
        updatedAtIso: nowIso,
      };
      try {
        await sharedRepository.putItem('public_portal_news', item);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        logSecurityEvent({
          eventType: 'public_portal_updated',
          schoolId: targetSchoolId,
          username: session.username,
          displayName: session.displayName,
          role: session.role,
          detailsFa: `ثبت/ویرایش خبر عمومی «${item.title}»`,
        });
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در ذخیره خبر عمومی.' };
      }
    },
    [session, resolvedSchoolId, activeSchool, logSecurityEvent]
  );

  const softDeletePublicPortalNews = useCallback(
    async (id: string, schoolId: string): Promise<MutationResult> => {
      if (!session) return { ok: false, errorFa: 'ابتدا وارد سامانه شوید.' };
      try {
        await sharedRepository.deleteItem('public_portal_news', schoolId, id);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        await refreshSoftDeletedItems();
        logSecurityEvent({
          eventType: 'public_portal_updated',
          schoolId,
          username: session.username,
          displayName: session.displayName,
          role: session.role,
          detailsFa: `انتقال خبر عمومی (${id.slice(0, 8)}) به سطل بازیابی امن`,
        });
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در حذف نرم خبر.' };
      }
    },
    [session, refreshSoftDeletedItems, logSecurityEvent]
  );

  const upsertPublicPortalHonor = useCallback(
    async (raw: PublicPortalHonor): Promise<MutationResult> => {
      if (!session) return { ok: false, errorFa: 'ابتدا وارد سامانه شوید.' };
      const nowIso = new Date().toISOString();
      const targetSchoolId = raw.scope === 'complex' ? GLOBAL_TENANT_ID : raw.schoolId || resolvedSchoolId;
      const item: PublicPortalHonor = {
        ...raw,
        id: raw.id || generateUUID(),
        complexId: raw.complexId || activeSchool?.complexId || 'complex-1',
        schoolId: targetSchoolId,
        academicYearId: raw.academicYearId || activeSchool?.academicYear || '1404-1405',
        title: sanitizeText(raw.title, 200),
        description: sanitizeText(raw.description, 1200),
        recipientLabel: sanitizeText(raw.recipientLabel, 140),
        rankLabel: raw.rankLabel ? sanitizeText(raw.rankLabel, 80) : undefined,
        awardDateJalali: raw.awardDateJalali || getTodayJalali(),
        createdByUserId: raw.createdByUserId || session.userId,
        createdAtIso: raw.createdAtIso || nowIso,
        updatedAtIso: nowIso,
      };
      try {
        await sharedRepository.putItem('public_portal_honors', item);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        logSecurityEvent({
          eventType: 'public_portal_updated',
          schoolId: targetSchoolId,
          username: session.username,
          displayName: session.displayName,
          role: session.role,
          detailsFa: `ثبت/ویرایش افتخار عمومی «${item.title}»`,
        });
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در ذخیره افتخار عمومی.' };
      }
    },
    [session, resolvedSchoolId, activeSchool, logSecurityEvent]
  );

  const softDeletePublicPortalHonor = useCallback(
    async (id: string, schoolId: string): Promise<MutationResult> => {
      if (!session) return { ok: false, errorFa: 'ابتدا وارد سامانه شوید.' };
      try {
        await sharedRepository.deleteItem('public_portal_honors', schoolId, id);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        await refreshSoftDeletedItems();
        logSecurityEvent({
          eventType: 'public_portal_updated',
          schoolId,
          username: session.username,
          displayName: session.displayName,
          role: session.role,
          detailsFa: `انتقال افتخار عمومی (${id.slice(0, 8)}) به سطل بازیابی امن`,
        });
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در حذف نرم افتخار.' };
      }
    },
    [session, refreshSoftDeletedItems, logSecurityEvent]
  );

  const submitPublicPreRegRequest = useCallback(
    async (
      input: PreRegInput
    ): Promise<MutationResult & { trackingCode?: string; request?: PublicPreRegRequest }> => {
      const validation = validatePreRegInput(input);
      if (!validation.valid || !validation.sanitized) {
        return { ok: false, errorFa: validation.errorFa ?? 'اطلاعات فرم معتبر نیست.' };
      }
      const { parentName, studentName, mobile, targetSchoolId, gradeLabel, message } = validation.sanitized;
      const isComplexGeneral = targetSchoolId === COMPLEX_GENERAL_PREREG_ID;
      const matchedSchool = isComplexGeneral
        ? allSchools[0]
        : allSchools.find((s) => s.id === targetSchoolId) ?? allSchools[0];
      const storageSchoolId = isComplexGeneral
        ? GLOBAL_TENANT_ID
        : matchedSchool?.id ?? allSchools[0]?.id ?? 'school-1';
      const targetSchoolName = isComplexGeneral
        ? 'مشاوره عمومی مجموعه مدارس گلستان راه روشن'
        : matchedSchool?.name ?? 'مدرسه مجموعه';

      const now = new Date();
      const nowIso = now.toISOString();
      const todayJalali = getTodayJalali();
      const timeHm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const existingCount = (dataset.public_prereg_requests ?? []).length;
      const trackingCode = generatePreRegTrackingCode(todayJalali, existingCount);

      const record: PublicPreRegRequest = {
        id: generateUUID(),
        complexId: matchedSchool?.complexId || 'complex-1',
        schoolId: storageSchoolId,
        academicYearId: matchedSchool?.academicYear || '1404-1405',
        trackingCode,
        parentName,
        studentName,
        mobile,
        targetSchoolId,
        targetSchoolName,
        gradeLabel,
        message: message || undefined,
        status: 'new',
        submittedAtJalali: todayJalali,
        submittedAtTimeHm: timeHm,
        createdByUserId: session?.userId ?? 'public_visitor',
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
      };

      try {
        await sharedRepository.putItem('public_prereg_requests', record);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        logSecurityEvent({
          eventType: 'public_prereg_submitted',
          schoolId: storageSchoolId,
          username: 'public_portal',
          displayName: parentName,
          detailsFa: `ثبت درخواست مشاوره و پیش‌ثبت‌نام برای ${studentName} (${gradeLabel}) — ${targetSchoolName} — کد پیگیری ${trackingCode}`,
        });
        return { ok: true, trackingCode, request: record };
      } catch (err) {
        return {
          ok: false,
          errorFa: err instanceof Error ? err.message : 'خطا در ثبت درخواست مشاوره.',
        };
      }
    },
    [allSchools, dataset.public_prereg_requests, session?.userId, logSecurityEvent]
  );

  const updatePublicPreRegRequest = useCallback(
    async (
      id: string,
      schoolId: string,
      updates: { status: PreRegRequestStatus; staffNote?: string }
    ): Promise<MutationResult> => {
      if (!session) return { ok: false, errorFa: 'ابتدا وارد سامانه شوید.' };
      const existing = (dataset.public_prereg_requests ?? []).find(
        (r) => r.id === id && r.schoolId === schoolId
      );
      if (!existing) return { ok: false, errorFa: 'درخواست مورد نظر یافت نشد.' };

      const nowIso = new Date().toISOString();
      const updated: PublicPreRegRequest = {
        ...existing,
        status: updates.status,
        staffNote: updates.staffNote !== undefined ? sanitizeText(updates.staffNote, 500) : existing.staffNote,
        handledByName: session.displayName,
        handledAtJalali: getTodayJalali(),
        updatedAtIso: nowIso,
      };
      try {
        await sharedRepository.putItem('public_prereg_requests', updated);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        logSecurityEvent({
          eventType: 'public_portal_updated',
          schoolId,
          username: session.username,
          displayName: session.displayName,
          role: session.role,
          detailsFa: `تغییر وضعیت درخواست پیش‌ثبت‌نام ${existing.trackingCode} (${existing.studentName}) به «${updates.status}»`,
        });
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در بروزرسانی وضعیت درخواست.' };
      }
    },
    [session, dataset.public_prereg_requests, logSecurityEvent]
  );

  const softDeletePublicPreRegRequest = useCallback(
    async (id: string, schoolId: string): Promise<MutationResult> => {
      if (!session) return { ok: false, errorFa: 'ابتدا وارد سامانه شوید.' };
      try {
        await sharedRepository.deleteItem('public_prereg_requests', schoolId, id);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        await refreshSoftDeletedItems();
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در انتقال درخواست به سطل بازیابی.' };
      }
    },
    [session, refreshSoftDeletedItems]
  );

  const saveOrSendOfficeLetter = useCallback(
    async (params: {
      existingId?: string;
      mode: 'draft' | 'sent';
      letterType: OfficeLetterType;
      priority: OfficeLetterPriority;
      confidentiality: OfficeLetterConfidentiality;
      subject: string;
      body: string;
      recipients: OfficeLetterRecipient[];
      attachments: OfficeLetterAttachment[];
      referenceLetterId?: string;
      referenceIndicatorNumber?: string;
      referenceSubject?: string;
    }): Promise<MutationResult & { letter?: OfficeLetter }> => {
      if (!session || !isStaffAutomationRole(session.role)) {
        return { ok: false, errorFa: 'دسترسی به اتوماسیون اداری برای این نقش مجاز نیست.' };
      }
      const cleanSubject = sanitizeText(params.subject, 220);
      const cleanBody = sanitizeText(params.body, 8000);
      if (cleanSubject.length < 3) {
        return { ok: false, errorFa: 'لطفاً موضوع نامه را حداقل با ۳ کاراکتر وارد نمایید.' };
      }
      if (params.mode === 'sent' && cleanBody.length < 5) {
        return { ok: false, errorFa: 'لطفاً متن کامل نامه را پیش از ارسال وارد نمایید.' };
      }
      if (params.mode === 'sent' && params.recipients.filter((r) => r.kind === 'to').length === 0) {
        return { ok: false, errorFa: 'لطفاً حداقل یک گیرنده اصلی برای نامه انتخاب کنید.' };
      }

      const now = new Date();
      const nowIso = now.toISOString();
      const todayJalali = getTodayJalali();
      const timeHm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const existing = params.existingId
        ? (dataset.office_letters ?? []).find((l) => l.id === params.existingId)
        : undefined;

      const isComplexOrigin = session.role === 'super_admin' || session.role === 'complex_admin';
      const originScope: 'complex' | 'school' = isComplexOrigin ? 'complex' : 'school';
      const senderSchoolId = isComplexOrigin ? GLOBAL_TENANT_ID : resolvedSchoolId;
      const senderSchoolName = isComplexOrigin
        ? 'ستاد مرکزی مجموعه مدارس گلستان راه روشن'
        : activeSchool?.name ?? 'مدرسه';
      const academicYearId = activeSchool?.academicYear || '1404-1405';

      // Generate unique sequential indicator number on final send
      let indicatorNumber = existing?.indicatorNumber ?? '';
      let indicatorSequence = existing?.indicatorSequence ?? 0;
      if (params.mode === 'sent' && !indicatorNumber) {
        const allLettersRaw = sharedRepository.getSyncSnapshot().office_letters ?? [];
        const generated = generateIndicatorNumber({
          originScope,
          schoolId: senderSchoolId,
          academicYearId,
          jalaliDate: todayJalali,
          schools: allSchools,
          existingLetters: allLettersRaw,
        });
        indicatorNumber = generated.indicatorNumber;
        indicatorSequence = generated.sequence;
      }

      const involvedSchoolIds = Array.from(
        new Set([
          ...(senderSchoolId !== GLOBAL_TENANT_ID ? [senderSchoolId] : []),
          ...params.recipients
            .map((r) => r.schoolId)
            .filter((sid) => sid && sid !== GLOBAL_TENANT_ID),
        ])
      );

      const cleanAttachments: OfficeLetterAttachment[] = params.attachments
        .map((a) => ({
          id: a.id || generateUUID(),
          title: sanitizeText(a.title, 160),
          description: a.description ? sanitizeText(a.description, 300) : undefined,
        }))
        .filter((a) => a.title.length > 0);

      const letter: OfficeLetter = {
        id: existing?.id || generateUUID(),
        complexId: activeSchool?.complexId || 'complex-1',
        schoolId: senderSchoolId,
        academicYearId,
        indicatorNumber,
        indicatorSequence,
        originScope,
        letterType: params.letterType,
        priority: params.priority,
        confidentiality: params.confidentiality,
        status: params.mode,
        subject: cleanSubject,
        body: cleanBody,
        senderUserId: session.userId,
        senderName: session.displayName,
        senderRole: session.role,
        senderRoleLabelFa: ROLE_DEFINITIONS[session.role]?.labelFa ?? session.role,
        senderSchoolId,
        senderSchoolName,
        recipients: params.recipients,
        attachments: cleanAttachments,
        referenceLetterId: params.referenceLetterId,
        referenceIndicatorNumber: params.referenceIndicatorNumber
          ? sanitizeText(params.referenceIndicatorNumber, 60)
          : undefined,
        referenceSubject: params.referenceSubject ? sanitizeText(params.referenceSubject, 200) : undefined,
        sentAtIso: params.mode === 'sent' ? nowIso : undefined,
        sentAtJalali: todayJalali,
        sentTimeHm: timeHm,
        readReceipts: existing?.readReceipts ?? [],
        referrals: existing?.referrals ?? [],
        archivedByUserIds: existing?.archivedByUserIds ?? [],
        involvedSchoolIds,
        createdByUserId: existing?.createdByUserId || session.userId,
        createdAtIso: existing?.createdAtIso || nowIso,
        updatedAtIso: nowIso,
      };

      try {
        await sharedRepository.putItem('office_letters', letter);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        if (params.mode === 'sent') {
          logSecurityEvent({
            eventType: 'office_letter_sent',
            schoolId: senderSchoolId,
            username: session.username,
            displayName: session.displayName,
            role: session.role,
            detailsFa: `صدور ${params.letterType === 'directive' ? 'بخشنامه' : 'نامه اداری'} به شماره ${indicatorNumber} — موضوع: «${cleanSubject}» (${params.recipients.length} گیرنده)`,
          });
        }
        return { ok: true, letter };
      } catch (err) {
        return {
          ok: false,
          errorFa: err instanceof Error ? err.message : 'خطا در ثبت نامه اداری.',
        };
      }
    },
    [session, dataset.office_letters, resolvedSchoolId, activeSchool, allSchools, logSecurityEvent]
  );

  const recordOfficeLetterReadReceipt = useCallback(
    async (letterId: string): Promise<MutationResult> => {
      if (!session || !isStaffAutomationRole(session.role)) return { ok: false };
      const existing = (dataset.office_letters ?? []).find((l) => l.id === letterId);
      if (!existing || existing.status !== 'sent' || existing.senderUserId === session.userId) {
        return { ok: true };
      }
      if (existing.readReceipts.some((r) => r.userId === session.userId)) {
        return { ok: true };
      }

      const now = new Date();
      const nowIso = now.toISOString();
      const timeHm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const updated: OfficeLetter = {
        ...existing,
        readReceipts: [
          ...existing.readReceipts,
          {
            userId: session.userId,
            fullName: session.displayName,
            roleLabelFa: ROLE_DEFINITIONS[session.role]?.labelFa ?? session.role,
            firstReadAtIso: nowIso,
            firstReadAtJalali: getTodayJalali(),
            firstReadTimeHm: timeHm,
          },
        ],
        updatedAtIso: nowIso,
      };
      try {
        await sharedRepository.putItem('office_letters', updated);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در ثبت رسید مشاهده.' };
      }
    },
    [session, dataset.office_letters]
  );

  const acknowledgeOfficeLetter = useCallback(
    async (letterId: string): Promise<MutationResult> => {
      if (!session || !isStaffAutomationRole(session.role)) return { ok: false };
      const existing = (dataset.office_letters ?? []).find((l) => l.id === letterId);
      if (!existing || existing.status !== 'sent') return { ok: false, errorFa: 'نامه یافت نشد.' };

      const now = new Date();
      const nowIso = now.toISOString();
      const todayJalali = getTodayJalali();
      const timeHm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const hasReceipt = existing.readReceipts.some((r) => r.userId === session.userId);
      const nextReceipts = hasReceipt
        ? existing.readReceipts.map((r) =>
            r.userId === session.userId
              ? {
                  ...r,
                  acknowledgedAtIso: nowIso,
                  acknowledgedAtJalali: todayJalali,
                  acknowledgedTimeHm: timeHm,
                }
              : r
          )
        : [
            ...existing.readReceipts,
            {
              userId: session.userId,
              fullName: session.displayName,
              roleLabelFa: ROLE_DEFINITIONS[session.role]?.labelFa ?? session.role,
              firstReadAtIso: nowIso,
              firstReadAtJalali: todayJalali,
              firstReadTimeHm: timeHm,
              acknowledgedAtIso: nowIso,
              acknowledgedAtJalali: todayJalali,
              acknowledgedTimeHm: timeHm,
            },
          ];

      const updated: OfficeLetter = {
        ...existing,
        readReceipts: nextReceipts,
        updatedAtIso: nowIso,
      };
      try {
        await sharedRepository.putItem('office_letters', updated);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در ثبت تأیید مطالعه.' };
      }
    },
    [session, dataset.office_letters]
  );

  const referOfficeLetter = useCallback(
    async (
      letterId: string,
      target: OfficeRecipientOption,
      note: string
    ): Promise<MutationResult> => {
      if (!session || !isStaffAutomationRole(session.role)) {
        return { ok: false, errorFa: 'مجوز ارجاع نامه ندارید.' };
      }
      const existing = (dataset.office_letters ?? []).find((l) => l.id === letterId);
      if (!existing) return { ok: false, errorFa: 'نامه مورد نظر یافت نشد.' };
      if (!canUserReferLetter(existing, session)) {
        return { ok: false, errorFa: 'امکان ارجاع این نامه برای نقش شما فعال نیست.' };
      }
      const cleanNote = sanitizeText(note, 1000);
      if (cleanNote.length < 3) {
        return { ok: false, errorFa: 'لطفاً متن هامش / دستور کار ارجاع را وارد نمایید.' };
      }

      const now = new Date();
      const nowIso = now.toISOString();
      const todayJalali = getTodayJalali();
      const timeHm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const nextInvolved = Array.from(
        new Set([
          ...existing.involvedSchoolIds,
          ...(target.schoolId && target.schoolId !== GLOBAL_TENANT_ID ? [target.schoolId] : []),
        ])
      );

      const updated: OfficeLetter = {
        ...existing,
        referrals: [
          ...existing.referrals,
          {
            id: generateUUID(),
            fromUserId: session.userId,
            fromName: session.displayName,
            fromRoleLabelFa: ROLE_DEFINITIONS[session.role]?.labelFa ?? session.role,
            toUserId: target.userId,
            toName: target.fullName,
            toRoleLabelFa: target.roleLabelFa,
            toSchoolId: target.schoolId,
            note: cleanNote,
            referredAtIso: nowIso,
            referredAtJalali: todayJalali,
            referredTimeHm: timeHm,
          },
        ],
        involvedSchoolIds: nextInvolved,
        // Ensure target sees it in inbox even if previously archived
        archivedByUserIds: existing.archivedByUserIds.filter((uid) => uid !== target.userId),
        updatedAtIso: nowIso,
      };

      try {
        await sharedRepository.putItem('office_letters', updated);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        logSecurityEvent({
          eventType: 'office_letter_referred',
          schoolId: existing.schoolId,
          username: session.username,
          displayName: session.displayName,
          role: session.role,
          detailsFa: `ارجاع نامه ${existing.indicatorNumber} به «${target.fullName}» با هامش: ${cleanNote.slice(0, 100)}`,
        });
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در ثبت ارجاع.' };
      }
    },
    [session, dataset.office_letters, logSecurityEvent]
  );

  const toggleOfficeLetterArchive = useCallback(
    async (letterId: string): Promise<MutationResult> => {
      if (!session || !isStaffAutomationRole(session.role)) return { ok: false };
      const existing = (dataset.office_letters ?? []).find((l) => l.id === letterId);
      if (!existing) return { ok: false, errorFa: 'نامه یافت نشد.' };

      const alreadyArchived = existing.archivedByUserIds.includes(session.userId);
      const nextArchived = alreadyArchived
        ? existing.archivedByUserIds.filter((uid) => uid !== session.userId)
        : [...existing.archivedByUserIds, session.userId];
      const updated: OfficeLetter = {
        ...existing,
        archivedByUserIds: nextArchived,
        updatedAtIso: new Date().toISOString(),
      };
      try {
        await sharedRepository.putItem('office_letters', updated);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در تغییر وضعیت بایگانی.' };
      }
    },
    [session, dataset.office_letters]
  );

  const softDeleteOfficeLetter = useCallback(
    async (letterId: string): Promise<MutationResult> => {
      if (!session || !isStaffAutomationRole(session.role)) return { ok: false };
      const existing = (dataset.office_letters ?? []).find((l) => l.id === letterId);
      if (!existing) return { ok: false, errorFa: 'نامه یافت نشد.' };
      try {
        await sharedRepository.deleteItem('office_letters', existing.schoolId, letterId);
        setDataset(buildActiveViewDataset(sharedRepository.getSyncSnapshot()));
        await refreshSoftDeletedItems();
        logSecurityEvent({
          eventType: 'office_letter_deleted',
          schoolId: existing.schoolId,
          username: session.username,
          displayName: session.displayName,
          role: session.role,
          detailsFa: `حذف نرم نامه اداری ${existing.indicatorNumber || '(پیش‌نویس)'} — «${existing.subject}» و انتقال به سطل بازیابی امن`,
        });
        return { ok: true };
      } catch (err) {
        return { ok: false, errorFa: err instanceof Error ? err.message : 'خطا در انتقال نامه به سطل بازیابی.' };
      }
    },
    [session, dataset.office_letters, refreshSoftDeletedItems, logSecurityEvent]
  );

  const value = useMemo<CommunicationDataSliceValue>(
    () => ({
      chatOutbox,
      classChatDraftQueue,
      parentStaffMessages,
      unreadParentChatCount,
      classChatRooms,
      classChatMessages,
      appointmentSlots,
      electronicForms,
      electronicFormResponses,
      notificationTemplates,
      anonymousSurveys,
      surveyParticipationReceipts,
      surveyAnonymousResponses,
      smartContentArchive,
      schoolAnnouncements,
      notificationCenter,
      publicPortalConfigs,
      publicPortalNews,
      publicPortalHonors,
      publicPreRegRequests,
      officeLetters,
      officeRecipientDirectory,
      sendMediaToClassChat,
      addClassChatDraft,
      deleteClassChatDraft,
      sendParentStaffMessage,
      markParentChatThreadRead,
      setClassChatRoomMode,
      sendClassChatMessage,
      voteClassChatPoll,
      createAppointmentSlots,
      deleteAppointmentSlot,
      bookAppointmentSlot,
      cancelAppointmentBooking,
      completeAppointmentSlot,
      upsertElectronicForm,
      deleteElectronicForm,
      submitElectronicFormResponse,
      upsertNotificationTemplate,
      deleteNotificationTemplate,
      upsertAnonymousSurvey,
      deleteAnonymousSurvey,
      submitAnonymousSurveyVote,
      updateSurveyResponseReview,
      upsertSmartArchiveItem,
      deleteSmartArchiveItem,
      reuseArchiveItemInClass,
      upsertSchoolAnnouncement,
      deleteSchoolAnnouncement,
      markNotificationRead,
      markAllNotificationsRead,
      upsertPublicPortalConfig,
      upsertPublicPortalNews,
      softDeletePublicPortalNews,
      upsertPublicPortalHonor,
      softDeletePublicPortalHonor,
      submitPublicPreRegRequest,
      updatePublicPreRegRequest,
      softDeletePublicPreRegRequest,
      saveOrSendOfficeLetter,
      recordOfficeLetterReadReceipt,
      acknowledgeOfficeLetter,
      referOfficeLetter,
      toggleOfficeLetterArchive,
      softDeleteOfficeLetter,
    }),
    [
      chatOutbox,
      classChatDraftQueue,
      parentStaffMessages,
      unreadParentChatCount,
      classChatRooms,
      classChatMessages,
      appointmentSlots,
      electronicForms,
      electronicFormResponses,
      notificationTemplates,
      anonymousSurveys,
      surveyParticipationReceipts,
      surveyAnonymousResponses,
      smartContentArchive,
      schoolAnnouncements,
      notificationCenter,
      publicPortalConfigs,
      publicPortalNews,
      publicPortalHonors,
      publicPreRegRequests,
      officeLetters,
      officeRecipientDirectory,
      sendMediaToClassChat,
      addClassChatDraft,
      deleteClassChatDraft,
      sendParentStaffMessage,
      markParentChatThreadRead,
      setClassChatRoomMode,
      sendClassChatMessage,
      voteClassChatPoll,
      createAppointmentSlots,
      deleteAppointmentSlot,
      bookAppointmentSlot,
      cancelAppointmentBooking,
      completeAppointmentSlot,
      upsertElectronicForm,
      deleteElectronicForm,
      submitElectronicFormResponse,
      upsertNotificationTemplate,
      deleteNotificationTemplate,
      upsertAnonymousSurvey,
      deleteAnonymousSurvey,
      submitAnonymousSurveyVote,
      updateSurveyResponseReview,
      upsertSmartArchiveItem,
      deleteSmartArchiveItem,
      reuseArchiveItemInClass,
      upsertSchoolAnnouncement,
      deleteSchoolAnnouncement,
      markNotificationRead,
      markAllNotificationsRead,
      upsertPublicPortalConfig,
      upsertPublicPortalNews,
      softDeletePublicPortalNews,
      upsertPublicPortalHonor,
      softDeletePublicPortalHonor,
      submitPublicPreRegRequest,
      updatePublicPreRegRequest,
      softDeletePublicPreRegRequest,
      saveOrSendOfficeLetter,
      recordOfficeLetterReadReceipt,
      acknowledgeOfficeLetter,
      referOfficeLetter,
      toggleOfficeLetterArchive,
      softDeleteOfficeLetter,
    ]
  );

  return <CommunicationDataContext.Provider value={value}>{children}</CommunicationDataContext.Provider>;
};

export function useCommunicationData(): CommunicationDataSliceValue {
  const ctx = useContext(CommunicationDataContext);
  if (!ctx) {
    throw new Error('useCommunicationData must be used inside CommunicationDataProvider');
  }
  return ctx;
}
