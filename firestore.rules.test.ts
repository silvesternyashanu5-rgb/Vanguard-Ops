// Security Rules Verification Specification for /users/{userId}
// Maps the 12 adversarial payloads in security_spec.md to expected PERMISSION_DENIED assertions.

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Unauthenticated get on /users/user_abc', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Cross-user get on /users/user_b as user_a', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Unauthenticated list on /users', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Cross-user list on /users without uid owner filter', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Create profile with non-zero starting credits (999999)', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Create profile with non-zero starting cashPoints (5000)', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Create profile with mismatched uid field', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Shadow field injection (isAdmin: true)', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Mutating immutable createdAt or uid on update', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Equipping operator not present in unlockedOperatorIds', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Oversized displayName (>64 chars) or unlockedOperatorIds (>60)', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Client-forged updatedAt timestamp != request.time', expected: 'PERMISSION_DENIED' },
] as const;
