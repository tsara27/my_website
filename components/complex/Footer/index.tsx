import Link from "next/link";
import cn from "classnames";
import { navLinks } from "../../../lib/useNavLinks";

// Static pages served from /public, so they need a plain anchor instead of next/link
const staticLinks = [
  { href: "/apps/tsara-hybrid-plan/index.html", label: "My Workout Program" },
];

const Footer = () => {
  return (
    <footer className="footer border border-iron bg-hint-of-red">
      <div className="sm:container mx-auto flex xs:flex-col md:flex-row border-b border-light-gray pb-20">
        <div className="about-me-wrapper sm:basis-full md:basis-1/3">
          <h2 className="font-display text-gray xs:text-3xl sm:text-4xl md:text-5xl mb-2 mt-12 pl-8">
            About Me
          </h2>
          <p className="text-dove-gray mb-2 mt-12 px-8">
            I am a mom, a wife, and also a programmer who is trying to improve
            and spread good things for others.
          </p>
          <p className="text-dove-gray mb-2 mt-4 px-8">
            Thank you for my husband who helped me designing this website.
          </p>
        </div>
        <div className="quick-links-wrapper sm:basis-full md:basis-1/3">
          <h2 className="font-display text-gray xs:text-3xl sm:text-4xl md:text-5xl mb-2 mt-12 pl-8">
            Quick Links
          </h2>
          {navLinks.map(({ href, label }, index) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "block hover:underline text-dove-gray mb-2 px-8",
                index === 0 ? "mt-12" : "mt-6"
              )}
            >
              {label}
            </Link>
          ))}
          {staticLinks.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              className="block hover:underline text-dove-gray mb-2 mt-6 px-8"
            >
              {label}
            </a>
          ))}
        </div>
        <div className="connect-with-me-wrapper sm:basis-full md:basis-1/3">
          <h2 className="font-display text-gray xs:text-3xl sm:text-4xl md:text-5xl mb-2 mt-12 pl-8">
            Connect with Me
          </h2>
          <Link
            href="https://github.com/tsara27"
            className="block hover:underline text-dove-gray mb-2 mt-12 px-8"
            target="_blank"
            rel="noopener noreferrer"
          >
            Github<span className="sr-only"> (opens in a new tab)</span>
          </Link>
          <Link
            href="http://instagram.com/tsara27"
            className="block hover:underline text-dove-gray mb-2 mt-6 px-8"
            target="_blank"
            rel="noopener noreferrer"
          >
            Instagram<span className="sr-only"> (opens in a new tab)</span>
          </Link>
          <Link
            href="https://www.linkedin.com/in/tsarasudrajat/"
            className="block hover:underline text-dove-gray mb-2 mt-6 px-8"
            target="_blank"
            rel="noopener noreferrer"
          >
            LinkedIn<span className="sr-only"> (opens in a new tab)</span>
          </Link>
          <Link
            href="mailto:tsara.tf@gmail.com?Subject=Hello%20Tsara!"
            className="block hover:underline text-dove-gray mb-2 mt-6 px-8"
            target="_blank"
            rel="noopener noreferrer"
          >
            Email<span className="sr-only"> (opens your email app)</span>
          </Link>
        </div>
      </div>
      <div className="sm:container mx-auto flex py-6 justify-between">
        <p className="text-dove-gray pl-8">2026</p>
        <p aria-hidden="true" className="font-logo text-3xl text-gray pr-8 origin-bottom -rotate-12 relative bottom-5">
          Tsara Fatma
        </p>
      </div>
    </footer>
  );
};

export default Footer;
