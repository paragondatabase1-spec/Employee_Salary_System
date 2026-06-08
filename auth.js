// ===================================
// EMS - Authentication Utility
// ===================================

window.EMSAuth = (function() {
  const USERS_KEY = 'ems_users';
  const SESSION_KEY = 'ems_session';

  // Seed default admin user if none exist
  function seedDefaultUser() {
    let users = localStorage.getItem(USERS_KEY);
    if (!users) {
      const defaultUsers = [
        { username: 'admin', password: 'password123', name: 'System Administrator' }
      ];
      localStorage.setItem(USERS_KEY, JSON.stringify(defaultUsers));
    }
  }

  // Self-execute seed on load
  seedDefaultUser();

  function getUsers() {
    try {
      return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
    } catch (e) {
      console.error('Error reading users from localStorage:', e);
      return [];
    }
  }

  function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function register(username, password, name) {
    const users = getUsers();
    const cleanUsername = username.trim().toLowerCase();
    
    if (!cleanUsername || !password || !name.trim()) {
      return { success: false, message: 'All fields are required.' };
    }

    if (users.some(u => u.username === cleanUsername)) {
      return { success: false, message: 'Username already exists.' };
    }

    users.push({ username: cleanUsername, password, name: name.trim() });
    saveUsers(users);
    return { success: true };
  }

  function login(username, password) {
    const users = getUsers();
    const cleanUsername = username.trim().toLowerCase();
    const user = users.find(u => u.username === cleanUsername && u.password === password);

    if (!user) {
      return { success: false, message: 'Invalid username or password.' };
    }

    const session = {
      username: user.username,
      name: user.name,
      loggedInAt: Date.now()
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { success: true };
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY);
    window.location.href = 'login.html';
  }

  function getSession() {
    const sessionStr = localStorage.getItem(SESSION_KEY);
    if (!sessionStr) return null;
    try {
      return JSON.parse(sessionStr);
    } catch(e) {
      return null;
    }
  }

  function isAuthenticated() {
    return getSession() !== null;
  }

  function guardPage() {
    const currentPath = window.location.pathname;
    const isAuthPage = currentPath.includes('login.html') || currentPath.includes('signup.html');
    const authed = isAuthenticated();

    if (!authed && !isAuthPage) {
      window.location.href = 'login.html';
    } else if (authed && isAuthPage) {
      window.location.href = 'index.html';
    }
  }

  return {
    register,
    login,
    logout,
    getSession,
    isAuthenticated,
    guardPage
  };
})();
