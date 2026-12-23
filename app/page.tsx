import Image, { getImageProps } from "next/image";
import Link from "next/link";
import ShopLayout from "@/components/layout/ShopLayout";
import NujajVideoHero from "@/components/collection/NujajVideoHero";
import FeaturedProductsCarousel from "@/components/product/FeaturedProductsCarousel";
import { getMediaProducts } from "@/lib/cms/products";
import { getFeaturedProducts } from "@/lib/data/products";
import { NEWSLETTER_ENABLED } from "@/lib/promotions";
import NewsletterForm from "@/components/ui/NewsletterForm";
import HomeScrollCue from "@/components/home/HomeScrollCue";
import AfterHoursSection from "@/components/home/AfterHoursSection";
import DesignWeekPopup from "@/components/home/DesignWeekPopup";
import LocomotiveScrollProvider from "@/components/scroll/LocomotiveScrollProvider";
import JsonLd from "@/components/seo/JsonLd";
import { pageMetadata } from "@/lib/seo/metadata";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo/json-ld";
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE } from "@/lib/seo/site";

export const metadata = pageMetadata({
  title: DEFAULT_TITLE,
  absoluteTitle: true,
  description: DEFAULT_DESCRIPTION,
  path: "/",
});

const featuredSummaries: Record<string, string> = {
  "luna-desk-lamp": "A ribbed diffuser with a soft ambient glow for desks and reading corners.",
  "arc-table-lamp":
    "A sweeping silhouette that brings focused light and a sculptural presence to side tables.",
  "porta-table-lamp":
    "A compact rechargeable lamp that moves easily from desk to dining table to bedside.",
  "ribbed-table-lamp":
    "A tactile ceramic form that throws warm light and subtle shadow through its ribbed surface.",
};

const purposeSteps = [
  {
    title: "Form",
    description:
      "Simple shapes with a quiet charm. Made to sit beautifully in a space without trying too hard.",
    icon: "/lamp-icon.svg",
  },
  {
    title: "Made to order",
    description: "We make what is needed, avoid excess, and create each piece with more care.",
    icon: "/3d-printer-icon.svg",
  },
  {
    title: "Glow",
    description:
      "Soft light for better moods, calmer corners and spaces that feel a little more alive.",
    icon: "/bulb-glow-icon.svg",
  },
];

const newsletterImages = [
  {
    src: "/flute-lamp/flute-clear-lifestyle-shot-dark-4.png",
    alt: "Clear NUJĀJ lamp in a dark lifestyle setting",
    className: "-left-4 top-8 hidden rotate-[-14deg] md:block lg:left-10",
  },
  {
    src: "/mushroom-lamp/kasane-lamp-black-interaction-shot.png",
    alt: "Black KASANE lamp in use",
    className: "left-8 bottom-6 hidden rotate-[10deg] md:block lg:left-24",
  },
  {
    src: "/pearl-lamp/pearl-lamp-red-lifestyle.png",
    alt: "Red HAMRAH lamp in a lifestyle setting",
    className: "-right-4 top-8 hidden rotate-[12deg] md:block lg:right-10",
  },
  {
    src: "/stack-lamp/stack-lamp-orange-lifestyle.png",
    alt: "Orange NASAQ lamp in a lifestyle setting",
    className: "right-10 bottom-6 hidden rotate-[-10deg] md:block lg:right-24",
  },
];

export default async function HomePage() {
  const featured = getFeaturedProducts(await getMediaProducts());

  return (
    <LocomotiveScrollProvider>
      <ShopLayout revealOnFirstScroll>
        <JsonLd data={[organizationJsonLd(), websiteJsonLd()]} />
        <DesignWeekPopup />
        {/* Hero */}
        <section
          data-home-hero
          className="relative h-[640px] min-h-svh w-full overflow-hidden bg-[#000104] md:h-[840px]"
        >
          <video
            className="absolute inset-0 h-full w-full object-cover object-center"
            autoPlay
            muted
            loop
            playsInline
            poster={
              getImageProps({
                src: "/video-poster-test.png",
                alt: "",
                width: 960,
                height: 480,
              }).props.src
            }
            preload="metadata"
            aria-hidden="true"
          >
            <source src="/home-hero-mobile.webm" type="video/webm" media="(max-width: 767px)" />
            <source src="/home-hero.webm" type="video/webm" />
          </video>
          <HomeScrollCue />
          {/* <div className="absolute inset-0 bg-gradient-to-t from-black via-neutral-100/10 to-transparent" /> */}
          {/* <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,0,1)_0%,rgba(0,0,0,0.55)_1%,rgba(0,0,0,0.18)_5%,rgba(0,0,0,0.10)_7%)]" /> */}

          {/* One hero block for every breakpoint so the page renders a single H1. */}
          <div className="container-page absolute bottom-[10%] left-1/2 z-10 -translate-x-1/2 md:bottom-auto md:top-[420px]">
            <div
              data-home-reveal-item
              className="flex max-w-100 flex-col items-start gap-3.5 md:max-w-none md:gap-6"
            >
              <h1 className="type-display-xl self-stretch text-white md:max-w-lg md:self-auto">
                The light that makes the whole room feel right.
              </h1>
              {/* <h1 className="type-display-xl self-stretch text-white md:max-w-lg md:self-auto">
                Soft glow, sharp form, better room energy.
              </h1> */}
              <p className="type-body-md self-stretch text-white/90 md:max-w-md md:self-auto md:text-white/80">
                Stop settling for mass-produced décor. No more wasteful materials. Each lamp is made
                to order from plant-based material for a beautiful home with a lighter impact.
              </p>
              {/* <p className="type-body-md self-stretch text-white/90 md:max-w-md md:self-auto md:text-white/80">
                We make spatial objects for spaces that need more feeling, less filler, and a little
                story in the corner.
              </p> */}
              <div className="flex flex-col gap-3.5 self-stretch md:flex-row md:gap-3 md:self-auto">
                <Link href="/collection" className="btn btn-primary w-full md:w-auto">
                  Shop Collection
                </Link>
                <div className="md:hidden">
                  <Link
                    href="/about"
                    className="btn btn-light w-full border-white bg-white hover:bg-white/90"
                  >
                    Our Story
                  </Link>
                </div>
                <div className="hidden md:block">
                  <Link
                    href="/about"
                    className="btn border-white/60 bg-transparent text-white hover:bg-white/10"
                  >
                    Our Story
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Products */}
        <section
          id="featured-products"
          data-home-deferred-section
          className="scroll-target w-full pt-4"
          style={{ backgroundColor: "#000104" }}
        >
          <div className="container-page section-pad flex flex-col gap-12">
            <div data-scroll className="scroll-reveal-up flex max-w-[548px] flex-col gap-4">
              <p className="eyebrow" style={{ color: "var(--color-accent-amber)" }}>
                OUR PRODUCTS
              </p>
              <h2 className="type-display-lg text-white">Lamps with Character</h2>
              <p className="type-body-md md:max-w-[420px]" style={{ color: "#E5E5E5" }}>
                A small collection of sculptural lights designed for desks, shelves, bedside
                corners, and quiet evening spaces.
              </p>
            </div>

            <FeaturedProductsCarousel products={featured} summaries={featuredSummaries} />
          </div>
        </section>

        <NujajVideoHero placement="home" />

        {/* Our Process */}
        <section
          id="designed-in-layers"
          className="scroll-target w-full bg-[var(--color-bg)] px-6 pb-10 pt-16 md:px-8 md:py-24"
        >
          <div className="mx-auto flex w-full max-w-[1280px] flex-col items-start gap-10 xl:min-h-[fit-content] xl:gap-[32px]">
            <div
              data-scroll
              className="scroll-reveal-up flex w-full flex-col items-start gap-4 md:max-w-[704px]"
            >
              <p className="eyebrow" style={{ color: "var(--color-accent-amber)" }}>
                OUR PROCESS
              </p>
              <h2 className="type-display-lg max-w-[400px] font-bold text-[var(--color-text-primary)] md:text-6xl md:leading-[68px]">
                Designed with Purpose Made with Care
              </h2>
              {/* <div className="h-[3px] w-16 bg-[var(--color-accent-amber)]" /> */}
            </div>

            <div className="flex w-full flex-col items-start gap-4">
              <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-3 md:gap-8">
                {purposeSteps.map((step, index) => (
                  <article
                    key={step.title}
                    data-scroll
                    className={`scroll-reveal-up scroll-stagger-${index + 1} flex w-full flex-col items-start gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-6 md:min-h-60 md:gap-5 md:p-8`}
                  >
                    <div className="hidden h-[48px] w-[48px] shrink-0 items-center justify-center rounded-[12px] bg-[var(--color-surface)] md:flex">
                      <Image
                        src={step.icon}
                        alt=""
                        width={24}
                        height={24}
                        aria-hidden="true"
                        className="h-6 w-6"
                        style={{ aspectRatio: "1 / 1" }}
                      />
                    </div>
                    <Image
                      src={step.icon}
                      alt=""
                      width={44}
                      height={44}
                      aria-hidden="true"
                      className="h-11 w-11 md:hidden"
                      style={{ aspectRatio: "1 / 1" }}
                    />
                    <div className="flex w-full flex-col items-start gap-3">
                      <div className="flex w-full flex-col items-start gap-2 md:gap-3">
                        <h3 className="w-full type-display-md font-bold leading-7 text-[var(--color-text-primary)]">
                          {step.title}
                        </h3>
                        <div className="h-0.5 w-10 bg-[var(--color-accent-amber)]" />
                      </div>
                      <p className="w-full text-base font-normal leading-6 text-[var(--color-text-secondary)]">
                        {step.description}
                      </p>
                    </div>
                  </article>
                ))}
              </div>

              <div
                data-scroll
                className="scroll-reveal-soft scroll-stagger-3 flex w-full items-center gap-4 rounded-2xl bg-[#EEF7E8] p-5 md:min-h-20 md:gap-8 md:p-6"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[20px] border border-[var(--color-border)] bg-[var(--color-bg)]">
                  <Image
                    src="/leaf-icon.svg"
                    alt=""
                    width={20}
                    height={20}
                    aria-hidden="true"
                    style={{ aspectRatio: "1 / 1" }}
                  />
                </div>
                <div className="flex flex-1 flex-col items-start gap-1 md:flex-row md:items-center md:gap-8">
                  <h3 className="text-display-md font-semibold text-[var(--color-text-primary)] md:shrink-0">
                    Eco-friendly Material
                  </h3>
                  <div className="hidden w-[1px] shrink-0 bg-[var(--color-border)] md:block md:h-10" />
                  <p className="text-sm font-normal leading-5 text-[var(--color-text-secondary)] md:text-base md:leading-6">
                    Our filaments are biodegradable, odorless, and kinder to the spaces we live in.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Who We Are */}
        <section
          id="who-we-are"
          aria-labelledby="about-heading"
          className="scroll-target w-full overflow-hidden bg-[#000104]"
        >
          <div className="grid w-full lg:mx-auto lg:max-w-[1280px] lg:grid-cols-[1fr_1.05fr]">
            <div className="contents lg:col-start-1 lg:row-start-1 lg:flex lg:min-h-[640px] lg:flex-col lg:justify-center lg:px-8 lg:py-16">
              <div className="order-1 flex min-h-[396px] flex-col justify-center gap-4 px-6 py-12 md:px-8 lg:min-h-0 lg:p-0">
                <p className="eyebrow text-[var(--color-accent-amber)]">ABOUT US</p>
                <h2 id="about-heading" className="type-display-lg text-white lg:whitespace-nowrap">
                  What is{" "}
                  <span className="whitespace-nowrap">
                    fastha<span className="text-[var(--color-accent-amber)]">u</span>s
                  </span>
                </h2>
                <div className="flex max-w-[620px] flex-col gap-6 text-[18px] leading-[1.55] text-[#D1CEC9] sm:text-xl md:max-w-[500px] lg:gap-7 lg:text-[clamp(18px,1.35vw,24px)]">
                  <p>
                    Fueled by a love for design and storytelling, we create spatial objects that
                    bring form, function, and character into personal spaces.
                  </p>
                  <p>
                    Each piece is shaped with intention, built with considered materials, and made
                    to make your room feel a little more like you.
                  </p>
                </div>
              </div>
              <div className="order-3 px-6 pb-10 pt-6 md:px-8 lg:mt-12 lg:p-0">
                <Link
                  href="/about"
                  className="btn btn-primary min-h-[60px] w-full rounded-full px-8 text-lg shadow-[0px_1px_2px_0px_rgba(0,0,0,0.04)] lg:min-h-[64px] lg:w-auto lg:gap-4 lg:px-10"
                >
                  Learn more about us
                  <svg
                    className="hidden h-5 w-5 lg:block"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 12h14m-6-6 6 6-6 6" />
                  </svg>
                </Link>
              </div>
            </div>
            <div className="relative order-2 aspect-[4/3] w-full lg:col-start-2 lg:row-start-1 lg:aspect-auto lg:min-h-[640px]">
              <Image
                src="/home/fasthaus-baseplate.jpg"
                alt="Hands holding a white Fasthaus lamp with a blue baseplate"
                loading="eager"
                width={1123}
                height={842}
                sizes="(min-width: 1280px) 655px, (min-width: 1024px) 51.22vw, 100vw"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
          </div>
        </section>

        <AfterHoursSection />

        {/* Newsletter */}
        {NEWSLETTER_ENABLED && (
          <section
            id="newsletter"
            className="scroll-target relative w-full overflow-hidden px-5 py-12 md:px-8 md:py-16"
            style={{ backgroundColor: "var(--color-accent-amber)" }}
          >
            <div className="relative mx-auto w-full max-w-[1280px] md:flex md:min-h-[440px] md:items-center">
              {newsletterImages.map((image) => (
                <div
                  key={image.src}
                  className={`absolute h-[128px] w-[128px] overflow-hidden rounded-[32px] border border-black/10 shadow-[0_24px_50px_rgba(0,0,0,0.18)] lg:h-[148px] lg:w-[148px] ${image.className}`}
                >
                  <div
                    data-scroll
                    data-scroll-speed={
                      image.src.endsWith("1.png") || image.src.endsWith("4.png") ? "0.025" : "-0.02"
                    }
                    className="scroll-parallax-layer relative h-full w-full"
                  >
                    <Image
                      src={image.src}
                      alt={image.alt}
                      width={148}
                      height={148}
                      sizes="148px"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  </div>
                </div>
              ))}

              <div
                data-scroll
                className="scroll-reveal-up relative z-10 mx-auto flex max-w-[720px] flex-col items-center text-center"
              >
                <div className="mb-6 inline-flex h-[60px] w-[60px] items-center justify-center rounded-full bg-transparent">
                  <Image
                    src="/newsletter-icon.svg"
                    alt=""
                    width={40}
                    height={40}
                    className="h-12 w-12"
                    style={{ aspectRatio: "44 / 41" }}
                  />
                </div>
                <h2
                  className="type-display-xl w-full max-w-[405px] text-center"
                  style={{ color: "var(--color-text-primary)" }}
                >
                  Subscribe to our Newsletter
                </h2>
                <p
                  className="type-body-md mt-4 max-w-[520px]"
                  style={{ color: "var(--color-text-primary)" }}
                >
                  New arrivals, studio stories, and the occasional lighting tip.
                </p>
                <div className="mt-10 w-full">
                  <NewsletterForm variant="featured" />
                </div>
              </div>
            </div>
          </section>
        )}
      </ShopLayout>
    </LocomotiveScrollProvider>
  );
}
