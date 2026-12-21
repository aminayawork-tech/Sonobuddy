import Navigation from '@/components/Navigation';
import DesktopSidebar from '@/components/DesktopSidebar';
import ServiceWorkerRegistrar from '@/components/ServiceWorkerRegistrar';
import WebAccessGate from '@/components/WebAccessGate';
import AndroidPushRegistrar from '@/components/AndroidPushRegistrar';
import PushTopicsBridge from '@/components/PushTopicsBridge';
import UnlockCelebration from '@/components/UnlockCelebration';
import ReviewTracker from '@/components/ReviewTracker';
import GiftController from '@/components/GiftController';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <WebAccessGate>
      <ServiceWorkerRegistrar />
      <AndroidPushRegistrar />
      <PushTopicsBridge />
      <UnlockCelebration />
      <ReviewTracker />
      <GiftController />
      <DesktopSidebar />
      <main className="max-w-lg mx-auto relative lg:ml-60 lg:max-w-2xl lg:mx-0">
        {children}
      </main>
      <Navigation />
    </WebAccessGate>
  );
}
