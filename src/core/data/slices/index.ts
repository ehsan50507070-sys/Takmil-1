// Barrel exports for the 5 modular domain data slices
export { DataBaseProvider, useDataBase, buildActiveViewDataset } from './sliceBase';
export type { DataBaseContextValue } from './sliceBase';

export { CoreDataProvider, useCoreData } from './coreDataSlice';
export type { CoreDataSliceValue } from './coreDataSlice';

export { AcademicDataProvider, useAcademicData } from './academicDataSlice';
export type { AcademicDataSliceValue } from './academicDataSlice';

export { FinanceDataProvider, useFinanceData } from './financeDataSlice';
export type { FinanceDataSliceValue } from './financeDataSlice';

export { CommunicationDataProvider, useCommunicationData } from './communicationDataSlice';
export type { CommunicationDataSliceValue } from './communicationDataSlice';

export { SystemDataProvider, useSystemData } from './systemDataSlice';
export type { SystemDataSliceValue } from './systemDataSlice';

export type {
  ComplexPhase6Dataset,
  ComplexPhase7Dataset,
  MutationResult,
  SchoolComparisonRow,
  SearchFocusTarget,
  SmartSearchCatalog,
  TeacherDevQuizSubmissionResult,
} from './types';
