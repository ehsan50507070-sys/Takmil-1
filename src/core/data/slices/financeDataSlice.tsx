// Finance Data Slice — Fee Plans, Student Ledgers, Payments, Expenses & Complex Financial Summaries
import React, { createContext, useCallback, useContext, useMemo } from 'react';
import type {
  FinanceExpenseRecord,
  FinanceFeePlan,
  FinancePaymentRecord,
  FinanceStudentLedger,
  TuitionCheck,
} from '../../../types/domain';
import {
  authorizeMutation,
} from '../../auth/policy';
import {
  sharedRepository,
} from '../LocalIndexedDBAdapter';
import type { MutationResult, ComplexPhase6Dataset } from './types';
import { useDataBase } from './sliceBase';


export interface FinanceDataSliceValue {
  financeFeePlans: FinanceFeePlan[];
  financeLedgers: FinanceStudentLedger[];
  financePayments: FinancePaymentRecord[];
  financeExpenses: FinanceExpenseRecord[];
  tuitionChecks: TuitionCheck[];
  complexPhase6Dataset: ComplexPhase6Dataset | null;
  upsertFinanceFeePlan: (plan: FinanceFeePlan) => MutationResult;
  upsertFinanceLedger: (ledger: FinanceStudentLedger) => MutationResult;
  recordFinancePayment: (params: {
    payment: FinancePaymentRecord;
    updatedLedger: FinanceStudentLedger;
  }) => MutationResult;
  deleteFinancePayment: (
    paymentId: string,
    revertedLedger?: FinanceStudentLedger
  ) => MutationResult;
  upsertFinanceExpense: (expense: FinanceExpenseRecord) => MutationResult;
  deleteFinanceExpense: (expenseId: string) => MutationResult;
  upsertTuitionCheck: (check: TuitionCheck) => MutationResult;
  deleteTuitionCheck: (checkId: string) => MutationResult;
  addTripFeeToStudents: (params: {
    studentIds: string[];
    title: string;
    amountToman: number;
    dueDateJalali: string;
  }) => Promise<MutationResult & { updatedCount?: number }>;
}

const FinanceDataContext = createContext<FinanceDataSliceValue | null>(null);

export const FinanceDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    dataset,
    setDataset,
    session,
    schools,
    visibleSchoolIdSet,
    roleDef,
    resolvedSchoolId,
    linkedStudent,
    authGuardContext,
  } = useDataBase();


  const financeFeePlans = useMemo(() => {
    if (!session || !roleDef.canAccessFinance || session.role === 'parent') return [];
    return dataset.finance_fee_plans.filter((p) => p.schoolId === resolvedSchoolId);
  }, [dataset.finance_fee_plans, resolvedSchoolId, session, roleDef.canAccessFinance]);

  const financeLedgers = useMemo(() => {
    if (!session || !roleDef.canAccessFinance) return [];
    const list = dataset.finance_student_ledgers.filter((l) => l.schoolId === resolvedSchoolId);
    if (session.role === 'parent') {
      if (!linkedStudent) return [];
      return list.filter((l) => l.studentId === linkedStudent.id);
    }
    return list;
  }, [dataset.finance_student_ledgers, resolvedSchoolId, session, roleDef.canAccessFinance, linkedStudent]);

  const financePayments = useMemo(() => {
    if (!session || !roleDef.canAccessFinance) return [];
    const list = dataset.finance_payments
      .filter((p) => p.schoolId === resolvedSchoolId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (session.role === 'parent') {
      if (!linkedStudent) return [];
      return list.filter((p) => p.studentId === linkedStudent.id);
    }
    return list;
  }, [dataset.finance_payments, resolvedSchoolId, session, roleDef.canAccessFinance, linkedStudent]);

  const financeExpenses = useMemo(() => {
    if (!session || !roleDef.canAccessFinance || session.role === 'parent') return [];
    return dataset.finance_expenses
      .filter((e) => e.schoolId === resolvedSchoolId)
      .sort((a, b) => b.jalaliDate.localeCompare(a.jalaliDate));
  }, [dataset.finance_expenses, resolvedSchoolId, session, roleDef.canAccessFinance]);

  const tuitionChecks = useMemo(() => {
    if (!session || !roleDef.canAccessFinance) return [];
    const list = (dataset.tuition_checks ?? [])
      .filter((c) => c.schoolId === resolvedSchoolId)
      .sort((a, b) => a.dueDateJalali.localeCompare(b.dueDateJalali));
    if (session.role === 'parent') {
      if (!linkedStudent) return [];
      return list.filter((c) => c.studentId === linkedStudent.id);
    }
    return list;
  }, [dataset.tuition_checks, resolvedSchoolId, session, roleDef.canAccessFinance, linkedStudent]);

  const complexPhase6Dataset = useMemo<ComplexPhase6Dataset | null>(() => {
    if (!session || !roleDef.canViewComplexComparison) return null;
    const inScope = (schoolId: string) => visibleSchoolIdSet.has(schoolId);
    return {
      schools,
      classes: dataset.classes.filter((x) => inScope(x.schoolId)),
      students: dataset.students.filter((x) => inScope(x.schoolId)),
      teachers: dataset.teachers.filter((x) => inScope(x.schoolId)),
      gradebookEntries: dataset.gradebook_entries.filter((x) => inScope(x.schoolId)),
      studentAttendance: dataset.student_attendance.filter((x) => inScope(x.schoolId)),
      homeworkAssignments: dataset.homework_assignments.filter((x) => inScope(x.schoolId)),
      homeworkSubmissions: dataset.homework_submissions.filter((x) => inScope(x.schoolId)),
      onlineExams: dataset.online_exams.filter((x) => inScope(x.schoolId)),
      onlineExamSubmissions: dataset.online_exam_submissions.filter((x) => inScope(x.schoolId)),
      flippedTelemetry: dataset.flipped_telemetry.filter((x) => inScope(x.schoolId)),
      remedialPlans: dataset.remedial_plans.filter((x) => inScope(x.schoolId)),
      financeLedgers: dataset.finance_student_ledgers.filter((x) => inScope(x.schoolId)),
      financePayments: dataset.finance_payments.filter((x) => inScope(x.schoolId)),
      financeExpenses: dataset.finance_expenses.filter((x) => inScope(x.schoolId)),
      anonymousSurveys: dataset.anonymous_surveys.filter((x) => inScope(x.schoolId)),
      surveyAnonymousResponses: dataset.survey_anonymous_responses.filter((x) =>
        inScope(x.schoolId)
      ),
      surveyParticipationReceipts: dataset.survey_participation_receipts.filter((x) =>
        inScope(x.schoolId)
      ),
    };
  }, [session, roleDef.canViewComplexComparison, schools, visibleSchoolIdSet, dataset]);

  const upsertFinanceFeePlan = useCallback(
    (plan: FinanceFeePlan): MutationResult => {
      const normalized: FinanceFeePlan = { ...plan, schoolId: resolvedSchoolId };
      const decision = authorizeMutation(authGuardContext, 'finance_fee_plans', 'write', {
        schoolId: normalized.schoolId,
        record: normalized,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };
      setDataset((prev) => ({
        ...prev,
        finance_fee_plans: [
          ...prev.finance_fee_plans.filter((p) => p.id !== normalized.id),
          normalized,
        ],
      }));
      void sharedRepository.putItem('finance_fee_plans', normalized).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const upsertFinanceLedger = useCallback(
    (ledger: FinanceStudentLedger): MutationResult => {
      const normalized: FinanceStudentLedger = {
        ...ledger,
        schoolId: resolvedSchoolId,
        updatedAt: new Date().toISOString(),
      };
      const decision = authorizeMutation(authGuardContext, 'finance_student_ledgers', 'write', {
        schoolId: normalized.schoolId,
        record: normalized,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };
      setDataset((prev) => ({
        ...prev,
        finance_student_ledgers: [
          ...prev.finance_student_ledgers.filter((l) => l.id !== normalized.id),
          normalized,
        ],
      }));
      void sharedRepository.putItem('finance_student_ledgers', normalized).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const recordFinancePayment = useCallback(
    (params: {
      payment: FinancePaymentRecord;
      updatedLedger: FinanceStudentLedger;
    }): MutationResult => {
      const normalizedPayment: FinancePaymentRecord = {
        ...params.payment,
        schoolId: resolvedSchoolId,
      };
      const normalizedLedger: FinanceStudentLedger = {
        ...params.updatedLedger,
        schoolId: resolvedSchoolId,
        updatedAt: new Date().toISOString(),
      };
      const payDecision = authorizeMutation(authGuardContext, 'finance_payments', 'write', {
        schoolId: normalizedPayment.schoolId,
        record: normalizedPayment,
      });
      if (!payDecision.allowed) return { ok: false, errorFa: payDecision.reasonFa };

      const ledgerDecision = authorizeMutation(
        authGuardContext,
        'finance_student_ledgers',
        'write',
        {
          schoolId: normalizedLedger.schoolId,
          record: normalizedLedger,
        }
      );
      if (!ledgerDecision.allowed) return { ok: false, errorFa: ledgerDecision.reasonFa };

      setDataset((prev) => ({
        ...prev,
        finance_payments: [
          ...prev.finance_payments.filter((p) => p.id !== normalizedPayment.id),
          normalizedPayment,
        ],
        finance_student_ledgers: [
          ...prev.finance_student_ledgers.filter((l) => l.id !== normalizedLedger.id),
          normalizedLedger,
        ],
      }));
      void sharedRepository.putItem('finance_payments', normalizedPayment).catch(() => {});
      void sharedRepository.putItem('finance_student_ledgers', normalizedLedger).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const deleteFinancePayment = useCallback(
    (paymentId: string, revertedLedger?: FinanceStudentLedger): MutationResult => {
      const existing = dataset.finance_payments.find((p) => p.id === paymentId);
      const decision = authorizeMutation(authGuardContext, 'finance_payments', 'delete', {
        schoolId: existing?.schoolId ?? resolvedSchoolId,
        record: existing,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };

      const normalizedLedger = revertedLedger
        ? { ...revertedLedger, schoolId: resolvedSchoolId, updatedAt: new Date().toISOString() }
        : undefined;

      setDataset((prev) => ({
        ...prev,
        finance_payments: prev.finance_payments.filter((p) => p.id !== paymentId),
        finance_student_ledgers: normalizedLedger
          ? [
              ...prev.finance_student_ledgers.filter((l) => l.id !== normalizedLedger.id),
              normalizedLedger,
            ]
          : prev.finance_student_ledgers,
      }));
      void sharedRepository.deleteItem('finance_payments', paymentId, resolvedSchoolId).catch(() => {});
      if (normalizedLedger) {
        void sharedRepository.putItem('finance_student_ledgers', normalizedLedger).catch(() => {});
      }
      return { ok: true };
    },
    [authGuardContext, dataset.finance_payments, resolvedSchoolId]
  );

  const upsertFinanceExpense = useCallback(
    (expense: FinanceExpenseRecord): MutationResult => {
      const normalized: FinanceExpenseRecord = { ...expense, schoolId: resolvedSchoolId };
      const decision = authorizeMutation(authGuardContext, 'finance_expenses', 'write', {
        schoolId: normalized.schoolId,
        record: normalized,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };
      setDataset((prev) => ({
        ...prev,
        finance_expenses: [
          ...prev.finance_expenses.filter((e) => e.id !== normalized.id),
          normalized,
        ],
      }));
      void sharedRepository.putItem('finance_expenses', normalized).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const deleteFinanceExpense = useCallback(
    (expenseId: string): MutationResult => {
      const existing = dataset.finance_expenses.find((e) => e.id === expenseId);
      const decision = authorizeMutation(authGuardContext, 'finance_expenses', 'delete', {
        schoolId: existing?.schoolId ?? resolvedSchoolId,
        record: existing,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };
      setDataset((prev) => ({
        ...prev,
        finance_expenses: prev.finance_expenses.filter((e) => e.id !== expenseId),
      }));
      void sharedRepository.deleteItem('finance_expenses', expenseId, resolvedSchoolId).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.finance_expenses, resolvedSchoolId]
  );

  const upsertTuitionCheck = useCallback(
    (check: TuitionCheck): MutationResult => {
      const normalized: TuitionCheck = {
        ...check,
        schoolId: resolvedSchoolId,
        updatedAt: new Date().toISOString(),
      };
      const decision = authorizeMutation(authGuardContext, 'tuition_checks', 'write', {
        schoolId: normalized.schoolId,
        record: normalized,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };
      setDataset((prev) => ({
        ...prev,
        tuition_checks: [
          ...(prev.tuition_checks ?? []).filter((c) => c.id !== normalized.id),
          normalized,
        ],
      }));
      void sharedRepository.putItem('tuition_checks', normalized).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, resolvedSchoolId]
  );

  const deleteTuitionCheck = useCallback(
    (checkId: string): MutationResult => {
      const existing = (dataset.tuition_checks ?? []).find((c) => c.id === checkId);
      const decision = authorizeMutation(authGuardContext, 'tuition_checks', 'delete', {
        schoolId: existing?.schoolId ?? resolvedSchoolId,
        record: existing,
      });
      if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };
      setDataset((prev) => ({
        ...prev,
        tuition_checks: (prev.tuition_checks ?? []).filter((c) => c.id !== checkId),
      }));
      void sharedRepository.deleteItem('tuition_checks', checkId, resolvedSchoolId).catch(() => {});
      return { ok: true };
    },
    [authGuardContext, dataset.tuition_checks, resolvedSchoolId]
  );

  const addTripFeeToStudents = useCallback(
    async (params: {
      studentIds: string[];
      title: string;
      amountToman: number;
      dueDateJalali: string;
    }): Promise<MutationResult & { updatedCount?: number }> => {
      const targetIds = new Set(params.studentIds);
      const updatedLedgers: FinanceStudentLedger[] = [];
      const nowIso = new Date().toISOString();
      const baseId = `trip-${Date.now().toString(36)}`;

      for (const ledger of dataset.finance_student_ledgers) {
        if (ledger.schoolId !== resolvedSchoolId || !targetIds.has(ledger.studentId)) continue;
        const nextLedger: FinanceStudentLedger = {
          ...ledger,
          tripFees: [
            ...ledger.tripFees,
            {
              id: `${baseId}-${ledger.studentId}`,
              title: params.title.trim(),
              dueDateJalali: params.dueDateJalali,
              amountToman: params.amountToman,
              paidAmountToman: 0,
              status: 'pending',
            },
          ],
          updatedAt: nowIso,
        };
        const decision = authorizeMutation(authGuardContext, 'finance_student_ledgers', 'write', {
          schoolId: nextLedger.schoolId,
          record: nextLedger,
        });
        if (!decision.allowed) return { ok: false, errorFa: decision.reasonFa };
        updatedLedgers.push(nextLedger);
      }

      if (updatedLedgers.length === 0) {
        return { ok: false, errorFa: 'پرونده مالی فعالی برای دانش‌آموزان انتخاب‌شده یافت نشد.' };
      }

      const updatedIds = new Set(updatedLedgers.map((l) => l.id));
      setDataset((prev) => ({
        ...prev,
        finance_student_ledgers: [
          ...prev.finance_student_ledgers.filter((l) => !updatedIds.has(l.id)),
          ...updatedLedgers,
        ],
      }));
      await sharedRepository.putMany('finance_student_ledgers', updatedLedgers).catch(() => {});
      return { ok: true, updatedCount: updatedLedgers.length };
    },
    [authGuardContext, dataset.finance_student_ledgers, resolvedSchoolId]
  );

  const value = useMemo<FinanceDataSliceValue>(
    () => ({
      financeFeePlans,
      financeLedgers,
      financePayments,
      financeExpenses,
      tuitionChecks,
      complexPhase6Dataset,
      upsertFinanceFeePlan,
      upsertFinanceLedger,
      recordFinancePayment,
      deleteFinancePayment,
      upsertFinanceExpense,
      deleteFinanceExpense,
      upsertTuitionCheck,
      deleteTuitionCheck,
      addTripFeeToStudents,
    }),
    [financeFeePlans, financeLedgers, financePayments, financeExpenses, tuitionChecks, complexPhase6Dataset, upsertFinanceFeePlan, upsertFinanceLedger, recordFinancePayment, deleteFinancePayment, upsertFinanceExpense, deleteFinanceExpense, upsertTuitionCheck, deleteTuitionCheck, addTripFeeToStudents]
  );

  return <FinanceDataContext.Provider value={value}>{children}</FinanceDataContext.Provider>;
};

export function useFinanceData(): FinanceDataSliceValue {
  const ctx = useContext(FinanceDataContext);
  if (!ctx) {
    throw new Error('useFinanceData must be used inside FinanceDataProvider');
  }
  return ctx;
}
