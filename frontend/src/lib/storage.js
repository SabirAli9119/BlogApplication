// localStorage can be blocked (private mode, strict settings). Never let that crash the app.
export const storage = {
  get(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // storage unavailable: features that need it just do nothing
    }
  },
};