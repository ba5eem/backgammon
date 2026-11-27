import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export function useReducedMotion() {
  // Keep loading separate from the user explicitly enabling Reduce Motion.
  const [reduced, setReduced] = useState<boolean>();
  useEffect(() => {
    let active = true;
    let receivedEvent = false;
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      value => {
        receivedEvent = true;
        setReduced(value);
      },
    );
    AccessibilityInfo.isReduceMotionEnabled().then(
      value => {
        if (active && !receivedEvent) setReduced(value);
      },
      () => {
        if (active && !receivedEvent) setReduced(false);
      },
    );
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);
  return reduced;
}
