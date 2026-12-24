import React from "react";
import Image from "next/image";
import Link from "next/link";
import { 
  ShieldCheck, 
  Leaf, 
  Award, 
  Truck, 
  Sparkles, 
  CheckCircle2, 
  ArrowRight, 
  HeartHandshake,
  Cpu
} from "lucide-react";
import Container from "@/components/common/Container";
import Breadcrumbs from "@/components/common/Breadcrumbs";

export const metadata = {
  title: "About Us – ElectroMart",
  description: "Learn about ElectroMart's mission to make premium new and certified pre-owned electronics accessible, sustainable, and reliable.",
};

export default function AboutPage() {
  const milestones = [
    { label: "Devices Delivered", value: "50,000+" },
    { label: "Customer Satisfaction", value: "99.4%" },
    { label: "E-Waste Prevented", value: "14,500 kg" },
    { label: "Quality Inspection Points", value: "30-Point" },
  ];

  const values = [
    {
      icon: ShieldCheck,
      title: "Rigorously Inspected",
      description:
        "Every refurbished and pre-owned device goes through our exhaustive 30-point engineering diagnostic test before being listed.",
    },
    {
      icon: Leaf,
      title: "Sustainable Re-Commerce",
      description:
        "By extending the lifecycle of premium tech devices, we actively curb electronic waste and champion circular consumer electronics.",
    },
    {
      icon: Award,
      title: "Honest Warranties",
      description:
        "Brand new products carry full manufacturer warranties; certified pre-owned items include our direct 6-month ElectroMart warranty.",
    },
    {
      icon: Truck,
      title: "Insured Pan-India Logistics",
      description:
        "Safe tamper-proof packaging and real-time tracking across all PIN codes with hassle-free 7-day replacement support.",
    },
  ];

  const inspectionStages = [
    {
      step: "01",
      title: "Hardware & Diagnostic Scanning",
      description: "Display calibration, touch responsiveness, biometric sensors, camera sensors, and microphone clarity tests.",
    },
    {
      step: "02",
      title: "Battery Health Benchmark",
      description: "Minimum 85% battery capacity benchmark. Devices below threshold receive certified grade-A OEM battery replacements.",
    },
    {
      step: "03",
      title: "Deep Sanitization & Cosmetic Grading",
      description: "Ultrasonic cleaning, antibacterial UV treatment, and transparent physical cosmetic grading (Like New, Excellent, Good).",
    },
    {
      step: "04",
      title: "Secure Packaging & Certification",
      description: "Bundled with certified charging accessories, boxed in shock-resistant packaging with an engineer-signed inspection report.",
    },
  ];

  const team = [
    {
      name: "Vikram Rathore",
      role: "Co-Founder & Chief Technologist",
      bio: "Former hardware architect with 12+ years in mobile diagnostics and consumer electronics supply chain.",
      image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
    },
    {
      name: "Dr. Shalini Sengupta",
      role: "Head of Hardware Quality Assurance",
      bio: "Leads our 30-point quality lab. Dedicated to setting India's highest certified re-commerce benchmark.",
      image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80",
    },
    {
      name: "Aman Kapoor",
      role: "Director of Customer Experience",
      bio: "Passionate about transparent buyer journeys, seamless warranty claims, and zero-headache deliveries.",
      image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",
    },
  ];

  return (
    <div className="py-6 sm:py-10 space-y-12 sm:space-y-16 animate-fadeIn">
      <Container>
        {/* Breadcrumbs */}
        <div className="mb-6">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "About Us" },
            ]}
          />
        </div>

        {/* Hero Section */}
        <div className="rounded-3xl bg-coffee-brown text-warm-ivory p-8 sm:p-14 relative overflow-hidden shadow-md">
          <div className="absolute -top-12 -right-12 h-64 w-64 rounded-full bg-olive-green/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-12 -left-12 h-64 w-64 rounded-full bg-sage-green/20 blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-olive-green text-pure-white text-xs font-bold uppercase tracking-wider mb-4">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Smart Technology. Better Choices.</span>
            </span>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-warm-ivory leading-tight">
              Pioneering honest, accessible & sustainable electronics.
            </h1>

            <p className="mt-4 text-sm sm:text-base text-warm-ivory/80 leading-relaxed max-w-2xl">
              ElectroMart was founded with a straightforward belief: buying electronics shouldn&apos;t be a choice between overpriced retail boxes and unreliable second-hand listings. We bridge that gap with authentic brand new devices and engineer-inspected certified pre-owned tech.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark text-pure-white px-6 py-3.5 font-bold text-xs sm:text-sm shadow-sm transition-all hover:shadow-md"
              >
                <span>Browse Storefront</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/used-products"
                className="inline-flex items-center gap-2 rounded-2xl bg-coffee-dark border border-coffee-light hover:bg-coffee-light text-warm-ivory px-6 py-3.5 font-bold text-xs sm:text-sm transition-colors"
              >
                <span>Certified Pre-Owned</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Key Milestones Bar */}
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {milestones.map((m) => (
            <div
              key={m.label}
              className="rounded-3xl bg-white border border-natural-beige p-6 text-center shadow-xs"
            >
              <div className="text-2xl sm:text-3xl font-extrabold text-olive-green tracking-tight">
                {m.value}
              </div>
              <div className="text-xs font-bold text-coffee-brown/70 mt-1 uppercase tracking-wider">
                {m.label}
              </div>
            </div>
          ))}
        </div>
      </Container>

      {/* Our Story Section */}
      <section className="bg-natural-beige/30 py-12 sm:py-16 border-y border-natural-beige/70">
        <Container>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-olive-green">
                Our Genesis
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-coffee-brown mt-1 tracking-tight">
                From a small diagnostics lab to India&apos;s trusted tech marketplace
              </h2>
              <div className="mt-4 space-y-3.5 text-xs sm:text-sm text-coffee-brown/80 leading-relaxed">
                <p>
                  Started in 2024 by hardware enthusiasts and consumer protection advocates, ElectroMart observed that millions of top-tier smartphones, laptops, and audio gear are discarded each year simply because buyers lack trust in pre-owned marketplaces.
                </p>
                <p>
                  We built our proprietary 30-point diagnostics methodology, hired certified hardware testing engineers, and partnered with authorized distributors. Today, every device on our platform is completely transparent: you get clear battery health percentages, cosmetic grade photos, and store-backed guarantees.
                </p>
                <p>
                  Whether you are shopping for a sealed flagship smartphone with manufacturer warranty or an affordable certified refurbished laptop for college, we treat both with identical care and rigorous quality.
                </p>
              </div>

              <div className="mt-6 flex flex-wrap gap-4 pt-4 border-t border-natural-beige">
                <div className="flex items-center gap-2 text-xs font-bold text-coffee-brown">
                  <CheckCircle2 className="h-4 w-4 text-olive-green" />
                  <span>100% Genuine Components Only</span>
                </div>
                <div className="flex items-center gap-2 text-xs font-bold text-coffee-brown">
                  <CheckCircle2 className="h-4 w-4 text-olive-green" />
                  <span>Zero Hidden Fees or Markups</span>
                </div>
              </div>
            </div>

            <div className="relative h-80 sm:h-96 rounded-3xl overflow-hidden border border-natural-beige shadow-sm">
              <Image
                src="https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1000&q=80"
                alt="ElectroMart Quality Testing Lab"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-coffee-brown/70 via-transparent to-transparent" />
              <div className="absolute bottom-6 left-6 right-6 text-warm-ivory">
                <p className="text-xs uppercase font-bold tracking-wider text-sage-green">
                  ElectroMart Engineering Lab
                </p>
                <p className="text-sm font-semibold">
                  Comprehensive 30-point hardware and battery testing in Bengaluru
                </p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Our Mission & Vision */}
      <Container>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          <div className="rounded-3xl bg-white border border-natural-beige p-8 shadow-xs">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-olive-green text-pure-white mb-5">
              <HeartHandshake className="h-6 w-6" />
            </div>
            <h3 className="text-xl font-bold text-coffee-brown tracking-tight">
              Our Mission
            </h3>
            <p className="mt-3 text-xs sm:text-sm text-coffee-brown/75 leading-relaxed">
              To democratize access to world-class personal technology through fair pricing, certified hardware diagnostics, and sustainable consumer choices. We ensure that premium technology remains affordable and dependable for every Indian student, creator, and professional.
            </p>
          </div>

          <div className="rounded-3xl bg-white border border-natural-beige p-8 shadow-xs">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-coffee-brown text-warm-ivory mb-5">
              <Cpu className="h-6 w-6" />
            </div>
            <h3 className="text-xl font-bold text-coffee-brown tracking-tight">
              Our Vision
            </h3>
            <p className="mt-3 text-xs sm:text-sm text-coffee-brown/75 leading-relaxed">
              To establish India&apos;s most dependable electronics marketplace where consumers confidently upgrade without contributing to global e-waste. We envision a circular tech economy where devices reach their full multi-year lifespan with verified safety and peak performance.
            </p>
          </div>
        </div>
      </Container>

      {/* 4 Core Value Pillars */}
      <Container>
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-olive-green">
            Why ElectroMart
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-coffee-brown mt-1 tracking-tight">
            Built on four pillars of engineering integrity
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {values.map((v) => {
            const Icon = v.icon;
            return (
              <div
                key={v.title}
                className="rounded-3xl bg-white border border-natural-beige p-6 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-warm-ivory border border-natural-beige text-olive-green mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h4 className="text-base font-bold text-coffee-brown">
                    {v.title}
                  </h4>
                  <p className="mt-2 text-xs text-coffee-brown/70 leading-relaxed">
                    {v.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </Container>

      {/* 4-Stage Inspection Process */}
      <section className="bg-coffee-brown text-warm-ivory py-14 sm:py-16">
        <Container>
          <div className="max-w-2xl mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-sage-green">
              Quality Assurance
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-warm-ivory mt-1 tracking-tight">
              Our 4-Stage Hardware Inspection Protocol
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-warm-ivory/80">
              How our certified engineers ensure every pre-owned product performs like it just left the showroom.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {inspectionStages.map((stage) => (
              <div
                key={stage.step}
                className="rounded-3xl bg-coffee-dark border border-coffee-light p-6 relative flex flex-col justify-between"
              >
                <div>
                  <span className="text-2xl font-black text-olive-green block mb-3 font-mono">
                    {stage.step}
                  </span>
                  <h4 className="text-base font-bold text-warm-ivory">
                    {stage.title}
                  </h4>
                  <p className="mt-2 text-xs text-warm-ivory/70 leading-relaxed">
                    {stage.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Leadership Team */}
      <Container>
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-olive-green">
            Our People
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-coffee-brown mt-1 tracking-tight">
            Meet the leadership behind the marketplace
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {team.map((member) => (
            <div
              key={member.name}
              className="rounded-3xl bg-white border border-natural-beige overflow-hidden shadow-xs"
            >
              <div className="relative h-60 w-full bg-natural-beige">
                <Image
                  src={member.image}
                  alt={member.name}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover"
                />
              </div>
              <div className="p-6">
                <h4 className="text-base font-bold text-coffee-brown">
                  {member.name}
                </h4>
                <p className="text-xs font-semibold text-olive-green mt-0.5">
                  {member.role}
                </p>
                <p className="mt-2.5 text-xs text-coffee-brown/70 leading-relaxed">
                  {member.bio}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Container>

      {/* Bottom CTA */}
      <Container>
        <div className="rounded-3xl bg-natural-beige/40 border border-natural-beige p-8 sm:p-12 text-center max-w-3xl mx-auto">
          <h3 className="text-2xl font-extrabold text-coffee-brown tracking-tight">
            Ready to explore smart technology?
          </h3>
          <p className="mt-2 text-xs sm:text-sm text-coffee-brown/75 max-w-md mx-auto">
            Browse our full catalog of brand new sealed devices or discover inspected pre-owned models at up to 50% off.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark text-pure-white px-6 py-3 font-bold text-xs sm:text-sm shadow-sm transition-all"
            >
              <span>Explore All Products</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-2xl bg-white border border-natural-beige hover:bg-warm-ivory text-coffee-brown px-6 py-3 font-bold text-xs sm:text-sm shadow-xs transition-colors"
            >
              <span>Contact Support</span>
            </Link>
          </div>
        </div>
      </Container>
    </div>
  );
}
