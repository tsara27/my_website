import Link from "next/link";
import { useRouter } from "next/router";
import cn from "classnames";

const links = [
  { href: "/", label: "About Me" },
  { href: "/blog", label: "Blog" },
  { href: "/resume", label: "Resume" },
];

function Navbar() {
  // Route pattern, e.g. "/blog/[slug]", so query strings and hashes don't matter
  const { pathname } = useRouter();

  return (
    <header className="sm:container mx-auto py-7">
      <nav aria-label="Main" className="flex xs:flex-col sm:flex-row justify-between gap-y-4 px-7">
        <div className="nav-logo">
          <Link href="/" className="font-logo text-3xl text-faded-red">
            Tsara Fatma
          </Link>
        </div>
        <div className="nav-links flex gap-x-5 font-display text-xl tracking-0">
          {links.map(({ href, label }) => {
            const isCurrentPage = pathname === href;
            // Blog posts also highlight "Blog"
            const isActive = isCurrentPage || pathname.startsWith(`${href}/`);

            return (
              <Link
                key={href}
                href={href}
                aria-current={isCurrentPage ? "page" : isActive ? "true" : undefined}
                className={cn(isActive ? "text-black" : "text-gray")}
              >
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
