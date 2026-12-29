/** Stands in for the phone's secure storage in a browser preview. The app itself is never shipped to browsers. */
const store = () => globalThis.localStorage;
export const getItemAsync = async (key) => store().getItem(key);
export const setItemAsync = async (key, value) => store().setItem(key, value);
export const deleteItemAsync = async (key) => store().removeItem(key);
export const getItem = (key) => store().getItem(key);
export const setItem = (key, value) => store().setItem(key, value);
export const isAvailableAsync = async () => true;
export const canUseBiometricAuthentication = () => false;
export const AFTER_FIRST_UNLOCK = 0;
export const WHEN_UNLOCKED = 5;
export const WHEN_UNLOCKED_THIS_DEVICE_ONLY = 6;
