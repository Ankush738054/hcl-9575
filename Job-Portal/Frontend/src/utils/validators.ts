// Provides reusable client-side validation for authentication forms.
export function validateEmail(email: string): string | undefined {
  if (!email.trim()) {
    return 'Email is required.'
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return 'Enter a valid email address.'
  }

  return undefined
}

export function validatePasswordRequired(
  password: string,
): string | undefined {
  return password.trim().length > 0 ? undefined : 'Password is required.'
}

export function getRegistrationPasswordRules(password: string) {
  return {
    required: password.trim().length > 0,
    minimumLength: password.length >= 8,
    maximumLength: password.length <= 64,
  }
}

export function validateFullName(fullName: string): string | undefined {
  if (!fullName.trim()) {
    return 'Full name is required.'
  }

  if (fullName.length > 100) {
    return 'Name must not be greater than 100 characters.'
  }

  return undefined
}
