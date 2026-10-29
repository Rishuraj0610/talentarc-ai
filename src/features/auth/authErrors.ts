export function getFriendlyAuthErrorMessage(errorCodeOrMessage: string): string | null {
  const code = (errorCodeOrMessage || "").toLowerCase();

  // Ignored popups (closed by user or cancelled) -> return null to not show error toasts
  if (
    code.includes("auth/popup-closed-by-user") ||
    code.includes("auth/cancelled-popup-request") ||
    code.includes("popup-closed")
  ) {
    return null;
  }

  if (code.includes("auth/invalid-credential") || code.includes("auth/wrong-password") || code.includes("auth/user-not-found")) {
    return "Incorrect email or password. Please verify your credentials or reset your password.";
  }

  if (code.includes("auth/email-already-in-use")) {
    return "An account with this email address already exists. Please log in instead or use Google Sign-In.";
  }

  if (code.includes("auth/weak-password")) {
    return "Password is too weak. Please use at least 8 characters with a mix of letters and numbers.";
  }

  if (code.includes("auth/too-many-requests")) {
    return "Too many failed attempts. Access to this account has been temporarily disabled. Please reset your password or try again later.";
  }

  if (code.includes("auth/network-request-failed")) {
    return "Network error. Please check your internet connection and try again.";
  }

  if (code.includes("auth/user-disabled")) {
    return "This user account has been disabled by an administrator.";
  }

  if (code.includes("auth/unauthorized-domain")) {
    return "This domain is not authorized in Firebase. Please add your Vercel domain to Firebase Console -> Authentication -> Settings -> Authorized Domains.";
  }

  if (code.includes("auth/account-exists-with-different-credential")) {
    return "An account already exists with the same email using a different sign-in provider (e.g. Email/Password instead of Google). Please log in with that provider.";
  }

  if (code.includes("auth/credential-already-in-use")) {
    return "This account credential is already linked to another user.";
  }

  if (code.includes("auth/requires-recent-login")) {
    return "This sensitive operation requires recent authentication. Please log out and log back in, then retry.";
  }

  if (code.includes("auth/operation-not-allowed") || code.includes("operation_not_allowed")) {
    return "Email/Password sign-in is not yet enabled in the Firebase Console. Automatic local candidate access has been enabled for you.";
  }

  if (code.includes("auth/admin-restricted-operation") || code.includes("admin_only_operation")) {
    return "Anonymous or guest sign-in is disabled in Firebase. Instant local candidate session has been activated.";
  }

  if (code.includes("auth/invalid-email")) {
    return "Please enter a valid email address (e.g. name@example.com).";
  }

  if (code.includes("auth/missing-password")) {
    return "Please enter your password.";
  }

  if (code.includes("auth/missing-email")) {
    return "Please enter your email address.";
  }

  if (code.includes("auth/internal-error")) {
    return "Authentication service is temporarily unavailable. Please retry in a moment.";
  }

  // If there is a readable error message, format it clearly rather than obscure it
  if (errorCodeOrMessage && typeof errorCodeOrMessage === "string") {
    const clean = errorCodeOrMessage
      .replace(/^Firebase:\s*/i, "")
      .replace(/^Error\s*\((.*?)\):?/i, "$1: ")
      .trim();
    if (clean && clean.length > 3 && !clean.toLowerCase().includes("undefined")) {
      return `Authentication error: ${clean}`;
    }
  }

  return "An unexpected authentication error occurred. Please try again.";
}
