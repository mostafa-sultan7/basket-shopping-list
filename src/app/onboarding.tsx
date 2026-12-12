import React from 'react';

import { Onboarding, SelectField, type OnboardingSlide } from '@/components/ui';
import catalog from '@/data/catalog.json';
import { useCurrency, useOnboardingDone } from '@/hooks/useSettings';
import { CURRENCIES } from '@/lib/money';

export default function OnboardingScreen() {
  const [, setDone] = useOnboardingDone();
  const { code, setCode } = useCurrency();
  return (
    <Onboarding
      slides={catalog.onboarding as OnboardingSlide[]}
      onDone={() => setDone(true)}
      extra={<SelectField label="Currency for prices" value={code} searchable onChange={setCode} options={CURRENCIES.map((c) => ({ value: c.code, label: `${c.code} · ${c.name}`, description: c.symbol }))} />}
    />
  );
}
