export interface SlotInfo {
  exists: boolean;
  gameYear?: number;
  saveTimestamp?: number;
  isAutosave: boolean;
  /** Existing but invalid data stays visible and deletable; read failures are not empty slots. */
  error?: 'invalid' | 'unavailable';
}
