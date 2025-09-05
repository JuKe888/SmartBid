import OnboardingScreen from '@/app/components/onboardingSlide';
import React from 'react';

export default function Onboarding2() {
  return (
    <OnboardingScreen
      title="Real-Time Bidding"
      isPrev={true}
      subtitle="Join auctions in real time, anytime."
      nextScreen="/onboarding/screen3"
      image={require('@/assets/images/onboardingScreen2.png')}
    />
  );
}
