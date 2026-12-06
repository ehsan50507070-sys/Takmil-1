// Backward-Compatible DataContext Facade
// Composes the 5 independent, memoized domain slices (Core, Academic, Finance, Communication, System)
// while keeping useSchoolData() / useData() 100% compatible for all existing components.
import React, { createContext, useContext, useMemo } from 'react';
import type { PluginManifest } from '../plugins/types';
import {
  AcademicDataProvider,
  CommunicationDataProvider,
  CoreDataProvider,
  DataBaseProvider,
  FinanceDataProvider,
  SystemDataProvider,
  useAcademicData,
  useCommunicationData,
  useCoreData,
  useFinanceData,
  useSystemData,
  type AcademicDataSliceValue,
  type CommunicationDataSliceValue,
  type CoreDataSliceValue,
  type FinanceDataSliceValue,
  type SystemDataSliceValue,
} from './slices';

export type {
  AcademicDataSliceValue,
  CommunicationDataSliceValue,
  ComplexPhase6Dataset,
  ComplexPhase7Dataset,
  CoreDataSliceValue,
  FinanceDataSliceValue,
  MutationResult,
  SchoolComparisonRow,
  SearchFocusTarget,
  SmartSearchCatalog,
  SystemDataSliceValue,
  TeacherDevQuizSubmissionResult,
} from './slices';

export {
  useAcademicData,
  useCommunicationData,
  useCoreData,
  useFinanceData,
  useSystemData,
} from './slices';

export type DataContextValue = CoreDataSliceValue &
  AcademicDataSliceValue &
  FinanceDataSliceValue &
  CommunicationDataSliceValue &
  SystemDataSliceValue;

const DataContext = createContext<DataContextValue | null>(null);

const DataFacadeBridge: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const core = useCoreData();
  const academic = useAcademicData();
  const finance = useFinanceData();
  const communication = useCommunicationData();
  const system = useSystemData();

  const value = useMemo<DataContextValue>(
    () => ({
      ...core,
      ...academic,
      ...finance,
      ...communication,
      ...system,
    }),
    [core, academic, finance, communication, system]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

export const DataProvider: React.FC<{
  manifests: PluginManifest[];
  children: React.ReactNode;
}> = ({ manifests, children }) => {
  return (
    <DataBaseProvider manifests={manifests}>
      <CoreDataProvider>
        <AcademicDataProvider>
          <FinanceDataProvider>
            <CommunicationDataProvider>
              <SystemDataProvider>
                <DataFacadeBridge>{children}</DataFacadeBridge>
              </SystemDataProvider>
            </CommunicationDataProvider>
          </FinanceDataProvider>
        </AcademicDataProvider>
      </CoreDataProvider>
    </DataBaseProvider>
  );
};

export function useSchoolData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) {
    throw new Error('useSchoolData must be used inside DataProvider');
  }
  return ctx;
}

/** Alias for the unified Facade hook */
export const useData = useSchoolData;
