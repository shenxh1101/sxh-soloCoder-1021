const STORAGE_KEYS = {
  ENERGY_RECORDS: 'carbon_energy_records',
  PROJECTS: 'carbon_projects',
  TODOS: 'carbon_todos',
  APPROVALS: 'carbon_approvals',
  FACTORIES: 'carbon_factories',
  EQUIPMENTS: 'carbon_equipments',
  INITIALIZED: 'carbon_initialized',
} as const;

export function saveToStorage<T>(key: string, data: T): void {
  try {
    const serialized = JSON.stringify(data);
    localStorage.setItem(key, serialized);
  } catch (error) {
    console.error(`Error saving to localStorage (${key}):`, error);
  }
}

export function loadFromStorage<T>(key: string, defaultValue: T): T {
  try {
    const serialized = localStorage.getItem(key);
    if (serialized === null) {
      return defaultValue;
    }
    return JSON.parse(serialized) as T;
  } catch (error) {
    console.error(`Error loading from localStorage (${key}):`, error);
    return defaultValue;
  }
}

export function removeFromStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error(`Error removing from localStorage (${key}):`, error);
  }
}

export function clearAllStorage(): void {
  Object.values(STORAGE_KEYS).forEach(key => removeFromStorage(key));
}

export function isStorageInitialized(): boolean {
  return loadFromStorage(STORAGE_KEYS.INITIALIZED, false);
}

export function markStorageInitialized(): void {
  saveToStorage(STORAGE_KEYS.INITIALIZED, true);
}

export { STORAGE_KEYS };
