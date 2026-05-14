'use client';

import { useEffect, useRef } from 'react';
import { useCourseStore } from '@/store/useCourseStore';

export default function StoreInitializer() {
  const initialized = useRef(false);
  const fetchCurriculum = useCourseStore((s) => s.fetchCurriculum);

  useEffect(() => {
    if (!initialized.current) {
      fetchCurriculum();
      initialized.current = true;
    }
  }, [fetchCurriculum]);

  return null;
}
