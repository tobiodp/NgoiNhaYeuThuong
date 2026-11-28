export const ROLES = Object.freeze({
  ADMIN: 'admin',
  COORDINATOR: 'coordinator',
  RESPONDER: 'responder',
  STUDENT: 'student'
});

export const STAFF_ROLES = Object.freeze([
  ROLES.ADMIN,
  ROLES.COORDINATOR,
  ROLES.RESPONDER
]);

export const MANAGER_ROLES = Object.freeze([
  ROLES.ADMIN,
  ROLES.COORDINATOR
]);

export const ASSIGNABLE_ROLES = Object.freeze([
  ROLES.COORDINATOR,
  ROLES.RESPONDER
]);

export const ALL_ROLES = Object.freeze([
  ROLES.ADMIN,
  ROLES.COORDINATOR,
  ROLES.RESPONDER,
  ROLES.STUDENT
]);

export const ROLE_LABELS = Object.freeze({
  [ROLES.ADMIN]: 'Quản trị viên',
  [ROLES.COORDINATOR]: 'Điều phối viên',
  [ROLES.RESPONDER]: 'Người lắng nghe / hỗ trợ',
  [ROLES.STUDENT]: 'Học sinh'
});
