// src/utils/deviceDetect.ts

export type DeviceMode = 'auto' | 'mobile' | 'desktop';

/**
 * Checks if the current browser environment is on a mobile device (Android, iOS, etc.)
 */
export function isMobileDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }

  const userAgent = navigator.userAgent || navigator.vendor || (window as unknown as { opera?: string }).opera || '';

  // Regex patterns for mobile platforms
  const mobileRegex = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|mobile|CriOS/i;
  const isMobileUA = mobileRegex.test(userAgent);

  // Touch capability check
  const hasTouchScreen = (
    ('ontouchstart' in window) ||
    (navigator.maxTouchPoints > 0)
  );

  // Screen width heuristic
  const isNarrowScreen = window.innerWidth <= 768;

  // True if UA identifies as mobile, or has touch AND narrow viewport
  return isMobileUA || (hasTouchScreen && isNarrowScreen);
}

/**
 * Detects whether the current device is running iOS (iPhone, iPad, iPod)
 */
export function isIosDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }

  const userAgent = navigator.userAgent || '';
  const isIosUA = /iPad|iPhone|iPod/.test(userAgent);
  const isIpadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;

  return isIosUA || isIpadOS;
}

/**
 * Detects whether the current device is running Android
 */
export function isAndroidDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }

  const userAgent = navigator.userAgent || '';
  return /Android/i.test(userAgent);
}
