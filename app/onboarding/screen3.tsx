import OnboardingScreen from '@/app/components/onboardingSlide';
import React from 'react';

export default function Onboarding3() {
  return (
    <OnboardingScreen
      title="Start Selling / Bidding"
      subtitle="Join and make profit."
      isFinal
      nextScreen='/(auth)/sign-up'
      image={require('@/assets/images/onboardingScreen3.png')}
    />
  );
}
