import type { WorkspaceSettings } from '../types/crm';

export const DEFAULT_SETTINGS: WorkspaceSettings = {
  organizationName: 'Assistify',
  defaultRegion: 'Default Region',
  resendFromEmail: 'advisors@assistify.care',
  autoAssignLeads: true,
  smsReminders: true,
  offlineSyncEnabled: true,
  hipaaMasking: true,
  maintenanceMode: false,
};
