// Indian Rupee currency and formatting utilities for Dayflow HRMS

/**
 * Format a number into Indian Rupee representation (₹)
 * Example: 158000 -> "₹1,58,000", 1896000 -> "₹18,96,000"
 */
export function formatINR(
  amount: number | undefined | null,
  options?: {
    compact?: boolean;
    decimals?: number;
    showSymbol?: boolean;
  }
): string {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return options?.showSymbol !== false ? '₹0' : '0';
  }

  const symbol = options?.showSymbol !== false ? '₹' : '';
  const decimals = options?.decimals ?? 0;

  if (options?.compact) {
    if (Math.abs(amount) >= 10000000) {
      // Crores
      return `${symbol}${(amount / 10000000).toFixed(decimals || 2)} Cr`;
    }
    if (Math.abs(amount) >= 100000) {
      // Lakhs
      return `${symbol}${(amount / 100000).toFixed(decimals || 2)} L`;
    }
    if (Math.abs(amount) >= 1000) {
      // Thousands
      return `${symbol}${(amount / 1000).toFixed(decimals || 1)} k`;
    }
  }

  try {
    const formatted = new Intl.NumberFormat('en-IN', {
      maximumFractionDigits: decimals,
      minimumFractionDigits: decimals,
    }).format(amount);
    return `${symbol}${formatted}`;
  } catch {
    return `${symbol}${amount.toLocaleString()}`;
  }
}

/**
 * Generate corporate company email from an employee's full name
 * Example: "Rohit Sharma" -> "rohit.sharma@dayflow.com"
 * Example: "Mary-Jane Watson" -> "maryjane.watson@dayflow.com"
 */
export function generateCompanyEmail(fullName: string, domain = 'dayflow.com'): string {
  if (!fullName || !fullName.trim()) return '';

  const cleanName = fullName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  if (cleanName.length === 0) return '';
  if (cleanName.length === 1) return `${cleanName[0]}@${domain}`;

  const first = cleanName[0];
  const last = cleanName[cleanName.length - 1];
  return `${first}.${last}@${domain}`;
}

/**
 * Validate that an email belongs to the official corporate domain
 */
export function isCorporateEmail(email: string, domain = 'dayflow.com'): boolean {
  if (!email) return false;
  const trimmed = email.trim().toLowerCase();
  return trimmed.endsWith(`@${domain}`) && trimmed.length > `@${domain}`.length;
}
