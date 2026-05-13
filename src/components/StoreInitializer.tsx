'use client';

import { useEffect, useRef } from 'react';
import { useCourseStore } from '@/store/useCourseStore';
import { DayBlueprint } from '@/types';
import blueprintData from '@/data/blueprint.json';

export default function StoreInitializer() {
  const initialized = useRef(false);
  const setBlueprint = useCourseStore((s) => s.setBlueprint);

  useEffect(() => {
    if (!initialized.current) {
      setBlueprint(blueprintData as DayBlueprint[]);
      initialized.current = true;
    }
  }, [setBlueprint]);

  return null;
}
