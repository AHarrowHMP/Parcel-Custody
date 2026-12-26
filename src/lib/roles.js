export const STAFF_ROLES = ["Staff", "Supervisor", "Manager"];

// The access level lives on the user's staff_role field. Accounts created before
// that field existed fall back to the built-in role: admin = supervisor.
export function staffRole(user) {
  if (!user) return "Staff";
  if (STAFF_ROLES.includes(user.staff_role)) return user.staff_role;
  return user.role === "admin" ? "Supervisor" : "Staff";
}

export function isSupervisor(user) {
  return staffRole(user) !== "Staff";
}

export function isManager(user) {
  return staffRole(user) === "Manager";
}