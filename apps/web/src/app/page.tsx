import * as React from "react";
import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { ReplyStudioDemo } from "@/components/ReplyStudioDemo";
import { WhyOneReplySection } from "@/components/WhyOneReplySection";
import { HowItWorks } from "@/components/HowItWorks";
import { CapabilitiesSection } from "@/components/CapabilitiesSection";
import { PricingSection } from "@/components/PricingSection";
import { FaqSection } from "@/components/FaqSection";
import { CtaBanner } from "@/components/CtaBanner";
import { Footer } from "@/components/Footer";

export default function Home() {
  return (
    <div className="relative z-10 min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <ReplyStudioDemo />
        <WhyOneReplySection />
        <HowItWorks />
        <CapabilitiesSection />
        <PricingSection />
        <FaqSection />
        <CtaBanner />
      </main>
      <Footer />
    </div>
  );
}
