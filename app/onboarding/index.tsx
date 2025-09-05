import OnboardingScreen from '@/app/components/onboardingSlide'
import React from 'react';

export default function Onboarding1() {
  return (
    <OnboardingScreen
      title="Welcome to SmartBid"
      subtitle="Buy, sell and negotiate prices."
      nextScreen="/onboarding/screen2"
      image={require('@/assets/images/onboardingScreen1.png')}
      isPrev={false}
    />
  );
}
